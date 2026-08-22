import type { Coupon, Product } from "@/types";
import { effectivePrice } from "@/lib/utils";

export function taxableSplit(priceInclusive: number, gstRate: number) {
  const taxable = priceInclusive / (1 + gstRate / 100);
  const tax = priceInclusive - taxable;
  return {
    taxable: Number(taxable.toFixed(2)),
    tax: Number(tax.toFixed(2)),
  };
}

export function cartPricing(
  lines: { product: Product; quantity: number }[],
  shippingCharge: number,
  coupon?: Coupon | null,
) {
  const subtotal = lines.reduce((sum, line) => sum + effectivePrice(line.product) * line.quantity, 0);
  const mrpTotal = lines.reduce((sum, line) => sum + line.product.mrp * line.quantity, 0);
  let discount = 0;
  if (coupon && coupon.active && new Date(coupon.expiresAt) > new Date() && subtotal >= coupon.minOrderValue) {
    if (coupon.customerIds && coupon.customerIds.length > 0) {
      /* caller must pre-check customer */
    }
    discount =
      coupon.type === "percentage" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    discount = Math.min(discount, subtotal);
  }
  const afterDiscount = Math.max(0, subtotal - discount);
  const tax = lines.reduce((sum, line) => {
    const lineTotal = effectivePrice(line.product) * line.quantity;
    const share = subtotal ? lineTotal / subtotal : 0;
    const discountedLine = lineTotal - discount * share;
    return sum + taxableSplit(discountedLine, line.product.gstRate).tax;
  }, 0);
  const total = afterDiscount + shippingCharge;
  return {
    subtotal,
    mrpTotal,
    discount,
    shippingCharge,
    tax: Number(tax.toFixed(2)),
    total: Number(total.toFixed(2)),
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
  };
}
