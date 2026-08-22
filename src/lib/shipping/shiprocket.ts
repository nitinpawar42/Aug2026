import type { ShippingProvider, RateRequest, CreateShipmentInput } from "@/lib/shipping/provider";
import { mockQuotes, estimateDeliveryDate } from "@/lib/shipping/provider";
import { parcelSummary } from "@/lib/shipping/weight";

const BASE = "https://apiv2.shiprocket.in/v1/external";

async function token() {
  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) throw new Error("Shiprocket credentials are not configured");
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error("Shiprocket authentication failed");
  const data = (await res.json()) as { token?: string };
  if (!data.token) throw new Error("Shiprocket token missing");
  return data.token;
}

export class ShiprocketProvider implements ShippingProvider {
  id = "shiprocket";

  async checkServiceability(pincode: string, originPincode: string) {
    try {
      const t = await token();
      const pickup = process.env.SHIPROCKET_PICKUP_POSTCODE || originPincode;
      const url = `${BASE}/courier/serviceability?pickup_postcode=${pickup}&delivery_postcode=${pincode}&cod=0&weight=0.5`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${t}` } });
      const data = (await res.json()) as {
        status?: number;
        data?: { available_courier_companies?: { courier_name: string; estimated_delivery_days?: string }[] };
      };
      const couriers = data.data?.available_courier_companies?.map((c) => c.courier_name) || [];
      return {
        serviceable: couriers.length > 0,
        couriers,
        estimatedDays: Number(data.data?.available_courier_companies?.[0]?.estimated_delivery_days) || undefined,
      };
    } catch {
      return { serviceable: false, couriers: [] };
    }
  }

  async getRates(request: RateRequest) {
    try {
      const t = await token();
      const parcel = parcelSummary(request.dimensions, request.quantity);
      const url =
        `${BASE}/courier/serviceability?pickup_postcode=${request.originPincode}` +
        `&delivery_postcode=${request.destinationPincode}` +
        `&cod=${request.paymentMode === "cod" ? 1 : 0}` +
        `&weight=${parcel.chargeableWeightKg}` +
        `&length=${request.dimensions.lengthCm}` +
        `&breadth=${request.dimensions.breadthCm}` +
        `&height=${request.dimensions.heightCm}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${t}` } });
      const data = (await res.json()) as {
        data?: {
          available_courier_companies?: {
            courier_name: string;
            rate: number;
            estimated_delivery_days?: string;
          }[];
        };
      };
      const companies = data.data?.available_courier_companies || [];
      if (!companies.length) return mockQuotes(request);
      return companies.map((c) => ({
        courier: c.courier_name,
        rate: Math.round(Number(c.rate) || 0),
        estimatedDays: Number(c.estimated_delivery_days) || 5,
        estimatedDelivery: estimateDeliveryDate(Number(c.estimated_delivery_days) || 5),
        serviceable: true,
        chargeableWeightKg: parcel.chargeableWeightKg,
        volumetricWeightKg: parcel.volumetricWeightKg,
        actualWeightKg: parcel.actualWeightKg,
      }));
    } catch {
      return mockQuotes(request);
    }
  }

  async createShipment(input: CreateShipmentInput) {
    const t = await token();
    const parcel = parcelSummary(input.dimensions, input.quantity);
    const res = await fetch(`${BASE}/orders/create/adhoc`, {
      method: "POST",
      headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: input.orderNumber,
        order_date: new Date().toISOString().slice(0, 10),
        pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || "Primary",
        billing_customer_name: input.customerName,
        billing_last_name: "",
        billing_address: input.address,
        billing_city: input.city,
        billing_pincode: input.pincode,
        billing_state: input.state,
        billing_country: "India",
        billing_email: input.email,
        billing_phone: input.phone,
        shipping_is_billing: true,
        order_items: input.items.map((i) => ({
          name: i.name,
          sku: i.sku,
          units: i.quantity,
          selling_price: i.price,
        })),
        payment_method: input.paymentMode === "cod" ? "COD" : "Prepaid",
        sub_total: input.declaredValue,
        length: input.dimensions.lengthCm,
        breadth: input.dimensions.breadthCm,
        height: input.dimensions.heightCm,
        weight: parcel.chargeableWeightKg,
      }),
    });
    if (!res.ok) throw new Error("Shiprocket order creation failed");
    const data = (await res.json()) as {
      order_id?: string | number;
      shipment_id?: string | number;
      awb_code?: string;
      courier_name?: string;
    };
    return {
      provider: this.id,
      shipmentId: String(data.shipment_id || data.order_id || input.orderNumber),
      awb: data.awb_code,
      courier: data.courier_name,
      trackingUrl: data.awb_code ? `https://shiprocket.co/tracking/${data.awb_code}` : undefined,
    };
  }

  async track(awb: string) {
    const t = await token();
    const res = await fetch(`${BASE}/courier/track/awb/${awb}`, {
      headers: { Authorization: `Bearer ${t}` },
    });
    if (!res.ok) throw new Error("Tracking lookup failed");
    const data = (await res.json()) as {
      tracking_data?: {
        track_status?: number;
        shipment_track?: { current_status?: string }[];
        shipment_track_activities?: { date?: string; activity?: string; location?: string }[];
      };
    };
    const activities = data.tracking_data?.shipment_track_activities || [];
    return {
      awb,
      status: data.tracking_data?.shipment_track?.[0]?.current_status || "Unknown",
      checkpoints: activities.map((a) => ({
        time: a.date || "",
        location: a.location || "",
        message: a.activity || "",
      })),
    };
  }
}
