import { requireRole } from "@/lib/roles";
import PortalShell from "@/components/portal/PortalShell";
import type { NavItem } from "@/components/portal/PortalNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["CUSTOMER"]);
  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview", icon: "grid" },
    { href: "/dashboard/destinations", label: "Explore Destinations", icon: "globe" },
    { href: "/dashboard/packages", label: "Travel Packages", icon: "box" },
    { href: "/dashboard/bookings", label: "My Bookings", icon: "ticket" },
    { href: "/dashboard/flights", label: "Flight Requests", icon: "plane" },
    { href: "/dashboard/payments", label: "Payments", icon: "wallet" },
    { href: "/dashboard/notifications", label: "Notifications", icon: "bell" },
    { href: "/dashboard/profile", label: "My Profile", icon: "user" },
  ];
  return (
    <PortalShell items={items} userName={user.name} roleLabel="Customer">
      {children}
    </PortalShell>
  );
}