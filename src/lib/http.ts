import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(error: unknown, fallback = "Request failed") {
  if (error instanceof ZodError) {
    return json({ error: "Validation failed", issues: error.flatten() }, 400);
  }
  const message = error instanceof Error ? error.message : fallback;
  const status = (error as { status?: number }).status || (message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 400);
  return json({ error: message }, status);
}

export async function readJson<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}
