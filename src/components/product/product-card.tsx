import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { discountPercent, effectivePrice, formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function ProductCard({ product }: { product: Product }) {
  const price = effectivePrice(product);
  const off = discountPercent(product.mrp, price);
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <article className="overflow-hidden rounded-3xl border border-maroon/10 bg-paper">
        <div className="relative aspect-[4/5] overflow-hidden bg-cream-deep">
          <Image
            src={product.images[0] || "/file.svg"}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute left-3 top-3 flex flex-col gap-1">
            {product.newArrival && <Badge>New</Badge>}
            {product.bestSeller && <Badge className="bg-maroon text-cream">Best seller</Badge>}
            {off > 0 && <Badge className="bg-saffron text-white">{off}% off</Badge>}
          </div>
        </div>
        <div className="space-y-1 p-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold-deep">{product.deity}</p>
          <h3 className="font-serif text-xl leading-tight text-maroon-deep">{product.name}</h3>
          <p className="text-sm text-ink-soft line-clamp-2">{product.shortDescription}</p>
          <p className="pt-1 text-sm">
            <span className="font-semibold text-ink">{formatINR(price)}</span>
            {off > 0 && <span className="ml-2 text-ink-soft line-through">{formatINR(product.mrp)}</span>}
          </p>
        </div>
      </article>
    </Link>
  );
}
