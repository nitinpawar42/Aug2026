import { NextRequest } from "next/server";
import { adminGuard, withRateLimit } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { refundRazorpayPayment } from "@/lib/payments/razorpay";
import { errorResponse, json } from "@/lib/http";
import { notify } from "@/lib/notifications";
import { z } from "zod";

const schema = z.object({
  orderId: z.string(),
  amount: z.number().positive().optional(),
});

export async function POST(request: NextRequest) {
  const limited = await withRateLimit(request, "refund", 10);
  if (limited) return limited;
  try {
    await adminGuard();
    const body = schema.parse(await request.json());
    const store = getStore();
    const order = await store.getOrder(body.orderId);
    if (!order) return json({ error: "Order not found" }, 404);
    const payments = await store.listPayments();
    const payment = payments.find((p) => p.orderId === order.id && p.status === "captured");
    if (!payment?.razorpayPaymentId && payment?.provider !== "demo") {
      return json({ error: "No captured payment to refund" }, 400);
    }
    const amountPaise = Math.round((body.amount || order.total) * 100);
    const refund = await refundRazorpayPayment(payment?.razorpayPaymentId || "demo", amountPaise);
    if (payment) {
      await store.upsertPayment({
        ...payment,
        status: body.amount && body.amount < order.total ? "partially_refunded" : "refunded",
        refundId: refund.id,
        refundAmount: body.amount || order.total,
        updatedAt: new Date().toISOString(),
      });
    }
    const updated = await store.upsertOrder({
      ...order,
      status: "refunded",
      paymentStatus: "refunded",
      updatedAt: new Date().toISOString(),
    });
    await notify({
      event: "order_cancelled",
      toEmail: order.customerEmail,
      toPhone: order.customerPhone,
      subject: `Refund initiated for ${order.orderNumber}`,
      text: `A refund has been initiated for order ${order.orderNumber}.`,
      data: { orderId: order.id },
    });
    return json({ order: updated, refund });
  } catch (error) {
    return errorResponse(error);
  }
}
