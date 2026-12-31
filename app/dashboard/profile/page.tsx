import { getSessionUser } from "@/lib/auth";
import { requireRole } from "@/lib/roles";
import { updateProfileAction, changePasswordAction } from "@/app/dashboard/actions";
import { formatDate } from "@/lib/money";

export const instant = false;

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requireRole(["CUSTOMER"]);
  const user = await getSessionUser();
  if (!user) return null;
  const sp = await searchParams;

  const field = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink";
  const label = "mb-1.5 block text-xs font-semibold text-ink";
  const errorMsg =
    sp.error === "name" ? "Name is required." :
    sp.error === "weak" ? "Password must be at least 6 characters." :
    sp.error === "current" ? "Current password is incorrect." : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">My profile</h1>
        <p className="mt-1 text-muted">Manage your personal information and security.</p>
      </div>

      {sp.ok && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{sp.ok === "pw" ? "Password updated." : "Profile updated."}</div>}
      {errorMsg && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}

      <div className="rounded-2xl border border-line bg-surface p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white">{user.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <p className="text-lg font-bold text-ink">{user.name}</p>
            <p className="text-sm text-muted">{user.email}</p>
            <p className="mt-1 text-xs text-muted">Member since {formatDate(user.createdAt)} · Status: {user.status}</p>
          </div>
        </div>
      </div>

      <form action={updateProfileAction} className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-bold text-ink">Personal information</h2>
        <div>
          <label className={label} htmlFor="name">Full name</label>
          <input id="name" name="name" defaultValue={user.name} required className={field} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="phone">Phone</label>
            <input id="phone" name="phone" defaultValue={user.phone || ""} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="email">Email (fixed)</label>
            <input id="email" value={user.email} disabled className={`${field} disabled:bg-cream disabled:text-muted`} />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="address">Address</label>
          <input id="address" name="address" defaultValue={user.address || ""} className={field} />
        </div>
        <button className="btn-primary rounded-xl bg-brand px-8 py-3 text-sm font-semibold text-white">Save changes</button>
      </form>

      <form action={changePasswordAction} className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-bold text-ink">Change password</h2>
        <div>
          <label className={label} htmlFor="current">Current password</label>
          <input id="current" name="current" type="password" required className={field} />
        </div>
        <div>
          <label className={label} htmlFor="next">New password</label>
          <input id="next" name="next" type="password" required className={field} />
        </div>
        <button className="btn-outline rounded-xl border border-line px-8 py-3 text-sm font-semibold text-brand hover:border-brand">Update password</button>
      </form>
    </div>
  );
}