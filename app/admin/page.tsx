export const instant = false;
import { getSessionUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

export default async function DashboardPage() {
  const user = await getSessionUser();
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <form action={logoutAction}><button className="text-sm text-blue-700">Logout</button></form>
        </div>
        <p className="mt-2 text-slate-600">Your bookings and profile will appear here.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="bg-white rounded-xl p-4 shadow-sm">Total Bookings: 0</div>
          <div className="bg-white rounded-xl p-4 shadow-sm">Upcoming: 0</div>
          <div className="bg-white rounded-xl p-4 shadow-sm">Completed: 0</div>
        </div>
      </div>
    </div>
  );
}
