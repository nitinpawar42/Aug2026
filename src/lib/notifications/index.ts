export type NotificationEvent =
  | "order_confirmation"
  | "payment_confirmation"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled";

export interface NotificationPayload {
  event: NotificationEvent;
  toEmail?: string;
  toPhone?: string;
  subject: string;
  text: string;
  data: Record<string, string>;
}

/**
 * Channel-agnostic notification dispatcher. Email is implemented; WhatsApp/SMS
 * can be added by implementing sendWhatsApp / sendSms without changing callers.
 */
export async function notify(payload: NotificationPayload) {
  const log = {
    at: new Date().toISOString(),
    ...payload,
  };
  if (process.env.RESEND_API_KEY && payload.toEmail) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "DivyaKala <noreply@divyakala.in>",
        to: payload.toEmail,
        subject: payload.subject,
        text: payload.text,
      }),
    });
  } else {
    console.info("[notify]", JSON.stringify(log));
  }
}

export function orderConfirmationMessage(orderNumber: string, total: string) {
  return {
    event: "order_confirmation" as const,
    subject: `Order ${orderNumber} confirmed — DivyaKala`,
    text: `Namaste. Your DivyaKala order ${orderNumber} of ${total} has been received. We will notify you when it ships.`,
  };
}
