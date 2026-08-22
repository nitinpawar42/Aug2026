import { NextRequest } from "next/server";
import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";
import { generateId } from "@/lib/utils";
import type { Coupon } from "@/types";

export async function GET() {
  try {
    await adminGuard();
    return json({ coupons: await getStore().listCoupons() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await adminGuard();
    const body = (await request.json()) as Partial<Coupon> & { code: string; type: Coupon["type"]; value: number };
    const coupon: Coupon = {
      id: body.id || generateId("coup"),
      code: body.code.toUpperCase(),
      type: body.type,
      value: body.value,
      minOrderValue: body.minOrderValue || 0,
      maxDiscount: body.maxDiscount,
      expiresAt: body.expiresAt || new Date(Date.now() + 86400 * 90 * 1000).toISOString(),
      usageLimit: body.usageLimit || 100,
      usedCount: body.usedCount || 0,
      customerIds: body.customerIds,
      active: body.active ?? true,
      description: body.description || "",
    };
    await getStore().upsertCoupon(coupon);
    return json({ coupon });
  } catch (error) {
    return errorResponse(error);
  }
}
