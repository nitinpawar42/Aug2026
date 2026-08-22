import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatINRExact(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function discountPercent(mrp: number, price: number) {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function effectivePrice(product: { price: number; discountPrice?: number }) {
  return product.discountPrice && product.discountPrice > 0
    ? product.discountPrice
    : product.price;
}

export function isIndianPincode(value: string) {
  return /^[1-9][0-9]{5}$/.test(value.trim());
}

export function isIndianPhone(value: string) {
  return /^[6-9]\d{9}$/.test(value.replace(/\s+/g, "").replace(/^\+91/, ""));
}

export function normalizePhone(value: string) {
  return value.replace(/\s+/g, "").replace(/^\+91/, "");
}

export function generateId(prefix = "") {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  return prefix ? `${prefix}_${id}` : id;
}

export function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DK${y}${m}${rand}`;
}

export function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}
