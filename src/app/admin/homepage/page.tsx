"use client";

import { FormEvent, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Banner } from "@/types";
import { toast } from "sonner";

export default function HomepageAdmin() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    ctaLabel: "Shop",
    ctaHref: "/products",
    image: "",
    placement: "hero" as Banner["placement"],
  });
  const load = () => fetch("/api/admin/banners").then((r) => r.json()).then((d) => setBanners(d.banners || []));
  useEffect(() => {
    load();
  }, []);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, active: true, sortOrder: banners.length + 1 }),
    });
    if (!res.ok) toast.error("Could not save banner");
    else {
      toast.success("Banner saved");
      load();
    }
  };
  return (
    <div>
      <h1 className="font-serif text-4xl text-maroon">Homepage</h1>
      <p className="text-sm text-ink-soft">Hero, festival and promo banners. Featured flags live on each product.</p>
      <ul className="mt-4 space-y-2 text-sm">
        {banners.map((b) => (
          <li key={b.id} className="rounded-xl bg-paper p-3">
            {b.placement}: {b.title}
          </li>
        ))}
      </ul>
      <form className="mt-6 max-w-lg space-y-3" onSubmit={save}>
        <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <Input placeholder="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
        <Input placeholder="Image URL" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} required />
        <Input placeholder="CTA label" value={form.ctaLabel} onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })} />
        <Input placeholder="CTA href" value={form.ctaHref} onChange={(e) => setForm({ ...form, ctaHref: e.target.value })} />
        <Button>Add banner</Button>
      </form>
    </div>
  );
}
