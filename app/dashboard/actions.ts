"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import crypto from "crypto";
import { getDb, nowSec } from "@/lib/db";
import { requireUser } from "@/lib/roles";
import { createBooking } from "@/lib/booking";
import { logAudit, createNotification } from "@/lib/audit";

function str(fd: FormData, key: string) {
  return String(fd.get(key) || "").trim();
}

export async function updateProfileAction(fd: FormData) {
  const user = await requireUser();
  const name = str(fd, "name");
  const phone = str(fd, "phone");
  const address = str(fd, "address");
  if (!name) redirect("/dashboard/profile?error=name");
  getDb()
    .prepare("UPDATE users SET name = ?, phone = ?, address = ?, updatedAt = ? WHERE id = ?")
    .run(name, phone || null, address || null, nowSec(), user.id);
  logAudit(user.id, "profile.update", "user", user.id);
  revalidatePath("/dashboard/profile");
  redirect("/dashboard/profile?ok=1");
}

export async function changePasswordAction(fd: FormData) {
  const user = await requireUser();
  const current = str(fd, "current");
  const next = str(fd, "next");
  if (next.length < 6) redirect("/dashboard/profile?error=weak");
  const row = getDb().prepare("SELECT passwordHash FROM users WHERE id = ?").get(user.id) as
    | { passwordHash: string }
    | undefined;
  if (!row) redirect("/login");
  const [salt, hash] = row.passwordHash.split(":");
  const computed = crypto.scryptSync(current, salt, 64).toString("hex");
  if (!crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(computed, "hex"))) {
    redirect("/dashboard/profile?error=current");
  }
  const newSalt = crypto.randomBytes(16).toString("hex");
  const newHash = `${newSalt}:${crypto.scryptSync(next, newSalt, 64).toString("hex")}`;
  getDb().prepare("UPDATE users SET passwordHash = ?, updatedAt = ? WHERE id = ?").run(newHash, nowSec(), user.id);
  logAudit(user.id, "profile.password", "user", user.id);
  revalidatePath("/dashboard/profile");
  redirect("/dashboard/profile?ok=pw");
}

export async function createBookingAction(fd: FormData) {
  const user = await requireUser();
  const packageId = str(fd, "packageId");
  const travelDate = str(fd, "travelDate");
  const returnDate = str(fd, "returnDate");
  const adults = parseInt(str(fd, "adults") || "1", 10);
  const children = parseInt(str(fd, "children") || "0", 10);
  const rooms = parseInt(str(fd, "rooms") || "1", 10);
  const result = createBooking({
    customerId: user.id,
    packageId,
    travelDate,
    returnDate: returnDate || undefined,
    adults,
    children,
    rooms,
    contactName: str(fd, "contactName") || user.name,
    contactPhone: str(fd, "contactPhone"),
    contactEmail: str(fd, "contactEmail") || user.email,
    specialRequirements: str(fd, "specialRequirements"),
    emergencyContact: str(fd, "emergencyContact"),
  });
  if (!result.ok) {
    redirect(`/dashboard/bookings/new?package=${packageId}&error=${encodeURIComponent(result.error)}`);
  }
  redirect(`/dashboard/bookings?created=${result.reference}`);
}

export async function cancelBookingAction(fd: FormData) {
  const user = await requireUser();
  const bookingId = str(fd, "bookingId");
  const db = getDb();
  const booking = db.prepare("SELECT customerId, status FROM bookings WHERE id = ?").get(bookingId) as
    | { customerId: string; status: string }
    | undefined;
  if (!booking || booking.customerId !== user.id) redirect("/dashboard/bookings?error=forbidden");
  if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
    redirect("/dashboard/bookings?error=notcancellable");
  }
  const now = nowSec();
  db.prepare("UPDATE bookings SET status = 'CANCELLATION_REQUESTED', updatedAt = ? WHERE id = ?").run(now, bookingId);
  db.prepare(
    "INSERT INTO bookingStatusHistory (bookingId,status,note,changedBy,createdAt) VALUES (?,?,?,?,?)"
  ).run(bookingId, "CANCELLATION_REQUESTED", "Cancellation requested by customer", user.id, now);
  logAudit(user.id, "booking.cancel_request", "booking", bookingId);
  revalidatePath("/dashboard/bookings");
  redirect("/dashboard/bookings?ok=cancel");
}

export async function createFlightEnquiryAction(fd: FormData) {
  const user = await requireUser();
  const db = getDb();
  const id = crypto.randomUUID();
  const reference = `FL-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.random()
    .toString(36)
    .toUpperCase()
    .slice(2, 5)}`;
  const now = nowSec();
  db.prepare(
    `INSERT INTO flightEnquiries (id,reference,customerId,tripType,fromCity,toCity,departureDate,returnDate,adults,children,infants,cabinClass,preferredAirline,requirements,status,createdAt,updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    id,
    reference,
    user.id,
    str(fd, "tripType") || "ROUND",
    str(fd, "fromCity"),
    str(fd, "toCity"),
    str(fd, "departureDate"),
    str(fd, "returnDate") || null,
    parseInt(str(fd, "adults") || "1", 10),
    parseInt(str(fd, "children") || "0", 10),
    parseInt(str(fd, "infants") || "0", 10),
    str(fd, "cabinClass") || "Economy",
    str(fd, "preferredAirline") || null,
    str(fd, "requirements") || null,
    "NEW",
    now,
    now
  );
  createNotification(user.id, "Flight request received", `Your flight enquiry ${reference} is being reviewed.`, "FLIGHT");
  logAudit(user.id, "flight.create", "flightEnquiry", id, { reference });
  revalidatePath("/dashboard/flights");
  redirect("/dashboard/flights?ok=1");
}

export async function markNotificationsReadAction(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const db = getDb();
  if (id === "all") {
    db.prepare("UPDATE notifications SET read = 1 WHERE userId = ?").run(user.id);
  } else {
    db.prepare("UPDATE notifications SET read = 1 WHERE id = ? AND userId = ?").run(id, user.id);
  }
  revalidatePath("/dashboard/notifications");
}

export async function submitReviewAction(fd: FormData) {
  const user = await requireUser();
  const bookingId = str(fd, "bookingId");
  const rating = Math.min(5, Math.max(1, parseInt(str(fd, "rating") || "5", 10)));
  const comment = str(fd, "comment");
  const db = getDb();
  const booking = db.prepare("SELECT customerId, status FROM bookings WHERE id = ?").get(bookingId) as
    | { customerId: string; status: string }
    | undefined;
  if (!booking || booking.customerId !== user.id) redirect("/dashboard/bookings?error=forbidden");
  if (!["CONFIRMED", "COMPLETED"].includes(booking.status)) {
    redirect("/dashboard/bookings?error=notreviewable");
  }
  const existing = db.prepare("SELECT id FROM reviews WHERE bookingId = ? AND customerId = ?").get(bookingId, user.id);
  if (existing) redirect("/dashboard/bookings?error=alreadyreviewed");
  db.prepare(
    "INSERT INTO reviews (id,customerId,bookingId,rating,comment,status,featured,createdAt) VALUES (?,?,?,?,?,?,?,?)"
  ).run(crypto.randomUUID(), user.id, bookingId, rating, comment || null, "PENDING", 0, nowSec());
  logAudit(user.id, "review.create", "review", bookingId, { rating });
  revalidatePath("/dashboard/bookings");
  redirect("/dashboard/bookings?ok=review");
}