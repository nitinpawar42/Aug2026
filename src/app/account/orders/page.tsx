import Link from "next/link";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/db/store";
import { redirect } from "next/navigation";
import { formatINR } from "@/lib/utils";

export default async function OrdersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account/orders");
  const orders = await getStore().listOrders({ userId: user.id });
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-serif text-4xl text-maroon">My orders</h1>
      <div className="mt-6 space-y-3">
        {orders.map((o) => (
          <Link key={o.id} href={`/account/orders/${o.id}`} className="block rounded-2xl border border-maroon/10 bg-paper p-4">
            <div className="flex justify-between">
              <span className="font-medium">{o.orderNumber}</span>
              <span>{formatINR(o.total)}</span>
            </div>
            <p className="text-sm text-ink-soft">
              {o.status} · payment {o.paymentStatus} · {new Date(o.createdAt).toLocaleDateString("en-IN")}
            </p>
          </Link>
        ))}
        {orders.length === 0 && <p className="text-ink-soft">You have not placed an order yet.</p>}
      </div>
    </div>
  );
}
