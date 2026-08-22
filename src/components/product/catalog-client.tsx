"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Product } from "@/types";
import { ProductCard } from "@/components/product/product-card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export function CatalogClient({
  items,
  total,
  page,
  pages,
  deities,
  materials,
  sizes,
}: {
  items: Product[];
  total: number;
  page: number;
  pages: number;
  deities: string[];
  materials: string[];
  sizes: string[];
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.set("page", "1");
    router.push(`/products?${next.toString()}`);
  };

  const query = useMemo(() => sp.get("q") || "", [sp]);

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[240px_1fr]">
      <aside className="space-y-4">
        <h1 className="font-serif text-4xl text-maroon">Catalog</h1>
        <p className="text-sm text-ink-soft">{total} murtis</p>
        <Input
          defaultValue={query}
          placeholder="Search name, deity, SKU"
          onKeyDown={(e) => {
            if (e.key === "Enter") set("q", (e.target as HTMLInputElement).value);
          }}
        />
        <label className="block text-xs uppercase tracking-widest text-gold-deep">Deity / Saint</label>
        <Select value={sp.get("deity") || ""} onChange={(e) => set("deity", e.target.value)}>
          <option value="">All</option>
          {deities.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <label className="block text-xs uppercase tracking-widest text-gold-deep">Material</label>
        <Select value={sp.get("material") || ""} onChange={(e) => set("material", e.target.value)}>
          <option value="">All</option>
          {materials.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <label className="block text-xs uppercase tracking-widest text-gold-deep">Size</label>
        <Select value={sp.get("size") || ""} onChange={(e) => set("size", e.target.value)}>
          <option value="">All</option>
          {sizes.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={sp.get("inStock") === "true"}
            onChange={(e) => set("inStock", e.target.checked ? "true" : "")}
          />
          In stock
        </label>
      </aside>
      <div>
        <div className="mb-4 flex justify-end">
          <Select
            className="max-w-56"
            value={sp.get("sort") || "popularity"}
            onChange={(e) => set("sort", e.target.value)}
          >
            <option value="popularity">Popularity</option>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="bestselling">Best selling</option>
            <option value="rating">Rating</option>
          </Select>
        </div>
        {items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-maroon/20 p-12 text-center text-ink-soft">
            No murtis match these filters. Try another deity or clear search.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        <div className="mt-8 flex justify-center gap-2">
          {Array.from({ length: pages }).map((_, i) => (
            <button
              key={i}
              onClick={() => {
                const next = new URLSearchParams(sp.toString());
                next.set("page", String(i + 1));
                router.push(`/products?${next.toString()}`);
              }}
              className={`h-10 w-10 rounded-full ${page === i + 1 ? "bg-maroon text-cream" : "border border-maroon/20"}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
