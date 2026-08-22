import { NextRequest } from "next/server";
import { createHmac } from "crypto";
import { getStore } from "@/lib/db/store";
import { json, errorResponse } from "@/lib/http";
import { z } from "zod";

export async function POST(request: NextRequest) {
  try {
    const body = z
      .object({ orderId: z.string(), razorpayOrderId: z.string() })
      .parse(await request.json());
    const store = getStore();
    const payments = await store.listPayments();
    const payment = payments.find((p) => p.orderId === body.orderId);
    if (!payment || payment.provider !== "demo") {
      return json({ error: "Demo payment is only available without Razorpay keys" }, 400);
    }
    const paymentId = `pay_demo_${body.orderId.slice(-8)}`;
    const secret = process.env.RAZORPAY_KEY_SECRET || "demo_secret";
    const signature = createHmac("sha256", secret)
      .update(`${body.razorpayOrderId}|${paymentId}`)
      .digest("hex");
    return json({
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
