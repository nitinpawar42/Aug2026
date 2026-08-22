import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getShippingProvider } from "@/lib/shipping";
import { combineParcels } from "@/lib/shipping/parcel";
import { adminGuard, withRateLimit } from "@/lib/api-guard";
import { errorResponse, json } from "@/lib/http";
import { generateId } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const limited = await withRateLimit(request, "ship-create", 20);
  if (limited) return limited;
  try {
    await adminGuard();
    const body = (await request.json()) as { orderId: string };
    const store = getStore();
    const order = await store.getOrder(body.orderId);
    if (!order) return json({ error: "Order not found" }, 404);
    const products = await store.listProducts();
    const lines = order.items.map((item) => ({
      product: products.find((p) => p.id === item.productId)!,
      quantity: item.quantity,
    })).filter((l) => l.product);
    const parcel = combineParcels(
      lines.length
        ? lines
        : [
            {
              product: {
                dimensions: order.items[0]!.dimensions,
              } as never,
              quantity: order.items.reduce((n, i) => n + i.quantity, 0),
            },
          ],
    );
    const provider = await getShippingProvider();
    const created = await provider.createShipment({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      phone: order.customerPhone,
      email: order.customerEmail,
      address: `${order.shippingAddress.line1} ${order.shippingAddress.line2 || ""}`.trim(),
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      pincode: order.shippingAddress.pincode,
      items: order.items.map((i) => ({
        name: i.name,
        sku: i.sku,
        quantity: i.quantity,
        price: i.unitPrice,
      })),
      dimensions: parcel.dimensions,
      quantity: 1,
      paymentMode: order.paymentMethod,
      declaredValue: order.total,
      collectableAmount: order.paymentMethod === "cod" ? order.total : 0,
    });
    const shipment = await store.upsertShipment({
      id: generateId("ship"),
      orderId: order.id,
      provider: created.provider,
      shipmentId: created.shipmentId,
      awb: created.awb,
      courier: created.courier,
      status: "created",
      trackingUrl: created.trackingUrl,
      estimatedDelivery: created.estimatedDelivery,
      chargeableWeightKg: parcel.chargeableWeightKg,
      shippingCharge: order.shippingCharge,
      originPincode: (await store.getSettings()).warehousePincode,
      destinationPincode: order.shippingAddress.pincode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    await store.upsertOrder({
      ...order,
      status: "shipped",
      updatedAt: new Date().toISOString(),
    });
    return json({ shipment });
  } catch (error) {
    return errorResponse(error);
  }
}
