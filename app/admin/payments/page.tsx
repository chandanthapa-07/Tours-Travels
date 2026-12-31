import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { recordPaymentAction } from "@/app/admin/actions";
import { formatDateTime, formatNpr } from "@/lib/money";

export const instant = false;

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const db = getDb();
  const rows = db
    .prepare("SELECT p.*, b.reference bookingReference FROM payments p LEFT JOIN bookings b ON b.id = p.bookingId ORDER BY p.createdAt DESC")
    .all() as { id: string; reference: string; bookingReference: string | null; amountPaise: number; method: string; status: string; transactionRef: string | null; recordedBy: string | null; createdAt: number }[];
  const bookings = db.prepare("SELECT id, reference, packageName FROM bookings ORDER BY createdAt DESC").all() as { id: string; reference: string; packageName: string }[];
  const revenue = (db.prepare("SELECT COALESCE(SUM(amountPaise),0) s FROM payments WHERE status='PAID'").get() as { s: number }).s;

  const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink";
  const label = "mb-1 block text-xs font-semibold text-ink";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Payments</h1>
        <p className="mt-1 text-muted">Recorded revenue: <strong className="text-brand">{formatNpr(revenue)}</strong></p>
      </div>

      {sp.ok && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Payment recorded.</div>}
      {sp.error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Enter a valid amount.</div>}

      <details className="rounded-2xl border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold text-brand">+ Record a payment (offline / bank transfer)</summary>
        <form action={recordPaymentAction} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className={label}>Booking</label>
            <select name="bookingId" className={field}><option value="">— No booking —</option>{bookings.map((b) => <option key={b.id} value={b.id}>{b.reference} · {b.packageName}</option>)}</select>
          </div>
          <div><label className={label}>Amount (NPR)</label><input name="amount" type="number" min="1" required className={field} /></div>
          <div><label className={label}>Method</label>
            <select name="method" className={field}><option>CASH</option><option>BANK_TRANSFER</option><option>ESEWA</option><option>KHALTI</option><option>FONEPAY</option></select>
          </div>
          <div><label className={label}>Transaction reference</label><input name="transactionRef" className={field} /></div>
          <div><label className={label}>Note</label><input name="note" className={field} placeholder="Recorded by admin" /></div>
          <div className="sm:col-span-2"><button className="btn-primary rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white">Record payment</button></div>
        </form>
      </details>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-cream text-xs uppercase tracking-wide text-muted">
            <tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No payments recorded.</td></tr> : rows.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-ink">{p.reference}</td>
                <td className="px-4 py-3 text-muted">{p.bookingReference || "—"}</td>
                <td className="px-4 py-3 font-semibold text-ink">{formatNpr(p.amountPaise)}</td>
                <td className="px-4 py-3 text-muted">{p.method || "—"}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">{p.status}</span></td>
                <td className="px-4 py-3 text-muted">{formatDateTime(p.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}