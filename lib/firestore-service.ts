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
  type DocumentData,
} from "firebase/firestore";
import { getFirestoreDb } from "./firebase";
import { requireRole } from "./roles";
import type { Role, SafeUser } from "./roles";
import { verifyIdToken } from "./firebase-token";

export const PACKAGES_COLLECTION = "packages";
export const BOOKINGS_COLLECTION = "bookings";
export const BOOKING_EVENTS_COLLECTION = "bookingEvents";
export const USERS_COLLECTION = "users";
export const IDEMPOTENCY_COLLECTION = "idempotency";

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
function assertAdminOrStaff(user: SafeUser): void {
  if (!["SUPER_ADMIN", "ADMIN", "STAFF"].includes(user.role)) throw new ForbiddenError("Not authorized.");
}
function assertStaffOrAgentAdmin(user: SafeUser): void {
  if (!["SUPER_ADMIN", "ADMIN", "STAFF"].includes(user.role)) throw new ForbiddenError("Not authorized.");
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

export async function createPackage(
  user: SafeUser,
  input: Parameters<typeof buildPackageFields>[0] & { idempotencyKey?: string | null }
): Promise<{ id: string; slug: string }> {
  assertAdmin(user);
  if (!input.name) throw new ValidationError("Package name is required.");
  if (input.maxParticipants != null && input.maxParticipants < 1)
    throw new ValidationError("maxParticipants must be at least 1.");
  if (input.durationDays != null && input.durationDays < 1)
    throw new ValidationError("durationDays must be at least 1.");

  const db = getFirestoreDb();
  const id = input.id || doc(collection(db, PACKAGES_COLLECTION)).id;
  const ref = doc(db, PACKAGES_COLLECTION, id);
  const existing = await getDoc(ref);
  if (existing.exists()) throw new ConflictError("A package with this id already exists.");
  if (input.idempotencyKey) {
    const idemRef = doc(db, IDEMPOTENCY_COLLECTION, `${input.idempotencyKey}`);
    const idem = await getDoc(idemRef);
    if (idem.exists()) {
      const data = idem.data() as { result?: unknown };
      if (data.result) return data.result as { id: string; slug: string };
    }
  }

  const slug =
    input.slug ||
    input.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const dup = await getDocs(
    query(collection(db, PACKAGES_COLLECTION), where("slug", "==", slug), limit(1))
  );
  if (!dup.empty) throw new ConflictError("A package with this slug already exists.");

  const fields = buildPackageFields({ ...input, id, slug });
  await setDoc(ref, fields);
  if (input.idempotencyKey) {
    await setDoc(doc(db, IDEMPOTENCY_COLLECTION, input.idempotencyKey), {
      result: { id, slug },
      createdAt: serverTimestamp(),
    });
  }
  return { id, slug };
}

export async function updatePackage(
  user: SafeUser,
  id: string,
  patch: Partial<Omit<PackageDoc, "createdAt" | "updatedAt">>
): Promise<void> {
  assertAdmin(user);
  const db = getFirestoreDb();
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
  const db = getFirestoreDb();
  const ref = doc(db, PACKAGES_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new NotFoundError("Package not found.");
  await updateDoc(ref, { archived: 1, published: 0, updatedAt: serverTimestamp() });
}

export async function deletePackage(user: SafeUser, id: string): Promise<void> {
  assertAdmin(user);
  const db = getFirestoreDb();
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
  const db = getFirestoreDb();
  const constraints: Parameters<typeof query>[1][] = [orderBy("createdAt", "desc"), limit(options.limitCount ?? 50)];
  if (options.publishedOnly) constraints.push(where("published", "==", 1), where("archived", "==", 0));
  else if (!user || !["SUPER_ADMIN", "ADMIN"].includes(user.role))
    constraints.push(where("published", "==", 1), where("archived", "==", 0));
  const snap = await getDocs(query(collection(db, PACKAGES_COLLECTION), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as PackageDoc);
}

export async function getPackage(id: string, user?: SafeUser | null): Promise<PackageDoc> {
  const db = getFirestoreDb();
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

  const db = getFirestoreDb();
  const pkgRef = doc(db, PACKAGES_COLLECTION, input.packageId);
  const pkgSnap = await getDoc(pkgRef);
  if (!pkgSnap.exists()) throw new NotFoundError("Package not found.");
  const pkg = { id: pkgSnap.id, ...pkgSnap.data() } as unknown as PackageDoc;
  if (pkg.published !== 1 || pkg.archived === 1) throw new ValidationError("Package is not available.");

  if (input.idempotencyKey) {
    const idem = await getDoc(doc(db, IDEMPOTENCY_COLLECTION, input.idempotencyKey));
    if (idem.exists()) {
      const data = idem.data() as { result?: { bookingId: string; reference: string; totalPricePaise: number | null } };
      if (data.result) return data.result;
    }
  }

  const pax = input.adults + input.children;
  if (pkg.maxParticipants != null && pax > pkg.maxParticipants)
    throw new ValidationError(`This package allows a maximum of ${pkg.maxParticipants} participants.`);

  const dup = await getDocs(
    query(
      collection(db, BOOKINGS_COLLECTION),
      where("customerId", "==", user.id),
      where("packageId", "==", input.packageId),
      where("travelDate", "==", input.travelDate),
      where("status", "in", ["PENDING", "UNDER_REVIEW", "CANCELLATION_REQUESTED"]),
      limit(1)
    )
  );
  if (!dup.empty) throw new ConflictError("You already have a pending request for this package and date.");

  const now = nowMillis();
  const id = doc(collection(db, BOOKINGS_COLLECTION)).id;
  const reference = `BN-${now.toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const total = computeBookingTotal(pkg, input.adults, input.children);
  const booking: BookingDoc = {
    reference,
    customerId: user.id,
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
    idempotencyKey: input.idempotencyKey ?? null,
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
  await setDoc(doc(db, BOOKINGS_COLLECTION, id), booking);
  if (input.idempotencyKey) {
    await setDoc(doc(db, IDEMPOTENCY_COLLECTION, input.idempotencyKey), {
      result: { bookingId: id, reference, totalPricePaise: total },
      createdAt: serverTimestamp(),
    });
  }
  return { bookingId: id, reference, totalPricePaise: total };
}

export async function getBooking(id: string, user: SafeUser): Promise<BookingDoc> {
  const db = getFirestoreDb();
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
  const db = getFirestoreDb();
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
  const db = getFirestoreDb();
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
  const db = getFirestoreDb();
  const ref = doc(db, BOOKINGS_COLLECTION, bookingId);
  const snap = await getDoc(ref);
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

  const previous = booking.status;
  const at = new Date(nowMillis()).toISOString();
  const history = [
    ...booking.history,
    {
      status,
      previous,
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
  if (status === "CANCELLED") update.paymentStatus = booking.paymentStatus === "PAID" ? "REFUND_PENDING" : booking.paymentStatus;
  await updateDoc(ref, update);
  await appendBookingEvent(user, bookingId, {
    type: "STATUS_CHANGED",
    previous,
    newStatus: status,
    changedBy: user.id,
    changedByRole: user.role,
    note: note ?? null,
    at,
  });
  return { ...booking, ...update, id: bookingId, history } as unknown as unknown as BookingDoc;
}

export async function appendBookingEvent(
  user: SafeUser,
  bookingId: string,
  event: Record<string, unknown>
): Promise<void> {
  const db = getFirestoreDb();
  await setDoc(doc(db, BOOKING_EVENTS_COLLECTION, `${bookingId}-${nowMillis()}-${Math.random().toString(36).slice(2, 8)}`), {
    bookingId,
    ...event,
    actorId: user.id,
    createdAt: serverTimestamp(),
  });
}

export async function listBookingEvents(bookingId: string): Promise<DocumentData[]> {
  const db = getFirestoreDb();
  const snap = await getDocs(
    query(collection(db, BOOKING_EVENTS_COLLECTION), where("bookingId", "==", bookingId))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function verifyRequestToken(
  token: string | null | undefined
): Promise<SafeUser> {
  if (!token) throw new ForbiddenError("Missing or invalid authentication token.");
  const claims = await verifyIdToken(token);
  if (!claims || !claims.uid) throw new ForbiddenError("Missing or invalid authentication token.");
  const uid = claims.uid;
  const db = getFirestoreDb();
  const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
  if (!snap.exists()) throw new ForbiddenError("User record not found.");
  const data = snap.data() as { role: Role; status?: string; email?: string; name?: string };
  if (data.status !== "ACTIVE") throw new ForbiddenError("Account is not active.");
  return {
    id: uid,
    name: data.name ?? "",
    email: data.email ?? "",
    role: data.role,
    status: data.status ?? "ACTIVE",
    phone: null,
    address: null,
    avatar: null,
    createdAt: 0,
    updatedAt: 0,
  };
}

export async function currentUserFromToken(token: string | null | undefined): Promise<SafeUser | null> {
  try {
    return await verifyRequestToken(token);
  } catch {
    return null;
  }
}