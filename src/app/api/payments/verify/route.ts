import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { verifyPaymentSignature } from "@/lib/payments/razorpay";
import { errorResponse, json } from "@/lib/http";
import { withRateLimit } from "@/lib/api-guard";
import { notify, orderConfirmationMessage } from "@/lib/notifications";
import { formatINR } from "@/lib/utils";
import { z } from "zod";

const schema = z.object({
  orderId: z.string(),
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
});

export async function POST(request: NextRequest) {
  const limited = await withRateLimit(request, "pay-verify", 30);
  if (limited) return limited;
  try {
    const body = schema.parse(await request.json());
    const valid = verifyPaymentSignature(
      body.razorpayOrderId,
      body.razorpayPaymentId,
      body.razorpaySignature,
    );
    if (!valid) return json({ error: "Invalid payment signature" }, 400);
    const store = getStore();
    const duplicate = await store.getPaymentByRazorpayPaymentId(body.razorpayPaymentId);
    if (duplicate?.status === "captured") {
      const existing = await store.getOrder(duplicate.orderId);
      return json({ order: existing, duplicate: true });
    }
    const order = await store.getOrder(body.orderId);
    if (!order) return json({ error: "Order not found" }, 404);
    const payments = await store.listPayments();
    const payment = payments.find((p) => p.orderId === order.id && p.razorpayOrderId === body.razorpayOrderId);
    if (!payment) return json({ error: "Payment record not found" }, 404);
    if (payment.status === "captured") {
      return json({ order, duplicate: true });
    }
    await store.upsertPayment({
      ...payment,
      razorpayPaymentId: body.razorpayPaymentId,
      razorpaySignature: body.razorpaySignature,
      status: "captured",
      updatedAt: new Date().toISOString(),
    });
    const products = await store.listProducts();
    for (const item of order.items) {
      const product = products.find((p) => p.id === item.productId);
      if (product) {
        await store.upsertProduct({ ...product, stock: Math.max(0, product.stock - item.quantity) });
      }
    }
    const updated = await store.upsertOrder({
      ...order,
      status: "paid",
      paymentStatus: "captured",
      updatedAt: new Date().toISOString(),
    });
    if (order.userId && !order.userId.startsWith("guest")) {
      await store.saveCart({
        id: `cart_${order.userId}`,
        userId: order.userId,
        items: [],
        updatedAt: new Date().toISOString(),
      });
    }
    const msg = orderConfirmationMessage(order.orderNumber, formatINR(order.total));
    await notify({
      event: "payment_confirmation",
      toEmail: order.customerEmail,
      toPhone: order.customerPhone,
      subject: `Payment received for ${order.orderNumber}`,
      text: msg.text,
      data: { orderId: order.id },
    });
    return json({ order: updated });
  } catch (error) {
    return errorResponse(error);
  }
}
