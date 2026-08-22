"use client";

import { FormEvent, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { INDIAN_STATES } from "@/lib/india";
import { toast } from "sonner";
import type { Address } from "@/types";

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    line1: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
    label: "Home",
  });

  const load = () => fetch("/api/addresses").then((r) => r.json()).then((d) => setAddresses(d.addresses || []));
  useEffect(() => {
    load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, country: "India", isDefault: addresses.length === 0 }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error);
    toast.success("Address saved");
    load();
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-8 px-4 py-10 md:grid-cols-2">
      <div>
        <h1 className="font-serif text-4xl text-maroon">Addresses</h1>
        <div className="mt-4 space-y-3">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-2xl border border-maroon/10 p-4 text-sm">
              <p className="font-medium">{a.label || "Address"} · {a.fullName}</p>
              <p className="text-ink-soft">
                {a.line1}, {a.city}, {a.state} {a.pincode}
              </p>
            </div>
          ))}
        </div>
      </div>
      <form className="space-y-3" onSubmit={save}>
        <Input placeholder="Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
        <Input placeholder="Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <Input placeholder="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input placeholder="Address" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
        <Input placeholder="PIN" required value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
        <Input placeholder="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <Select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
          {INDIAN_STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Button>Save address</Button>
      </form>
    </div>
  );
}
