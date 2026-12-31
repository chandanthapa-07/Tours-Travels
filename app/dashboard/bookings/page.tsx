import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { cancelBookingAction, submitReviewAction } from "@/app/dashboard/actions";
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

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; ok?: string; error?: string }>;
}) {
  const user = await requireRole(["CUSTOMER"]);
  const sp = await searchParams;
  const db = getDb();
  const bookings = db
    .prepare(
      "SELECT * FROM bookings WHERE customerId = ? ORDER BY createdAt DESC"
    )
    .all(user.id) as {
    id: string;
    reference: string;
    packageName: string;
    destinationName: string;
    travelDate: string;
    returnDate: string | null;
    adults: number;
    children: number;
    totalPricePaise: number | null;
    status: string;
    paymentStatus: string;
    createdAt: number;
  }[];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">My bookings</h1>
          <p className="mt-1 text-muted">Track and manage all your trip requests.</p>
        </div>
        <Link href="/dashboard/packages" className="btn-primary rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white">
          + New booking
        </Link>
      </div>

      {sp.created && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Booking request <strong>{sp.created}</strong> created successfully. It is pending confirmation.
        </div>
      )}
      {sp.ok === "cancel" && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Cancellation request submitted.
        </div>
      )}
      {sp.ok === "review" && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Thank you — your review has been submitted for moderation.
        </div>
      )}
      {sp.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {sp.error === "forbidden"
            ? "You cannot modify this booking."
            : sp.error === "alreadyreviewed"
            ? "You have already reviewed this booking."
            : sp.error === "notreviewable"
            ? "This booking is not eligible for review yet."
            : "This booking cannot be cancelled."}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center">
          <p className="text-muted">No bookings yet.</p>
          <Link href="/dashboard/packages" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
            Explore packages →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const history = db
              .prepare("SELECT status, note, createdAt FROM bookingStatusHistory WHERE bookingId = ? ORDER BY createdAt ASC")
              .all(b.id) as { status: string; note: string | null; createdAt: number }[];
            const cancellable = ["PENDING", "CONFIRMED"].includes(b.status);
            return (
              <div key={b.id} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{b.reference}</p>
                    <h3 className="mt-1 text-lg font-bold text-ink">{b.packageName || "Package"}</h3>
                    <p className="text-sm text-muted">
                      {b.destinationName || "—"} · {b.adults} adult(s){b.children > 0 ? `, ${b.children} child(ren)` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[b.status] || "bg-slate-100 text-slate-600"}`}>
                      {b.status.replace(/_/g, " ")}
                    </span>
                    <p className="mt-1 text-xs text-muted">Payment: {b.paymentStatus}</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm sm:grid-cols-4">
                  <div><p className="text-xs text-muted">Travel date</p><p className="font-medium text-ink">{b.travelDate || "—"}</p></div>
                  <div><p className="text-xs text-muted">Return</p><p className="font-medium text-ink">{b.returnDate || "—"}</p></div>
                  <div><p className="text-xs text-muted">Total</p><p className="font-medium text-ink">{formatNpr(b.totalPricePaise)}</p></div>
                  <div><p className="text-xs text-muted">Booked on</p><p className="font-medium text-ink">{formatDate(b.createdAt)}</p></div>
                </div>

                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-semibold text-brand">Status history</summary>
                  <ul className="mt-2 space-y-1.5 border-l-2 border-line pl-4">
                    {history.map((h, i) => (
                      <li key={i} className="text-xs text-muted">
                        <span className="font-semibold text-ink">{h.status.replace(/_/g, " ")}</span> · {formatDate(h.createdAt)}
                        {h.note ? ` — ${h.note}` : ""}
                      </li>
                    ))}
                  </ul>
                </details>

                {cancellable && (
                  <form action={cancelBookingAction} className="mt-4">
                    <input type="hidden" name="bookingId" value={b.id} />
                    <button type="submit" className="btn-outline rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">
                      Request cancellation
                    </button>
                  </form>
                )}

                {["CONFIRMED", "COMPLETED"].includes(b.status) && (
                  <form action={submitReviewAction} className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
                    <input type="hidden" name="bookingId" value={b.id} />
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">Rating</label>
                      <select name="rating" className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm text-ink">
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}
                      </select>
                    </div>
                    <div className="flex-1">
                      <label className="mb-1 block text-xs font-semibold text-ink">Review</label>
                      <input name="comment" placeholder="Share your experience" className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm text-ink" />
                    </div>
                    <button className="btn-primary rounded-lg bg-brand px-4 py-1.5 text-sm font-semibold text-white">Submit review</button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}