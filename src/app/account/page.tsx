import Link from "next/link";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/db/store";
import { redirect } from "next/navigation";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");
  const store = getStore();
  const [orders, wishlist, addresses] = await Promise.all([
    store.listOrders({ userId: user.id }),
    store.getWishlist(user.id),
    store.listAddresses(user.id),
  ]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-sm text-gold-deep">Namaste, {user.displayName}</p>
      <h1 className="font-serif text-4xl text-maroon">Your mandir desk</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Orders", String(orders.length), "/account/orders"],
          ["Wishlist", String(wishlist.productIds.length), "/wishlist"],
          ["Addresses", String(addresses.length), "/account/addresses"],
        ].map(([l, v, h]) => (
          <Link key={l} href={h} className="rounded-3xl border border-maroon/10 bg-paper p-5">
            <p className="text-xs uppercase tracking-widest text-gold-deep">{l}</p>
            <p className="font-serif text-4xl text-maroon">{v}</p>
          </Link>
        ))}
      </div>
      <h2 className="mt-10 font-serif text-2xl text-maroon">Recent orders</h2>
      <div className="mt-4 space-y-3">
        {orders.slice(0, 5).map((o) => (
          <Link
            key={o.id}
            href={`/account/orders/${o.id}`}
            className="flex justify-between rounded-2xl border border-maroon/10 bg-paper p-4"
          >
            <span>{o.orderNumber}</span>
            <span className="text-ink-soft">{o.status}</span>
            <span>{formatINR(o.total)}</span>
          </Link>
        ))}
        {orders.length === 0 && <p className="text-ink-soft">No orders yet.</p>}
      </div>
      <LogoutButton />
    </div>
  );
}

function LogoutButton() {
  return (
    <form
      className="mt-8"
      action={async () => {
        "use server";
        const { clearSessionCookie } = await import("@/lib/auth/session");
        await clearSessionCookie();
        redirect("/");
      }}
    >
      <Button variant="outline" type="submit">
        Logout
      </Button>
    </form>
  );
}
