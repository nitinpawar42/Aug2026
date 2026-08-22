import { NextRequest } from "next/server";
import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";
import { generateId } from "@/lib/utils";
import type { Banner } from "@/types";

export async function GET() {
  try {
    await adminGuard();
    return json({ banners: await getStore().listBanners() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await adminGuard();
    const body = (await request.json()) as Banner;
    const banner: Banner = {
      ...body,
      id: body.id || generateId("ban"),
    };
    await getStore().upsertBanner(banner);
    return json({ banner });
  } catch (error) {
    return errorResponse(error);
  }
}
