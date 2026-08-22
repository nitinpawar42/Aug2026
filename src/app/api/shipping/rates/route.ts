import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getShippingProvider } from "@/lib/shipping";
import { applyFreeShipping } from "@/lib/shipping/provider";
import { combineParcels } from "@/lib/shipping/parcel";
import { shippingRateSchema } from "@/lib/validation/schemas";
import { errorResponse, json } from "@/lib/http";
import { withRateLimit } from "@/lib/api-guard";
import { effectivePrice } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const limited = await withRateLimit(request, "ship-rates", 60);
  if (limited) return limited;
  try {
    const body = shippingRateSchema.parse(await request.json());
    const store = getStore();
    const settings = await store.getSettings();
    const products = await store.listProducts();
    const lines = body.items?.length
      ? body.items
          .map((item) => ({
            product: products.find((p) => p.id === item.productId)!,
            quantity: item.quantity,
          }))
          .filter((l) => l.product)
      : body.productId
        ? [
            {
              product: products.find((p) => p.id === body.productId)!,
              quantity: body.quantity,
            },
          ].filter((l) => l.product)
        : [];
    if (!lines.length) return json({ error: "No products for rate quote" }, 400);
    const parcel = combineParcels(lines);
    const subtotal = lines.reduce((s, l) => s + effectivePrice(l.product) * l.quantity, 0);
    const provider = await getShippingProvider();
    const quotes = await provider.getRates({
      originPincode: settings.warehousePincode,
      destinationPincode: body.pincode,
      dimensions: parcel.dimensions,
      quantity: 1,
      paymentMode: body.paymentMode,
      declaredValue: subtotal,
    });
    return json({
      provider: provider.id,
      parcel,
      quotes: applyFreeShipping(quotes, settings, subtotal),
      freeShippingThreshold: settings.freeShippingThreshold,
      originPincode: settings.warehousePincode,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
