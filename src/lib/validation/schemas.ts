import { z } from "zod";

export const dimensionsSchema = z.object({
  lengthCm: z.number().positive(),
  breadthCm: z.number().positive(),
  heightCm: z.number().positive(),
  weightGrams: z.number().positive(),
});

export const productInputSchema = z.object({
  name: z.string().min(2),
  sku: z.string().min(2),
  slug: z.string().min(2).optional(),
  categoryId: z.string().min(1),
  category: z.string().min(1),
  subCategory: z.string().min(1),
  deity: z.string().min(1),
  saint: z.string().optional(),
  description: z.string().min(10),
  shortDescription: z.string().min(5),
  mrp: z.number().nonnegative(),
  price: z.number().nonnegative(),
  discountPrice: z.number().nonnegative().optional(),
  stock: z.number().int().nonnegative(),
  images: z.array(z.string().url()).min(1),
  videoUrl: z.string().url().optional().or(z.literal("")),
  dimensions: dimensionsSchema,
  material: z.string().min(1),
  colorFinish: z.string().min(1),
  size: z.string().min(1),
  tags: z.array(z.string()),
  featured: z.boolean(),
  bestSeller: z.boolean(),
  newArrival: z.boolean(),
  trending: z.boolean().optional(),
  festival: z.string().optional(),
  hsnCode: z.string().min(4),
  gstRate: z.number().min(0).max(28),
  seoTitle: z.string().min(4),
  seoDescription: z.string().min(10),
  seoKeywords: z.array(z.string()),
  published: z.boolean().optional(),
});

export const checkoutSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  email: z.string().email(),
  line1: z.string().min(4),
  line2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  country: z.string().default("India"),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(["prepaid", "cod"]),
  guest: z.boolean().optional(),
});

export const shippingRateSchema = z.object({
  pincode: z.string().regex(/^[1-9][0-9]{5}$/),
  productId: z.string().optional(),
  quantity: z.number().int().positive().default(1),
  paymentMode: z.enum(["prepaid", "cod"]).default("prepaid"),
  items: z
    .array(
      z.object({
        productId: z.string(),
        quantity: z.number().int().positive(),
      }),
    )
    .optional(),
});
