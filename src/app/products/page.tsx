import { Suspense } from "react";
import type { Metadata } from "next";
import { getStore } from "@/lib/db/store";
import { filterProducts, type CatalogQuery } from "@/lib/catalog";
import { CatalogClient } from "@/components/product/catalog-client";

export const metadata: Metadata = {
  title: "Shop sacred sculptures",
  description: "Browse God, Goddess and Saint idols with filters for deity, material, size and price.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const query: CatalogQuery = {
    q: str("q"),
    category: str("category"),
    deity: str("deity"),
    material: str("material"),
    size: str("size"),
    minPrice: str("minPrice") ? Number(str("minPrice")) : undefined,
    maxPrice: str("maxPrice") ? Number(str("maxPrice")) : undefined,
    inStock: str("inStock") === "true",
    featured: str("featured") === "true",
    bestSeller: str("bestSeller") === "true",
    newArrival: str("newArrival") === "true",
    festival: str("festival"),
    sort: (str("sort") as CatalogQuery["sort"]) || "popularity",
    page: str("page") ? Number(str("page")) : 1,
    pageSize: 12,
  };
  const products = await getStore().listProducts();
  const result = filterProducts(products, query);
  const published = products.filter((p) => p.published);
  return (
    <Suspense>
      <CatalogClient
        items={result.items}
        total={result.total}
        page={result.page}
        pages={result.pages}
        deities={[...new Set(published.map((p) => p.deity))]}
        materials={[...new Set(published.map((p) => p.material))]}
        sizes={[...new Set(published.map((p) => p.size))]}
      />
    </Suspense>
  );
}
