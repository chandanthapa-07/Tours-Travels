import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  runTransaction,
  type Transaction,
  type DocumentReference,
  type DocumentData,
} from "firebase/firestore";
import { getFirestoreDb } from "./firebase";
import type { Role, SafeUser } from "./auth";
import { verifyIdToken } from "./firebase-token";

// Client SDK Firestore (functional API). This service is a trusted SERVER-side
// library; its writes are authorized by the service layer (caller role, recomputed
// prices, idempotency, locks). firestore.rules denies DIRECT client writes to
// bookings; the web's live booking path remains SQLite (lib/booking.ts). If a
// deployment requires rule-bypassing server writes, invoke this service with the
// Admin SDK (see lib/firebase-admin-firestore.ts) and the Admin OO API.
function getDb() {
  return getFirestoreDb();
}

export const PACKAGES_COLLECTION = "packages";
export const BOOKINGS_COLLECTION = "bookings";
export const BOOKING_EVENTS_COLLECTION = "bookingEvents";
export const USERS_COLLECTION = "users";
export const IDEMPOTENCY_COLLECTION = "idempotency";
export const BOOKING_LOCK_COLLECTION = "bookingLocks";
export const PACKAGE_SLUG_LOCK_COLLECTION = "packageSlugLocks";

export const BOOKING_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "CONFIRMED",
  "REJECTED",
  "COMPLETED",
  "CANCELLATION_REQUESTED",
  "CANCELLED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PENDING: ["UNDER_REVIEW", "REJECTED", "CANCELLED"],
  UNDER_REVIEW: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  REJECTED: [],
  COMPLETED: [],
  CANCELLATION_REQUESTED: ["CONFIRMED", "CANCELLED"],
  CANCELLED: [],
};

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Not authorized") {
    super(message);
    this.name = "ForbiddenError";
  }
}

function assertAdmin(user: SafeUser): void {
  if (user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") throw new ForbiddenError("Admin only.");
}
function assertStaff(user: SafeUser): void {
  if (!["SUPER_ADMIN", "ADMIN", "STAFF"].includes(user.role)) throw new ForbiddenError("Staff only.");
}
export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

function nowMillis() {
  return Date.now();
}


/**
 * Request fingerprint: a stable hash of the semantically relevant booking
 * inputs. Used to detect idempotency-key reuse with a different request.
 */
export function bookingFingerprint(input: {
  packageId: string;
  travelDate: string | null | undefined;
  returnDate?: string | null;
  adults: number;
  children: number;
  rooms: number;
}): string {
  const canonical = JSON.stringify({
    p: input.packageId,
    d: input.travelDate ?? "",
    r: input.returnDate ?? "",
    a: input.adults,
    c: input.children,
    rm: input.rooms,
  });
  // Deterministic, non-cryptographic-but-stable fingerprint; HMAC would need a
  // server secret kept here. SHA-256 is fine for equality checking.
  return createHash("sha256").update(canonical).digest("hex");
}

import { createHash } from "crypto";

export interface IdempotentRecord {
  result?: unknown;
  fingerprint?: string;
  uid?: string;
  createdAt?: unknown;
}

/**
 * Run a mutation inside a Firestore transaction with idempotency guard.
 * The idempotency document is used as the transaction lock: if it exists, we
 * either return the prior result (same fingerprint) or reject (different).
 */
export async function runIdempotentMutation<T>(opts: {
  uid: string;
  idempotencyKey: string;
  fingerprint: string;
  build: (txn: Transaction) => Promise<{ idemRef: DocumentReference; bookingRef: DocumentReference; result: T }>;
  readExisting?: (txn: Transaction) => Promise<IdempotentRecord | null>;
}): Promise<{ result: T; replayed: boolean }> {
  return runTransaction(getDb(), async (txn) => {
    if (opts.readExisting) {
      const existing = await opts.readExisting(txn);
      if (existing) {
        if (existing.fingerprint && existing.fingerprint !== opts.fingerprint) {
          throw new ConflictError("Idempotency key reused with a different request.");
        }
        if (existing.uid && existing.uid !== opts.uid) {
          throw new ForbiddenError("Idempotency key belongs to a different user.");
        }
        if (existing.result) return { result: existing.result as T, replayed: true };
      }
    }
    const { idemRef, result } = await opts.build(txn);
    txn.set(
      idemRef,
      {
        result,
        fingerprint: opts.fingerprint,
        uid: opts.uid,
        createdAt: serverTimestamp(),
      },
      { merge: true },
    );
    return { result, replayed: false };
  });
}

export interface PackageDoc extends DocumentData {
  name: string;
  slug: string;
  destinationId: string | null;
  shortDescription: string | null;
  description: string | null;
  coverImage: string;
  durationDays: number;
  durationNights: number;
  adultPricePaise: number | null;
  childPricePaise: number | null;
  currency: string;
  maxParticipants: number | null;
  minParticipants: number | null;
  accommodation: string | null;
  transportation: string | null;
  meals: string | null;
  inclusions: string | null;
  exclusions: string | null;
  itinerary: string | null;
  cancellationPolicy: string | null;
  featured: number;
  published: number;
  archived: number;
  sqliteId: string | null;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface BookingDoc extends DocumentData {
  reference: string;
  customerId: string;
  customerEmail: string | null;
  customerName: string | null;
  packageId: string | null;
  packageName: string | null;
  destinationId: string | null;
  destinationName: string | null;
  travelDate: string;
  returnDate: string | null;
  adults: number;
  children: number;
  rooms: number;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  specialRequirements: string | null;
  emergencyContact: string | null;
  totalPricePaise: number | null;
  currency: string;
  status: BookingStatus;
  paymentStatus: string;
  assignedStaffId: string | null;
  adminNote: string | null;
  sqliteId: string | null;
  idempotencyKey: string | null;
  history: Array<{
    status: BookingStatus;
    previous: BookingStatus | null;
    changedBy: string;
    changedByRole: Role | null;
    note: string | null;
    at: string;
  }>;
  createdAt: unknown;
  updatedAt: unknown;
}

export function buildPackageFields(input: {
  id: string;
  name: string;
  slug: string;
  destinationId?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  coverImage?: string;
  durationDays?: number;
  durationNights?: number;
  adultPrice?: number | null;
  childPrice?: number | null;
  currency?: string;
  maxParticipants?: number | null;
  minParticipants?: number | null;
  accommodation?: string | null;
  transportation?: string | null;
  meals?: string | null;
  inclusions?: string | null;
  exclusions?: string | null;
  itinerary?: string | null;
  cancellationPolicy?: string | null;
  featured?: number;
  published?: number;
  sqliteId?: string | null;
}): PackageDoc {
  const now = nowMillis();
  const fields: PackageDoc = {
    name: input.name,
    slug: input.slug,
    destinationId: input.destinationId ?? null,
    shortDescription: input.shortDescription ?? null,
    description: input.description ?? null,
    coverImage: input.coverImage ?? "/images/pkg-kathmandu.jpg",
    durationDays: input.durationDays ?? 1,
    durationNights: input.durationNights ?? 0,
    adultPricePaise:
      input.adultPrice != null && input.adultPrice > 0 ? Math.round(input.adultPrice * 100) : null,
    childPricePaise:
      input.childPrice != null && input.childPrice > 0 ? Math.round(input.childPrice * 100) : null,
    currency: input.currency ?? "NPR",
    maxParticipants: input.maxParticipants ?? null,
    minParticipants: input.minParticipants ?? null,
    accommodation: input.accommodation ?? null,
    transportation: input.transportation ?? null,
    meals: input.meals ?? null,
    inclusions: input.inclusions ?? null,
    exclusions: input.exclusions ?? null,
    itinerary: input.itinerary ?? null,
    cancellationPolicy: input.cancellationPolicy ?? null,
    featured: input.featured ?? 0,
    published: input.published ?? 1,
    archived: 0,
    sqliteId: input.sqliteId ?? null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  void now;
  return fields;
}

export type CreatePackageInput = Parameters<typeof buildPackageFields>[0] & {
  idempotencyKey?: string | null;
};

export async function createPackage(
  user: SafeUser,
  input: CreatePackageInput
): Promise<{ id: string; slug: string }> {
  assertAdmin(user);
  if (!input.name) throw new ValidationError("Package name is required.");
  if (input.maxParticipants != null && input.maxParticipants < 1)
    throw new ValidationError("maxParticipants must be at least 1.");
  if (input.durationDays != null && input.durationDays < 1)
    throw new ValidationError("durationDays must be at least 1.");

  const slug =
    input.slug ||
    input.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const id = input.id || doc(collection(getDb(), PACKAGES_COLLECTION)).id;
  const fingerprint = createHash("sha256")
    .update(JSON.stringify({ id, slug, name: input.name }))
    .digest("hex");

  return runTransaction(getDb(), async (txn) => {
    const db = getDb();
    const ref = doc(db, PACKAGES_COLLECTION, id);
    const existing = await txn.get(ref);
    if (existing.exists()) throw new ConflictError("A package with this id already exists.");

    // Atomic slug uniqueness via a deterministic slug-lock document.
    const slugLockRef = doc(db, PACKAGE_SLUG_LOCK_COLLECTION, slug);
    const slugLock = await txn.get(slugLockRef);
    if (slugLock.exists()) throw new ConflictError("A package with this slug already exists.");

    const fields = buildPackageFields({ ...input, id, slug });
    txn.set(ref, fields);
    txn.set(
      slugLockRef,
      { packageId: id, createdAt: serverTimestamp() },
      { merge: true },
    );
    if (input.idempotencyKey) {
      txn.set(
        doc(db, IDEMPOTENCY_COLLECTION, `${user.id}::${input.idempotencyKey}`),
        { result: { id, slug }, fingerprint, uid: user.id, createdAt: serverTimestamp() },
        { merge: true },
      );
    }
    return { id, slug };
  });
}


export async function updatePackage(
  user: SafeUser,
  id: string,
  patch: Partial<Omit<PackageDoc, "createdAt" | "updatedAt">>
): Promise<void> {
  assertAdmin(user);
  const db = getDb();
  const ref = doc(db, PACKAGES_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new NotFoundError("Package not found.");
  if (snap.data()?.archived === 1) throw new ConflictError("Archived package cannot be updated.");
  const allowed: Record<string, unknown> = {};
  for (const key of [
    "name",
    "slug",
    "destinationId",
    "shortDescription",
    "description",
    "coverImage",
    "durationDays",
    "durationNights",
    "adultPricePaise",
    "childPricePaise",
    "currency",
    "maxParticipants",
    "minParticipants",
    "accommodation",
    "transportation",
    "meals",
    "inclusions",
    "exclusions",
    "itinerary",
    "cancellationPolicy",
    "featured",
    "published",
  ] as const) {
    if (patch[key] !== undefined) allowed[key] = patch[key];
  }
  allowed.updatedAt = serverTimestamp();
  await updateDoc(ref, allowed);
}

export async function archivePackage(user: SafeUser, id: string): Promise<void> {
  assertAdmin(user);
  const db = getDb();
  const ref = doc(db, PACKAGES_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new NotFoundError("Package not found.");
  await updateDoc(ref, { archived: 1, published: 0, updatedAt: serverTimestamp() });
}

export async function deletePackage(user: SafeUser, id: string): Promise<void> {
  assertAdmin(user);
  const db = getDb();
  const ref = doc(db, PACKAGES_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new NotFoundError("Package not found.");
  const bookings = await getDocs(
    query(collection(db, BOOKINGS_COLLECTION), where("packageId", "==", id), limit(1))
  );
  if (!bookings.empty) throw new ConflictError("Cannot delete a package with bookings; archive it instead.");
  await deleteDoc(ref);
}

export async function listPackages(
  user: SafeUser | null,
  options: { publishedOnly?: boolean; limitCount?: number } = {}
): Promise<PackageDoc[]> {
  const db = getDb();
  const constraints: Parameters<typeof query>[1][] = [orderBy("createdAt", "desc"), limit(options.limitCount ?? 50)];
  if (options.publishedOnly) constraints.push(where("published", "==", 1), where("archived", "==", 0));
  else if (!user || !["SUPER_ADMIN", "ADMIN"].includes(user.role))
    constraints.push(where("published", "==", 1), where("archived", "==", 0));
  const snap = await getDocs(query(collection(db, PACKAGES_COLLECTION), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as PackageDoc);
}

export async function getPackage(id: string, user?: SafeUser | null): Promise<PackageDoc> {
  const db = getDb();
  const snap = await getDoc(doc(db, PACKAGES_COLLECTION, id));
  if (!snap.exists()) throw new NotFoundError("Package not found.");
  const data = { id: snap.id, ...snap.data() } as unknown as PackageDoc;
  if (data.archived === 1 || (data.published !== 1 && (!user || !["SUPER_ADMIN", "ADMIN"].includes(user.role))))
    throw new NotFoundError("Package not found.");
  return data;
}

export function computeBookingTotal(pkg: PackageDoc, adults: number, children: number): number | null {
  if (pkg.adultPricePaise == null && pkg.childPricePaise == null) return null;
  return adults * (pkg.adultPricePaise ?? 0) + children * (pkg.childPricePaise ?? 0);
}

export interface CreateBookingInput {
  customerId: string;
  packageId: string;
  travelDate: string;
  returnDate?: string | null;
  adults: number;
  children: number;
  rooms: number;
  contactName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  specialRequirements?: string | null;
  emergencyContact?: string | null;
  idempotencyKey?: string | null;
  sqliteId?: string | null;
}

export async function createBooking(
  user: SafeUser,
  input: CreateBookingInput
): Promise<{ bookingId: string; reference: string; totalPricePaise: number | null }> {
  if (user.role !== "CUSTOMER" && user.role !== "TRAVEL_AGENT")
    throw new ForbiddenError("Only customers can create bookings.");
  if (!input.travelDate) throw new ValidationError("Travel date is required.");
  if (input.adults < 1) throw new ValidationError("At least one adult is required.");
  if (input.children < 0) throw new ValidationError("Children cannot be negative.");
  if (input.rooms < 1) throw new ValidationError("At least one room is required.");

  // Identity always comes from the authenticated principal, never the input body.
  const customerId = user.id;
  const fingerprint = bookingFingerprint({
    packageId: input.packageId,
    travelDate: input.travelDate,
    returnDate: input.returnDate,
    adults: input.adults,
    children: input.children,
    rooms: input.rooms,
  });

  const idemKey = input.idempotencyKey?.trim() || null;

  if (idemKey) {
    // Idempotency key is scoped to the authenticated UID.
    const idemRef = doc(getDb(), IDEMPOTENCY_COLLECTION, `${user.id}::${idemKey}`);
    const existing = await getDoc(idemRef);
    if (existing.exists()) {
      const data = existing.data() as IdempotentRecord;
      if (data.fingerprint && data.fingerprint !== fingerprint)
        throw new ConflictError("Idempotency key reused with a different request.");
      if (data.uid && data.uid !== user.id)
        throw new ForbiddenError("Idempotency key belongs to a different user.");
      if (data.result) return data.result as { bookingId: string; reference: string; totalPricePaise: number | null };
    }
  }

  // Atomic: duplicate check + package re-validation + booking + idempotency in one transaction.
  const booking = await runTransaction(getDb(), async (txn) => {
    const pkgRef = doc(getDb(), PACKAGES_COLLECTION, input.packageId);
    const pkgSnap = await txn.get(pkgRef);
    if (!pkgSnap.exists()) throw new NotFoundError("Package not found.");
    const pkg = { id: pkgSnap.id, ...pkgSnap.data() } as unknown as PackageDoc;
    if (pkg.published !== 1 || pkg.archived === 1) throw new ValidationError("Package is not available.");

    if (idemKey) {
      const idemRef = doc(getDb(), IDEMPOTENCY_COLLECTION, `${user.id}::${idemKey}`);
      const idemSnap = await txn.get(idemRef);
      if (idemSnap.exists()) {
        const data = idemSnap.data() as IdempotentRecord;
        if (data.fingerprint && data.fingerprint !== fingerprint)
          throw new ConflictError("Idempotency key reused with a different request.");
        if (data.result) return data.result as { bookingId: string; reference: string; totalPricePaise: number | null };
      }
    }

    // Atomic duplicate guard: a deterministic lock document per
    // (customer, package, travelDate). The transaction fails if it already
    // exists and represents an active (non-terminal) booking. This replaces a
    // query, which the client SDK's transaction API does not support, and
    // guarantees concurrent submissions cannot both create a booking.
    const lockRef = doc(
      getDb(),
      BOOKING_LOCK_COLLECTION,
      `${customerId}::${input.packageId}::${input.travelDate}`,
    );
    const lockSnap = await txn.get(lockRef);
    if (lockSnap.exists()) {
      const lock = lockSnap.data() as { status?: string; bookingId?: string };
      const activeStatuses = ["PENDING", "UNDER_REVIEW", "CANCELLATION_REQUESTED"];
      if (lock.status && activeStatuses.includes(lock.status))
        throw new ConflictError("You already have a pending request for this package and date.");
      // Terminal lock: remove it so a new booking for a terminal state is allowed.
      txn.delete(lockRef);
    }

    const total = computeBookingTotal(pkg, input.adults, input.children);
    const now = nowMillis();
    const bookingId = doc(collection(getDb(), BOOKINGS_COLLECTION)).id;
    const reference = `BN-${now.toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const newBooking: BookingDoc = {
      reference,
      customerId,
      customerEmail: user.email ?? null,
      customerName: user.name ?? null,
      packageId: input.packageId,
      packageName: pkg.name,
      destinationId: pkg.destinationId ?? null,
      destinationName: pkg.destinationName ?? null,
      travelDate: input.travelDate,
      returnDate: input.returnDate ?? null,
      adults: input.adults,
      children: input.children,
      rooms: input.rooms,
      contactName: input.contactName ?? user.name ?? null,
      contactPhone: input.contactPhone ?? null,
      contactEmail: input.contactEmail ?? user.email ?? null,
      specialRequirements: input.specialRequirements ?? null,
      emergencyContact: input.emergencyContact ?? null,
      totalPricePaise: total,
      currency: pkg.currency,
      status: "PENDING",
      paymentStatus: "UNPAID",
      assignedStaffId: null,
      adminNote: null,
      sqliteId: input.sqliteId ?? null,
      idempotencyKey: idemKey,
      history: [
        {
          status: "PENDING",
          previous: null,
          changedBy: user.id,
          changedByRole: user.role,
          note: "Booking request created",
          at: new Date(now).toISOString(),
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const bookingRef = doc(getDb(), BOOKINGS_COLLECTION, bookingId);
    txn.set(bookingRef, newBooking);
    // Reserve the duplicate-guard lock so concurrent transactions block/fail.
    txn.set(
      doc(getDb(), BOOKING_LOCK_COLLECTION, `${customerId}::${input.packageId}::${input.travelDate}`),
      { status: "PENDING", bookingId, createdAt: serverTimestamp() },
      { merge: true },
    );
    if (idemKey) {
      txn.set(
        doc(getDb(), IDEMPOTENCY_COLLECTION, `${user.id}::${idemKey}`),
        { result: { bookingId, reference, totalPricePaise: total }, fingerprint, uid: user.id, createdAt: serverTimestamp() },
        { merge: true },
      );
    }
    return { bookingId, reference, totalPricePaise: total };
  });

  return booking;
}
export async function getBooking(id: string, user: SafeUser): Promise<BookingDoc> {
  const db = getDb();
  const snap = await getDoc(doc(db, BOOKINGS_COLLECTION, id));
  if (!snap.exists()) throw new NotFoundError("Booking not found.");
  const booking = { id: snap.id, ...snap.data() } as unknown as BookingDoc;
  if (user.role === "CUSTOMER" || user.role === "TRAVEL_AGENT") {
    if (booking.customerId !== user.id) throw new ForbiddenError("Not your booking.");
  } else if (!["ADMIN", "SUPER_ADMIN", "STAFF"].includes(user.role))
    throw new ForbiddenError("Not authorized.");
  return booking;
}

export async function listCustomerBookings(user: SafeUser): Promise<BookingDoc[]> {
  const db = getDb();
  const snap = await getDocs(
    query(collection(db, BOOKINGS_COLLECTION), where("customerId", "==", user.id), limit(100))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as BookingDoc);
}

export async function listAdminBookings(
  user: SafeUser,
  options: { status?: BookingStatus | null; limitCount?: number } = {}
): Promise<BookingDoc[]> {
  assertStaff(user);
  const db = getDb();
  const constraints: Parameters<typeof query>[1][] = [limit(options.limitCount ?? 100)];
  if (options.status) constraints.push(where("status", "==", options.status));
  else if (user.role === "STAFF") {
    // STAFF sees only bookings assigned to them (enforced also in rules)
    constraints.push(where("assignedStaffId", "==", user.id));
  }
  const snap = await getDocs(query(collection(db, BOOKINGS_COLLECTION), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as BookingDoc);
}

export async function changeBookingStatus(
  user: SafeUser,
  bookingId: string,
  newStatus: string,
  note?: string | null,
  options: { allowCancellation?: boolean } = {}
): Promise<BookingDoc> {
  assertStaff(user);
  const status = newStatus as BookingStatus;
  if (!BOOKING_STATUSES.includes(status)) throw new ValidationError("Invalid status.");

  const previous = await runTransaction(getDb(), async (txn) => {
    const db = getDb();
    const ref = doc(db, BOOKINGS_COLLECTION, bookingId);
    const snap = await txn.get(ref);
    if (!snap.exists()) throw new NotFoundError("Booking not found.");
    const booking = { id: snap.id, ...snap.data() } as unknown as BookingDoc;

    if (user.role === "STAFF") {
      if (booking.assignedStaffId !== user.id) throw new ForbiddenError("Booking not assigned to you.");
      if (newStatus === "CANCELLED" && !options.allowCancellation)
        throw new ValidationError("STAFF cannot cancel bookings; contact an administrator.");
    }

    if (booking.status === "REJECTED" || booking.status === "COMPLETED" || booking.status === "CANCELLED")
      throw new ConflictError("Booking is in a terminal state.");
    if (!BOOKING_TRANSITIONS[booking.status].includes(status))
      throw new ValidationError(`Invalid status transition: ${booking.status} → ${status}.`);

    const prev = booking.status;
    const at = new Date(nowMillis()).toISOString();
    const history = [
      ...booking.history,
      {
        status,
        previous: prev,
        changedBy: user.id,
        changedByRole: user.role,
        note: note ?? null,
        at,
      },
    ];
    const update: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
      history,
    };
    if (status === "CANCELLED")
      update.paymentStatus = booking.paymentStatus === "PAID" ? "REFUND_PENDING" : booking.paymentStatus;

    txn.update(ref, update);

    // Append the corresponding audit event atomically with the status change.
    const eventRef = doc(
      db,
      BOOKING_EVENTS_COLLECTION,
      `${bookingId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
    txn.set(eventRef, {
      bookingId,
      type: "STATUS_CHANGED",
      previous: prev,
      newStatus: status,
      changedBy: user.id,
      changedByRole: user.role,
      note: note ?? null,
      at,
      actorId: user.id,
      createdAt: serverTimestamp(),
    });

    // Release the duplicate-guard lock when the booking becomes terminal so the
    // customer can book again; otherwise keep it to prevent duplicate active bookings.
    if (status === "CANCELLED" || status === "REJECTED" || status === "COMPLETED") {
      const lockRef = doc(
        db,
        BOOKING_LOCK_COLLECTION,
        `${booking.customerId}::${booking.packageId}::${booking.travelDate}`,
      );
      txn.delete(lockRef);
    }

    return { ...booking, ...update, id: bookingId, history } as unknown as BookingDoc;
  });

  return previous;
}
export async function appendBookingEvent(
  user: SafeUser,
  bookingId: string,
  event: Record<string, unknown>
): Promise<void> {
  const db = getDb();
  await setDoc(doc(db, BOOKING_EVENTS_COLLECTION, `${bookingId}-${nowMillis()}-${Math.random().toString(36).slice(2, 8)}`), {
    bookingId,
    ...event,
    actorId: user.id,
    createdAt: serverTimestamp(),
  });
}

export async function listBookingEvents(bookingId: string): Promise<DocumentData[]> {
  const db = getDb();
  const snap = await getDocs(
    query(collection(db, BOOKING_EVENTS_COLLECTION), where("bookingId", "==", bookingId))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

const ALLOWED_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "STAFF", "TRAVEL_AGENT", "CUSTOMER"];

export interface FirebasePrincipal {
  uid: string;
  role: Role;
  status: string;
  email: string | null;
  provider: string | null;
}

/**
 * Verify a Firebase ID token (real cryptographic verification via Admin SDK),
 * then resolve the authoritative role/status from Firestore users/{uid} in the
 * configured database. Fails closed on missing mappings, invalid roles, or
 * inactive accounts. Never promotes a Firebase-only account to a default role.
 */
export async function verifyRequestToken(
  token: string | null | undefined
): Promise<FirebasePrincipal> {
  if (!token) throw new ForbiddenError("Missing or invalid authentication token.");
  // verifyIdToken throws FirebaseAuthError on any invalid/expired/wrong-project
  // token; we convert to a generic 401-style ForbiddenError for callers.
  let claims;
  try {
    claims = await verifyIdToken(token);
  } catch {
    throw new ForbiddenError("Invalid or expired authentication token.");
  }
  const uid = claims.uid;

  const db = getDb();
  // Firestore store already targets the configured database; ensure it is the
  // intended named database when provided.
  const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
  if (!snap.exists()) throw new ForbiddenError("User mapping not found.");
  const data = snap.data() as { role?: Role; status?: string; email?: string; name?: string };
  if (!data.role || !ALLOWED_ROLES.includes(data.role)) throw new ForbiddenError("Invalid role mapping.");
  if (data.status !== "ACTIVE") throw new ForbiddenError("Account is not active.");
  return {
    uid,
    role: data.role,
    status: data.status ?? "ACTIVE",
    email: data.email ?? null,
    provider: (claims.firebase?.sign_in_provider as string) ?? null,
  };
}

export async function currentUserFromToken(
  token: string | null | undefined,
): Promise<FirebasePrincipal | null> {
  try {
    return await verifyRequestToken(token);
  } catch {
    return null;
  }
}