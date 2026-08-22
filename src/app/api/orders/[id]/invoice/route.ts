import { getSessionUser, isAdminRole } from "@/lib/auth/session";
import { getStore } from "@/lib/db/store";
import { json } from "@/lib/http";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { id } = await context.params;
  const order = await getStore().getOrder(id);
  if (!order) return json({ error: "Not found" }, 404);
  if (order.userId !== user.id && !isAdminRole(user.role)) {
    return json({ error: "Forbidden" }, 403);
  }
  const settings = await getStore().getSettings();
  return json({ order, settings });
}
