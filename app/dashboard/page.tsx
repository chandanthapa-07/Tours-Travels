import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { formatDate, formatNpr } from "@/lib/money";

export const instant = false;

function Stat({ label, value, tone = "brand" }: { label: string; value: number | string; tone?: string }) {
  const toneClass =
    tone === "gold" ? "text-gold" : tone === "red" ? "text-red-600" : tone === "green" ? "text-emerald-600" : "text-brand";
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className={`text-2xl font-extrabold sm:text-3xl ${toneClass}`}>{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

const statusStyle: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  UNDER_REVIEW: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  COMPLETED: "bg-brand-soft text-brand",
  CANCELLATION_REQUESTED: "bg-orange-100 text-orange-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export default async function DashboardPage() {
  const user = await requireRole(["CUSTOMER"]);
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);

  const count = (sql: string) => (db.prepare(sql).get(user.id) as { c: number }).c;
  const total = count("SELECT COUNT(*) c FROM bookings WHERE customerId = ?");
  const pending = count("SELECT COUNT(*) c FROM bookings WHERE customerId = ? AND status = 'PENDING'");
  const confirmed = count("SELECT COUNT(*) c FROM bookings WHERE customerId = ? AND status = 'CONFIRMED'");
  const completed = count("SELECT COUNT(*) c FROM bookings WHERE customerId = ? AND status = 'COMPLETED'");
  const cancelled = count("SELECT COUNT(*) c FROM bookings WHERE customerId = ? AND status = 'CANCELLED'");
  const upcoming = (
    db
      .prepare(
        "SELECT COUNT(*) c FROM bookings WHERE customerId = ? AND status = 'CONFIRMED' AND travelDate >= ?"
      )
      .get(user.id, today) as { c: number }
  ).c;
  const unread = count("SELECT COUNT(*) c FROM notifications WHERE userId = ? AND read = 0");

  const recent = db
    .prepare(
      "SELECT reference, packageName, travelDate, totalPricePaise, status, createdAt FROM bookings WHERE customerId = ? ORDER BY createdAt DESC LIMIT 5"
    )
    .all(user.id) as {
    reference: string;
    packageName: string;
    travelDate: string;
    totalPricePaise: number | null;
    status: string;
    createdAt: number;
  }[];

  const notifications = db
    .prepare("SELECT id, title, message, type, read, createdAt FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 5")
    .all(user.id) as { id: number; title: string; message: string; type: string; read: number; createdAt: number }[];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Welcome, {user.name.split(" ")[0]}</h1>
          <p className="mt-1 text-muted">Here is a snapshot of your travel with Bookingnear.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/packages" className="btn-primary rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white">
            Book a trip
          </Link>
          <Link href="/dashboard/flights" className="btn-outline rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-brand hover:border-brand">
            Request a flight
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Total bookings" value={total} />
        <Stat label="Pending" value={pending} tone="gold" />
        <Stat label="Confirmed" value={confirmed} tone="green" />
        <Stat label="Completed" value={completed} />
        <Stat label="Cancelled" value={cancelled} tone="red" />
        <Stat label="Upcoming trips" value={upcoming} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">Recent bookings</h2>
            <Link href="/dashboard/bookings" className="text-sm font-semibold text-brand hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No bookings yet. Explore packages to plan your first trip.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((b) => (
                <li key={b.reference} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{b.packageName || "Package"}</p>
                    <p className="text-xs text-muted">{b.reference} · {formatDate(b.travelDate ? new Date(b.travelDate).getTime() / 1000 : b.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[b.status] || "bg-slate-100 text-slate-600"}`}>
                      {b.status.replace(/_/g, " ")}
                    </span>
                    <p className="mt-1 text-xs text-muted">{formatNpr(b.totalPricePaise)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">Notifications</h2>
            {unread > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">{unread} new</span>}
          </div>
          {notifications.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">You are all caught up.</p>
          ) : (
            <ul className="space-y-3">
              {notifications.map((n) => (
                <li key={n.id} className={`rounded-xl border p-3 ${n.read ? "border-line" : "border-brand/30 bg-brand-soft/50"}`}>
                  <p className="text-sm font-semibold text-ink">{n.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/dashboard/notifications" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
            All notifications →
          </Link>
        </div>
      </div>
    </div>
  );
}