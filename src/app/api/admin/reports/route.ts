import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";

export async function GET() {
  try {
    await adminGuard();
    const [orders, users, products] = await Promise.all([
      getStore().listOrders(),
      getStore().listUsers(),
      getStore().listProducts(),
    ]);
    const paid = orders.filter((o) => o.paymentStatus === "captured" || o.paymentMethod === "cod");
    const today = new Date().toISOString().slice(0, 10);
    const month = today.slice(0, 7);
    const totalSales = paid.reduce((s, o) => s + o.total, 0);
    const todaySales = paid.filter((o) => o.createdAt.startsWith(today)).reduce((s, o) => s + o.total, 0);
    const monthlySales = paid.filter((o) => o.createdAt.startsWith(month)).reduce((s, o) => s + o.total, 0);
    const bestSellers = [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5);
    const revenueByDay = Array.from({ length: 14 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        date: key.slice(5),
        revenue: paid.filter((o) => o.createdAt.startsWith(key)).reduce((s, o) => s + o.total, 0),
      };
    });
    return json({
      totalSales,
      todaySales,
      monthlySales,
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => ["pending_payment", "paid", "confirmed", "processing"].includes(o.status)).length,
      deliveredOrders: orders.filter((o) => o.status === "delivered").length,
      cancelledOrders: orders.filter((o) => o.status === "cancelled").length,
      totalCustomers: users.filter((u) => u.role === "customer").length,
      bestSellers,
      revenueByDay,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
