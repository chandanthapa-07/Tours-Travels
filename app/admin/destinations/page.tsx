import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { saveDestinationAction, deleteDestinationAction, toggleDestinationAction } from "@/app/admin/actions";

export const instant = false;

const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink";
const label = "mb-1 block text-xs font-semibold text-ink";

function DestinationFields({
  d,
}: {
  d?: { id?: string; name?: string; slug?: string; country?: string; region?: string; description?: string; fullDescription?: string; image?: string; category?: string; featured?: number; published?: number };
}) {
  return (
    <>
      {d?.id && <input type="hidden" name="id" value={d.id} />}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div><label className={label}>Name</label><input name="name" defaultValue={d?.name || ""} required className={field} /></div>
        <div><label className={label}>Slug (optional)</label><input name="slug" defaultValue={d?.slug || ""} className={field} /></div>
        <div><label className={label}>Country</label><input name="country" defaultValue={d?.country || "Nepal"} className={field} /></div>
        <div><label className={label}>Region</label><input name="region" defaultValue={d?.region || ""} className={field} /></div>
        <div><label className={label}>Category</label>
          <select name="category" defaultValue={d?.category || "Domestic"} className={field}><option>Domestic</option><option>International</option></select>
        </div>
        <div><label className={label}>Image path</label><input name="image" defaultValue={d?.image || "/images/pokhara.jpg"} className={field} /></div>
      </div>
      <div className="mt-3"><label className={label}>Short description</label><input name="description" defaultValue={d?.description || ""} className={field} /></div>
      <div className="mt-3"><label className={label}>Full description</label><textarea name="fullDescription" defaultValue={d?.fullDescription || ""} rows={2} className={field} /></div>
      <div className="mt-3 flex gap-6 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" value="1" defaultChecked={d?.featured === 1} className="h-4 w-4 accent-[#126b68]" /> Featured</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" value="1" defaultChecked={d?.published !== 0} className="h-4 w-4 accent-[#126b68]" /> Published</label>
      </div>
    </>
  );
}

export default async function AdminDestinationsPage() {
  await requireAdmin();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM destinations ORDER BY createdAt DESC").all() as {
    id: string; name: string; slug: string; country: string; category: string; featured: number; published: number;
  }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Destinations</h1>
        <p className="mt-1 text-muted">Create, edit and publish destinations.</p>
      </div>

      <details className="rounded-2xl border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold text-brand">+ Add destination</summary>
        <form action={saveDestinationAction} className="mt-4">
          <DestinationFields />
          <button className="btn-primary mt-4 rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white">Save destination</button>
        </form>
      </details>

      <div className="space-y-3">
        {rows.map((d) => (
          <div key={d.id} className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink">{d.name} <span className="text-xs font-normal text-muted">({d.country})</span></p>
                <p className="text-xs text-muted">{d.category} · {d.featured ? "Featured" : "Standard"} · {d.published ? "Published" : "Draft"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={toggleDestinationAction}>
                  <input type="hidden" name="id" value={d.id} />
                  <input type="hidden" name="field" value="published" />
                  <input type="hidden" name="value" value={d.published ? 0 : 1} />
                  <button className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-brand">{d.published ? "Unpublish" : "Publish"}</button>
                </form>
                <form action={toggleDestinationAction}>
                  <input type="hidden" name="id" value={d.id} />
                  <input type="hidden" name="field" value="featured" />
                  <input type="hidden" name="value" value={d.featured ? 0 : 1} />
                  <button className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-brand">{d.featured ? "Unfeature" : "Feature"}</button>
                </form>
                <form action={deleteDestinationAction}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600">Delete</button>
                </form>
              </div>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-xs font-semibold text-brand">Edit</summary>
              <form action={saveDestinationAction} className="mt-3">
                <DestinationFields d={d as never} />
                <button className="btn-primary mt-4 rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white">Update</button>
              </form>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}