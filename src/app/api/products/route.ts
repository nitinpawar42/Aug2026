import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { filterProducts, type CatalogQuery } from "@/lib/catalog";
import { json } from "@/lib/http";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const query: CatalogQuery = {
    q: sp.get("q") || undefined,
    category: sp.get("category") || undefined,
    deity: sp.get("deity") || undefined,
    material: sp.get("material") || undefined,
    size: sp.get("size") || undefined,
    minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
    maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
    inStock: sp.get("inStock") === "true",
    minRating: sp.get("minRating") ? Number(sp.get("minRating")) : undefined,
    featured: sp.get("featured") === "true",
    bestSeller: sp.get("bestSeller") === "true",
    newArrival: sp.get("newArrival") === "true",
    festival: sp.get("festival") || undefined,
    sort: (sp.get("sort") as CatalogQuery["sort"]) || "popularity",
    page: sp.get("page") ? Number(sp.get("page")) : 1,
    pageSize: sp.get("pageSize") ? Number(sp.get("pageSize")) : 12,
  };
  const products = await getStore().listProducts();
  return json(filterProducts(products, query));
}
