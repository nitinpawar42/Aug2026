import { getStore } from "@/lib/db/store";
import { formatINR } from "@/lib/utils";

export default async function AdminHome() {
  const res = await getReports();
  return (
    <div>
      <h1 className="font-serif text-4xl text-maroon">Atelier pulse</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total sales", formatINR(res.totalSales)],
          ["Today", formatINR(res.todaySales)],
          ["This month", formatINR(res.monthlySales)],
          ["Orders", String(res.totalOrders)],
          ["Pending", String(res.pendingOrders)],
          ["Delivered", String(res.deliveredOrders)],
          ["Cancelled", String(res.cancelledOrders)],
          ["Customers", String(res.totalCustomers)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-paper p-4">
            <p className="text-xs uppercase tracking-widest text-gold-deep">{l}</p>
            <p className="font-serif text-3xl text-maroon">{v}</p>
          </div>
        ))}
      </div>
      <h2 className="mt-10 font-serif text-2xl text-maroon">Best sellers</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {res.bestSellers.map((p) => (
          <li key={p.id} className="flex justify-between rounded-xl bg-paper px-4 py-2">
            <span>{p.name}</span>
            <span>{p.soldCount} sold</span>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-serif text-2xl text-maroon">Revenue (14 days)</h2>
      <div className="mt-3 flex h-40 items-end gap-1">
        {res.revenueByDay.map((d) => (
          <div key={d.date} className="flex-1 rounded-t bg-maroon/80" style={{ height: `${Math.max(8, Math.min(100, d.revenue / 200))}%` }} title={`${d.date}: ${d.revenue}`} />
        ))}
      </div>
    </div>
  );
}

async function getReports() {
  const store = getStore();
  const [orders, users, products] = await Promise.all([store.listOrders(), store.listUsers(), store.listProducts()]);
  const paid = orders.filter((o) => o.paymentStatus === "captured" || o.paymentMethod === "cod");
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  return {
    totalSales: paid.reduce((s, o) => s + o.total, 0),
    todaySales: paid.filter((o) => o.createdAt.startsWith(today)).reduce((s, o) => s + o.total, 0),
    monthlySales: paid.filter((o) => o.createdAt.startsWith(month)).reduce((s, o) => s + o.total, 0),
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => ["pending_payment", "paid", "confirmed", "processing"].includes(o.status)).length,
    deliveredOrders: orders.filter((o) => o.status === "delivered").length,
    cancelledOrders: orders.filter((o) => o.status === "cancelled").length,
    totalCustomers: users.filter((u) => u.role === "customer").length,
    bestSellers: [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5),
    revenueByDay: Array.from({ length: 14 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        date: key.slice(5),
        revenue: paid.filter((o) => o.createdAt.startsWith(key)).reduce((s, o) => s + o.total, 0),
      };
    }),
  };
}
