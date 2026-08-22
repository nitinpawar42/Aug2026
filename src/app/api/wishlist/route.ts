import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { userGuard } from "@/lib/api-guard";
import { errorResponse, json } from "@/lib/http";
import { z } from "zod";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ productIds: [] });
  const wishlist = await getStore().getWishlist(user.id);
  return json(wishlist);
}

export async function POST(request: NextRequest) {
  try {
    const user = await userGuard();
    const { productId } = z.object({ productId: z.string() }).parse(await request.json());
    const store = getStore();
    const wishlist = await store.getWishlist(user.id);
    if (wishlist.productIds.includes(productId)) {
      wishlist.productIds = wishlist.productIds.filter((id) => id !== productId);
    } else {
      wishlist.productIds.push(productId);
    }
    await store.saveWishlist(wishlist);
    return json(wishlist);
  } catch (error) {
    return errorResponse(error);
  }
}
