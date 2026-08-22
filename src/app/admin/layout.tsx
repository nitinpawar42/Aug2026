import Link from "next/link";
import { getSessionUser, isAdminRole } from "@/lib/auth/session";
import { redirect } from "next/navigation";

const links = [
  ["Overview", "/admin"],
  ["Products", "/admin/products"],
  ["Orders", "/admin/orders"],
  ["Customers", "/admin/customers"],
  ["Categories", "/admin/categories"],
  ["Homepage", "/admin/homepage"],
  ["Coupons", "/admin/coupons"],
  ["Settings", "/admin/settings"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user || !isAdminRole(user.role)) redirect("/login?next=/admin");
  return (
    <div className="min-h-screen bg-[#f3eee6]">
      <div className="flex">
        <aside className="hidden min-h-screen w-56 shrink-0 bg-maroon-deep p-5 text-cream md:block">
          <Link href="/admin" className="font-serif text-2xl">
            DivyaKala
          </Link>
          <p className="text-[10px] uppercase tracking-[0.2em] text-gold">Admin</p>
          <nav className="mt-8 grid gap-1 text-sm">
            {links.map(([l, h]) => (
              <Link key={h} href={h} className="rounded-lg px-3 py-2 hover:bg-maroon">
                {l}
              </Link>
            ))}
            <Link href="/" className="mt-6 px-3 text-gold">
              View store
            </Link>
          </nav>
        </aside>
        <div className="min-w-0 flex-1 p-4 md:p-8">{children}</div>
      </div>
    </div>
  );
}
