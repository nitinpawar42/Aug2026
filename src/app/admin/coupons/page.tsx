"use client";

import { FormEvent, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Coupon } from "@/types";
import { toast } from "sonner";

export default function CouponsAdmin() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [form, setForm] = useState({
    code: "",
    type: "percentage" as Coupon["type"],
    value: 10,
    minOrderValue: 1999,
    maxDiscount: 500,
    usageLimit: 100,
    description: "",
  });
  const load = () => fetch("/api/admin/coupons").then((r) => r.json()).then((d) => setCoupons(d.coupons || []));
  useEffect(() => {
    load();
  }, []);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, expiresAt: new Date(Date.now() + 86400e3 * 90).toISOString() }),
    });
    if (!res.ok) toast.error("Could not save");
    else {
      toast.success("Coupon saved");
      load();
    }
  };
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h1 className="font-serif text-4xl text-maroon">Coupons</h1>
        <ul className="mt-4 space-y-2">
          {coupons.map((c) => (
            <li key={c.id} className="rounded-xl bg-paper p-3 text-sm">
              <strong>{c.code}</strong> · {c.type} {c.value} · used {c.usedCount}/{c.usageLimit}
            </li>
          ))}
        </ul>
      </div>
      <form className="space-y-3" onSubmit={save}>
        <Input placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
        <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Coupon["type"] })}>
          <option value="percentage">Percentage</option>
          <option value="fixed">Fixed ₹</option>
        </Select>
        <Input type="number" placeholder="Value" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
        <Input type="number" placeholder="Min order" value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })} />
        <Button>Create coupon</Button>
      </form>
    </div>
  );
}
