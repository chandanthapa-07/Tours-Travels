import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { formatNpr } from "@/lib/money";

export const instant = false;

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const range = sp.range || "30";
  const days = range === "all" ? null : parseInt(range, 10);
  const since = days ? Math.floor(Date.now() / 1000) - days * 86400 : 0;
  const db = getDb();

  const byStatus = db.prepare("SELECT status, COUNT(*) c FROM bookings WHERE createdAt >= ? GROUP BY status").all(since) as { status: string; c: number }[];
  const revenue = (db.prepare("SELECT COALESCE(SUM(amountPaise),0) s FROM payments WHERE status='PAID' AND createdAt >= ?").get(since) as { s: number }).s;
  const topDest = db.prepare("SELECT destinationName, COUNT(*) c FROM bookings WHERE destinationName IS NOT NULL AND createdAt >= ? GROUP BY destinationName ORDER BY c DESC LIMIT 8").all(since) as { destinationName: string; c: number }[];
  const topPkg = db.prepare("SELECT packageName, COUNT(*) c FROM bookings WHERE packageName IS NOT NULL AND createdAt >= ? GROUP BY packageName ORDER BY c DESC LIMIT 8").all(since) as { packageName: string; c: number }[];
  const totalBookings = byStatus.reduce((a, b) => a + b.c, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Reports</h1>
          <p className="mt-1 text-muted">Live database aggregations.</p>
        </div>
        <div className="flex gap-2">
          <div className="flex gap-1 rounded-full border border-line bg-surface p-1 text-sm">
            {[["1", "Today"], ["7", "7d"], ["30", "30d"], ["90", "90d"], ["all", "All"]].map(([v, l]) => (
              <Link key={v} href={`/admin/reports?range=${v}`} className={`rounded-full px-3 py-1.5 ${range === v ? "bg-brand text-white" : "text-muted"}`}>{l}</Link>
            ))}
          </div>
          <Link href={`/admin/reports/export?range=${range}`} className="btn-primary rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">Export CSV</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-5"><p className="text-2xl font-extrabold text-brand">{totalBookings}</p><p className="text-sm text-muted">Bookings in range</p></div>
        <div className="rounded-2xl border border-line bg-surface p-5"><p className="text-2xl font-extrabold text-emerald-600">{formatNpr(revenue)}</p><p className="text-sm text-muted">Revenue (paid)</p></div>
        <div className="rounded-2xl border border-line bg-surface p-5"><p className="text-2xl font-extrabold text-gold">{topDest.length}</p><p className="text-sm text-muted">Destinations booked</p></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg font-bold text-ink">Bookings by status</h2>
          {byStatus.length === 0 ? <p className="text-sm text-muted">No data.</p> : (
            <ul className="space-y-2">
              {byStatus.map((s) => (
                <li key={s.status} className="flex justify-between text-sm"><span className="text-ink">{s.status.replace(/_/g, " ")}</span><span className="font-semibold text-brand">{s.c}</span></li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg font-bold text-ink">Top destinations</h2>
          {topDest.length === 0 ? <p className="text-sm text-muted">No data.</p> : (
            <ul className="space-y-2">{topDest.map((d) => <li key={d.destinationName} className="flex justify-between text-sm"><span className="text-ink">{d.destinationName}</span><span className="font-semibold text-brand">{d.c}</span></li>)}</ul>
          )}
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 lg:col-span-2">
          <h2 className="mb-3 text-lg font-bold text-ink">Package performance</h2>
          {topPkg.length === 0 ? <p className="text-sm text-muted">No data.</p> : (
            <ul className="space-y-2">{topPkg.map((p) => <li key={p.packageName} className="flex justify-between text-sm"><span className="text-ink">{p.packageName}</span><span className="font-semibold text-brand">{p.c}</span></li>)}</ul>
          )}
        </div>
      </div>
    </div>
  );
}