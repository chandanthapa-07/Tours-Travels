import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { formatDateTime } from "@/lib/money";

export const instant = false;

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q || "").trim().toLowerCase();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM auditLogs ORDER BY createdAt DESC LIMIT 200").all() as {
    id: number; actorId: string | null; action: string; entity: string | null; entityId: string | null; meta: string | null; createdAt: number;
  }[];
  const actorName = (id: string | null) => (id ? (db.prepare("SELECT name FROM users WHERE id = ?").get(id) as { name: string } | undefined)?.name || id : "system");
  const filtered = rows.filter((r) => !q || r.action.toLowerCase().includes(q) || (r.entity || "").toLowerCase().includes(q) || actorName(r.actorId).toLowerCase().includes(q));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Audit logs</h1>
        <p className="mt-1 text-muted">Most recent 200 system actions.</p>
      </div>
      <form method="get" className="flex gap-3">
        <input name="q" defaultValue={sp.q || ""} placeholder="Search action, entity or actor" className="w-full max-w-md rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink" />
        <button className="btn-primary rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-cream text-xs uppercase tracking-wide text-muted">
            <tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th><th className="px-4 py-3">Meta</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No audit records.</td></tr> : filtered.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 text-muted">{formatDateTime(r.createdAt)}</td>
                <td className="px-4 py-3 text-ink">{actorName(r.actorId)}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{r.action}</span></td>
                <td className="px-4 py-3 text-muted">{r.entity || "—"}{r.entityId ? ` (${r.entityId.slice(0, 8)})` : ""}</td>
                <td className="px-4 py-3 max-w-xs truncate text-muted">{r.meta || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}