"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireRole } from "@/lib/roles";
import { changeBookingStatus, BOOKING_STATUSES } from "@/lib/booking";

export async function staffUpdateStatusAction(fd: FormData) {
  const user = await requireRole(["STAFF"]);
  const id = String(fd.get("bookingId") || "");
  const status = String(fd.get("status") || "");
  const note = String(fd.get("note") || "");
  const booking = getDb().prepare("SELECT assignedStaffId FROM bookings WHERE id = ?").get(id) as
    | { assignedStaffId: string | null }
    | undefined;
  if (!booking || booking.assignedStaffId !== user.id) redirect("/staff?error=forbidden");
  if (!BOOKING_STATUSES.includes(status as never)) redirect("/staff?error=status");
  changeBookingStatus(id, status, user.id, note || undefined);
  revalidatePath("/staff");
  redirect("/staff?ok=1");
}