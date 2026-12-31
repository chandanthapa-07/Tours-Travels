import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";
import { updateMessageStatusAction } from "@/app/admin/actions";
import { formatDateTime } from "@/lib/money";

export const instant = false;

export default async function AdminMessagesPage() {
  await requireAdmin();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM contactEnquiries ORDER BY createdAt DESC").all() as {
    id: string; name: string; email: string; subject: string; message: string; status: string; createdAt: number;
  }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Contact enquiries</h1>
        <p className="mt-1 text-muted">Messages submitted through the website.</p>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No messages yet.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((m) => (
            <div key={m.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-ink">{m.subject || "(no subject)"}</p>
                  <p className="text-xs text-muted">{m.name} · {m.email} · {formatDateTime(m.createdAt)}</p>
                </div>
                <form action={updateMessageStatusAction} className="flex gap-2">
                  <input type="hidden" name="id" value={m.id} />
                  <select name="status" defaultValue={m.status} className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink">
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                  <button className="btn-primary rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white">Update</button>
                </form>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-muted">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}