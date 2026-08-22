import type {
  Address,
  Banner,
  Cart,
  Category,
  Coupon,
  Order,
  PaymentRecord,
  Product,
  Review,
  Shipment,
  SiteSettings,
  UserProfile,
  Wishlist,
} from "@/types";
import type { DataStore } from "@/lib/db/types";
import {
  defaultSettings,
  seedBanners,
  seedCategories,
  seedCoupons,
  seedProducts,
  seedReviews,
  seedUsers,
} from "@/lib/data/seed";

interface MemoryShape {
  settings: SiteSettings;
  products: Product[];
  categories: Category[];
  banners: Banner[];
  coupons: Coupon[];
  users: UserProfile[];
  addresses: Address[];
  carts: Cart[];
  wishlists: Wishlist[];
  orders: Order[];
  payments: PaymentRecord[];
  shipments: Shipment[];
  reviews: Review[];
}

declare global {
  var __divyakalaMemory: MemoryShape | undefined;
}

function seedMemory(): MemoryShape {
  return {
    settings: { ...defaultSettings },
    products: structuredClone(seedProducts),
    categories: structuredClone(seedCategories),
    banners: structuredClone(seedBanners),
    coupons: structuredClone(seedCoupons),
    users: structuredClone(seedUsers),
    addresses: [
      {
        id: "addr_1",
        userId: "user_customer",
        fullName: "Ananya Sharma",
        phone: "9876500011",
        email: "customer@divyakala.in",
        line1: "12, Lane 3, Kothrud",
        city: "Pune",
        state: "Maharashtra",
        country: "India",
        pincode: "411038",
        isDefault: true,
        label: "Home",
      },
    ],
    carts: [
      {
        id: "cart_user_customer",
        userId: "user_customer",
        items: [{ productId: "prod_ganesha", quantity: 1, addedAt: new Date().toISOString() }],
        updatedAt: new Date().toISOString(),
      },
    ],
    wishlists: [
      {
        id: "wish_user_customer",
        userId: "user_customer",
        productIds: ["prod_vitthal", "prod_sai"],
        updatedAt: new Date().toISOString(),
      },
    ],
    orders: [],
    payments: [],
    shipments: [],
    reviews: structuredClone(seedReviews),
  };
}

function db(): MemoryShape {
  if (!globalThis.__divyakalaMemory) {
    globalThis.__divyakalaMemory = seedMemory();
  }
  return globalThis.__divyakalaMemory;
}

export class MemoryStore implements DataStore {
  async getSettings() {
    return db().settings;
  }
  async updateSettings(patch: Partial<SiteSettings>) {
    db().settings = { ...db().settings, ...patch };
    return db().settings;
  }
  async listProducts() {
    return db().products;
  }
  async getProduct(id: string) {
    return db().products.find((p) => p.id === id);
  }
  async getProductBySlug(slug: string) {
    return db().products.find((p) => p.slug === slug);
  }
  async upsertProduct(product: Product) {
    const list = db().products;
    const i = list.findIndex((p) => p.id === product.id);
    if (i >= 0) list[i] = product;
    else list.unshift(product);
    return product;
  }
  async deleteProduct(id: string) {
    db().products = db().products.filter((p) => p.id !== id);
  }
  async listCategories() {
    return db().categories;
  }
  async upsertCategory(category: Category) {
    const list = db().categories;
    const i = list.findIndex((c) => c.id === category.id);
    if (i >= 0) list[i] = category;
    else list.push(category);
    return category;
  }
  async deleteCategory(id: string) {
    db().categories = db().categories.filter((c) => c.id !== id);
  }
  async listBanners() {
    return db().banners;
  }
  async upsertBanner(banner: Banner) {
    const list = db().banners;
    const i = list.findIndex((b) => b.id === banner.id);
    if (i >= 0) list[i] = banner;
    else list.push(banner);
    return banner;
  }
  async listCoupons() {
    return db().coupons;
  }
  async getCouponByCode(code: string) {
    return db().coupons.find((c) => c.code.toLowerCase() === code.toLowerCase());
  }
  async upsertCoupon(coupon: Coupon) {
    const list = db().coupons;
    const i = list.findIndex((c) => c.id === coupon.id);
    if (i >= 0) list[i] = coupon;
    else list.push(coupon);
    return coupon;
  }
  async incrementCouponUsage(id: string) {
    const coupon = db().coupons.find((c) => c.id === id);
    if (coupon) coupon.usedCount += 1;
  }
  async getUser(id: string) {
    return db().users.find((u) => u.id === id);
  }
  async getUserByEmail(email: string) {
    return db().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }
  async listUsers() {
    return db().users;
  }
  async upsertUser(user: UserProfile) {
    const list = db().users;
    const i = list.findIndex((u) => u.id === user.id);
    if (i >= 0) list[i] = user;
    else list.push(user);
    return user;
  }
  async listAddresses(userId: string) {
    return db().addresses.filter((a) => a.userId === userId);
  }
  async upsertAddress(address: Address) {
    const list = db().addresses;
    if (address.isDefault) {
      list.forEach((a) => {
        if (a.userId === address.userId) a.isDefault = false;
      });
    }
    const i = list.findIndex((a) => a.id === address.id);
    if (i >= 0) list[i] = address;
    else list.push(address);
    return address;
  }
  async deleteAddress(id: string) {
    db().addresses = db().addresses.filter((a) => a.id !== id);
  }
  async getCart(userId: string) {
    const existing = db().carts.find((c) => c.userId === userId);
    if (existing) return existing;
    const cart: Cart = { id: `cart_${userId}`, userId, items: [], updatedAt: new Date().toISOString() };
    db().carts.push(cart);
    return cart;
  }
  async saveCart(cart: Cart) {
    const list = db().carts;
    const i = list.findIndex((c) => c.userId === cart.userId);
    cart.updatedAt = new Date().toISOString();
    if (i >= 0) list[i] = cart;
    else list.push(cart);
    return cart;
  }
  async getWishlist(userId: string) {
    const existing = db().wishlists.find((w) => w.userId === userId);
    if (existing) return existing;
    const wishlist: Wishlist = {
      id: `wish_${userId}`,
      userId,
      productIds: [],
      updatedAt: new Date().toISOString(),
    };
    db().wishlists.push(wishlist);
    return wishlist;
  }
  async saveWishlist(wishlist: Wishlist) {
    const list = db().wishlists;
    const i = list.findIndex((w) => w.userId === wishlist.userId);
    wishlist.updatedAt = new Date().toISOString();
    if (i >= 0) list[i] = wishlist;
    else list.push(wishlist);
    return wishlist;
  }
  async listOrders(filter?: { userId?: string }) {
    const all = db().orders;
    return filter?.userId ? all.filter((o) => o.userId === filter.userId) : all;
  }
  async getOrder(id: string) {
    return db().orders.find((o) => o.id === id || o.orderNumber === id);
  }
  async getOrderByRazorpayOrderId(razorpayOrderId: string) {
    const payment = db().payments.find((p) => p.razorpayOrderId === razorpayOrderId);
    if (!payment) return undefined;
    return this.getOrder(payment.orderId);
  }
  async upsertOrder(order: Order) {
    const list = db().orders;
    const i = list.findIndex((o) => o.id === order.id);
    if (i >= 0) list[i] = order;
    else list.unshift(order);
    return order;
  }
  async listPayments() {
    return db().payments;
  }
  async upsertPayment(payment: PaymentRecord) {
    const list = db().payments;
    const i = list.findIndex((p) => p.id === payment.id);
    if (i >= 0) list[i] = payment;
    else list.push(payment);
    return payment;
  }
  async getPaymentByRazorpayPaymentId(id: string) {
    return db().payments.find((p) => p.razorpayPaymentId === id);
  }
  async listShipments() {
    return db().shipments;
  }
  async upsertShipment(shipment: Shipment) {
    const list = db().shipments;
    const i = list.findIndex((s) => s.id === shipment.id);
    if (i >= 0) list[i] = shipment;
    else list.push(shipment);
    return shipment;
  }
  async listReviews(productId?: string) {
    const all = db().reviews;
    return productId ? all.filter((r) => r.productId === productId) : all;
  }
  async upsertReview(review: Review) {
    const list = db().reviews;
    const i = list.findIndex((r) => r.id === review.id);
    if (i >= 0) list[i] = review;
    else list.unshift(review);
    return review;
  }
}
