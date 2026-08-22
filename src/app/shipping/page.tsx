export default function ShippingPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-serif text-5xl text-maroon">Shipping across India</h1>
      <p className="mt-6 leading-7 text-ink-soft">
        Chargeable weight is the greater of actual weight and volumetric weight (L × B × H / 5000). Rates consider your
        PIN code, our warehouse PIN (411001 by default), quantity and prepaid vs COD. Couriers are requested through the
        configured aggregator (Shiprocket when credentials are present).
      </p>
    </article>
  );
}
