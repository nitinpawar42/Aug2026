import { NextRequest, NextResponse } from "next/server";
import {
  loginWithPassword,
  registerWithPassword,
  sessionFromFirebaseToken,
} from "@/lib/auth/credentials";
import {
  clearSessionCookie,
  encodeSession,
  getSessionUser,
  sessionCookieOptions,
  SESSION_COOKIE,
} from "@/lib/auth/session";
import { errorResponse, json } from "@/lib/http";
import { withRateLimit } from "@/lib/api-guard";
import { z } from "zod";
import type { SessionUser } from "@/types";

function withSession(user: SessionUser) {
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE, encodeSession(user), sessionCookieOptions());
  return res;
}

export async function GET() {
  const user = await getSessionUser();
  return json({ user });
}

export async function DELETE() {
  await clearSessionCookie();
  const res = json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = loginSchema.extend({
  displayName: z.string().min(2),
  phone: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const limited = await withRateLimit(request, "auth", 15);
  if (limited) return limited;
  try {
    const body = await request.json();
    if (body.idToken) {
      const user = await sessionFromFirebaseToken(body.idToken as string);
      return withSession(user);
    }
    if (body.action === "register") {
      const input = registerSchema.parse(body);
      const user = await registerWithPassword(input);
      return withSession(user);
    }
    const input = loginSchema.parse(body);
    const user = await loginWithPassword(input.email, input.password);
    return withSession(user);
  } catch (error) {
    return errorResponse(error);
  }
}
