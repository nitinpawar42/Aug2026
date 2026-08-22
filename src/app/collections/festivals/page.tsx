import { getStore } from "@/lib/db/store";
import { ProductCard } from "@/components/product/product-card";

export default async function FestivalsPage() {
  const products = (await getStore().listProducts()).filter((p) => p.festival);
  const groups = Array.from(new Set(products.map((p) => p.festival!)));
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-serif text-5xl text-maroon">Festival collections</h1>
      {groups.map((g) => (
        <section key={g} className="mt-10">
          <h2 className="font-serif text-3xl text-maroon">{g}</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {products.filter((p) => p.festival === g).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
