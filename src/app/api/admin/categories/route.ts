import { NextRequest } from "next/server";
import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";
import { generateId, slugify } from "@/lib/utils";
import type { Category } from "@/types";

export async function GET() {
  try {
    await adminGuard();
    return json({ categories: await getStore().listCategories() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await adminGuard();
    const body = (await request.json()) as Partial<Category> & { name: string };
    const category: Category = {
      id: body.id || generateId("cat"),
      slug: body.slug || slugify(body.name),
      name: body.name,
      description: body.description || "",
      image: body.image || "",
      seoTitle: body.seoTitle || body.name,
      seoDescription: body.seoDescription || body.description || "",
      sortOrder: body.sortOrder || 99,
      active: body.active ?? true,
    };
    await getStore().upsertCategory(category);
    return json({ category });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await adminGuard();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return json({ error: "id required" }, 400);
    await getStore().deleteCategory(id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
