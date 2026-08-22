import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { userGuard } from "@/lib/api-guard";
import { errorResponse, json } from "@/lib/http";
import { generateId } from "@/lib/utils";
import { z } from "zod";

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("productId") || undefined;
  const reviews = await getStore().listReviews(productId);
  return json({ reviews: reviews.filter((r) => r.approved) });
}

export async function POST(request: NextRequest) {
  try {
    const user = await userGuard();
    const body = z
      .object({
        productId: z.string(),
        rating: z.number().int().min(1).max(5),
        title: z.string().min(2),
        comment: z.string().min(8),
      })
      .parse(await request.json());
    const review = await getStore().upsertReview({
      id: generateId("rev"),
      productId: body.productId,
      userId: user.id,
      userName: user.displayName,
      rating: body.rating,
      title: body.title,
      comment: body.comment,
      createdAt: new Date().toISOString(),
      approved: true,
    });
    return json({ review }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
