import { NextRequest } from "next/server";
import {
  loginWithPassword,
  registerWithPassword,
  sessionFromFirebaseToken,
} from "@/lib/auth/credentials";
import { clearSessionCookie, getSessionUser, setSessionCookie } from "@/lib/auth/session";
import { errorResponse, json } from "@/lib/http";
import { withRateLimit } from "@/lib/api-guard";
import { z } from "zod";

export async function GET() {
  const user = await getSessionUser();
  return json({ user });
}

export async function DELETE() {
  await clearSessionCookie();
  return json({ ok: true });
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
      await setSessionCookie(user);
      return json({ user });
    }
    if (body.action === "register") {
      const input = registerSchema.parse(body);
      const user = await registerWithPassword(input);
      await setSessionCookie(user);
      return json({ user });
    }
    const input = loginSchema.parse(body);
    const user = await loginWithPassword(input.email, input.password);
    await setSessionCookie(user);
    return json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}
