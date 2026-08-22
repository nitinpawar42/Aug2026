import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { checkoutSchema } from "@/lib/validation/schemas";
import { cartPricing } from "@/lib/pricing";
import { getShippingProvider } from "@/lib/shipping";
import { applyFreeShipping } from "@/lib/shipping/provider";
import { combineParcels } from "@/lib/shipping/parcel";
import { createRazorpayOrder, publicRazorpayKey } from "@/lib/payments/razorpay";
import { generateId, generateOrderNumber, effectivePrice, formatINR } from "@/lib/utils";
import { notify, orderConfirmationMessage } from "@/lib/notifications";
import { errorResponse, json } from "@/lib/http";
import { withRateLimit } from "@/lib/api-guard";
import type { Address, Order, OrderItem, PaymentRecord } from "@/types";

export async function POST(request: NextRequest) {
  const limited = await withRateLimit(request, "checkout", 20);
  if (limited) return limited;
  try {
    const session = await getSessionUser();
    const raw = await request.json();
    const body = checkoutSchema.parse(raw);
    const items = (raw.items as { productId: string; quantity: number }[] | undefined) || [];
    const store = getStore();
    const settings = await store.getSettings();
    if (body.paymentMethod === "cod" && !settings.codEnabled) {
      return json({ error: "Cash on delivery is currently disabled" }, 400);
    }
    const products = await store.listProducts();
    const cart = session ? await store.getCart(session.id) : { items };
    const sourceItems = cart.items.length ? cart.items : items;
    const lines = sourceItems
      .map((item) => ({
        product: products.find((p) => p.id === item.productId)!,
        quantity: item.quantity,
      }))
      .filter((l) => l.product);
    if (!lines.length) return json({ error: "Your cart is empty" }, 400);
    for (const line of lines) {
      if (line.product.stock < line.quantity) {
        return json({ error: `${line.product.name} has only ${line.product.stock} in stock` }, 400);
      }
    }
    let coupon = body.couponCode ? await store.getCouponByCode(body.couponCode) : undefined;
    if (coupon) {
      if (!coupon.active || new Date(coupon.expiresAt) < new Date()) coupon = undefined;
      else if (coupon.usageLimit <= coupon.usedCount) coupon = undefined;
      else if (coupon.customerIds?.length && session && !coupon.customerIds.includes(session.id)) {
        return json({ error: "This coupon is not valid for your account" }, 400);
      }
    }
    const parcel = combineParcels(lines);
    const provider = await getShippingProvider();
    const subtotalPreview = lines.reduce((s, l) => s + effectivePrice(l.product) * l.quantity, 0);
    const quotes = applyFreeShipping(
      await provider.getRates({
        originPincode: settings.warehousePincode,
        destinationPincode: body.pincode,
        dimensions: parcel.dimensions,
        quantity: 1,
        paymentMode: body.paymentMethod,
        declaredValue: subtotalPreview,
      }),
      settings,
      subtotalPreview,
    );
    if (!quotes.length) return json({ error: "Delivery is not available for this PIN code" }, 400);
    const shippingCharge = quotes[0]!.rate;
    const pricing = cartPricing(lines, shippingCharge, coupon);
    const address: Address = {
      id: generateId("addr"),
      userId: session?.id || "guest",
      fullName: body.fullName,
      phone: body.phone,
      email: body.email,
      line1: body.line1,
      line2: body.line2,
      city: body.city,
      state: body.state,
      country: body.country || "India",
      pincode: body.pincode,
      isDefault: false,
    };
    const orderId = generateId("ord");
    const orderNumber = generateOrderNumber();
    const orderItems: OrderItem[] = lines.map((line) => ({
      id: generateId("oi"),
      orderId,
      productId: line.product.id,
      name: line.product.name,
      sku: line.product.sku,
      slug: line.product.slug,
      image: line.product.images[0] || "",
      quantity: line.quantity,
      unitPrice: effectivePrice(line.product),
      mrp: line.product.mrp,
      gstRate: line.product.gstRate,
      hsnCode: line.product.hsnCode,
      dimensions: line.product.dimensions,
      lineTotal: effectivePrice(line.product) * line.quantity,
    }));
    const order: Order = {
      id: orderId,
      orderNumber,
      userId: session?.id || "guest",
      customerName: body.fullName,
      customerEmail: body.email,
      customerPhone: body.phone,
      shippingAddress: address,
      items: orderItems,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      couponCode: coupon?.code,
      shippingCharge: pricing.shippingCharge,
      tax: pricing.tax,
      total: pricing.total,
      currency: "INR",
      status: body.paymentMethod === "cod" ? "confirmed" : "pending_payment",
      paymentStatus: body.paymentMethod === "cod" ? "pending" : "created",
      paymentMethod: body.paymentMethod,
      invoiceNumber: `${settings.invoicePrefix}-${orderNumber}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await store.upsertOrder(order);
    if (coupon) await store.incrementCouponUsage(coupon.id);
    if (body.paymentMethod === "cod") {
      for (const line of lines) {
        await store.upsertProduct({
          ...line.product,
          stock: line.product.stock - line.quantity,
        });
      }
      if (session) {
        await store.saveCart({
          id: `cart_${session.id}`,
          userId: session.id,
          items: [],
          updatedAt: new Date().toISOString(),
        });
      }
      const msg = orderConfirmationMessage(order.orderNumber, formatINR(order.total));
      await notify({
        ...msg,
        toEmail: order.customerEmail,
        toPhone: order.customerPhone,
        data: { orderId: order.id },
      });
      return json({ order, payment: null });
    }
    const razorpay = await createRazorpayOrder(Math.round(order.total * 100), order.orderNumber, {
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
    const payment: PaymentRecord = {
      id: generateId("pay"),
      orderId: order.id,
      razorpayOrderId: razorpay.id,
      amount: order.total,
      currency: "INR",
      status: "created",
      provider: razorpay.id.startsWith("order_demo_") ? "demo" : "razorpay",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await store.upsertPayment(payment);
    return json({
      order,
      payment: {
        razorpayOrderId: razorpay.id,
        amount: razorpay.amount,
        currency: razorpay.currency,
        keyId: publicRazorpayKey(),
        demo: payment.provider === "demo",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
