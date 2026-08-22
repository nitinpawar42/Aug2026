export type UserRole = "customer" | "admin" | "super_admin";

export type AccountStatus = "active" | "suspended";

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "created"
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "refunded"
  | "partially_refunded";

export type PaymentMethod = "prepaid" | "cod";

export type CouponType = "percentage" | "fixed";

export interface ProductDimensions {
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  weightGrams: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  sku: string;
  categoryId: string;
  category: string;
  subCategory: string;
  deity: string;
  saint?: string;
  description: string;
  shortDescription: string;
  mrp: number;
  price: number;
  discountPrice?: number;
  stock: number;
  images: string[];
  videoUrl?: string;
  dimensions: ProductDimensions;
  material: string;
  colorFinish: string;
  size: string;
  tags: string[];
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  trending?: boolean;
  festival?: string;
  rating: number;
  reviewCount: number;
  soldCount: number;
  hsnCode: string;
  gstRate: number;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  parentId?: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  active: boolean;
}

export interface Address {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  email?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  isDefault: boolean;
  label?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  addedAt: string;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
  expiresAt: string;
  usageLimit: number;
  usedCount: number;
  customerIds?: string[];
  active: boolean;
  description: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  name: string;
  sku: string;
  slug: string;
  image: string;
  quantity: number;
  unitPrice: number;
  mrp: number;
  gstRate: number;
  hsnCode: string;
  dimensions: ProductDimensions;
  lineTotal: number;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method?: string;
  provider: "razorpay" | "cod" | "demo";
  refundId?: string;
  refundAmount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Shipment {
  id: string;
  orderId: string;
  provider: string;
  shipmentId?: string;
  awb?: string;
  courier?: string;
  status: string;
  trackingUrl?: string;
  estimatedDelivery?: string;
  chargeableWeightKg: number;
  shippingCharge: number;
  originPincode: string;
  destinationPincode: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Address;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCharge: number;
  tax: number;
  total: number;
  currency: "INR";
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  notes?: string;
  invoiceNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  approved: boolean;
}

export interface Wishlist {
  id: string;
  userId: string;
  productIds: string[];
  updatedAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  active: boolean;
  sortOrder: number;
  placement: "hero" | "promo" | "festival";
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  phone?: string;
  photoUrl?: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  recentlyViewed: string[];
}

export interface SiteSettings {
  storeName: string;
  legalName: string;
  gstin: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  warehousePincode: string;
  defaultGstRate: number;
  codEnabled: boolean;
  freeShippingThreshold: number;
  shippingProvider: "shiprocket" | "delhivery" | "mock";
  currency: "INR";
  invoicePrefix: string;
  originCity: string;
  originState: string;
}

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface ShippingRateQuote {
  courier: string;
  rate: number;
  estimatedDays: number;
  estimatedDelivery: string;
  serviceable: boolean;
  chargeableWeightKg: number;
  volumetricWeightKg: number;
  actualWeightKg: number;
}
