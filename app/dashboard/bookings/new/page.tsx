import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { createBookingAction } from "@/app/dashboard/actions";
import { formatNpr } from "@/lib/money";

export const instant = false;

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string; error?: string }>;
}) {
  await requireRole(["CUSTOMER"]);
  const sp = await searchParams;
  const db = getDb();
  const packages = db
    .prepare("SELECT id, name, adultPricePaise, childPricePaise, durationDays, maxParticipants FROM packages WHERE published = 1 ORDER BY name")
    .all() as { id: string; name: string; adultPricePaise: number | null; childPricePaise: number | null; durationDays: number; maxParticipants: number | null }[];

  const field = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink";
  const label = "mb-1.5 block text-xs font-semibold text-ink";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/dashboard/bookings" className="text-sm font-semibold text-brand hover:underline">← Back to bookings</Link>
        <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">Create a booking request</h1>
        <p className="mt-1 text-muted">Tell us your plans. Our team will confirm availability and pricing.</p>
      </div>

      {sp.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{sp.error}</div>
      )}

      <form action={createBookingAction} className="space-y-5 rounded-2xl border border-line bg-surface p-6">
        <div>
          <label className={label} htmlFor="packageId">Select package</label>
          <select id="packageId" name="packageId" required defaultValue={sp.package || ""} className={field}>
            <option value="" disabled>Choose a package</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}{p.adultPricePaise ? ` — from ${formatNpr(p.adultPricePaise)}/adult` : " — price on request"}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="travelDate">Travel date</label>
            <input id="travelDate" name="travelDate" type="date" required className={field} />
          </div>
          <div>
            <label className={label} htmlFor="returnDate">Return date (optional)</label>
            <input id="returnDate" name="returnDate" type="date" className={field} />
          </div>
          <div>
            <label className={label} htmlFor="adults">Adults</label>
            <input id="adults" name="adults" type="number" min={1} defaultValue={1} required className={field} />
          </div>
          <div>
            <label className={label} htmlFor="children">Children</label>
            <input id="children" name="children" type="number" min={0} defaultValue={0} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="rooms">Rooms</label>
            <input id="rooms" name="rooms" type="number" min={1} defaultValue={1} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="contactPhone">Contact phone</label>
            <input id="contactPhone" name="contactPhone" className={field} placeholder="+977…" />
          </div>
        </div>

        <div>
          <label className={label} htmlFor="specialRequirements">Special requirements</label>
          <textarea id="specialRequirements" name="specialRequirements" rows={3} className={field} placeholder="Dietary needs, accessibility, preferences…" />
        </div>
        <div>
          <label className={label} htmlFor="emergencyContact">Emergency contact</label>
          <input id="emergencyContact" name="emergencyContact" className={field} placeholder="Name and phone" />
        </div>

        <button type="submit" className="btn-primary w-full rounded-xl bg-brand py-3 text-sm font-semibold text-white sm:w-auto sm:px-8">
          Submit booking request
        </button>
        <p className="text-xs text-muted">Price is calculated on the server. No payment is taken now.</p>
      </form>
    </div>
  );
}