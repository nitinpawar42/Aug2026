import { lookupPincode } from "@/lib/india";
import { isIndianPincode } from "@/lib/utils";
import { json } from "@/lib/http";

export async function GET(
  _request: Request,
  context: { params: Promise<{ pin: string }> },
) {
  const { pin } = await context.params;
  if (!isIndianPincode(pin)) return json({ error: "Invalid PIN code" }, 400);
  const hint = lookupPincode(pin);
  return json({
    pincode: pin,
    valid: true,
    city: hint?.city,
    state: hint?.state,
  });
}
