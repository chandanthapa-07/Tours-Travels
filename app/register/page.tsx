import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { registerAction } from "@/app/actions";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 shadow-[0_24px_60px_-24px_rgba(23,43,58,0.25)]">
        <Image
          src="/images/Toursandtravls.jpg"
          alt="Bookingnear Travels & Tour logo"
          width={64}
          height={64}
          className="mx-auto h-16 w-16 rounded-2xl object-cover ring-1 ring-line"
        />
        <h1 className="mt-4 text-center text-2xl font-bold text-ink">Create your account</h1>
        <p className="mt-1 text-center text-sm text-muted">
          Join Bookingnear and start planning.
        </p>
        <form action={registerAction} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              required
              placeholder="Your name"
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70"
            />
          </div>
          <button
            type="submit"
            className="btn-primary w-full rounded-xl bg-brand py-3 text-sm font-semibold text-white"
          >
            Create Account
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}