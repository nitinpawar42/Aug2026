import { getAdminDb } from "@/lib/firebase/admin";
import { MemoryStore } from "@/lib/db/memory";
import type { DataStore } from "@/lib/db/types";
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

function requireDb() {
  const db = getAdminDb();
  if (!db) throw new Error("Firestore Admin is not configured");
  return db;
}

/**
 * Firestore-backed store. Falls back to memory for any collection miss during
 * first boot so the storefront still works before seed scripts run.
 */
export class FirestoreStore extends MemoryStore implements DataStore {
  private async read<T>(collection: string, id: string): Promise<T | undefined> {
    const snap = await requireDb().collection(collection).doc(id).get();
    return snap.exists ? ({ id: snap.id, ...snap.data() } as T) : undefined;
  }

  private async write(collection: string, id: string, data: object) {
    await requireDb().collection(collection).doc(id).set(data, { merge: true });
  }

  private async listCol<T>(collection: string): Promise<T[]> {
    const snap = await requireDb().collection(collection).get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
  }

  async getSettings() {
    const row = await this.read<SiteSettings>("settings", "default");
    return row ?? super.getSettings();
  }

  async updateSettings(patch: Partial<SiteSettings>) {
    const current = await this.getSettings();
    const next = { ...current, ...patch };
    await this.write("settings", "default", next);
    return next;
  }

  async listProducts() {
    const rows = await this.listCol<Product>("products");
    return rows.length ? rows : super.listProducts();
  }

  async getProduct(id: string) {
    return (await this.read<Product>("products", id)) ?? super.getProduct(id);
  }

  async getProductBySlug(slug: string) {
    const snap = await requireDb().collection("products").where("slug", "==", slug).limit(1).get();
    if (!snap.empty) {
      const d = snap.docs[0]!;
      return { id: d.id, ...d.data() } as Product;
    }
    return super.getProductBySlug(slug);
  }

  async upsertProduct(product: Product) {
    await this.write("products", product.id, product);
    return product;
  }

  async deleteProduct(id: string) {
    await requireDb().collection("products").doc(id).delete();
  }

  async listCategories() {
    const rows = await this.listCol<Category>("categories");
    return rows.length ? rows : super.listCategories();
  }

  async upsertCategory(category: Category) {
    await this.write("categories", category.id, category);
    return category;
  }

  async deleteCategory(id: string) {
    await requireDb().collection("categories").doc(id).delete();
  }

  async listBanners() {
    const rows = await this.listCol<Banner>("banners");
    return rows.length ? rows : super.listBanners();
  }

  async upsertBanner(banner: Banner) {
    await this.write("banners", banner.id, banner);
    return banner;
  }

  async listCoupons() {
    const rows = await this.listCol<Coupon>("coupons");
    return rows.length ? rows : super.listCoupons();
  }

  async getCouponByCode(code: string) {
    const snap = await requireDb()
      .collection("coupons")
      .where("code", "==", code.toUpperCase())
      .limit(1)
      .get();
    if (!snap.empty) {
      const d = snap.docs[0]!;
      return { id: d.id, ...d.data() } as Coupon;
    }
    return super.getCouponByCode(code);
  }

  async upsertCoupon(coupon: Coupon) {
    await this.write("coupons", coupon.id, coupon);
    return coupon;
  }

  async incrementCouponUsage(id: string) {
    const ref = requireDb().collection("coupons").doc(id);
    await requireDb().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const used = (snap.data()?.usedCount as number) || 0;
      tx.set(ref, { usedCount: used + 1 }, { merge: true });
    });
  }

  async getUser(id: string) {
    return (await this.read<UserProfile>("users", id)) ?? super.getUser(id);
  }

  async getUserByEmail(email: string) {
    try {
      const snap = await requireDb().collection("users").where("email", "==", email.toLowerCase()).limit(1).get();
      if (!snap.empty) {
        const d = snap.docs[0]!;
        return { id: d.id, ...d.data() } as UserProfile;
      }
    } catch {
      /* fall through to in-memory demo users */
    }
    return super.getUserByEmail(email);
  }

  async listUsers() {
    const rows = await this.listCol<UserProfile>("users");
    return rows.length ? rows : super.listUsers();
  }

  async upsertUser(user: UserProfile) {
    await this.write("users", user.id, user);
    return user;
  }

  async listAddresses(userId: string) {
    const snap = await requireDb().collection("addresses").where("userId", "==", userId).get();
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Address);
    return rows.length ? rows : super.listAddresses(userId);
  }

  async upsertAddress(address: Address) {
    await this.write("addresses", address.id, address);
    return address;
  }

  async deleteAddress(id: string) {
    await requireDb().collection("addresses").doc(id).delete();
  }

  async getCart(userId: string) {
    const row = await this.read<Cart>("carts", userId);
    return row ?? super.getCart(userId);
  }

  async saveCart(cart: Cart) {
    await this.write("carts", cart.userId, cart);
    return cart;
  }

  async getWishlist(userId: string) {
    const row = await this.read<Wishlist>("wishlists", userId);
    return row ?? super.getWishlist(userId);
  }

  async saveWishlist(wishlist: Wishlist) {
    await this.write("wishlists", wishlist.userId, wishlist);
    return wishlist;
  }

  async listOrders(filter?: { userId?: string }) {
    const col = requireDb().collection("orders");
    const snap = filter?.userId ? await col.where("userId", "==", filter.userId).get() : await col.get();
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
    return rows.length ? rows : super.listOrders(filter);
  }

  async getOrder(id: string) {
    const byId = await this.read<Order>("orders", id);
    if (byId) return byId;
    const snap = await requireDb().collection("orders").where("orderNumber", "==", id).limit(1).get();
    if (!snap.empty) {
      const d = snap.docs[0]!;
      return { id: d.id, ...d.data() } as Order;
    }
    return super.getOrder(id);
  }

  async upsertOrder(order: Order) {
    await this.write("orders", order.id, order);
    return order;
  }

  async listPayments() {
    const rows = await this.listCol<PaymentRecord>("payments");
    return rows.length ? rows : super.listPayments();
  }

  async upsertPayment(payment: PaymentRecord) {
    await this.write("payments", payment.id, payment);
    return payment;
  }

  async getPaymentByRazorpayPaymentId(id: string) {
    const snap = await requireDb().collection("payments").where("razorpayPaymentId", "==", id).limit(1).get();
    if (!snap.empty) {
      const d = snap.docs[0]!;
      return { id: d.id, ...d.data() } as PaymentRecord;
    }
    return super.getPaymentByRazorpayPaymentId(id);
  }

  async listShipments() {
    const rows = await this.listCol<Shipment>("shipments");
    return rows.length ? rows : super.listShipments();
  }

  async upsertShipment(shipment: Shipment) {
    await this.write("shipments", shipment.id, shipment);
    return shipment;
  }

  async listReviews(productId?: string) {
    const col = requireDb().collection("reviews");
    const snap = productId ? await col.where("productId", "==", productId).get() : await col.get();
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Review);
    return rows.length ? rows : super.listReviews(productId);
  }

  async upsertReview(review: Review) {
    await this.write("reviews", review.id, review);
    return review;
  }
}
