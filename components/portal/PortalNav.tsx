"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

export type NavItem = {
  href: string;
  label: string;
  icon:
    | "grid"
    | "users"
    | "box"
    | "ticket"
    | "wallet"
    | "bell"
    | "user"
    | "chart"
    | "settings"
    | "message"
    | "star"
    | "globe"
    | "image"
    | "headset"
    | "plane";
};

export default function PortalNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((it) => {
        const active = pathname === it.href || pathname.startsWith(it.href + "/");
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-brand text-white"
                : "text-ink/80 hover:bg-brand-soft hover:text-brand"
            }`}
          >
            <Icon name={it.icon} className="h-5 w-5 shrink-0" />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}