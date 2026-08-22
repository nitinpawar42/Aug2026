"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { formatINR, effectivePrice } from "@/lib/utils";
import type { Product } from "@/types";

export default function CartPage() {
  const { items, setQty } = useCart();
  const [catalog, setCatalog] = useState<Product[]>([]);

  useEffect(() => {
    fetch("/api/products?pageSize=50")
      .then((r) => r.json())
      .then((d) => setCatalog(d.items || []));
  }, []);

  const lines = items.map((i) => ({
    ...i,
    product: i.product || catalog.find((p) => p.id === i.productId),
  }));
  const subtotal = lines.reduce((s, l) => s + (l.product ? effectivePrice(l.product) * l.quantity : 0), 0);

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-4xl text-maroon">Your cart is empty</h1>
        <p className="mt-2 text-ink-soft">Choose a murti to begin.</p>
        <Link href="/products" className="mt-6 inline-block">
          <Button>Browse sculptures</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-4xl text-maroon">Cart</h1>
      <div className="mt-6 space-y-4">
        {lines.map((line) =>
          line.product ? (
            <div key={line.productId} className="flex gap-4 rounded-3xl border border-maroon/10 bg-paper p-4">
              <div className="relative h-24 w-20 overflow-hidden rounded-xl">
                <Image src={line.product.images[0] || ""} alt="" fill className="object-cover" />
              </div>
              <div className="flex-1">
                <Link href={`/products/${line.product.slug}`} className="font-serif text-xl text-maroon">
                  {line.product.name}
                </Link>
                <p className="text-sm text-ink-soft">{formatINR(effectivePrice(line.product))}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button className="h-8 w-8 rounded-full border" onClick={() => setQty(line.productId, Math.max(0, line.quantity - 1))}>-</button>
                  <span>{line.quantity}</span>
                  <button className="h-8 w-8 rounded-full border" onClick={() => setQty(line.productId, line.quantity + 1)}>+</button>
                </div>
              </div>
              <p className="font-medium">{formatINR(effectivePrice(line.product) * line.quantity)}</p>
            </div>
          ) : null,
        )}
      </div>
      <div className="mt-8 rounded-3xl bg-cream-deep p-6">
        <p className="flex justify-between"><span>Subtotal</span><span>{formatINR(subtotal)}</span></p>
        <p className="mt-1 text-sm text-ink-soft">Shipping and GST are calculated at checkout from PIN code and parcel weight.</p>
        <Link href="/checkout">
          <Button className="mt-4 w-full">Proceed to checkout</Button>
        </Link>
      </div>
    </div>
  );
}
