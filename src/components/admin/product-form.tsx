"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { volumetricWeightKg, chargeableWeightKg } from "@/lib/shipping/weight";
import type { Product } from "@/types";

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: product?.name || "",
    sku: product?.sku || "",
    category: product?.category || "Gods & Goddesses",
    categoryId: product?.categoryId || "cat_gods",
    subCategory: product?.subCategory || "General",
    deity: product?.deity || "",
    saint: product?.saint || "",
    description: product?.description || "",
    shortDescription: product?.shortDescription || "",
    mrp: product?.mrp || 0,
    price: product?.price || 0,
    stock: product?.stock || 0,
    images: product?.images.join("\n") || "",
    videoUrl: product?.videoUrl || "",
    lengthCm: product?.dimensions.lengthCm || 10,
    breadthCm: product?.dimensions.breadthCm || 10,
    heightCm: product?.dimensions.heightCm || 10,
    weightGrams: product?.dimensions.weightGrams || 500,
    material: product?.material || "Brass",
    colorFinish: product?.colorFinish || "Antique gold",
    size: product?.size || "Medium",
    tags: product?.tags.join(", ") || "",
    featured: product?.featured || false,
    bestSeller: product?.bestSeller || false,
    newArrival: product?.newArrival ?? true,
    hsnCode: product?.hsnCode || "830621",
    gstRate: product?.gstRate || 12,
    seoTitle: product?.seoTitle || "",
    seoDescription: product?.seoDescription || "",
    seoKeywords: product?.seoKeywords.join(", ") || "",
  });
  const dims = useMemo(
    () => ({
      lengthCm: Number(form.lengthCm),
      breadthCm: Number(form.breadthCm),
      heightCm: Number(form.heightCm),
      weightGrams: Number(form.weightGrams),
    }),
    [form.lengthCm, form.breadthCm, form.heightCm, form.weightGrams],
  );
  const vol = volumetricWeightKg(dims);
  const charge = chargeableWeightKg(dims);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      id: product?.id,
      name: form.name,
      sku: form.sku,
      category: form.category,
      categoryId: form.categoryId,
      subCategory: form.subCategory,
      deity: form.deity,
      saint: form.saint || undefined,
      description: form.description,
      shortDescription: form.shortDescription,
      mrp: Number(form.mrp),
      price: Number(form.price),
      discountPrice: Number(form.price),
      stock: Number(form.stock),
      images: form.images.split("\n").map((s) => s.trim()).filter(Boolean),
      videoUrl: form.videoUrl || undefined,
      dimensions: dims,
      material: form.material,
      colorFinish: form.colorFinish,
      size: form.size,
      tags: form.tags.split(",").map((s) => s.trim()).filter(Boolean),
      featured: form.featured,
      bestSeller: form.bestSeller,
      newArrival: form.newArrival,
      hsnCode: form.hsnCode,
      gstRate: Number(form.gstRate),
      seoTitle: form.seoTitle || form.name,
      seoDescription: form.seoDescription || form.shortDescription,
      seoKeywords: form.seoKeywords.split(",").map((s) => s.trim()).filter(Boolean),
    };
    const res = await fetch("/api/admin/products", {
      method: product ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) return toast.error(data.error || "Could not save");
    toast.success("Product saved");
    router.push("/admin/products");
    router.refresh();
  };

  const remove = async () => {
    if (!product) return;
    await fetch(`/api/admin/products?id=${product.id}`, { method: "DELETE" });
    router.push("/admin/products");
  };

  return (
    <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
      <Input placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <Input placeholder="SKU" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
      <Input placeholder="Deity" required value={form.deity} onChange={(e) => setForm({ ...form, deity: e.target.value })} />
      <Input placeholder="Saint (optional)" value={form.saint} onChange={(e) => setForm({ ...form, saint: e.target.value })} />
      <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
      <Input placeholder="Sub-category" value={form.subCategory} onChange={(e) => setForm({ ...form, subCategory: e.target.value })} />
      <Textarea className="md:col-span-2" placeholder="Short description" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
      <Textarea className="md:col-span-2" placeholder="Full description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <Input type="number" placeholder="MRP" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: Number(e.target.value) })} />
      <Input type="number" placeholder="Selling price" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
      <Input type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
      <Input placeholder="Material" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} />
      <div className="md:col-span-2 grid grid-cols-2 gap-3 rounded-2xl bg-cream-deep p-4 sm:grid-cols-4">
        <label className="text-sm">Length (cm)<Input type="number" step="0.1" value={form.lengthCm} onChange={(e) => setForm({ ...form, lengthCm: Number(e.target.value) })} /></label>
        <label className="text-sm">Breadth (cm)<Input type="number" step="0.1" value={form.breadthCm} onChange={(e) => setForm({ ...form, breadthCm: Number(e.target.value) })} /></label>
        <label className="text-sm">Height (cm)<Input type="number" step="0.1" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })} /></label>
        <label className="text-sm">Weight (g)<Input type="number" value={form.weightGrams} onChange={(e) => setForm({ ...form, weightGrams: Number(e.target.value) })} /></label>
        <p className="col-span-2 text-sm">Volumetric weight: <strong>{vol} kg</strong> · Chargeable: <strong>{charge} kg</strong></p>
      </div>
      <Input placeholder="Color / finish" value={form.colorFinish} onChange={(e) => setForm({ ...form, colorFinish: e.target.value })} />
      <Input placeholder="Size" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} />
      <Textarea className="md:col-span-2" placeholder="Image URLs, one per line" value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} />
      <Input className="md:col-span-2" placeholder="Video URL (optional)" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
      <Input placeholder="Tags comma separated" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
      <Input placeholder="HSN" value={form.hsnCode} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} />
      <Input type="number" placeholder="GST %" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })} />
      <Input placeholder="SEO title" value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} />
      <Textarea placeholder="SEO description" value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.bestSeller} onChange={(e) => setForm({ ...form, bestSeller: e.target.checked })} /> Best seller</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.newArrival} onChange={(e) => setForm({ ...form, newArrival: e.target.checked })} /> New arrival</label>
      <div className="md:col-span-2 flex gap-3">
        <Button disabled={saving}>{saving ? "Saving…" : "Save product"}</Button>
        {product && (
          <Button type="button" variant="outline" onClick={remove}>
            Delete
          </Button>
        )}
      </div>
    </form>
  );
}
