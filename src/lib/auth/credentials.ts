import { getAdminAuth } from "@/lib/firebase/admin";
import { getStore } from "@/lib/db/store";
import { seedUsers } from "@/lib/data/seed";
import { generateId } from "@/lib/utils";
import type { SessionUser, UserRole } from "@/types";

const DEMO_PASSWORDS: Record<string, string> = {
  "admin@divyakala.in": "Admin@123",
  "superadmin@divyakala.in": "SuperAdmin@123",
  "customer@divyakala.in": "Customer@123",
};

export async function loginWithPassword(email: string, password: string): Promise<SessionUser> {
  const normalized = email.trim().toLowerCase();
  const expected = DEMO_PASSWORDS[normalized];
  if (!expected || expected !== password) {
    throw new Error("Invalid email or password. Try admin@divyakala.in / Admin@123");
  }
  let user;
  try {
    user = await getStore().getUserByEmail(normalized);
  } catch {
    user = undefined;
  }
  if (!user) {
    user = seedUsers.find((u) => u.email === normalized);
  }
  if (!user || user.status !== "active") {
    throw new Error("Invalid email or password. Try admin@divyakala.in / Admin@123");
  }
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

export async function registerWithPassword(input: {
  email: string;
  password: string;
  displayName: string;
  phone?: string;
}): Promise<SessionUser> {
  if (input.password.length < 8) throw new Error("Password must be at least 8 characters");
  const store = getStore();
  const existing = await store.getUserByEmail(input.email.toLowerCase());
  if (existing) throw new Error("An account with this email already exists");
  const user = await store.upsertUser({
    id: generateId("user"),
    email: input.email.toLowerCase(),
    displayName: input.displayName,
    phone: input.phone,
    role: "customer",
    status: "active",
    createdAt: new Date().toISOString(),
    recentlyViewed: [],
  });
  DEMO_PASSWORDS[user.email] = input.password;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

export async function sessionFromFirebaseToken(idToken: string): Promise<SessionUser> {
  const auth = getAdminAuth();
  if (!auth) throw new Error("Firebase Admin is not configured");
  const decoded = await auth.verifyIdToken(idToken);
  const store = getStore();
  let user = await store.getUser(decoded.uid);
  if (!user && decoded.email) {
    user = await store.getUserByEmail(decoded.email);
  }
  const role: UserRole =
    (decoded.role as UserRole) ||
    user?.role ||
    (decoded.email && process.env.SUPER_ADMIN_EMAIL === decoded.email
      ? "super_admin"
      : "customer");
  const profile = await store.upsertUser({
    id: decoded.uid,
    email: decoded.email || user?.email || "",
    displayName: decoded.name || user?.displayName || "Devotee",
    photoUrl: decoded.picture,
    role,
    status: user?.status || "active",
    createdAt: user?.createdAt || new Date().toISOString(),
    recentlyViewed: user?.recentlyViewed || [],
    phone: user?.phone,
  });
  return {
    id: profile.id,
    email: profile.email,
    displayName: profile.displayName,
    role: profile.role,
  };
}

export { DEMO_PASSWORDS };
