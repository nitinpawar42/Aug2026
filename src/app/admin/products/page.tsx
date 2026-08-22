import Link from "next/link";
import { getStore } from "@/lib/db/store";
import { formatINR, effectivePrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default async function AdminProducts() {
  const products = await getStore().listProducts();
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-4xl text-maroon">Products</h1>
        <Link href="/admin/products/new">
          <Button>Add product</Button>
        </Link>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl bg-paper">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-maroon/10 text-xs uppercase tracking-widest text-gold-deep">
              <th className="p-3">SKU</th>
              <th>Name</th>
              <th>Stock</th>
              <th>Price</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-maroon/5">
                <td className="p-3">{p.sku}</td>
                <td>{p.name}</td>
                <td>{p.stock}</td>
                <td>{formatINR(effectivePrice(p))}</td>
                <td>
                  <Link className="text-gold-deep" href={`/admin/products/${p.id}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
