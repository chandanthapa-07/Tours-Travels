import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { formatNpr } from "@/lib/money";

export const instant = false;

export default async function AgentPage() {
  const user = await requireRole(["TRAVEL_AGENT"]);
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM bookings WHERE assignedStaffId = ? ORDER BY createdAt DESC")
    .all(user.id) as {
    id: string; reference: string; packageName: string; destinationName: string; travelDate: string;
    totalPricePaise: number | null; status: string; paymentStatus: string;
  }[];
  const active = rows.filter((r) => ["PENDING", "CONFIRMED", "UNDER_REVIEW"].includes(r.status)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Agent portal</h1>
        <p className="mt-1 text-muted">Welcome {user.name}. {active} active booking(s) assigned to you.</p>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No bookings assigned to you yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-cream text-xs uppercase tracking-wide text-muted">
              <tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Package</th><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Travel</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-medium text-ink">{b.reference}</td>
                  <td className="px-4 py-3 text-muted">{b.packageName || "—"}</td>
                  <td className="px-4 py-3 text-muted">{b.destinationName || "—"}</td>
                  <td className="px-4 py-3 text-muted">{b.travelDate || "—"}</td>
                  <td className="px-4 py-3 text-muted">{formatNpr(b.totalPricePaise)}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{b.status.replace(/_/g, " ")}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}