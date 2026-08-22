import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getShippingProvider } from "@/lib/shipping";
import { errorResponse, json } from "@/lib/http";
import { withRateLimit } from "@/lib/api-guard";
import { isIndianPincode } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const limited = await withRateLimit(request, "ship-service", 60);
  if (limited) return limited;
  try {
    const pincode = request.nextUrl.searchParams.get("pincode") || "";
    if (!isIndianPincode(pincode)) {
      return json({ error: "Enter a valid 6-digit Indian PIN code" }, 400);
    }
    const settings = await getStore().getSettings();
    const provider = await getShippingProvider();
    const result = await provider.checkServiceability(pincode, settings.warehousePincode);
    return json({ ...result, originPincode: settings.warehousePincode, provider: provider.id });
  } catch (error) {
    return errorResponse(error);
  }
}
