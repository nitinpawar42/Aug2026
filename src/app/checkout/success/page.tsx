import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="font-deva text-gold-deep">धन्यवाद</p>
      <h1 className="mt-2 font-serif text-4xl text-maroon">Order received</h1>
      <p className="mt-3 text-ink-soft">
        A confirmation is on its way. You can track shipment from your account once the atelier hands it to the courier.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        {order && (
          <Link href={`/account/orders/${order}`}>
            <Button>View order</Button>
          </Link>
        )}
        <Link href="/products">
          <Button variant="outline">Continue browsing</Button>
        </Link>
      </div>
    </div>
  );
}
