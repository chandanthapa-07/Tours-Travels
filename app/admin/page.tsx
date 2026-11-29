import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { formatNpr, formatDate } from "@/lib/money";

export const instant = false;

function Stat({ label, value, tone = "brand" }: { label: string; value: number | string; tone?: string }) {
  const toneClass = tone === "gold" ? "text-gold" : tone === "red" ? "text-red-600" : tone === "green" ? "text-emerald-600" : "text-brand";
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className={`text-2xl font-extrabold sm:text-3xl ${toneClass}`}>{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const range = sp.range || "30";
  const days = range === "all" ? null : parseInt(range, 10);
  const since = days ? Math.floor(Date.now() / 1000) - days * 86400 : 0;
  const db = getDb();

  const one = (sql: string, ...params: unknown[]) => (db.prepare(sql).get(...params) as { c: number }).c;

  const totalCustomers = one("SELECT COUNT(*) c FROM users WHERE role = 'CUSTOMER'");
  const totalBookings = one("SELECT COUNT(*) c FROM bookings");
  const pending = one("SELECT COUNT(*) c FROM bookings WHERE status = 'PENDING'");
  const confirmed = one("SELECT COUNT(*) c FROM bookings WHERE status = 'CONFIRMED'");
  const completed = one("SELECT COUNT(*) c FROM bookings WHERE status = 'COMPLETED'");
  const cancelled = one("SELECT COUNT(*) c FROM bookings WHERE status = 'CANCELLED'");
  const destinations = one("SELECT COUNT(*) c FROM destinations WHERE published = 1");
  const packages = one("SELECT COUNT(*) c FROM packages WHERE published = 1");
  const flights = one("SELECT COUNT(*) c FROM flightEnquiries");
  const revenue = (db.prepare("SELECT COALESCE(SUM(amountPaise),0) s FROM payments WHERE status = 'PAID' AND createdAt >= ?").get(since) as { s: number }).s;
  const outstanding = one(
    "SELECT COUNT(*) c FROM bookings WHERE paymentStatus IN ('UNPAID','PARTIAL')"
  );

  const recent = db
    .prepare(
      "SELECT b.reference, b.packageName, b.status, b.createdAt, u.name customer FROM bookings b LEFT JOIN users u ON u.id = b.customerId ORDER BY b.createdAt DESC LIMIT 6"
    )
    .all() as { reference: string; packageName: string; status: string; createdAt: number; customer: string }[];

  const topPackages = db
    .prepare(
      "SELECT packageName, COUNT(*) c FROM bookings WHERE packageName IS NOT NULL GROUP BY packageName ORDER BY c DESC LIMIT 5"
    )
    .all() as { packageName: string; c: number }[];

  const rangeLabel = days ? `Last ${days} days` : "All time";

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Admin overview</h1>
          <p className="mt-1 text-muted">Revenue shown for: {rangeLabel}.</p>
        </div>
        <div className="flex gap-1 rounded-full border border-line bg-surface p-1 text-sm">
          {[
            ["1", "Today"],
            ["7", "7 days"],
            ["30", "30 days"],
            ["90", "90 days"],
            ["all", "All"],
          ].map(([val, label]) => (
            <Link
              key={val}
              href={`/admin?range=${val}`}
              className={`rounded-full px-3 py-1.5 font-medium ${range === val ? "bg-brand text-white" : "text-muted hover:text-brand"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <Stat label="Customers" value={totalCustomers} />
        <Stat label="Total bookings" value={totalBookings} />
        <Stat label="Pending" value={pending} tone="gold" />
        <Stat label="Confirmed" value={confirmed} tone="green" />
        <Stat label="Completed" value={completed} />
        <Stat label="Cancelled" value={cancelled} tone="red" />
        <Stat label={`Revenue (${rangeLabel})`} value={formatNpr(revenue)} tone="green" />
        <Stat label="Outstanding" value={outstanding} tone="gold" />
        <Stat label="Destinations" value={destinations} />
        <Stat label="Published packages" value={packages} />
        <Stat label="Flight enquiries" value={flights} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-4 text-lg font-bold text-ink">Recent bookings</h2>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No bookings yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((b) => (
                <li key={b.reference} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{b.packageName || "Package"}</p>
                    <p className="text-xs text-muted">{b.customer || "—"} · {b.reference}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-brand">{b.status.replace(/_/g, " ")}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-4 text-lg font-bold text-ink">Most-booked packages</h2>
          {topPackages.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No data yet.</p>
          ) : (
            <ul className="space-y-3">
              {topPackages.map((p) => (
                <li key={p.packageName}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-ink">{p.packageName}</span>
                    <span className="text-muted">{p.c}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(p.c / topPackages[0].c) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/reports" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">View reports →</Link>
        </div>
      </div>
    </div>
  );
}