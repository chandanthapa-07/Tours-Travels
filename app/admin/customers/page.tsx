import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { toggleCustomerStatusAction } from "@/app/admin/actions";
import { formatDate } from "@/lib/money";

export const instant = false;

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q || "").trim().toLowerCase();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM users WHERE role = 'CUSTOMER' ORDER BY createdAt DESC")
    .all() as { id: string; name: string; email: string; phone: string | null; status: string; createdAt: number }[];
  const filtered = rows.filter((c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || (c.phone || "").includes(q));
  const bookingCount = (id: string) => (db.prepare("SELECT COUNT(*) c FROM bookings WHERE customerId = ?").get(id) as { c: number }).c;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Customers</h1>
        <p className="mt-1 text-muted">View and manage customer accounts.</p>
      </div>

      <form method="get" className="flex gap-3">
        <input name="q" defaultValue={sp.q || ""} placeholder="Search name, email or phone" className="w-full max-w-md rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink" />
        <button className="btn-primary rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-cream text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Bookings</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No customers found.</td></tr>
            ) : filtered.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-ink">{c.name}</td>
                <td className="px-4 py-3 text-muted">{c.email}</td>
                <td className="px-4 py-3 text-muted">{c.phone || "—"}</td>
                <td className="px-4 py-3 text-muted">{bookingCount(c.id)}</td>
                <td className="px-4 py-3 text-muted">{formatDate(c.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{c.status}</span>
                </td>
                <td className="px-4 py-3">
                  <form action={toggleCustomerStatusAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="status" value={c.status === "ACTIVE" ? "DISABLED" : "ACTIVE"} />
                    <button className="text-xs font-semibold text-brand hover:underline">{c.status === "ACTIVE" ? "Deactivate" : "Activate"}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}