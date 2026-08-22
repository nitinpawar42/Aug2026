"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types";
import { toast } from "sonner";

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [q, setQ] = useState("");
  const load = () => fetch("/api/admin/orders").then((r) => r.json()).then((d) => setOrders(d.orders || []));
  useEffect(() => {
    load();
  }, []);

  const update = async (id: string, status: OrderStatus) => {
    const res = await fetch("/api/admin/orders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) toast.error("Update failed");
    else load();
  };

  const ship = async (id: string) => {
    const res = await fetch("/api/shipping/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id }),
    });
    const data = await res.json();
    if (!res.ok) toast.error(data.error);
    else {
      toast.success("Shipment created");
      load();
    }
  };

  const refund = async (id: string) => {
    const res = await fetch("/api/payments/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id }),
    });
    if (!res.ok) toast.error("Refund failed");
    else {
      toast.success("Refund initiated");
      load();
    }
  };

  const filtered = orders.filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(q.toLowerCase()) ||
      o.customerName.toLowerCase().includes(q.toLowerCase()) ||
      o.customerPhone.includes(q),
  );

  return (
    <div>
      <h1 className="font-serif text-4xl text-maroon">Orders</h1>
      <Input className="my-4 max-w-sm" placeholder="Search order, name, phone" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="space-y-3">
        {filtered.map((o) => (
          <div key={o.id} className="rounded-2xl bg-paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">{o.orderNumber}</p>
                <p className="text-sm text-ink-soft">
                  {o.customerName} · {o.customerPhone} · {formatINR(o.total)} · {o.paymentStatus}
                </p>
              </div>
              <Select value={o.status} onChange={(e) => update(o.id, e.target.value as OrderStatus)}>
                {["pending_payment","paid","confirmed","processing","packed","shipped","out_for_delivery","delivered","cancelled","refunded"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => ship(o.id)}>Create shipment</Button>
              <Button size="sm" variant="outline" onClick={() => refund(o.id)}>Refund</Button>
              <Link href={`/account/orders/${o.id}/invoice`} className="text-sm text-gold-deep self-center">Invoice</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
