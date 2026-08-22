import { getStore } from "@/lib/db/store";
import { formatINR } from "@/lib/utils";

export default async function CustomersPage() {
  const [users, orders] = await Promise.all([getStore().listUsers(), getStore().listOrders()]);
  const customers = users.filter((u) => u.role === "customer");
  return (
    <div>
      <h1 className="font-serif text-4xl text-maroon">Customers</h1>
      <div className="mt-6 overflow-x-auto rounded-2xl bg-paper">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase tracking-widest text-gold-deep">
              <th className="p-3">Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Orders</th>
              <th>Spent</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const theirs = orders.filter((o) => o.userId === c.id);
              const spent = theirs.reduce((s, o) => s + o.total, 0);
              return (
                <tr key={c.id} className="border-b border-maroon/5">
                  <td className="p-3">{c.displayName}</td>
                  <td>{c.email}</td>
                  <td>{c.status}</td>
                  <td>{theirs.length}</td>
                  <td>{formatINR(spent)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
