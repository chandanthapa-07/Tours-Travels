export const instant = false;
import { getSessionUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

export default async function StaffPage() {
  const user = await getSessionUser();
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Staff Portal</h1>
          <form action={logoutAction}><button className="text-sm text-blue-700">Logout</button></form>
        </div>
        <p className="mt-2 text-slate-600">Welcome {user?.name}</p>
      </div>
    </div>
  );
}
