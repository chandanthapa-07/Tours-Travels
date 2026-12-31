import Image from "next/image";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";

export const instant = false;

export default async function CustomerDestinationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; country?: string }>;
}) {
  await requireRole(["CUSTOMER"]);
  const sp = await searchParams;
  const db = getDb();
  const q = (sp.q || "").trim();
  const country = sp.country || "";
  const rows = db
    .prepare("SELECT * FROM destinations WHERE published = 1 ORDER BY featured DESC, name")
    .all() as { id: string; name: string; country: string; region: string; description: string; image: string; category: string }[];
  const filtered = rows.filter(
    (d) =>
      (!q || d.name.toLowerCase().includes(q.toLowerCase())) &&
      (!country || d.country === country)
  );
  const countries = Array.from(new Set(rows.map((d) => d.country))).filter(Boolean);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Explore destinations</h1>
        <p className="mt-1 text-muted">Find a place that moves you.</p>
      </div>

      <form className="flex flex-col gap-3 sm:flex-row" method="get">
        <input name="q" defaultValue={q} placeholder="Search destinations" className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink" />
        <select name="country" defaultValue={country} className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink">
          <option value="">All countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="btn-primary rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No destinations match your search.</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => (
            <Link key={d.id} href={`/dashboard/packages?destination=${encodeURIComponent(d.name)}`} className="group card-hover block overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="image-zoom relative h-48 w-full">
                <Image src={d.image || "/images/pokhara.jpg"} alt={d.name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand">{d.country}</span>
              </div>
              <div className="p-4">
                <h3 className="text-lg font-bold text-ink">{d.name}</h3>
                <p className="mt-1 text-sm text-muted">{d.description}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}