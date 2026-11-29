import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 text-center shadow-[0_24px_60px_-24px_rgba(23,43,58,0.25)]">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </span>
        <h1 className="mt-4 text-2xl font-bold text-ink">Forgot password</h1>
        <p className="mt-2 text-sm text-muted">
          Password reset by email requires our email provider integration, which
          is coming soon. Please contact us for help accessing your account.
        </p>
        <Link
          href="/login"
          className="btn-primary mt-6 inline-flex rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white"
        >
          Back to login
        </Link>
      </div>
    </div>
  );
}