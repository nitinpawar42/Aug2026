import { NextRequest } from "next/server";
import { getStore } from "@/lib/db/store";
import { userGuard } from "@/lib/api-guard";
import { errorResponse, json } from "@/lib/http";
import { generateId, isIndianPincode, isIndianPhone } from "@/lib/utils";
import { z } from "zod";

export async function GET() {
  try {
    const user = await userGuard();
    return json({ addresses: await getStore().listAddresses(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await userGuard();
    const body = z
      .object({
        id: z.string().optional(),
        fullName: z.string().min(2),
        phone: z.string(),
        email: z.string().email().optional(),
        line1: z.string().min(4),
        line2: z.string().optional(),
        city: z.string().min(2),
        state: z.string().min(2),
        country: z.string().default("India"),
        pincode: z.string(),
        isDefault: z.boolean().optional(),
        label: z.string().optional(),
      })
      .parse(await request.json());
    if (!isIndianPhone(body.phone)) return json({ error: "Enter a valid 10-digit Indian mobile number" }, 400);
    if (!isIndianPincode(body.pincode)) return json({ error: "Enter a valid PIN code" }, 400);
    const address = await getStore().upsertAddress({
      id: body.id || generateId("addr"),
      userId: user.id,
      fullName: body.fullName,
      phone: body.phone,
      email: body.email,
      line1: body.line1,
      line2: body.line2,
      city: body.city,
      state: body.state,
      country: body.country || "India",
      pincode: body.pincode,
      isDefault: body.isDefault ?? false,
      label: body.label,
    });
    return json({ address });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await userGuard();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return json({ error: "id required" }, 400);
    await getStore().deleteAddress(id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
