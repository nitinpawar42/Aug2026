import { NextRequest } from "next/server";
import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";
import { generateId, slugify } from "@/lib/utils";
import type { Product } from "@/types";

function parseCsv(text: string) {
  const [headerLine, ...rows] = text.trim().split(/\r?\n/);
  const headers = headerLine!.split(",").map((h) => h.trim());
  return rows.map((row) => {
    const cols = row.split(",").map((c) => c.trim());
    return Object.fromEntries(headers.map((h, i) => [h, cols[i] || ""]));
  });
}

export async function POST(request: NextRequest) {
  try {
    await adminGuard();
    const text = await request.text();
    const rows = parseCsv(text);
    const store = getStore();
    const created: Product[] = [];
    for (const row of rows) {
      const now = new Date().toISOString();
      const name = row.name || row.Name;
      if (!name) continue;
      const product: Product = {
        id: generateId("prod"),
        slug: slugify(name),
        name,
        sku: row.sku || `DK-${generateId()}`.slice(0, 12),
        categoryId: row.categoryId || "cat_gods",
        category: row.category || "Gods & Goddesses",
        subCategory: row.subCategory || "General",
        deity: row.deity || "General",
        saint: row.saint || undefined,
        description: row.description || name,
        shortDescription: row.shortDescription || name,
        mrp: Number(row.mrp) || 0,
        price: Number(row.price) || 0,
        stock: Number(row.stock) || 0,
        images: (row.images || "").split("|").filter(Boolean),
        dimensions: {
          lengthCm: Number(row.lengthCm) || 10,
          breadthCm: Number(row.breadthCm) || 10,
          heightCm: Number(row.heightCm) || 10,
          weightGrams: Number(row.weightGrams) || 500,
        },
        material: row.material || "Brass",
        colorFinish: row.colorFinish || "Antique",
        size: row.size || "Medium",
        tags: (row.tags || "").split("|").filter(Boolean),
        featured: row.featured === "true",
        bestSeller: row.bestSeller === "true",
        newArrival: true,
        rating: 0,
        reviewCount: 0,
        soldCount: 0,
        hsnCode: row.hsnCode || "830621",
        gstRate: Number(row.gstRate) || 12,
        seoTitle: name,
        seoDescription: row.shortDescription || name,
        seoKeywords: [],
        published: true,
        createdAt: now,
        updatedAt: now,
      };
      if (!product.images.length) {
        product.images = [
          "https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=1400&q=80",
        ];
      }
      await store.upsertProduct(product);
      created.push(product);
    }
    return json({ created: created.length, products: created });
  } catch (error) {
    return errorResponse(error);
  }
}
