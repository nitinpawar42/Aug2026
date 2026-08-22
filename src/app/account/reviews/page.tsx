"use client";

import { FormEvent, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { Review } from "@/types";

export default function ReviewsAccount() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [form, setForm] = useState({ productId: "prod_ganesha", rating: 5, title: "", comment: "" });
  useEffect(() => {
    fetch("/api/reviews").then((r) => r.json()).then((d) => setReviews(d.reviews || []));
  }, []);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error);
    toast.success("Review published");
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-serif text-4xl text-maroon">Reviews</h1>
      <form className="mt-6 space-y-3" onSubmit={save}>
        <Input placeholder="Product id" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} />
        <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <Textarea placeholder="Your darshan notes" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} required />
        <Button>Submit review</Button>
      </form>
      <ul className="mt-8 space-y-3 text-sm">
        {reviews.map((r) => (
          <li key={r.id} className="rounded-2xl bg-paper p-4">
            <p className="font-medium">{r.title}</p>
            <p className="text-ink-soft">{r.comment}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
