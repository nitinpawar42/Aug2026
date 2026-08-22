import { getStore } from "@/lib/db/store";
import { HomeView } from "@/components/home/home-view";

export default async function HomePage() {
  const store = getStore();
  const [products, banners, categories, reviews] = await Promise.all([
    store.listProducts(),
    store.listBanners(),
    store.listCategories(),
    store.listReviews(),
  ]);
  const published = products.filter((p) => p.published);
  return (
    <HomeView
      banners={banners}
      featured={published.filter((p) => p.featured)}
      saints={published.filter((p) => p.categoryId === "cat_saints")}
      arrivals={published.filter((p) => p.newArrival)}
      bestsellers={published.filter((p) => p.bestSeller)}
      trending={published.filter((p) => p.trending)}
      categories={categories}
      reviews={reviews.filter((r) => r.approved).slice(0, 3)}
    />
  );
}
