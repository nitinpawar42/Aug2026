import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/db/store";
import { ProductCard } from "@/components/product/product-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function WishlistPage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-serif text-4xl text-maroon">Wishlist</h1>
        <p className="mt-2 text-ink-soft">Sign in to keep murtis aside.</p>
        <Link href="/login?next=/wishlist" className="mt-6 inline-block">
          <Button>Sign in</Button>
        </Link>
      </div>
    );
  }
  const store = getStore();
  const wish = await store.getWishlist(user.id);
  const products = await store.listProducts();
  const items = products.filter((p) => wish.productIds.includes(p.id));
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-serif text-4xl text-maroon">Wishlist</h1>
      {items.length === 0 ? (
        <p className="mt-4 text-ink-soft">Your wishlist is empty.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
