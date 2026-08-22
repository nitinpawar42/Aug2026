"use client";

import { FormEvent, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { Category } from "@/types";
import { toast } from "sonner";

export default function CategoriesAdmin() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const load = () => fetch("/api/admin/categories").then((r) => r.json()).then((d) => setCategories(d.categories || []));
  useEffect(() => {
    load();
  }, []);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, image, seoTitle: name, seoDescription: description }),
    });
    if (!res.ok) toast.error("Could not save");
    else {
      setName("");
      setDescription("");
      load();
    }
  };
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h1 className="font-serif text-4xl text-maroon">Categories</h1>
        <ul className="mt-4 space-y-2">
          {categories.map((c) => (
            <li key={c.id} className="rounded-xl bg-paper p-3">
              {c.name}
              <button
                className="ml-3 text-xs text-maroon"
                onClick={async () => {
                  await fetch(`/api/admin/categories?id=${c.id}`, { method: "DELETE" });
                  load();
                }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
      <form className="space-y-3" onSubmit={save}>
        <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Textarea placeholder="Description / SEO" value={description} onChange={(e) => setDescription(e.target.value)} />
        <Input placeholder="Image URL" value={image} onChange={(e) => setImage(e.target.value)} />
        <Button>Create category</Button>
      </form>
    </div>
  );
}
