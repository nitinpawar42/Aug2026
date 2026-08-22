import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "crypto";

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function getRazorpay() {
  if (!isRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
}

export function publicRazorpayKey() {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || "rzp_test_demo_key";
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET || "demo_secret";
  const body = `${orderId}|${paymentId}`;
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "demo_secret";
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createRazorpayOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  const client = getRazorpay();
  if (client) {
    const order = await client.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes,
      payment_capture: true,
    });
    return { id: order.id as string, amount: order.amount as number, currency: "INR" };
  }
  return {
    id: `order_demo_${receipt}`,
    amount: amountPaise,
    currency: "INR",
  };
}

export async function refundRazorpayPayment(paymentId: string, amountPaise?: number) {
  const client = getRazorpay();
  if (client) {
    const refund = await client.payments.refund(paymentId, amountPaise ? { amount: amountPaise } : {});
    return { id: refund.id as string, amount: refund.amount as number };
  }
  return { id: `rfnd_demo_${paymentId.slice(-6)}`, amount: amountPaise || 0 };
}
