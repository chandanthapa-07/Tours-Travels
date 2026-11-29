export const instant = false;
import { getSessionUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || !["SUPER_ADMIN","ADMIN"].includes(user.role)) redirect("/login");
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <form action={logoutAction}><button className="text-sm text-blue-700">Logout</button></form>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">Bookings: 0</div>
          <div className="bg-white rounded-xl p-4 shadow-sm">Customers: 0</div>
          <div className="bg-white rounded-xl p-4 shadow-sm">Revenue: NPR 0</div>
          <div className="bg-white rounded-xl p-4 shadow-sm">Pending: 0</div>
        </div>
      </div>
    </div>
  );
}
