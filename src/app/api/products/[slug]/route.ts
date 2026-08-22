import { getStore } from "@/lib/db/store";
import { json } from "@/lib/http";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const store = getStore();
  const product = (await store.getProductBySlug(slug)) || (await store.getProduct(slug));
  if (!product) return json({ error: "Product not found" }, 404);
  return json({ product });
}
