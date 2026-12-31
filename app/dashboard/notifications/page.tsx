import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { markNotificationsReadAction } from "@/app/dashboard/actions";
import { formatDateTime } from "@/lib/money";

export const instant = false;

export default async function NotificationsPage() {
  const user = await requireRole(["CUSTOMER"]);
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC")
    .all(user.id) as { id: number; title: string; message: string; type: string; read: number; createdAt: number }[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-muted">Updates about your bookings and account.</p>
        </div>
        {rows.some((n) => !n.read) && (
          <form action={markNotificationsReadAction}>
            <input type="hidden" name="id" value="all" />
            <button className="btn-outline rounded-full border border-line px-4 py-2 text-sm font-semibold text-brand hover:border-brand">Mark all read</button>
          </form>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">No notifications.</div>
      ) : (
        <ul className="space-y-3">
          {rows.map((n) => (
            <li key={n.id} className={`flex items-start justify-between gap-3 rounded-2xl border p-4 ${n.read ? "border-line bg-surface" : "border-brand/30 bg-brand-soft/50"}`}>
              <div>
                <p className="text-sm font-semibold text-ink">{n.title}</p>
                <p className="mt-0.5 text-sm text-muted">{n.message}</p>
                <p className="mt-1 text-xs text-muted">{formatDateTime(n.createdAt)}</p>
              </div>
              {!n.read && (
                <form action={markNotificationsReadAction}>
                  <input type="hidden" name="id" value={String(n.id)} />
                  <button className="shrink-0 text-xs font-semibold text-brand hover:underline">Mark read</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}