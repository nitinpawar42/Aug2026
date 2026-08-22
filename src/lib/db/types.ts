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

export interface DataStore {
  getSettings(): Promise<SiteSettings>;
  updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings>;
  listProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductBySlug(slug: string): Promise<Product | undefined>;
  upsertProduct(product: Product): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  listCategories(): Promise<Category[]>;
  upsertCategory(category: Category): Promise<Category>;
  deleteCategory(id: string): Promise<void>;
  listBanners(): Promise<Banner[]>;
  upsertBanner(banner: Banner): Promise<Banner>;
  listCoupons(): Promise<Coupon[]>;
  getCouponByCode(code: string): Promise<Coupon | undefined>;
  upsertCoupon(coupon: Coupon): Promise<Coupon>;
  incrementCouponUsage(id: string): Promise<void>;
  getUser(id: string): Promise<UserProfile | undefined>;
  getUserByEmail(email: string): Promise<UserProfile | undefined>;
  listUsers(): Promise<UserProfile[]>;
  upsertUser(user: UserProfile): Promise<UserProfile>;
  listAddresses(userId: string): Promise<Address[]>;
  upsertAddress(address: Address): Promise<Address>;
  deleteAddress(id: string): Promise<void>;
  getCart(userId: string): Promise<Cart>;
  saveCart(cart: Cart): Promise<Cart>;
  getWishlist(userId: string): Promise<Wishlist>;
  saveWishlist(wishlist: Wishlist): Promise<Wishlist>;
  listOrders(filter?: { userId?: string }): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  getOrderByRazorpayOrderId(razorpayOrderId: string): Promise<Order | undefined>;
  upsertOrder(order: Order): Promise<Order>;
  listPayments(): Promise<PaymentRecord[]>;
  upsertPayment(payment: PaymentRecord): Promise<PaymentRecord>;
  getPaymentByRazorpayPaymentId(id: string): Promise<PaymentRecord | undefined>;
  listShipments(): Promise<Shipment[]>;
  upsertShipment(shipment: Shipment): Promise<Shipment>;
  listReviews(productId?: string): Promise<Review[]>;
  upsertReview(review: Review): Promise<Review>;
}
