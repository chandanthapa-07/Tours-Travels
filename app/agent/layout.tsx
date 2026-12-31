import { requireRole } from "@/lib/roles";
import PortalShell from "@/components/portal/PortalShell";
import type { NavItem } from "@/components/portal/PortalNav";

export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["TRAVEL_AGENT"]);
  const items: NavItem[] = [{ href: "/agent", label: "Assigned Bookings", icon: "ticket" }];
  return (
    <PortalShell items={items} userName={user.name} roleLabel="Travel Agent">
      {children}
    </PortalShell>
  );
}