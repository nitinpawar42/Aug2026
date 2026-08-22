import { NextRequest } from "next/server";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";
import { getStore } from "@/lib/db/store";
import { json } from "@/lib/http";

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, signature)) {
    return json({ error: "Invalid webhook signature" }, 400);
  }
  const payload = JSON.parse(raw) as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; status?: string } };
    };
  };
  const entity = payload.payload?.payment?.entity;
  if (!entity?.id) return json({ ok: true });
  const store = getStore();
  const existing = await store.getPaymentByRazorpayPaymentId(entity.id);
  const payments = await store.listPayments();
  const payment =
    existing || payments.find((p) => p.razorpayOrderId === entity.order_id);
  if (!payment) return json({ ok: true, ignored: true });
  if (payload.event === "payment.captured" && payment.status !== "captured") {
    await store.upsertPayment({
      ...payment,
      razorpayPaymentId: entity.id,
      status: "captured",
      updatedAt: new Date().toISOString(),
    });
    const order = await store.getOrder(payment.orderId);
    if (order && order.paymentStatus !== "captured") {
      await store.upsertOrder({
        ...order,
        status: "paid",
        paymentStatus: "captured",
        updatedAt: new Date().toISOString(),
      });
    }
  }
  if (payload.event === "payment.failed") {
    await store.upsertPayment({
      ...payment,
      razorpayPaymentId: entity.id,
      status: "failed",
      updatedAt: new Date().toISOString(),
    });
  }
  return json({ ok: true });
}
