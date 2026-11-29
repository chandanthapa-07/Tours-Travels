import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { saveContentAction } from "@/app/admin/actions";

export const instant = false;

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const db = getDb();
  const rows = db.prepare("SELECT * FROM websiteContent ORDER BY key").all() as { key: string; value: string; updatedAt: number }[];

  const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Website content</h1>
        <p className="mt-1 text-muted">Manage editable content values (key/value store).</p>
      </div>

      {sp.ok && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Content saved.</div>}

      <details className="rounded-2xl border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold text-brand">+ Add content entry</summary>
        <form action={saveContentAction} className="mt-4 space-y-3">
          <div><label className="mb-1 block text-xs font-semibold text-ink">Key</label><input name="key" required className={field} placeholder="e.g. hero.title" /></div>
          <div><label className="mb-1 block text-xs font-semibold text-ink">Value</label><textarea name="value" rows={3} className={field} /></div>
          <button className="btn-primary rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white">Save</button>
        </form>
      </details>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No content entries yet.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <form key={r.key} action={saveContentAction} className="rounded-2xl border border-line bg-surface p-5">
              <input type="hidden" name="key" value={r.key} />
              <label className="mb-1 block text-xs font-semibold text-brand">{r.key}</label>
              <textarea name="value" defaultValue={r.value || ""} rows={2} className={field} />
              <button className="btn-outline mt-3 rounded-lg border border-line px-4 py-2 text-xs font-semibold text-brand">Save</button>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}