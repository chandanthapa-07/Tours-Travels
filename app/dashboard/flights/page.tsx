import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { createFlightEnquiryAction } from "@/app/dashboard/actions";
import { formatDate } from "@/lib/money";

export const instant = false;

const statusStyle: Record<string, string> = {
  NEW: "bg-amber-100 text-amber-700",
  REVIEWING: "bg-amber-100 text-amber-700",
  QUOTATION_SENT: "bg-brand-soft text-brand",
  AWAITING_CUSTOMER: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export default async function FlightsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const user = await requireRole(["CUSTOMER"]);
  const sp = await searchParams;
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM flightEnquiries WHERE customerId = ? ORDER BY createdAt DESC")
    .all(user.id) as {
    id: string;
    reference: string;
    tripType: string;
    fromCity: string;
    toCity: string;
    departureDate: string;
    returnDate: string | null;
    adults: number;
    children: number;
    infants: number;
    cabinClass: string;
    status: string;
    quotation: string | null;
    createdAt: number;
  }[];

  const field = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink";
  const label = "mb-1.5 block text-xs font-semibold text-ink";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Flight requests</h1>
        <p className="mt-1 text-muted">Request a quote from our team. This is not a live booking engine.</p>
      </div>

      {sp.ok && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Flight request submitted. Our team will get back to you with a quotation.
        </div>
      )}

      <form action={createFlightEnquiryAction} className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={label} htmlFor="tripType">Trip type</label>
            <select id="tripType" name="tripType" className={field}>
              <option value="ROUND">Round-trip</option>
              <option value="ONEWAY">One-way</option>
              <option value="MULTI">Multi-city</option>
            </select>
          </div>
          <div>
            <label className={label} htmlFor="fromCity">From</label>
            <input id="fromCity" name="fromCity" required className={field} placeholder="City or airport" />
          </div>
          <div>
            <label className={label} htmlFor="toCity">To</label>
            <input id="toCity" name="toCity" required className={field} placeholder="City or airport" />
          </div>
          <div>
            <label className={label} htmlFor="departureDate">Departure</label>
            <input id="departureDate" name="departureDate" type="date" required className={field} />
          </div>
          <div>
            <label className={label} htmlFor="returnDate">Return</label>
            <input id="returnDate" name="returnDate" type="date" className={field} />
          </div>
          <div>
            <label className={label} htmlFor="cabinClass">Cabin</label>
            <select id="cabinClass" name="cabinClass" className={field}>
              <option>Economy</option>
              <option>Premium Economy</option>
              <option>Business</option>
              <option>First</option>
            </select>
          </div>
          <div>
            <label className={label} htmlFor="adults">Adults</label>
            <input id="adults" name="adults" type="number" min={1} defaultValue={1} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="children">Children</label>
            <input id="children" name="children" type="number" min={0} defaultValue={0} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="infants">Infants</label>
            <input id="infants" name="infants" type="number" min={0} defaultValue={0} className={field} />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="requirements">Additional requirements</label>
          <textarea id="requirements" name="requirements" rows={2} className={field} placeholder="Preferred airline, baggage, special assistance…" />
        </div>
        <button className="btn-primary rounded-xl bg-brand px-8 py-3 text-sm font-semibold text-white">Submit request</button>
      </form>

      <div>
        <h2 className="mb-3 text-lg font-bold text-ink">Your requests</h2>
        {rows.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center text-muted">No flight requests yet.</div>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <div key={r.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-muted">{r.reference}</p>
                    <p className="text-sm font-semibold text-ink">{r.fromCity} → {r.toCity}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[r.status] || "bg-slate-100"}`}>{r.status.replace(/_/g, " ")}</span>
                </div>
                <p className="mt-2 text-xs text-muted">
                  {r.tripType} · {formatDate(r.departureDate ? new Date(r.departureDate).getTime() / 1000 : r.createdAt)} · {r.adults} adult(s), {r.children} child(ren), {r.infants} infant(s) · {r.cabinClass}
                </p>
                {r.quotation && <p className="mt-2 rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand-dark">Quotation: {r.quotation}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}