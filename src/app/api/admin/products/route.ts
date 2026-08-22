import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { adminGuard } from "@/lib/api-guard";
import { productInputSchema } from "@/lib/validation/schemas";
import { errorResponse, json } from "@/lib/http";
import { generateId, slugify } from "@/lib/utils";
import type { Product } from "@/types";

export async function GET() {
  try {
    await adminGuard();
    const products = await getStore().listProducts();
    return json({ products });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await adminGuard();
    const input = productInputSchema.parse(await request.json());
    const now = new Date().toISOString();
    const product: Product = {
      id: generateId("prod"),
      slug: input.slug || slugify(input.name),
      name: input.name,
      sku: input.sku,
      categoryId: input.categoryId,
      category: input.category,
      subCategory: input.subCategory,
      deity: input.deity,
      saint: input.saint,
      description: input.description,
      shortDescription: input.shortDescription,
      mrp: input.mrp,
      price: input.price,
      discountPrice: input.discountPrice,
      stock: input.stock,
      images: input.images,
      videoUrl: input.videoUrl || undefined,
      dimensions: input.dimensions,
      material: input.material,
      colorFinish: input.colorFinish,
      size: input.size,
      tags: input.tags,
      featured: input.featured,
      bestSeller: input.bestSeller,
      newArrival: input.newArrival,
      trending: input.trending,
      festival: input.festival,
      rating: 0,
      reviewCount: 0,
      soldCount: 0,
      hsnCode: input.hsnCode,
      gstRate: input.gstRate,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      seoKeywords: input.seoKeywords,
      published: input.published ?? true,
      createdAt: now,
      updatedAt: now,
    };
    await getStore().upsertProduct(product);
    return json({ product }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    await adminGuard();
    const raw = await request.json();
    const id = String(raw.id || "");
    const store = getStore();
    const existing = await store.getProduct(id);
    if (!existing) return json({ error: "Product not found" }, 404);
    const input = productInputSchema.partial().parse(raw);
    const product: Product = {
      ...existing,
      ...input,
      id: existing.id,
      slug: input.slug || existing.slug,
      dimensions: input.dimensions || existing.dimensions,
      updatedAt: new Date().toISOString(),
    };
    await store.upsertProduct(product);
    return json({ product });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await adminGuard();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return json({ error: "id required" }, 400);
    await getStore().deleteProduct(id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
