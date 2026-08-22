import { NextRequest } from "next/server";
import { getShippingProvider } from "@/lib/shipping";
import { withRateLimit } from "@/lib/api-guard";
import { errorResponse, json } from "@/lib/http";

export async function GET(request: NextRequest) {
  const limited = await withRateLimit(request, "ship-track", 40);
  if (limited) return limited;
  try {
    const awb = request.nextUrl.searchParams.get("awb");
    if (!awb) return json({ error: "AWB is required" }, 400);
    const provider = await getShippingProvider();
    const tracking = await provider.track(awb);
    return json({ provider: provider.id, ...tracking });
  } catch (error) {
    return errorResponse(error);
  }
}
