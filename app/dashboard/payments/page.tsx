import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { formatDateTime, formatNpr } from "@/lib/money";

export const instant = false;

const statusStyle: Record<string, string> = {
  PAID: "bg-emerald-100 text-emerald-700",
  PENDING: "bg-amber-100 text-amber-700",
  PARTIAL: "bg-amber-100 text-amber-700",
  REFUNDED: "bg-slate-200 text-slate-600",
  FAILED: "bg-red-100 text-red-700",
};

export default async function PaymentsPage() {
  const user = await requireRole(["CUSTOMER"]);
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT p.*, b.reference AS bookingReference FROM payments p LEFT JOIN bookings b ON b.id = p.bookingId WHERE p.customerId = ? ORDER BY p.createdAt DESC"
    )
    .all(user.id) as {
    id: string;
    reference: string;
    bookingReference: string | null;
    amountPaise: number;
    method: string;
    status: string;
    transactionRef: string | null;
    createdAt: number;
  }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Payments</h1>
        <p className="mt-1 text-muted">Your payment history and receipts.</p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No payments recorded yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-cream text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-ink">{p.reference}</td>
                  <td className="px-4 py-3 text-muted">{p.bookingReference || "—"}</td>
                  <td className="px-4 py-3 font-semibold text-ink">{formatNpr(p.amountPaise)}</td>
                  <td className="px-4 py-3 text-muted">{p.method || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[p.status] || "bg-slate-100"}`}>{p.status}</span>
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDateTime(p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}