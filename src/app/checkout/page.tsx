"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { INDIAN_STATES } from "@/lib/india";
import { useAuth } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { formatINR } from "@/lib/utils";
import type { Product, ShippingRateQuote } from "@/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items } = useCart();
  const router = useRouter();
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [quotes, setQuotes] = useState<ShippingRateQuote[]>([]);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.displayName || "",
    phone: "",
    email: user?.email || "",
    line1: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
    paymentMethod: "prepaid" as "prepaid" | "cod",
  });

  useEffect(() => {
    fetch("/api/products?pageSize=50")
      .then((r) => r.json())
      .then((d) => setCatalog(d.items || []));
  }, []);

  const lines = useMemo(
    () =>
      items
        .map((i) => ({ ...i, product: i.product || catalog.find((p) => p.id === i.productId) }))
        .filter((l) => l.product) as { productId: string; quantity: number; product: Product }[],
    [items, catalog],
  );
  const subtotal = lines.reduce((s, l) => s + (l.product.discountPrice || l.product.price) * l.quantity, 0);
  const shipping = quotes[0]?.rate ?? 0;
  const total = Math.max(0, subtotal - discount) + shipping;

  const onPin = async (pincode: string) => {
    setForm((f) => ({ ...f, pincode }));
    if (!/^[1-9][0-9]{5}$/.test(pincode) || !lines.length) return;
    const res = await fetch("/api/shipping/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pincode,
        paymentMode: form.paymentMethod,
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      }),
    });
    const data = await res.json();
    setQuotes(data.quotes || []);
    const pin = await fetch(`/api/pincode/${pincode}`).then((r) => r.json());
    if (pin.city) setForm((f) => ({ ...f, city: pin.city, state: pin.state || f.state, pincode }));
  };

  const applyCoupon = async () => {
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: coupon,
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error);
    setDiscount(data.discount || 0);
    toast.success("Coupon applied");
  };

  const pay = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        country: "India",
        couponCode: coupon || undefined,
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoading(false);
      toast.error(data.error || "Checkout failed");
      return;
    }
    if (form.paymentMethod === "cod") {
      router.push(`/checkout/success?order=${data.order.id}`);
      return;
    }
    if (data.payment?.demo) {
      const demo = await fetch("/api/payments/demo-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: data.order.id, razorpayOrderId: data.payment.razorpayOrderId }),
      }).then((r) => r.json());
      const verify = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: data.order.id, ...demo }),
      });
      setLoading(false);
      if (!verify.ok) return toast.error("Payment verification failed");
      router.push(`/checkout/success?order=${data.order.id}`);
      return;
    }
    await loadRazorpay();
    const rzp = new window.Razorpay!({
      key: data.payment.keyId,
      amount: data.payment.amount,
      currency: "INR",
      name: "DivyaKala",
      description: data.order.orderNumber,
      order_id: data.payment.razorpayOrderId,
      prefill: { name: form.fullName, email: form.email, contact: form.phone },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        const verify = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: data.order.id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          }),
        });
        if (!verify.ok) toast.error("We could not verify this payment. Contact support before retrying.");
        else router.push(`/checkout/success?order=${data.order.id}`);
      },
    });
    setLoading(false);
    rzp.open();
  };

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="font-serif text-3xl text-maroon">Nothing to checkout</p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <form className="space-y-3" onSubmit={pay}>
        <h1 className="font-serif text-4xl text-maroon">Checkout</h1>
        <Input required placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <Input required placeholder="Mobile (10 digits)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input required placeholder="Address" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
        <Input required placeholder="PIN code" value={form.pincode} onChange={(e) => onPin(e.target.value)} maxLength={6} />
        <Input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <Select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
          {INDIAN_STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Select
          value={form.paymentMethod}
          onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as "prepaid" | "cod" })}
        >
          <option value="prepaid">Prepaid — UPI / cards / net banking (Razorpay)</option>
          <option value="cod">Cash on delivery</option>
        </Select>
        <div className="flex gap-2">
          <Input placeholder="Coupon" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
          <Button type="button" variant="outline" onClick={applyCoupon}>
            Apply
          </Button>
        </div>
        <Button className="w-full" disabled={loading}>
          {loading ? "Placing order…" : `Pay ${formatINR(total)}`}
        </Button>
      </form>
      <aside className="rounded-[2rem] border border-maroon/10 bg-paper p-6">
        <h2 className="font-serif text-2xl text-maroon">Order summary</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {lines.map((l) => (
            <li key={l.productId} className="flex justify-between">
              <span>
                {l.product.name} × {l.quantity}
              </span>
              <span>{formatINR((l.product.discountPrice || l.product.price) * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="gold-line my-4" />
        <p className="flex justify-between text-sm"><span>Product total</span><span>{formatINR(subtotal)}</span></p>
        <p className="flex justify-between text-sm"><span>Discount</span><span>- {formatINR(discount)}</span></p>
        <p className="flex justify-between text-sm"><span>Shipping</span><span>{quotes.length ? formatINR(shipping) : "Enter PIN"}</span></p>
        <p className="mt-2 text-xs text-ink-soft">GST is included in product prices (configurable HSN & rate).</p>
        <p className="mt-4 flex justify-between font-semibold text-lg">
          <span>Final amount</span>
          <span>{formatINR(total)}</span>
        </p>
      </aside>
    </div>
  );
}

function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Razorpay failed to load"));
    document.body.appendChild(s);
  });
}
