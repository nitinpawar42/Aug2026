import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";

export async function GET() {
  try {
    await adminGuard();
    const users = await getStore().listUsers();
    const orders = await getStore().listOrders();
    const customers = users
      .filter((u) => u.role === "customer")
      .map((u) => ({
        ...u,
        orderCount: orders.filter((o) => o.userId === u.id).length,
        spent: orders.filter((o) => o.userId === u.id && o.paymentStatus === "captured").reduce((s, o) => s + o.total, 0),
      }));
    return json({ customers });
  } catch (error) {
    return errorResponse(error);
  }
}
