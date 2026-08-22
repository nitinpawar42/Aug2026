import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getSessionUser, isAdminRole } from "@/lib/auth/session";
import { errorResponse, json } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return json({ error: "Unauthorized" }, 401);
    const id = request.nextUrl.searchParams.get("id");
    const store = getStore();
    if (id) {
      const order = await store.getOrder(id);
      if (!order) return json({ error: "Not found" }, 404);
      if (order.userId !== user.id && !isAdminRole(user.role)) {
        return json({ error: "Forbidden" }, 403);
      }
      const shipments = (await store.listShipments()).filter((s) => s.orderId === order.id);
      return json({ order, shipments });
    }
    const orders = isAdminRole(user.role)
      ? await store.listOrders()
      : await store.listOrders({ userId: user.id });
    return json({ orders });
  } catch (error) {
    return errorResponse(error);
  }
}
