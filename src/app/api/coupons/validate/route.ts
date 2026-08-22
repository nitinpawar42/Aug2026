import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { errorResponse, json } from "@/lib/http";
import { cartPricing } from "@/lib/pricing";

export async function POST(request: NextRequest) {
  try {
    const { code, items } = (await request.json()) as {
      code: string;
      items?: { productId: string; quantity: number }[];
    };
    const store = getStore();
    const coupon = await store.getCouponByCode(code || "");
    if (!coupon || !coupon.active) return json({ error: "Invalid coupon" }, 400);
    if (new Date(coupon.expiresAt) < new Date()) return json({ error: "Coupon expired" }, 400);
    if (coupon.usedCount >= coupon.usageLimit) return json({ error: "Coupon usage limit reached" }, 400);
    const user = await getSessionUser();
    if (coupon.customerIds?.length && (!user || !coupon.customerIds.includes(user.id))) {
      return json({ error: "This coupon is not valid for your account" }, 400);
    }
    const products = await store.listProducts();
    const lines = (items || []).map((i) => ({
      product: products.find((p) => p.id === i.productId)!,
      quantity: i.quantity,
    })).filter((l) => l.product);
    const pricing = cartPricing(lines, 0, coupon);
    if (pricing.subtotal < coupon.minOrderValue) {
      return json({ error: `Minimum order value is ₹${coupon.minOrderValue}` }, 400);
    }
    return json({ coupon, discount: pricing.discount });
  } catch (error) {
    return errorResponse(error);
  }
}
