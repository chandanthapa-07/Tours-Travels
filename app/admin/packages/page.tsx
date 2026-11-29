import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { savePackageAction, deletePackageAction, togglePackageAction } from "@/app/admin/actions";
import { formatNpr } from "@/lib/money";

export const instant = false;

const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink";
const label = "mb-1 block text-xs font-semibold text-ink";

type Pkg = {
  id?: string; name?: string; slug?: string; destinationId?: string | null; shortDescription?: string;
  description?: string; coverImage?: string; durationDays?: number; durationNights?: number;
  adultPricePaise?: number | null; childPricePaise?: number | null; currency?: string;
  maxParticipants?: number | null; minParticipants?: number | null; accommodation?: string;
  transportation?: string; meals?: string; inclusions?: string; exclusions?: string;
  itinerary?: string; cancellationPolicy?: string; featured?: number; published?: number;
};

function PackageFields({ p, destinations }: { p?: Pkg; destinations: { id: string; name: string }[] }) {
  return (
    <>
      {p?.id && <input type="hidden" name="id" value={p.id} />}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div><label className={label}>Name</label><input name="name" defaultValue={p?.name || ""} required className={field} /></div>
        <div><label className={label}>Slug (optional)</label><input name="slug" defaultValue={p?.slug || ""} className={field} /></div>
        <div><label className={label}>Destination</label>
          <select name="destinationId" defaultValue={p?.destinationId || ""} className={field}>
            <option value="">— None —</option>
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div><label className={label}>Cover image path</label><input name="coverImage" defaultValue={p?.coverImage || "/images/pkg-kathmandu.jpg"} className={field} /></div>
        <div><label className={label}>Duration (days)</label><input name="durationDays" type="number" defaultValue={p?.durationDays ?? 1} className={field} /></div>
        <div><label className={label}>Nights</label><input name="durationNights" type="number" defaultValue={p?.durationNights ?? 0} className={field} /></div>
        <div><label className={label}>Adult price (NPR)</label><input name="adultPrice" type="number" defaultValue={p?.adultPricePaise ? p.adultPricePaise / 100 : ""} className={field} /></div>
        <div><label className={label}>Child price (NPR)</label><input name="childPrice" type="number" defaultValue={p?.childPricePaise ? p.childPricePaise / 100 : ""} className={field} /></div>
        <div><label className={label}>Max participants</label><input name="maxParticipants" type="number" defaultValue={p?.maxParticipants ?? 20} className={field} /></div>
        <div><label className={label}>Min participants</label><input name="minParticipants" type="number" defaultValue={p?.minParticipants ?? 1} className={field} /></div>
      </div>
      <div className="mt-3"><label className={label}>Short description</label><input name="shortDescription" defaultValue={p?.shortDescription || ""} className={field} /></div>
      <div className="mt-3"><label className={label}>Full description</label><textarea name="description" defaultValue={p?.description || ""} rows={2} className={field} /></div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div><label className={label}>Accommodation</label><input name="accommodation" defaultValue={p?.accommodation || ""} className={field} /></div>
        <div><label className={label}>Transportation</label><input name="transportation" defaultValue={p?.transportation || ""} className={field} /></div>
        <div><label className={label}>Meals</label><input name="meals" defaultValue={p?.meals || ""} className={field} /></div>
      </div>
      <div className="mt-3"><label className={label}>Inclusions</label><textarea name="inclusions" defaultValue={p?.inclusions || ""} rows={2} className={field} /></div>
      <div className="mt-3"><label className={label}>Exclusions</label><textarea name="exclusions" defaultValue={p?.exclusions || ""} rows={2} className={field} /></div>
      <div className="mt-3"><label className={label}>Itinerary</label><textarea name="itinerary" defaultValue={p?.itinerary || ""} rows={3} className={field} /></div>
      <div className="mt-3"><label className={label}>Cancellation policy</label><input name="cancellationPolicy" defaultValue={p?.cancellationPolicy || ""} className={field} /></div>
      <div className="mt-3 flex gap-6 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" value="1" defaultChecked={p?.featured === 1} className="h-4 w-4 accent-[#126b68]" /> Featured</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" value="1" defaultChecked={p?.published !== 0} className="h-4 w-4 accent-[#126b68]" /> Published</label>
      </div>
    </>
  );
}

export default async function AdminPackagesPage() {
  await requireAdmin();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM packages ORDER BY createdAt DESC").all() as (Pkg & { id: string; name: string })[];
  const destinations = db.prepare("SELECT id, name FROM destinations").all() as { id: string; name: string }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Packages</h1>
        <p className="mt-1 text-muted">Create and manage travel packages.</p>
      </div>

      <details className="rounded-2xl border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold text-brand">+ Add package</summary>
        <form action={savePackageAction} className="mt-4">
          <PackageFields destinations={destinations} />
          <button className="btn-primary mt-4 rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white">Save package</button>
        </form>
      </details>

      <div className="space-y-3">
        {rows.map((p) => (
          <div key={p.id} className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink">{p.name}</p>
                <p className="text-xs text-muted">
                  {p.durationDays}d/{p.durationNights}n · {p.adultPricePaise ? `From ${formatNpr(p.adultPricePaise)}` : "On request"} · {p.published ? "Published" : "Draft"}{p.featured ? " · Featured" : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={togglePackageAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="field" value="published" />
                  <input type="hidden" name="value" value={p.published ? 0 : 1} />
                  <button className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-brand">{p.published ? "Unpublish" : "Publish"}</button>
                </form>
                <form action={togglePackageAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="field" value="featured" />
                  <input type="hidden" name="value" value={p.featured ? 0 : 1} />
                  <button className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-brand">{p.featured ? "Unfeature" : "Feature"}</button>
                </form>
                <form action={deletePackageAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600">Delete</button>
                </form>
              </div>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-xs font-semibold text-brand">Edit</summary>
              <form action={savePackageAction} className="mt-3">
                <PackageFields p={p} destinations={destinations} />
                <button className="btn-primary mt-4 rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white">Update</button>
              </form>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}