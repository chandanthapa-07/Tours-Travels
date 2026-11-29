import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { staffUpdateStatusAction } from "@/app/staff/actions";
import { BOOKING_STATUSES } from "@/lib/booking";
import { formatDate, formatNpr } from "@/lib/money";

export const instant = false;

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireRole(["STAFF"]);
  const sp = await searchParams;
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM bookings WHERE assignedStaffId = ? ORDER BY createdAt DESC")
    .all(user.id) as {
    id: string; reference: string; packageName: string; destinationName: string; travelDate: string;
    adults: number; children: number; totalPricePaise: number | null; status: string; paymentStatus: string; createdAt: number;
  }[];
  const pending = rows.filter((r) => r.status === "PENDING" || r.status === "UNDER_REVIEW").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Staff portal</h1>
        <p className="mt-1 text-muted">Welcome {user.name}. {pending} booking(s) awaiting action.</p>
      </div>

      {sp.ok && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Booking updated.</div>}
      {sp.error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Action not permitted.</div>}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No bookings assigned to you yet.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((b) => (
            <div key={b.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-muted">{b.reference}</p>
                  <p className="text-sm font-bold text-ink">{b.packageName || "Package"}</p>
                  <p className="text-xs text-muted">{b.destinationName || "—"} · {b.adults}A/{b.children}C · {formatNpr(b.totalPricePaise)} · Travel {b.travelDate || "—"}</p>
                </div>
                <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">{b.status.replace(/_/g, " ")}</span>
              </div>
              <form action={staffUpdateStatusAction} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="bookingId" value={b.id} />
                <select name="status" defaultValue={b.status} className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink">
                  {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                </select>
                <input name="note" placeholder="Note" className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink" />
                <button className="btn-primary rounded-lg bg-brand px-4 py-1.5 text-xs font-semibold text-white">Update</button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}