import Link from "next/link";
import Image from "next/image";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import type { Banner, Category, Product, Review } from "@/types";

export function HomeView({
  banners,
  featured,
  saints,
  arrivals,
  bestsellers,
  trending,
  categories,
  reviews,
}: {
  banners: Banner[];
  featured: Product[];
  saints: Product[];
  arrivals: Product[];
  bestsellers: Product[];
  trending: Product[];
  categories: Category[];
  reviews: Review[];
}) {
  const hero = banners.filter((b) => b.placement === "hero" && b.active);
  const festival = banners.find((b) => b.placement === "festival" && b.active);
  const primary = hero[0];

  return (
    <div>
      {primary && (
        <section className="relative min-h-[78vh] overflow-hidden">
          <Image src={primary.image} alt="" fill priority className="object-cover" sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-r from-maroon-deep/85 via-maroon/55 to-transparent" />
          <div className="relative mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-end px-4 py-16 sm:px-6">
            <p className="font-deva text-gold">शुभं करोति कल्याणम्</p>
            <h1 className="mt-3 max-w-xl font-serif text-5xl leading-tight text-cream sm:text-7xl">
              {primary.title}
            </h1>
            <p className="mt-4 max-w-lg text-lg text-cream/85">{primary.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={primary.ctaHref}>
                <Button variant="gold" size="lg">{primary.ctaLabel}</Button>
              </Link>
              <Link href="/products">
                <Button variant="outline" size="lg" className="border-cream/40 text-cream hover:bg-cream hover:text-maroon">
                  Browse catalog
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6">
        {[
          ["Measured shipping", "L × B × H and weight inform courier quotes — no guesswork."],
          ["Razorpay checkout", "UPI, cards, net banking and wallets. Signature verified on the server."],
          ["GST-ready invoices", "HSN, tax split and warehouse PIN from Pune, Maharashtra."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-3xl border border-maroon/10 bg-paper p-5">
            <p className="font-serif text-2xl text-maroon">{t}</p>
            <p className="mt-2 text-sm text-ink-soft">{d}</p>
          </div>
        ))}
      </section>

      <Rail title="Featured Gods & Goddesses" href="/products?featured=true" products={featured} />
      <Rail title="Saints Collection" href="/products?category=saints" products={saints} />
      <Rail title="New arrivals" href="/products?newArrival=true" products={arrivals} />

      {festival && (
        <section className="relative mx-auto my-8 max-w-7xl overflow-hidden rounded-[2rem] px-4 sm:px-6">
          <div className="relative min-h-72 overflow-hidden rounded-[2rem]">
            <Image src={festival.image} alt="" fill className="object-cover" />
            <div className="absolute inset-0 bg-maroon-deep/55" />
            <div className="relative p-10 text-cream">
              <p className="text-xs uppercase tracking-[0.25em] text-gold">Festival collections</p>
              <h2 className="mt-2 font-serif text-4xl">{festival.title}</h2>
              <p className="mt-2 max-w-md text-cream/80">{festival.subtitle}</p>
              <Link href={festival.ctaHref} className="mt-6 inline-block">
                <Button variant="gold">{festival.ctaLabel}</Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      <Rail title="Best sellers" href="/products?bestSeller=true" products={bestsellers} />
      <Rail title="Trending" href="/products?sort=popularity" products={trending} />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="font-serif text-4xl text-maroon">Shop by category</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/products?category=${c.slug}`} className="group relative min-h-48 overflow-hidden rounded-3xl">
              {c.image && <Image src={c.image} alt="" fill className="object-cover transition group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-maroon-deep/80 to-transparent" />
              <p className="absolute bottom-4 left-4 font-serif text-2xl text-cream">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="font-serif text-4xl text-maroon">Shop by deity</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          {["Ganesha", "Vitthal", "Lakshmi", "Shiva", "Krishna", "Durga", "Hanuman", "Venkateswara", "Sai Baba", "Buddha"].map(
            (d) => (
              <Link
                key={d}
                href={`/products?deity=${encodeURIComponent(d)}`}
                className="rounded-full border border-maroon/20 px-4 py-2 text-sm hover:bg-maroon hover:text-cream"
              >
                {d}
              </Link>
            ),
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="font-serif text-4xl text-maroon">From our customers</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {reviews.map((r) => (
            <blockquote key={r.id} className="rounded-3xl border border-maroon/10 bg-paper p-6">
              <p className="text-gold">{"★".repeat(r.rating)}</p>
              <p className="mt-2 font-serif text-2xl text-maroon">{r.title}</p>
              <p className="mt-2 text-sm text-ink-soft">{r.comment}</p>
              <p className="mt-4 text-xs uppercase tracking-widest text-gold-deep">{r.userName}</p>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="mx-auto mb-10 grid max-w-7xl gap-4 px-4 sm:grid-cols-3 sm:px-6">
        <div className="rounded-3xl bg-maroon p-6 text-cream">
          <p className="font-serif text-2xl">Nationwide shipping</p>
          <p className="mt-2 text-sm text-cream/75">PIN-code serviceability, volumetric weight and courier rates calculated on the server.</p>
          <Link href="/shipping" className="mt-4 inline-block text-gold">Learn more →</Link>
        </div>
        <div className="rounded-3xl border border-maroon/10 bg-paper p-6">
          <p className="font-serif text-2xl text-maroon">Secure payments</p>
          <p className="mt-2 text-sm text-ink-soft">Razorpay UPI, cards, net banking and wallets. Orders confirm only after signature verification.</p>
        </div>
        <div className="rounded-3xl border border-maroon/10 bg-paper p-6">
          <p className="font-serif text-2xl text-maroon">Talk on WhatsApp</p>
          <p className="mt-2 text-sm text-ink-soft">Need help choosing a murti size? Message our atelier.</p>
          <a href="https://wa.me/919876543210" className="mt-4 inline-block text-saffron">Chat now →</a>
        </div>
      </section>

      <Newsletter />
    </div>
  );
}

function Rail({ title, href, products }: { title: string; href: string; products: Product[] }) {
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex items-end justify-between">
        <h2 className="font-serif text-4xl text-maroon">{title}</h2>
        <Link href={href} className="text-sm text-gold-deep">View all</Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {products.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

function Newsletter() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <div className="rounded-[2rem] bg-cream-deep px-6 py-12 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-gold-deep">Patrika</p>
        <h2 className="mt-2 font-serif text-4xl text-maroon">Festival notes & new murtis</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
          Occasional letters — never spam. Unsubscribe any time.
        </p>
        <form className="mx-auto mt-6 flex max-w-md gap-2">
          <input className="h-12 flex-1 rounded-full border border-maroon/15 bg-paper px-4" placeholder="Email address" type="email" />
          <button className="h-12 rounded-full bg-maroon px-5 text-cream" type="button">Subscribe</button>
        </form>
      </div>
    </section>
  );
}
