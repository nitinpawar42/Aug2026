import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getStore } from "@/lib/db/store";
import { relatedProducts, frequentlyBought } from "@/lib/catalog";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductBuyBox } from "@/components/product/product-buy-box";
import { ProductCard } from "@/components/product/product-card";
import { siteUrl, effectivePrice } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStore().getProductBySlug(slug);
  if (!product) return { title: "Product" };
  return {
    title: product.seoTitle,
    description: product.seoDescription,
    keywords: product.seoKeywords,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.seoTitle,
      description: product.seoDescription,
      images: product.images.slice(0, 1),
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = getStore();
  const product = await store.getProductBySlug(slug);
  if (!product) notFound();
  const all = await store.listProducts();
  const related = relatedProducts(all, product);
  const together = frequentlyBought(all, product);
  const reviews = (await store.listReviews(product.id)).filter((r) => r.approved);
  const price = effectivePrice(product);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    image: product.images,
    description: product.seoDescription,
    brand: { "@type": "Brand", name: "DivyaKala" },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteUrl()}/products/${product.slug}`,
    },
    aggregateRating: product.reviewCount
      ? { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount }
      : undefined,
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${siteUrl()}/products` },
      { "@type": "ListItem", position: 3, name: product.name, item: `${siteUrl()}/products/${product.slug}` },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <p className="text-sm text-ink-soft">
        <Link href="/">Home</Link> / <Link href="/products">Shop</Link> / {product.name}
      </p>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <ProductGallery product={product} />
        <ProductBuyBox product={product} />
      </div>
      <article className="prose prose-stone mt-12 max-w-3xl">
        <h2 className="font-serif text-3xl text-maroon">About this murti</h2>
        <p className="mt-3 text-ink-soft leading-7">{product.description}</p>
      </article>
      {together.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-3xl text-maroon">Frequently bought together</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {together.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
      <section className="mt-12">
        <h2 className="font-serif text-3xl text-maroon">Reviews</h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-ink-soft">No reviews yet. Be the first after your order arrives.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <blockquote key={r.id} className="rounded-3xl border border-maroon/10 bg-paper p-5">
                <p className="text-gold">{"★".repeat(r.rating)}</p>
                <p className="font-serif text-xl text-maroon">{r.title}</p>
                <p className="mt-2 text-sm text-ink-soft">{r.comment}</p>
              </blockquote>
            ))}
          </div>
        )}
      </section>
      <section className="mt-12">
        <h2 className="font-serif text-3xl text-maroon">Related sculptures</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
