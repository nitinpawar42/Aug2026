"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <footer className="mt-16 border-t border-maroon/10 bg-maroon-deep text-cream">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div>
          <p className="font-serif text-3xl">DivyaKala</p>
          <p className="mt-3 max-w-xs text-sm text-cream/70">
            An Indian atelier for God, Goddess and Saint sculptures — measured, packed and shipped with reverence.
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-gold">Shop</p>
          <ul className="mt-3 space-y-2 text-sm text-cream/80">
            <li><Link href="/products">All murtis</Link></li>
            <li><Link href="/products?category=saints">Saints</Link></li>
            <li><Link href="/products?deity=Ganesha">Ganesha</Link></li>
            <li><Link href="/products?deity=Vitthal">Vitthal</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-gold">Help</p>
          <ul className="mt-3 space-y-2 text-sm text-cream/80">
            <li><Link href="/shipping">Shipping & PIN codes</Link></li>
            <li><Link href="/returns">Returns</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-gold">Contact</p>
          <p className="mt-3 text-sm text-cream/80">support@divyakala.in</p>
          <p className="text-sm text-cream/80">Pune, Maharashtra · 411001</p>
          <a
            className="mt-4 inline-flex rounded-full bg-gold px-4 py-2 text-sm text-ink"
            href="https://wa.me/919876543210"
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp us
          </a>
        </div>
      </div>
      <div className="border-t border-cream/10 py-4 text-center text-xs text-cream/50">
        © {new Date().getFullYear()} DivyaKala Sacred Arts · GST-ready invoices · INR
      </div>
    </footer>
  );
}
