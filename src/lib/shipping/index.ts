import { getStore } from "@/lib/db/store";
import type { ShippingProvider } from "@/lib/shipping/provider";
import { MockShippingProvider } from "@/lib/shipping/mock";
import { ShiprocketProvider } from "@/lib/shipping/shiprocket";

export async function getShippingProvider(): Promise<ShippingProvider> {
  const settings = await getStore().getSettings();
  const configured = process.env.SHIPPING_PROVIDER || settings.shippingProvider;
  if (configured === "shiprocket" && process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD) {
    return new ShiprocketProvider();
  }
  return new MockShippingProvider();
}
