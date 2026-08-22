import { notFound } from "next/navigation";
import { getStore } from "@/lib/db/store";
import { ProductForm } from "@/components/admin/product-form";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getStore().getProduct(id);
  if (!product) notFound();
  return (
    <div>
      <h1 className="mb-6 font-serif text-4xl text-maroon">Edit product</h1>
      <ProductForm product={product} />
    </div>
  );
}
