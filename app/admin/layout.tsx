import { requireAdmin } from "@/lib/roles";
import PortalShell from "@/components/portal/PortalShell";
import type { NavItem } from "@/components/portal/PortalNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: "grid" },
    { href: "/admin/bookings", label: "Bookings", icon: "ticket" },
    { href: "/admin/customers", label: "Customers", icon: "users" },
    { href: "/admin/destinations", label: "Destinations", icon: "globe" },
    { href: "/admin/packages", label: "Packages", icon: "box" },
    { href: "/admin/flights", label: "Flights", icon: "plane" },
    { href: "/admin/payments", label: "Payments", icon: "wallet" },
    { href: "/admin/staff", label: "Staff", icon: "user" },
    { href: "/admin/reviews", label: "Reviews", icon: "star" },
    { href: "/admin/messages", label: "Messages", icon: "message" },
    { href: "/admin/content", label: "Website Content", icon: "image" },
    { href: "/admin/reports", label: "Reports", icon: "chart" },
    { href: "/admin/audit", label: "Audit Logs", icon: "settings" },
  ];
  return (
    <PortalShell items={items} userName={user.name} roleLabel={user.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"}>
      {children}
    </PortalShell>
  );
}