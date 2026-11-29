import Image from "next/image";
import { registerAction } from "@/app/actions";
import Link from "next/link";

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow p-8">
        <Image src="/images/Toursandtravls.jpg" alt="Bookingnear Travels & Tour Logo" width={64} height={64} className="mx-auto h-16 w-16 rounded-full object-contain" />
        <h1 className="mt-4 text-2xl font-bold text-center text-slate-900">Register</h1>
        <form action={registerAction} className="mt-6 space-y-4">
          <input name="name" required placeholder="Full name" className="w-full border rounded-lg px-3 py-2" />
          <input name="email" type="email" required placeholder="Email" className="w-full border rounded-lg px-3 py-2" />
          <input name="password" type="password" required placeholder="Password (min 6)" className="w-full border rounded-lg px-3 py-2" />
          <button type="submit" className="w-full bg-blue-700 text-white rounded-lg py-2 font-semibold">Create Account</button>
        </form>
        <p className="mt-4 text-sm text-center">Have account? <Link href="/login" className="text-blue-700">Login</Link></p>
      </div>
    </div>
  );
}
