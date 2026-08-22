import type { Product } from "@/types";
import { effectivePrice } from "@/lib/utils";

export interface CatalogQuery {
  q?: string;
  category?: string;
  deity?: string;
  material?: string;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  minRating?: number;
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  festival?: string;
  sort?: "price-asc" | "price-desc" | "newest" | "bestselling" | "popularity" | "rating";
  page?: number;
  pageSize?: number;
}

export function filterProducts(products: Product[], query: CatalogQuery) {
  let list = products.filter((p) => p.published);
  const q = query.q?.trim().toLowerCase();
  if (q) {
    list = list.filter((p) =>
      [p.name, p.deity, p.saint, p.category, p.sku, p.tags.join(" "), p.shortDescription]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  if (query.category) {
    const c = query.category.toLowerCase();
    list = list.filter(
      (p) =>
        p.categoryId === query.category ||
        p.category.toLowerCase().includes(c) ||
        p.subCategory.toLowerCase().includes(c),
    );
  }
  if (query.deity) {
    const d = query.deity.toLowerCase();
    list = list.filter(
      (p) => p.deity.toLowerCase().includes(d) || (p.saint && p.saint.toLowerCase().includes(d)),
    );
  }
  if (query.material) {
    list = list.filter((p) => p.material.toLowerCase() === query.material!.toLowerCase());
  }
  if (query.size) {
    list = list.filter((p) => p.size.toLowerCase() === query.size!.toLowerCase());
  }
  if (query.minPrice != null) list = list.filter((p) => effectivePrice(p) >= query.minPrice!);
  if (query.maxPrice != null) list = list.filter((p) => effectivePrice(p) <= query.maxPrice!);
  if (query.inStock) list = list.filter((p) => p.stock > 0);
  if (query.minRating) list = list.filter((p) => p.rating >= query.minRating!);
  if (query.featured) list = list.filter((p) => p.featured);
  if (query.bestSeller) list = list.filter((p) => p.bestSeller);
  if (query.newArrival) list = list.filter((p) => p.newArrival);
  if (query.festival) {
    list = list.filter((p) => p.festival?.toLowerCase() === query.festival!.toLowerCase());
  }

  switch (query.sort) {
    case "price-asc":
      list = [...list].sort((a, b) => effectivePrice(a) - effectivePrice(b));
      break;
    case "price-desc":
      list = [...list].sort((a, b) => effectivePrice(b) - effectivePrice(a));
      break;
    case "newest":
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "bestselling":
      list = [...list].sort((a, b) => b.soldCount - a.soldCount);
      break;
    case "rating":
      list = [...list].sort((a, b) => b.rating - a.rating);
      break;
    case "popularity":
    default:
      list = [...list].sort((a, b) => b.soldCount + (b.featured ? 50 : 0) - (a.soldCount + (a.featured ? 50 : 0)));
  }

  const page = query.page || 1;
  const pageSize = query.pageSize || 12;
  const start = (page - 1) * pageSize;
  return {
    items: list.slice(start, start + pageSize),
    total: list.length,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(list.length / pageSize)),
  };
}

export function relatedProducts(all: Product[], product: Product, limit = 4) {
  return all
    .filter((p) => p.id !== product.id && p.published)
    .map((p) => ({
      p,
      score:
        (p.deity === product.deity ? 5 : 0) +
        (p.categoryId === product.categoryId ? 3 : 0) +
        (p.material === product.material ? 1 : 0) +
        (p.bestSeller ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

export function frequentlyBought(all: Product[], product: Product) {
  return relatedProducts(all, product, 2);
}
