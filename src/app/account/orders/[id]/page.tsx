import { notFound, redirect } from "next/navigation";
import { getSessionUser, isAdminRole } from "@/lib/auth/session";
import { getStore } from "@/lib/db/store";
import { formatINR } from "@/lib/utils";
import Link from "next/link";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const store = getStore();
  const order = await store.getOrder(id);
  if (!order) notFound();
  if (order.userId !== user.id && !isAdminRole(user.role)) redirect("/account");
  const shipments = (await store.listShipments()).filter((s) => s.orderId === order.id);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-serif text-4xl text-maroon">{order.orderNumber}</h1>
      <p className="text-ink-soft">
        Status: {order.status} · Payment: {order.paymentStatus} ({order.paymentMethod})
      </p>
      <ul className="mt-6 space-y-2">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between text-sm">
            <Link href={`/products/${i.slug}`}>{i.name} × {i.quantity}</Link>
            <span>{formatINR(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 rounded-2xl bg-cream-deep p-4 text-sm">
        <p>Subtotal {formatINR(order.subtotal)}</p>
        <p>Discount {formatINR(order.discount)}</p>
        <p>Shipping {formatINR(order.shippingCharge)}</p>
        <p>Tax (included) {formatINR(order.tax)}</p>
        <p className="mt-2 font-semibold">Total {formatINR(order.total)}</p>
      </div>
      <div className="mt-6 text-sm">
        <p className="font-medium">Ship to</p>
        <p>
          {order.shippingAddress.fullName}, {order.shippingAddress.line1}, {order.shippingAddress.city},{" "}
          {order.shippingAddress.state} {order.shippingAddress.pincode}
        </p>
      </div>
      {shipments.map((s) => (
        <div key={s.id} className="mt-6 rounded-2xl border border-maroon/10 p-4 text-sm">
          <p className="font-medium">Shipment {s.awb || s.shipmentId}</p>
          <p>
            {s.courier} · {s.status}
          </p>
          {s.awb && (
            <Link className="text-gold-deep" href={`/account/orders/${order.id}?awb=${s.awb}`}>
              Track
            </Link>
          )}
        </div>
      ))}
      <Link className="mt-6 inline-block text-sm text-gold-deep" href={`/account/orders/${order.id}/invoice`}>
        GST invoice
      </Link>
    </div>
  );
}
