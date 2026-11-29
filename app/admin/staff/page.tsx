import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { createStaffAction } from "@/app/admin/actions";
import { formatDate } from "@/lib/money";

export const instant = false;

export default async function AdminStaffPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireRole(["SUPER_ADMIN", "ADMIN"]);
  const sp = await searchParams;
  const db = getDb();
  const staff = db.prepare("SELECT * FROM users WHERE role IN ('STAFF','TRAVEL_AGENT','ADMIN','SUPER_ADMIN') ORDER BY createdAt DESC").all() as {
    id: string; name: string; email: string; role: string; status: string; createdAt: number;
  }[];

  const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink";
  const label = "mb-1 block text-xs font-semibold text-ink";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Staff &amp; agents</h1>
        <p className="mt-1 text-muted">Create privileged accounts and assign roles.</p>
      </div>

      {sp.ok && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Account created.</div>}
      {sp.error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{sp.error === "exists" ? "Email already registered." : "Provide name, email and a password of 6+ characters."}</div>}

      <details className="rounded-2xl border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold text-brand">+ Create staff / agent account</summary>
        <form action={createStaffAction} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className={label}>Name</label><input name="name" required className={field} /></div>
          <div><label className={label}>Email</label><input name="email" type="email" required className={field} /></div>
          <div><label className={label}>Password</label><input name="password" type="password" required className={field} /></div>
          <div><label className={label}>Role</label>
            <select name="role" className={field}>
              <option value="STAFF">Staff</option>
              <option value="TRAVEL_AGENT">Travel Agent</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div className="sm:col-span-2"><button className="btn-primary rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white">Create account</button></div>
        </form>
      </details>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-cream text-xs uppercase tracking-wide text-muted">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium text-ink">{s.name}</td>
                <td className="px-4 py-3 text-muted">{s.email}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{s.role}</span></td>
                <td className="px-4 py-3 text-muted">{s.status}</td>
                <td className="px-4 py-3 text-muted">{formatDate(s.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}