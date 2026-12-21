"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import crypto from "crypto";
import { getDb, nowSec } from "@/lib/db";
import { requireAdmin, requireRole } from "@/lib/roles";
import { changeBookingStatus } from "@/lib/booking";
import { logAudit, createNotification } from "@/lib/audit";
import { toPaise } from "@/lib/money";
import {
  createPackage as fsoCreatePackage,
  updatePackage as fsoUpdatePackage,
  type PackageDoc,
} from "@/lib/firestore-service";

function str(fd: FormData, key: string) {
  return String(fd.get(key) || "").trim();
}
function int(fd: FormData, key: string, dflt = 0) {
  const v = parseInt(str(fd, key), 10);
  return Number.isFinite(v) ? v : dflt;
}
function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function back(path: string, params: Record<string, string> = {}) {
  const q = new URLSearchParams(params).toString();
  redirect(q ? `${path}?${q}` : path);
}

/* ---------------- Destinations ---------------- */
export async function saveDestinationAction(fd: FormData) {
  const user = await requireAdmin();
  const db = getDb();
  const id = str(fd, "id") || crypto.randomUUID();
  const name = str(fd, "name");
  if (!name) back("/admin/destinations", { error: "name" });
  let slug = slugify(str(fd, "slug") || name);
  const dup = db.prepare("SELECT id FROM destinations WHERE slug = ? AND id != ?").get(slug, id);
  if (dup) slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
  const now = nowSec();
  const fields = {
    name,
    slug,
    country: str(fd, "country") || null,
    region: str(fd, "region") || null,
    description: str(fd, "description") || null,
    fullDescription: str(fd, "fullDescription") || null,
    image: str(fd, "image") || "/images/pokhara.jpg",
    category: str(fd, "category") || "Domestic",
    featured: int(fd, "featured"),
    published: int(fd, "published", 1),
  };
  const exists = db.prepare("SELECT id FROM destinations WHERE id = ?").get(id);
  if (exists) {
    db.prepare(
      `UPDATE destinations SET name=?,slug=?,country=?,region=?,description=?,fullDescription=?,image=?,category=?,featured=?,published=?,updatedAt=? WHERE id=?`
    ).run(fields.name, fields.slug, fields.country, fields.region, fields.description, fields.fullDescription, fields.image, fields.category, fields.featured, fields.published, now, id);
    logAudit(user.id, "destination.update", "destination", id);
  } else {
    db.prepare(
      `INSERT INTO destinations (id,name,slug,country,region,description,fullDescription,image,category,featured,published,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(id, fields.name, fields.slug, fields.country, fields.region, fields.description, fields.fullDescription, fields.image, fields.category, fields.featured, fields.published, now, now);
    logAudit(user.id, "destination.create", "destination", id);
  }
  revalidatePath("/admin/destinations");
  back("/admin/destinations", { ok: "saved" });
}

export async function deleteDestinationAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const active = getDb().prepare("SELECT COUNT(*) c FROM bookings WHERE destinationId = ? AND status IN ('PENDING','CONFIRMED')").get(id) as { c: number };
  if (active.c > 0) back("/admin/destinations", { error: "has_bookings" });
  getDb().prepare("DELETE FROM destinations WHERE id = ?").run(id);
  logAudit(user.id, "destination.delete", "destination", id);
  revalidatePath("/admin/destinations");
  back("/admin/destinations", { ok: "deleted" });
}

export async function toggleDestinationAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const field = str(fd, "field"); // published | featured
  const value = int(fd, "value");
  if (field === "published") getDb().prepare("UPDATE destinations SET published=?, updatedAt=? WHERE id=?").run(value, nowSec(), id);
  else if (field === "featured") getDb().prepare("UPDATE destinations SET featured=?, updatedAt=? WHERE id=?").run(value, nowSec(), id);
  logAudit(user.id, `destination.${field}`, "destination", id, { value });
  revalidatePath("/admin/destinations");
  back("/admin/destinations");
}

/* ---------------- Packages ---------------- */
export async function savePackageAction(fd: FormData) {
  const user = await requireAdmin();
  const db = getDb();
  const id = str(fd, "id") || crypto.randomUUID();
  const name = str(fd, "name");
  if (!name) back("/admin/packages", { error: "name" });
  let slug = slugify(str(fd, "slug") || name);
  if (db.prepare("SELECT id FROM packages WHERE slug = ? AND id != ?").get(slug, id)) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
  }
  const now = nowSec();
  const adult = int(fd, "adultPrice");
  const child = int(fd, "childPrice");
  const fields = [
    name, slug, str(fd, "destinationId") || null, str(fd, "shortDescription") || null,
    str(fd, "description") || null, str(fd, "coverImage") || "/images/pkg-kathmandu.jpg",
    int(fd, "durationDays", 1), int(fd, "durationNights", 0),
    adult > 0 ? toPaise(adult) : null, child > 0 ? toPaise(child) : null,
    str(fd, "currency") || "NPR", int(fd, "maxParticipants", 20), int(fd, "minParticipants", 1),
    str(fd, "accommodation") || null, str(fd, "transportation") || null, str(fd, "meals") || null,
    str(fd, "inclusions") || null, str(fd, "exclusions") || null, str(fd, "itinerary") || null,
    str(fd, "cancellationPolicy") || null, int(fd, "featured"), int(fd, "published", 1),
  ];
  const exists = db.prepare("SELECT id FROM packages WHERE id = ?").get(id);
  if (exists) {
    db.prepare(
      `UPDATE packages SET name=?,slug=?,destinationId=?,shortDescription=?,description=?,coverImage=?,durationDays=?,durationNights=?,adultPricePaise=?,childPricePaise=?,currency=?,maxParticipants=?,minParticipants=?,accommodation=?,transportation=?,meals=?,inclusions=?,exclusions=?,itinerary=?,cancellationPolicy=?,featured=?,published=?,updatedAt=? WHERE id=?`
    ).run(...fields, now, id);
    logAudit(user.id, "package.update", "package", id);
  } else {
    db.prepare(
      `INSERT INTO packages (id,name,slug,destinationId,shortDescription,description,coverImage,durationDays,durationNights,adultPricePaise,childPricePaise,currency,maxParticipants,minParticipants,accommodation,transportation,meals,inclusions,exclusions,itinerary,cancellationPolicy,featured,published,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(id, ...fields, now, now);
    logAudit(user.id, "package.create", "package", id);
  }
  // Mirror to Firestore so real-time listeners update the website/Android.
  try {
    const pkg = db.prepare("SELECT * FROM packages WHERE id = ?").get(id) as Record<string, unknown>;
    const firestoreFields: Record<string, unknown> = {
      name: pkg.name,
      slug: pkg.slug,
      destinationId: pkg.destinationId ?? null,
      shortDescription: pkg.shortDescription ?? null,
      description: pkg.description ?? null,
      coverImage: pkg.coverImage ?? "/images/pkg-kathmandu.jpg",
      durationDays: Number(pkg.durationDays ?? 1),
      durationNights: Number(pkg.durationNights ?? 0),
      adultPricePaise: pkg.adultPricePaise != null ? Number(pkg.adultPricePaise) : null,
      childPricePaise: pkg.childPricePaise != null ? Number(pkg.childPricePaise) : null,
      currency: pkg.currency ?? "NPR",
      maxParticipants: pkg.maxParticipants != null ? Number(pkg.maxParticipants) : null,
      minParticipants: pkg.minParticipants != null ? Number(pkg.minParticipants) : null,
      accommodation: pkg.accommodation ?? null,
      transportation: pkg.transportation ?? null,
      meals: pkg.meals ?? null,
      inclusions: pkg.inclusions ?? null,
      exclusions: pkg.exclusions ?? null,
      itinerary: pkg.itinerary ?? null,
      cancellationPolicy: pkg.cancellationPolicy ?? null,
      featured: Number(pkg.featured ?? 0),
      published: Number(pkg.published ?? 1),
      archived: 0,
      sqliteId: id,
    };
    if (exists) await fsoUpdatePackage(user, id, firestoreFields as Partial<PackageDoc>);
    else await fsoCreatePackage(user, { ...firestoreFields, id } as Parameters<typeof fsoCreatePackage>[1]);
  } catch (e) {
    // Firestore sync is best-effort for legacy SQLite rows; log and continue so
    // the existing SQLite functionality is never broken.
    console.error("[firestore] package sync failed for", id, e);
  }
  revalidatePath("/admin/packages");
  back("/admin/packages", { ok: "saved" });
}

export async function deletePackageAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const active = getDb().prepare("SELECT COUNT(*) c FROM bookings WHERE packageId = ? AND status IN ('PENDING','CONFIRMED')").get(id) as { c: number };
  if (active.c > 0) back("/admin/packages", { error: "has_bookings" });
  getDb().prepare("DELETE FROM packages WHERE id = ?").run(id);
  logAudit(user.id, "package.delete", "package", id);
  revalidatePath("/admin/packages");
  back("/admin/packages", { ok: "deleted" });
}

export async function togglePackageAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const field = str(fd, "field");
  const value = int(fd, "value");
  if (field === "published") getDb().prepare("UPDATE packages SET published=?, updatedAt=? WHERE id=?").run(value, nowSec(), id);
  else if (field === "featured") getDb().prepare("UPDATE packages SET featured=?, updatedAt=? WHERE id=?").run(value, nowSec(), id);
  logAudit(user.id, `package.${field}`, "package", id, { value });
  revalidatePath("/admin/packages");
  back("/admin/packages");
}

/* ---------------- Bookings ---------------- */
export async function updateBookingStatusAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "bookingId");
  const status = str(fd, "status");
  const note = str(fd, "note");
  const changed = changeBookingStatus(id, status, user.id, note || undefined);
  if (changed) {
    // Mirror the status transition to Firestore for real-time customer dashboards.
    try {
      // Privileged enforcement is already applied by requireAdmin above.
      const { getFirestoreDb } = await import("@/lib/firebase");
      const { doc, updateDoc, serverTimestamp } = await import("firebase/firestore");
      await updateDoc(doc(getFirestoreDb(), "bookings", id), {
        status,
        updatedAt: serverTimestamp(),
        adminNote: note ?? null,
      }).catch(() => undefined);
    } catch (e) {
      console.error("[firestore] booking status sync failed for", id, e);
    }
    revalidatePath("/admin/bookings");
    back("/admin/bookings", { ok: "status" });
  }
  back("/admin/bookings", { error: "notfound" });
}

export async function assignBookingStaffAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "bookingId");
  const staffId = str(fd, "staffId") || null;
  getDb().prepare("UPDATE bookings SET assignedStaffId = ?, updatedAt = ? WHERE id = ?").run(staffId, nowSec(), id);
  logAudit(user.id, "booking.assign", "booking", id, { staffId });
  revalidatePath("/admin/bookings");
  back("/admin/bookings", { ok: "assigned" });
}

/* ---------------- Payments ---------------- */
export async function recordPaymentAction(fd: FormData) {
  const user = await requireAdmin();
  const db = getDb();
  const bookingId = str(fd, "bookingId") || null;
  const amountNpr = parseFloat(str(fd, "amount") || "0");
  if (!(amountNpr > 0)) back("/admin/payments", { error: "amount" });
  const id = crypto.randomUUID();
  const reference = `PAY-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.random().toString(36).toUpperCase().slice(2, 5)}`;
  const now = nowSec();
  const booking = bookingId ? (db.prepare("SELECT customerId, currency FROM bookings WHERE id = ?").get(bookingId) as { customerId: string; currency: string } | undefined) : undefined;
  const method = str(fd, "method") || "CASH";
  const note = str(fd, "note") || "Recorded by admin";
  db.prepare(
    `INSERT INTO payments (id,reference,bookingId,customerId,amountPaise,currency,method,status,transactionRef,recordedBy,note,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(id, reference, bookingId, booking?.customerId ?? null, toPaise(amountNpr), booking?.currency || "NPR", method, "PAID", str(fd, "transactionRef") || null, user.id, note, now, now);
  if (bookingId) {
    db.prepare("UPDATE bookings SET paymentStatus = 'PAID', updatedAt = ? WHERE id = ?").run(now, bookingId);
    if (booking) createNotification(booking.customerId, "Payment recorded", `A payment of NPR ${amountNpr} was recorded for your booking.`, "PAYMENT");
  }
  logAudit(user.id, "payment.record", "payment", id, { reference, amountPaise: toPaise(amountNpr), bookingId, recordedBy: user.id });
  revalidatePath("/admin/payments");
  back("/admin/payments", { ok: "payment" });
}

/* ---------------- Flights ---------------- */
export async function updateFlightStatusAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status");
  getDb().prepare("UPDATE flightEnquiries SET status = ?, updatedAt = ? WHERE id = ?").run(status, nowSec(), id);
  logAudit(user.id, "flight.status", "flightEnquiry", id, { status });
  revalidatePath("/admin/flights");
  back("/admin/flights", { ok: "status" });
}

/* ---------------- Customers ---------------- */
export async function toggleCustomerStatusAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status"); // ACTIVE | DISABLED
  getDb().prepare("UPDATE users SET status = ?, updatedAt = ? WHERE id = ? AND role = 'CUSTOMER'").run(status, nowSec(), id);
  logAudit(user.id, "customer.status", "user", id, { status });
  revalidatePath("/admin/customers");
  back("/admin/customers", { ok: "status" });
}

/* ---------------- Staff ---------------- */
export async function createStaffAction(fd: FormData) {
  const user = await requireRole(["SUPER_ADMIN", "ADMIN"]);
  const name = str(fd, "name");
  const email = str(fd, "email");
  const password = str(fd, "password");
  const role = str(fd, "role") || "STAFF";
  if (!name || !email || password.length < 6) back("/admin/staff", { error: "invalid" });
  if (getDb().prepare("SELECT id FROM users WHERE email = ?").get(email)) back("/admin/staff", { error: "exists" });
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
  const id = crypto.randomUUID();
  const now = nowSec();
  getDb().prepare(
    "INSERT INTO users (id,name,email,passwordHash,role,status,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?)"
  ).run(id, name, email, hash, role, "ACTIVE", now, now);
  logAudit(user.id, "staff.create", "user", id, { role });
  revalidatePath("/admin/staff");
  back("/admin/staff", { ok: "created" });
}

/* ---------------- Reviews & Messages ---------------- */
export async function moderateReviewAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status");
  getDb().prepare("UPDATE reviews SET status = ? WHERE id = ?").run(status, id);
  logAudit(user.id, "review.moderate", "review", id, { status });
  revalidatePath("/admin/reviews");
  back("/admin/reviews");
}

export async function updateMessageStatusAction(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status");
  getDb().prepare("UPDATE contactEnquiries SET status = ? WHERE id = ?").run(status, id);
  logAudit(user.id, "message.status", "contactEnquiry", id, { status });
  revalidatePath("/admin/messages");
  back("/admin/messages");
}

/* ---------------- Website content ---------------- */
export async function saveContentAction(fd: FormData) {
  const user = await requireAdmin();
  const key = str(fd, "key");
  const value = str(fd, "value");
  if (!key) back("/admin/content");
  const now = nowSec();
  const exists = getDb().prepare("SELECT key FROM websiteContent WHERE key = ?").get(key);
  if (exists) getDb().prepare("UPDATE websiteContent SET value = ?, updatedAt = ? WHERE key = ?").run(value, now, key);
  else getDb().prepare("INSERT INTO websiteContent (key,value,updatedAt) VALUES (?,?,?)").run(key, value, now);
  logAudit(user.id, "content.save", "websiteContent", key);
  revalidatePath("/admin/content");
  back("/admin/content", { ok: "saved" });
}