import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="font-serif text-5xl text-maroon">This path is empty</h1>
      <p className="mt-3 text-ink-soft">The page you requested is not in our mandir.</p>
      <Link href="/" className="mt-6 inline-block">
        <Button>Return home</Button>
      </Link>
    </div>
  );
}
