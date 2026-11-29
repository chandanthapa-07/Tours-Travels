import { requireRole } from "@/lib/roles";
import PortalShell from "@/components/portal/PortalShell";
import type { NavItem } from "@/components/portal/PortalNav";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["STAFF"]);
  const items: NavItem[] = [
    { href: "/staff", label: "My Bookings", icon: "ticket" },
  ];
  return (
    <PortalShell items={items} userName={user.name} roleLabel="Staff">
      {children}
    </PortalShell>
  );
}