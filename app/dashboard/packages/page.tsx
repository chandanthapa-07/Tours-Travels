import Image from "next/image";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { formatNpr } from "@/lib/money";

export const instant = false;

export default async function CustomerPackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; destination?: string }>;
}) {
  await requireRole(["CUSTOMER"]);
  const sp = await searchParams;
  const db = getDb();
  const q = (sp.q || "").trim();
  const destination = sp.destination || "";
  const rows = db
    .prepare("SELECT * FROM packages WHERE published = 1 ORDER BY featured DESC, name")
    .all() as {
    id: string;
    name: string;
    destinationId: string | null;
    shortDescription: string;
    coverImage: string;
    durationDays: number;
    adultPricePaise: number | null;
    childPricePaise: number | null;
    maxParticipants: number | null;
  }[];
  const dests = db.prepare("SELECT id, name FROM destinations").all() as { id: string; name: string }[];
  const destName = new Map(dests.map((d) => [d.id, d.name]));
  const filtered = rows.filter((p) => {
    const dname = p.destinationId ? destName.get(p.destinationId) || "" : "";
    return (
      (!q || p.name.toLowerCase().includes(q.toLowerCase())) &&
      (!destination || dname === destination)
    );
  });
  const destNames = Array.from(new Set(dests.map((d) => d.name)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Travel packages</h1>
        <p className="mt-1 text-muted">Curated journeys, ready to book.</p>
      </div>

      <form className="flex flex-col gap-3 sm:flex-row" method="get">
        <input name="q" defaultValue={q} placeholder="Search packages" className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink" />
        <select name="destination" defaultValue={destination} className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink">
          <option value="">All destinations</option>
          {destNames.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <button className="btn-primary rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No packages match your search.</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <div key={p.id} className="card-hover flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="image-zoom relative h-48 w-full">
                <Image src={p.coverImage || "/images/pkg-kathmandu.jpg"} alt={p.name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-medium text-muted">
                  {p.destinationId ? destName.get(p.destinationId) : "—"} · {p.durationDays} days
                </p>
                <h3 className="mt-1 text-lg font-bold text-ink">{p.name}</h3>
                <p className="mt-1 flex-1 text-sm text-muted">{p.shortDescription}</p>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <p className="text-sm font-semibold text-ink">
                    {p.adultPricePaise ? `From ${formatNpr(p.adultPricePaise)}` : "On request"}
                  </p>
                  <Link href={`/dashboard/bookings/new?package=${p.id}`} className="btn-primary rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">
                    Book now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}