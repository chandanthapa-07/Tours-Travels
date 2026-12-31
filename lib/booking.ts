import crypto from "crypto";
import { getDb, nowSec } from "./db";
import { logAudit, createNotification } from "./audit";
import { emailTemplates, notifyEmail } from "./email";

export type CreateBookingInput = {
  customerId: string;
  packageId: string;
  travelDate: string;
  returnDate?: string;
  adults: number;
  children: number;
  rooms: number;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  specialRequirements?: string;
  emergencyContact?: string;
};

export type BookingResult =
  | { ok: true; bookingId: string; reference: string; totalPricePaise: number | null }
  | { ok: false; error: string };

function genReference(prefix: string) {
  const t = Date.now().toString(36).toUpperCase().slice(-6);
  const r = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `${prefix}-${t}${r}`;
}

export function calculatePrice(
  adultPricePaise: number | null,
  childPricePaise: number | null,
  adults: number,
  children: number
): number | null {
  if (adultPricePaise == null && childPricePaise == null) return null;
  return (adults * (adultPricePaise ?? 0)) + (children * (childPricePaise ?? 0));
}

export function createBooking(input: CreateBookingInput): BookingResult {
  const db = getDb();
  const pkg = db.prepare("SELECT * FROM packages WHERE id = ? AND published = 1").get(input.packageId) as
    | { id: string; name: string; destinationId: string | null; adultPricePaise: number | null; childPricePaise: number | null; maxParticipants: number | null; currency: string }
    | undefined;
  if (!pkg) return { ok: false, error: "Package not found or not available." };

  if (!input.travelDate) return { ok: false, error: "Travel date is required." };
  if (input.adults < 1) return { ok: false, error: "At least one adult is required." };
  if (input.children < 0) return { ok: false, error: "Invalid number of children." };

  const pax = input.adults + input.children;
  if (pkg.maxParticipants != null && pax > pkg.maxParticipants) {
    return { ok: false, error: `This package allows a maximum of ${pkg.maxParticipants} participants.` };
  }

  // Prevent duplicate submissions (same customer, package, travel date, still pending)
  const dup = db
    .prepare(
      "SELECT id FROM bookings WHERE customerId = ? AND packageId = ? AND travelDate = ? AND status = 'PENDING'"
    )
    .get(input.customerId, input.packageId, input.travelDate);
  if (dup) return { ok: false, error: "You already have a pending request for this package and date." };

  const total = calculatePrice(pkg.adultPricePaise, pkg.childPricePaise, input.adults, input.children);
  const dest = pkg.destinationId
    ? (db.prepare("SELECT name FROM destinations WHERE id = ?").get(pkg.destinationId) as { name: string } | undefined)
    : undefined;

  const id = crypto.randomUUID();
  const reference = genReference("BN");
  const now = nowSec();

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO bookings (id,reference,customerId,packageId,destinationId,packageName,destinationName,travelDate,returnDate,adults,children,rooms,contactName,contactPhone,contactEmail,specialRequirements,emergencyContact,totalPricePaise,currency,status,paymentStatus,createdAt,updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      id,
      reference,
      input.customerId,
      pkg.id,
      pkg.destinationId,
      pkg.name,
      dest?.name ?? null,
      input.travelDate,
      input.returnDate ?? null,
      input.adults,
      input.children,
      input.rooms,
      input.contactName ?? null,
      input.contactPhone ?? null,
      input.contactEmail ?? null,
      input.specialRequirements ?? null,
      input.emergencyContact ?? null,
      total,
      pkg.currency,
      "PENDING",
      "UNPAID",
      now,
      now
    );
    db.prepare(
      "INSERT INTO bookingStatusHistory (bookingId,status,note,changedBy,createdAt) VALUES (?,?,?,?,?)"
    ).run(id, "PENDING", "Booking request created", input.customerId, now);
    db.exec("COMMIT");
  } catch {
    db.exec("ROLLBACK");
    return { ok: false, error: "Could not create booking. Please try again." };
  }

  createNotification(
    input.customerId,
    "Booking request received",
    `Your request ${reference} for ${pkg.name} is pending confirmation.`,
    "BOOKING_CREATED"
  );
  logAudit(input.customerId, "booking.create", "booking", id, { reference, total });
  void notifyEmail(
    input.contactEmail,
    emailTemplates.bookingReceived(input.contactName || "there", reference),
    input.customerId
  );
  return { ok: true, bookingId: id, reference, totalPricePaise: total };
}

export const BOOKING_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "CONFIRMED",
  "REJECTED",
  "COMPLETED",
  "CANCELLATION_REQUESTED",
  "CANCELLED",
] as const;

export function changeBookingStatus(
  bookingId: string,
  status: string,
  actorId: string,
  note?: string
): boolean {
  const db = getDb();
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId) as
    | { id: string; customerId: string; status: string }
    | undefined;
  if (!booking) return false;
  const now = nowSec();
  db.prepare("UPDATE bookings SET status = ?, updatedAt = ? WHERE id = ?").run(status, now, bookingId);
  db.prepare(
    "INSERT INTO bookingStatusHistory (bookingId,status,note,changedBy,createdAt) VALUES (?,?,?,?,?)"
  ).run(bookingId, status, note ?? null, actorId, now);
  createNotification(
    booking.customerId,
    `Booking ${status.toLowerCase().replace(/_/g, " ")}`,
    `Your booking status is now ${status.toLowerCase().replace(/_/g, " ")}.`,
    "BOOKING_STATUS"
  );
  logAudit(actorId, "booking.status", "booking", bookingId, { status, note });
  const cust = db.prepare("SELECT name, email FROM users WHERE id = ?").get(booking.customerId) as
    | { name: string; email: string }
    | undefined;
  const ref = (db.prepare("SELECT reference FROM bookings WHERE id = ?").get(bookingId) as { reference: string } | undefined)?.reference;
  if (cust && ref) {
    void notifyEmail(cust.email, emailTemplates.bookingStatus(cust.name, ref, status), actorId);
  }
  return true;
}