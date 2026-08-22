import type { ProductDimensions, ShippingRateQuote, SiteSettings } from "@/types";
import { chargeableWeightKg, parcelSummary } from "@/lib/shipping/weight";

export interface RateRequest {
  originPincode: string;
  destinationPincode: string;
  dimensions: ProductDimensions;
  quantity: number;
  paymentMode: "prepaid" | "cod";
  declaredValue: number;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  city?: string;
  state?: string;
  couriers: string[];
  estimatedDays?: number;
}

export interface CreateShipmentInput {
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  items: { name: string; sku: string; quantity: number; price: number }[];
  dimensions: ProductDimensions;
  quantity: number;
  paymentMode: "prepaid" | "cod";
  declaredValue: number;
  collectableAmount?: number;
}

export interface CreatedShipment {
  provider: string;
  shipmentId: string;
  awb?: string;
  courier?: string;
  trackingUrl?: string;
  estimatedDelivery?: string;
}

export interface TrackingResult {
  awb: string;
  status: string;
  checkpoints: { time: string; location: string; message: string }[];
}

export interface ShippingProvider {
  id: string;
  checkServiceability(pincode: string, originPincode: string): Promise<ServiceabilityResult>;
  getRates(request: RateRequest): Promise<ShippingRateQuote[]>;
  createShipment(input: CreateShipmentInput): Promise<CreatedShipment>;
  track(awb: string): Promise<TrackingResult>;
}

export function estimateDeliveryDate(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function baseRateFromChargeable(kg: number, paymentMode: "prepaid" | "cod") {
  const rounded = Math.max(0.5, Math.ceil(kg * 2) / 2);
  let rate = 49 + rounded * 72;
  if (paymentMode === "cod") rate += 40;
  return Math.round(rate);
}

export function mockQuotes(request: RateRequest): ShippingRateQuote[] {
  const parcel = parcelSummary(request.dimensions, request.quantity);
  const kg = parcel.chargeableWeightKg;
  const serviceable = /^[1-9][0-9]{5}$/.test(request.destinationPincode);
  if (!serviceable) return [];
  const first = request.destinationPincode[0];
  const metro = ["1", "4", "5", "6"].includes(first);
  const daysExpress = metro ? 3 : 5;
  const daysSurface = metro ? 5 : 8;
  const prepaidAdj = request.paymentMode === "cod" ? 1 : 0;
  return [
    {
      courier: "DivyaKala Express",
      rate: baseRateFromChargeable(kg, request.paymentMode) + 80,
      estimatedDays: daysExpress + prepaidAdj,
      estimatedDelivery: estimateDeliveryDate(daysExpress + prepaidAdj),
      serviceable: true,
      chargeableWeightKg: kg,
      volumetricWeightKg: parcel.volumetricWeightKg,
      actualWeightKg: parcel.actualWeightKg,
    },
    {
      courier: "Surface Economy",
      rate: baseRateFromChargeable(kg, request.paymentMode),
      estimatedDays: daysSurface,
      estimatedDelivery: estimateDeliveryDate(daysSurface),
      serviceable: true,
      chargeableWeightKg: kg,
      volumetricWeightKg: parcel.volumetricWeightKg,
      actualWeightKg: parcel.actualWeightKg,
    },
  ];
}

export function applyFreeShipping(quotes: ShippingRateQuote[], settings: SiteSettings, subtotal: number) {
  if (subtotal < settings.freeShippingThreshold) return quotes;
  return quotes.map((q) => ({ ...q, rate: 0 }));
}

export { chargeableWeightKg };
