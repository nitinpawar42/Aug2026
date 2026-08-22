"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/types";

export function ProductGallery({ product }: { product: Product }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const src = product.images[active] || product.images[0];
  return (
    <div>
      <button
        type="button"
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] bg-cream-deep"
        onClick={() => setZoom(true)}
        aria-label="Zoom image"
      >
        {src && (
          <Image src={src} alt={product.name} fill className="object-cover" sizes="(max-width:768px) 100vw, 50vw" priority />
        )}
      </button>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {product.images.map((img, i) => (
          <button
            key={img}
            type="button"
            onClick={() => setActive(i)}
            className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border ${i === active ? "border-gold" : "border-transparent"}`}
          >
            <Image src={img} alt="" fill className="object-cover" />
          </button>
        ))}
      </div>
      {product.videoUrl && (
        <div className="mt-4 overflow-hidden rounded-2xl aspect-video">
          <iframe title="Product video" src={product.videoUrl} className="h-full w-full" allowFullScreen />
        </div>
      )}
      {zoom && src && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-6" onClick={() => setZoom(false)}>
          <div className="relative h-[85vh] w-full max-w-4xl">
            <Image src={src} alt={product.name} fill className="object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
