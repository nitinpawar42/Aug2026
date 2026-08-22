import { NextRequest } from "next/server";
import { getSessionUser, requireAdmin, requireUser } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { json } from "@/lib/http";

export async function withRateLimit(request: NextRequest, key: string, limit = 40) {
  const ip = clientIp(request.headers);
  const result = rateLimit(`${key}:${ip}`, limit);
  if (!result.ok) {
    return json({ error: "Too many requests" }, 429);
  }
  return null;
}

export async function adminGuard() {
  const user = await getSessionUser();
  return requireAdmin(user);
}

export async function userGuard() {
  const user = await getSessionUser();
  return requireUser(user);
}
