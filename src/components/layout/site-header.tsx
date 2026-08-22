"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Search, ShoppingBag, User } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { isAdminRole } from "@/lib/auth/session-client";
import { useState } from "react";

export function SiteHeader() {
  const path = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { items } = useCart();
  const [q, setQ] = useState("");
  if (path.startsWith("/admin")) return null;
  const count = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-maroon/10 bg-cream/90 backdrop-blur">
      <div className="bg-maroon text-cream">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-[11px] tracking-wide sm:px-6">
          <p className="font-deva">ॐ — Handcrafted murtis, shipped across India</p>
          <p className="hidden sm:block">Free shipping above ₹4,999 · Secure UPI & cards via Razorpay</p>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex flex-col leading-none">
          <span className="font-serif text-2xl font-semibold tracking-wide text-maroon">DivyaKala</span>
          <span className="text-[10px] uppercase tracking-[0.28em] text-gold-deep">Sacred sculptures</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-5 text-sm text-ink-soft md:flex">
          <Link href="/products" className="hover:text-maroon">Shop</Link>
          <Link href="/products?category=gods-goddesses" className="hover:text-maroon">Gods</Link>
          <Link href="/products?category=saints" className="hover:text-maroon">Saints</Link>
          <Link href="/collections/festivals" className="hover:text-maroon">Festivals</Link>
          <Link href="/about" className="hover:text-maroon">Our atelier</Link>
        </nav>
        <form
          className="ml-auto hidden flex-1 max-w-sm items-center gap-2 rounded-full border border-maroon/15 bg-paper px-3 md:flex"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(`/products?q=${encodeURIComponent(q)}`);
          }}
        >
          <Search className="h-4 w-4 text-gold-deep" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search deity, saint or SKU"
            className="h-10 w-full bg-transparent text-sm outline-none"
          />
        </form>
        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <Link href="/wishlist" className="rounded-full p-2 hover:bg-cream-deep" aria-label="Wishlist">
            <Heart className="h-5 w-5" />
          </Link>
          <Link
            href={user && isAdminRole(user.role) ? "/admin" : "/account"}
            className="rounded-full p-2 hover:bg-cream-deep"
            aria-label="Account"
          >
            <User className="h-5 w-5" />
          </Link>
          <Link href="/cart" className="relative rounded-full p-2 hover:bg-cream-deep" aria-label="Cart">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron px-1 text-[10px] text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
