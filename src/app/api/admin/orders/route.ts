import { NextRequest } from "next/server";
import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";
import { notify } from "@/lib/notifications";
import type { OrderStatus } from "@/types";

export async function GET() {
  try {
    await adminGuard();
    const orders = await getStore().listOrders();
    return json({ orders });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    await adminGuard();
    const body = (await request.json()) as {
      id: string;
      status?: OrderStatus;
      cancel?: boolean;
    };
    const store = getStore();
    const order = await store.getOrder(body.id);
    if (!order) return json({ error: "Order not found" }, 404);
    const next = await store.upsertOrder({
      ...order,
      status: body.cancel ? "cancelled" : body.status || order.status,
      updatedAt: new Date().toISOString(),
    });
    if (body.cancel) {
      await notify({
        event: "order_cancelled",
        toEmail: order.customerEmail,
        toPhone: order.customerPhone,
        subject: `Order ${order.orderNumber} cancelled`,
        text: `Your DivyaKala order ${order.orderNumber} has been cancelled.`,
        data: { orderId: order.id },
      });
    }
    if (body.status === "shipped") {
      await notify({
        event: "order_shipped",
        toEmail: order.customerEmail,
        toPhone: order.customerPhone,
        subject: `Order ${order.orderNumber} shipped`,
        text: `Your murti is on its way. Track it from your DivyaKala account.`,
        data: { orderId: order.id },
      });
    }
    if (body.status === "delivered") {
      await notify({
        event: "order_delivered",
        toEmail: order.customerEmail,
        toPhone: order.customerPhone,
        subject: `Order ${order.orderNumber} delivered`,
        text: `Your DivyaKala order has been delivered. May it bring peace to your home.`,
        data: { orderId: order.id },
      });
    }
    return json({ order: next });
  } catch (error) {
    return errorResponse(error);
  }
}
