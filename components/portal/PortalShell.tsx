"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import PortalNav, { type NavItem } from "@/components/portal/PortalNav";
import { logoutAction } from "@/app/actions";

type PortalShellProps = {
  items: NavItem[];
  userName: string;
  roleLabel: string;
  children: React.ReactNode;
};

export default function PortalShell({ items, userName, roleLabel, children }: PortalShellProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-cream">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-line bg-white transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
          <Image
            src="/images/Toursandtravls.jpg"
            alt="Bookingnear logo"
            width={40}
            height={40}
            className="h-9 w-9 rounded-lg object-cover ring-1 ring-line"
          />
          <span className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-ink">Bookingnear</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-brand">{roleLabel}</span>
          </span>
        </div>
        <div className="h-[calc(100vh-4rem)] overflow-y-auto p-3">
          <PortalNav items={items} />
          <form action={logoutAction} className="mt-4 border-t border-line pt-3">
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/70 hover:bg-red-50 hover:text-red-600"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h9" />
              </svg>
              Logout
            </button>
          </form>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink lg:hidden"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <Link href="/" className="hidden text-sm font-semibold text-brand sm:block">
              ← Back to website
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">{roleLabel}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
              {userName.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}