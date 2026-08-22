import { notFound, redirect } from "next/navigation";
import { getSessionUser, isAdminRole } from "@/lib/auth/session";
import { getStore } from "@/lib/db/store";
import { formatINRExact } from "@/lib/utils";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const store = getStore();
  const order = await store.getOrder(id);
  if (!order) notFound();
  if (order.userId !== user.id && !isAdminRole(user.role)) redirect("/account");
  const settings = await store.getSettings();
  return (
    <div className="mx-auto max-w-2xl bg-paper p-10 print:p-0">
      <p className="text-xs uppercase tracking-widest text-gold-deep">Tax invoice</p>
      <h1 className="font-serif text-4xl text-maroon">{settings.storeName}</h1>
      <p className="text-sm text-ink-soft">
        {settings.legalName} · GSTIN {settings.gstin}
      </p>
      <p className="mt-4 text-sm">Invoice {order.invoiceNumber}</p>
      <p className="text-sm">Order {order.orderNumber}</p>
      <p className="mt-4 text-sm">
        Bill to: {order.customerName}, {order.shippingAddress.line1}, {order.shippingAddress.city},{" "}
        {order.shippingAddress.state} {order.shippingAddress.pincode}
      </p>
      <table className="mt-6 w-full text-left text-sm">
        <thead>
          <tr className="border-b">
            <th className="py-2">Item</th>
            <th>HSN</th>
            <th>Qty</th>
            <th>GST%</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.id} className="border-b border-maroon/10">
              <td className="py-2">{i.name}</td>
              <td>{i.hsnCode}</td>
              <td>{i.quantity}</td>
              <td>{i.gstRate}</td>
              <td>{formatINRExact(i.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-right font-semibold">Grand total {formatINRExact(order.total)}</p>
      <p className="mt-6 text-xs text-ink-soft">Prices are GST-inclusive. Tax component shown for disclosure.</p>
    </div>
  );
}
