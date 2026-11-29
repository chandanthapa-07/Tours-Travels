import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { moderateReviewAction } from "@/app/admin/actions";
import { formatDate } from "@/lib/money";

export const instant = false;

export default async function AdminReviewsPage() {
  await requireAdmin();
  const db = getDb();
  const rows = db.prepare("SELECT r.*, u.name customer FROM reviews r LEFT JOIN users u ON u.id = r.customerId ORDER BY r.createdAt DESC").all() as {
    id: string; customer: string; rating: number; comment: string; status: string; featured: number; createdAt: number;
  }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Reviews</h1>
        <p className="mt-1 text-muted">Moderate customer reviews and testimonials.</p>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No reviews submitted yet.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-ink">{r.customer || "Customer"} <span className="text-gold">{"★".repeat(r.rating)}</span></p>
                  <p className="text-xs text-muted">{formatDate(r.createdAt)} · {r.status}{r.featured ? " · Featured" : ""}</p>
                </div>
                <div className="flex gap-2">
                  <form action={moderateReviewAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="APPROVED" /><button className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700">Approve</button></form>
                  <form action={moderateReviewAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="REJECTED" /><button className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600">Reject</button></form>
                </div>
              </div>
              {r.comment && <p className="mt-2 text-sm text-muted">“{r.comment}”</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}