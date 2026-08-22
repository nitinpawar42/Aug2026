import { NextRequest } from "next/server";
import { adminGuard } from "@/lib/api-guard";
import { getStore } from "@/lib/db/store";
import { errorResponse, json } from "@/lib/http";

export async function GET() {
  try {
    await adminGuard();
    return json({ settings: await getStore().getSettings() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    await adminGuard();
    const settings = await getStore().updateSettings(await request.json());
    return json({ settings });
  } catch (error) {
    return errorResponse(error);
  }
}
