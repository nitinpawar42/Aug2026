"use client";

import { useState } from "react";
import { Heart, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { Product, ShippingRateQuote } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { discountPercent, effectivePrice, formatINR } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { useRouter } from "next/navigation";
import { parcelSummary } from "@/lib/shipping/weight";

export function ProductBuyBox({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const [pin, setPin] = useState("");
  const [quotes, setQuotes] = useState<ShippingRateQuote[]>([]);
  const [checking, setChecking] = useState(false);
  const { user } = useAuth();
  const { setQty: setCartQty, items } = useCart();
  const router = useRouter();
  const price = effectivePrice(product);
  const off = discountPercent(product.mrp, price);
  const parcel = parcelSummary(product.dimensions, qty);
  const inCart = items.find((i) => i.productId === product.id)?.quantity || 0;

  const add = async (goCheckout = false) => {
    if (!user) {
      await setCartQty(product.id, Math.max(qty, inCart || qty));
      toast.success("Added to cart");
      if (goCheckout) router.push("/checkout");
      return;
    }
    await setCartQty(product.id, (inCart || 0) + qty);
    toast.success("Added to cart");
    if (goCheckout) router.push("/checkout");
  };

  const wish = async () => {
    if (!user) {
      router.push("/login?next=/products/" + product.slug);
      return;
    }
    await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id }),
    });
    toast.success("Wishlist updated");
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title: product.name, url });
    else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  const checkPin = async () => {
    setChecking(true);
    const res = await fetch("/api/shipping/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pincode: pin, productId: product.id, quantity: qty }),
    });
    const data = await res.json();
    setChecking(false);
    if (!res.ok) {
      toast.error(data.error || "Unable to quote shipping");
      setQuotes([]);
      return;
    }
    setQuotes(data.quotes || []);
  };

  return (
    <div className="space-y-5">
      <p className="text-xs uppercase tracking-[0.22em] text-gold-deep">
        {product.deity}
        {product.saint ? ` · ${product.saint}` : ""}
      </p>
      <h1 className="font-serif text-4xl text-maroon sm:text-5xl">{product.name}</h1>
      <p className="text-ink-soft">{product.shortDescription}</p>
      <div className="flex items-end gap-3">
        <p className="text-3xl font-semibold">{formatINR(price)}</p>
        {off > 0 && (
          <>
            <p className="text-ink-soft line-through">{formatINR(product.mrp)}</p>
            <p className="text-leaf">{off}% off</p>
          </>
        )}
      </div>
      <p className="text-sm">
        {product.stock > 0 ? (
          <span className="text-leaf">In stock · {product.stock} available</span>
        ) : (
          <span className="text-maroon">Currently unavailable</span>
        )}
        {" · "}SKU {product.sku}
      </p>
      <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-cream-deep p-4 text-sm">
        <div><dt className="text-ink-soft">Length</dt><dd>{product.dimensions.lengthCm} cm</dd></div>
        <div><dt className="text-ink-soft">Breadth</dt><dd>{product.dimensions.breadthCm} cm</dd></div>
        <div><dt className="text-ink-soft">Height</dt><dd>{product.dimensions.heightCm} cm</dd></div>
        <div><dt className="text-ink-soft">Weight</dt><dd>{product.dimensions.weightGrams} g</dd></div>
        <div><dt className="text-ink-soft">Volumetric</dt><dd>{parcel.volumetricWeightKg} kg</dd></div>
        <div><dt className="text-ink-soft">Chargeable</dt><dd>{parcel.chargeableWeightKg} kg</dd></div>
        <div><dt className="text-ink-soft">Material</dt><dd>{product.material}</dd></div>
        <div><dt className="text-ink-soft">Finish</dt><dd>{product.colorFinish}</dd></div>
      </dl>
      <div className="flex items-center gap-3">
        <label className="text-sm">Qty</label>
        <Input
          type="number"
          min={1}
          max={product.stock}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="w-24"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button disabled={product.stock < 1} onClick={() => add(false)}>Add to cart</Button>
        <Button variant="gold" disabled={product.stock < 1} onClick={() => add(true)}>Buy now</Button>
        <Button variant="outline" onClick={wish}><Heart className="h-4 w-4" /> Wishlist</Button>
        <Button variant="ghost" onClick={share}><Share2 className="h-4 w-4" /> Share</Button>
      </div>
      <div className="rounded-2xl border border-maroon/10 p-4">
        <p className="text-sm font-medium">Delivery estimate</p>
        <div className="mt-2 flex gap-2">
          <Input placeholder="PIN code" value={pin} onChange={(e) => setPin(e.target.value)} maxLength={6} />
          <Button variant="outline" onClick={checkPin} disabled={checking}>
            {checking ? "Checking…" : "Check"}
          </Button>
        </div>
        <ul className="mt-3 space-y-1 text-sm text-ink-soft">
          {quotes.map((q) => (
            <li key={q.courier}>
              {q.courier}: {formatINR(q.rate)} · {q.estimatedDays} days ({q.estimatedDelivery})
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
