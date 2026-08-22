"use client";

import { FormEvent, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { SiteSettings } from "@/types";
import { toast } from "sonner";

export default function SettingsAdmin() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then((d) => setSettings(d.settings));
  }, []);
  if (!settings) return <p>Loading…</p>;
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (!res.ok) toast.error("Save failed");
    else toast.success("Settings saved");
  };
  return (
    <form className="max-w-xl space-y-3" onSubmit={save}>
      <h1 className="font-serif text-4xl text-maroon">Settings</h1>
      <Input value={settings.storeName} onChange={(e) => setSettings({ ...settings, storeName: e.target.value })} />
      <Input value={settings.gstin} onChange={(e) => setSettings({ ...settings, gstin: e.target.value })} placeholder="GSTIN" />
      <Input value={settings.warehousePincode} onChange={(e) => setSettings({ ...settings, warehousePincode: e.target.value })} placeholder="Warehouse PIN" />
      <Input type="number" value={settings.defaultGstRate} onChange={(e) => setSettings({ ...settings, defaultGstRate: Number(e.target.value) })} />
      <Input type="number" value={settings.freeShippingThreshold} onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={settings.codEnabled} onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })} />
        Enable cash on delivery
      </label>
      <Select
        value={settings.shippingProvider}
        onChange={(e) => setSettings({ ...settings, shippingProvider: e.target.value as SiteSettings["shippingProvider"] })}
      >
        <option value="mock">Mock (development)</option>
        <option value="shiprocket">Shiprocket</option>
        <option value="delhivery">Delhivery</option>
      </Select>
      <Input value={settings.whatsappNumber} onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })} />
      <Button>Save settings</Button>
    </form>
  );
}
