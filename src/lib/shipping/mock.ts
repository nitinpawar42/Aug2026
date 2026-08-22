import { lookupPincode } from "@/lib/india";
import type { ShippingProvider, RateRequest } from "@/lib/shipping/provider";
import { mockQuotes, estimateDeliveryDate } from "@/lib/shipping/provider";
import { generateId } from "@/lib/utils";

export class MockShippingProvider implements ShippingProvider {
  id = "mock";

  async checkServiceability(pincode: string) {
    const ok = /^[1-9][0-9]{5}$/.test(pincode);
    const hint = lookupPincode(pincode);
    return {
      serviceable: ok,
      city: hint?.city,
      state: hint?.state,
      couriers: ok ? ["DivyaKala Express", "Surface Economy"] : [],
      estimatedDays: ok ? 4 : undefined,
    };
  }

  async getRates(request: RateRequest) {
    return mockQuotes(request);
  }

  async createShipment() {
    const awb = `DK${Date.now().toString().slice(-10)}`;
    return {
      provider: this.id,
      shipmentId: generateId("shp"),
      awb,
      courier: "DivyaKala Express",
      trackingUrl: `/account/orders?awb=${awb}`,
      estimatedDelivery: estimateDeliveryDate(5),
    };
  }

  async track(awb: string) {
    return {
      awb,
      status: "In Transit",
      checkpoints: [
        { time: new Date().toISOString(), location: "Pune hub", message: "Shipment picked up from warehouse" },
        {
          time: new Date(Date.now() + 86400000).toISOString(),
          location: "In transit",
          message: `AWB ${awb} is moving towards destination`,
        },
      ],
    };
  }
}
