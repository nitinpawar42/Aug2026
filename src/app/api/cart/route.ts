import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { userGuard } from "@/lib/api-guard";
import { errorResponse, json } from "@/lib/http";
import { generateId } from "@/lib/utils";
import { z } from "zod";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ items: [] });
  const cart = await getStore().getCart(user.id);
  const products = await getStore().listProducts();
  const items = cart.items
    .map((item) => ({
      ...item,
      product: products.find((p) => p.id === item.productId),
    }))
    .filter((i) => i.product);
  return json({ cart, items });
}

export async function POST(request: NextRequest) {
  try {
    const user = await userGuard();
    const body = z
      .object({
        productId: z.string(),
        quantity: z.number().int().min(0).max(20),
      })
      .parse(await request.json());
    const store = getStore();
    const product = await store.getProduct(body.productId);
    if (!product) return json({ error: "Product not found" }, 404);
    const cart = await store.getCart(user.id);
    const existing = cart.items.find((i) => i.productId === body.productId);
    if (body.quantity === 0) {
      cart.items = cart.items.filter((i) => i.productId !== body.productId);
    } else if (existing) {
      existing.quantity = body.quantity;
    } else {
      cart.items.push({
        productId: body.productId,
        quantity: body.quantity,
        addedAt: new Date().toISOString(),
      });
    }
    cart.id = cart.id || generateId("cart");
    await store.saveCart(cart);
    return json({ cart });
  } catch (error) {
    return errorResponse(error);
  }
}
