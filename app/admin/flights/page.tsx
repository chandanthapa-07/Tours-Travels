import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { updateFlightStatusAction } from "@/app/admin/actions";
import { formatDate } from "@/lib/money";

export const instant = false;

const STATUSES = ["NEW", "REVIEWING", "QUOTATION_SENT", "AWAITING_CUSTOMER", "CONFIRMED", "REJECTED", "CANCELLED"];

export default async function AdminFlightsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const db = getDb();
  const status = sp.status || "";
  const rows = (status ? db.prepare("SELECT * FROM flightEnquiries WHERE status = ? ORDER BY createdAt DESC").all(status) : db.prepare("SELECT * FROM flightEnquiries ORDER BY createdAt DESC").all()) as {
    id: string; reference: string; customerId: string; tripType: string; fromCity: string; toCity: string;
    departureDate: string; returnDate: string | null; adults: number; children: number; infants: number;
    cabinClass: string; status: string; quotation: string | null; createdAt: number;
  }[];
  const name = (id: string) => (db.prepare("SELECT name FROM users WHERE id = ?").get(id) as { name: string } | undefined)?.name || "—";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Flight enquiries</h1>
        <p className="mt-1 text-muted">Review and manage flight requests.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <a href="/admin/flights" className={`rounded-full px-3 py-1.5 text-sm ${!status ? "bg-brand text-white" : "border border-line bg-surface text-muted"}`}>All</a>
        {STATUSES.map((s) => (
          <a key={s} href={`/admin/flights?status=${s}`} className={`rounded-full px-3 py-1.5 text-sm ${status === s ? "bg-brand text-white" : "border border-line bg-surface text-muted"}`}>{s.replace(/_/g, " ")}</a>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No flight enquiries.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-muted">{r.reference}</p>
                  <p className="text-sm font-bold text-ink">{r.fromCity} → {r.toCity}</p>
                  <p className="text-xs text-muted">{name(r.customerId)} · {r.tripType} · {r.adults}A/{r.children}C/{r.infants}I · {r.cabinClass}</p>
                  <p className="text-xs text-muted">Departure {r.departureDate || "—"}{r.returnDate ? ` · Return ${r.returnDate}` : ""} · {formatDate(r.createdAt)}</p>
                  {r.quotation && <p className="mt-1 text-xs text-brand">Quotation: {r.quotation}</p>}
                </div>
                <form action={updateFlightStatusAction} className="flex gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <select name="status" defaultValue={r.status} className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink">
                    {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                  </select>
                  <button className="btn-primary rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white">Update</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}