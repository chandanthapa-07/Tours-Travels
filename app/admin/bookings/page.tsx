import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { updateBookingStatusAction, assignBookingStaffAction } from "@/app/admin/actions";
import { BOOKING_STATUSES } from "@/lib/booking";
import { formatDate, formatNpr } from "@/lib/money";

export const instant = false;

const statusStyle: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  UNDER_REVIEW: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  COMPLETED: "bg-brand-soft text-brand",
  CANCELLATION_REQUESTED: "bg-orange-100 text-orange-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ok?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const db = getDb();
  const status = sp.status || "";
  const rows = (status
    ? db.prepare("SELECT * FROM bookings WHERE status = ? ORDER BY createdAt DESC").all(status)
    : db.prepare("SELECT * FROM bookings ORDER BY createdAt DESC").all()) as {
    id: string;
    reference: string;
    customerId: string;
    packageName: string;
    destinationName: string;
    travelDate: string;
    adults: number;
    children: number;
    totalPricePaise: number | null;
    status: string;
    paymentStatus: string;
    assignedStaffId: string | null;
    createdAt: number;
  }[];
  const staff = db.prepare("SELECT id, name FROM users WHERE role IN ('STAFF','TRAVEL_AGENT')").all() as { id: string; name: string }[];
  const customerName = (id: string) => (db.prepare("SELECT name FROM users WHERE id = ?").get(id) as { name: string } | undefined)?.name || "—";

  const field = "w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Bookings</h1>
          <p className="mt-1 text-muted">Manage every booking and its status.</p>
        </div>
      </div>

      {sp.ok && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Booking updated.</div>}

      <div className="flex flex-wrap gap-2">
        <a href="/admin/bookings" className={`rounded-full px-3 py-1.5 text-sm font-medium ${!status ? "bg-brand text-white" : "bg-surface text-muted border border-line"}`}>All</a>
        {BOOKING_STATUSES.map((s) => (
          <a key={s} href={`/admin/bookings?status=${s}`} className={`rounded-full px-3 py-1.5 text-sm font-medium ${status === s ? "bg-brand text-white" : "bg-surface text-muted border border-line"}`}>
            {s.replace(/_/g, " ")}
          </a>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No bookings found.</div>
      ) : (
        <div className="space-y-4">
          {rows.map((b) => {
            const history = db.prepare("SELECT status, note, createdAt FROM bookingStatusHistory WHERE bookingId = ? ORDER BY createdAt ASC").all(b.id) as { status: string; note: string | null; createdAt: number }[];
            return (
              <div key={b.id} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{b.reference}</p>
                    <h3 className="mt-1 text-lg font-bold text-ink">{b.packageName || "Package"}</h3>
                    <p className="text-sm text-muted">{customerName(b.customerId)} · {b.destinationName || "—"} · {b.adults}A/{b.children}C</p>
                  </div>
                  <div className="text-right">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[b.status] || "bg-slate-100"}`}>{b.status.replace(/_/g, " ")}</span>
                    <p className="mt-1 text-xs text-muted">Payment: {b.paymentStatus} · {formatNpr(b.totalPricePaise)}</p>
                    <p className="text-xs text-muted">Travel: {b.travelDate || "—"} · Booked {formatDate(b.createdAt)}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 border-t border-line pt-4 lg:grid-cols-3">
                  <form action={updateBookingStatusAction} className="flex gap-2 lg:col-span-2">
                    <input type="hidden" name="bookingId" value={b.id} />
                    <select name="status" defaultValue={b.status} className={field}>{BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
                    <input name="note" placeholder="Note (optional)" className={field} />
                    <button className="btn-primary shrink-0 rounded-lg bg-brand px-4 py-1.5 text-xs font-semibold text-white">Update</button>
                  </form>
                  <form action={assignBookingStaffAction} className="flex gap-2">
                    <input type="hidden" name="bookingId" value={b.id} />
                    <select name="staffId" defaultValue={b.assignedStaffId || ""} className={field}>
                      <option value="">Unassigned</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <button className="btn-outline shrink-0 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-brand">Assign</button>
                  </form>
                </div>

                {history.length > 0 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand">History ({history.length})</summary>
                    <ul className="mt-2 space-y-1 border-l-2 border-line pl-3">
                      {history.map((h, i) => (
                        <li key={i} className="text-xs text-muted"><span className="font-semibold text-ink">{h.status.replace(/_/g, " ")}</span> · {formatDate(h.createdAt)}{h.note ? ` — ${h.note}` : ""}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}