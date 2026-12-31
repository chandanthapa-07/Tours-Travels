"use client";

/**
 * Client-side real-time synchronization helpers.
 *
 * Security notes:
 *  - These listeners use the CLIENT Firestore SDK and are therefore governed by
 *    firestore.rules. Administrative data is never exposed here.
 *  - Customer identity must be session-derived (the Firebase UID of the
 *    authenticated user). Callers must NOT pass an arbitrary customerId; the
 *    helper accepts a uid that the caller obtains from the authenticated session
 *    (e.g. the Firebase user's uid). Rules still enforce ownership server-side.
 *  - Listeners unsubscribe on logout/account change via the returned
 *    `unsubscribe` and via the optional `onAuthChange` hook (see
 *    `subscribeWithAuthCleanup`).
 */

import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirestoreDb } from "./firebase";
import {
  BOOKINGS_COLLECTION,
  PACKAGES_COLLECTION,
  type BookingDoc,
  type PackageDoc,
} from "./firestore-service";

export type SyncStatus = "connecting" | "online" | "offline" | "error" | "permission-denied";

export interface SyncSubscription {
  unsubscribe: () => void;
  getStatus: () => SyncStatus;
}

/** Classify a Firestore listener error into a stable status / code. */
export function classifySyncError(err: unknown): { status: SyncStatus; code: string } {
  const code = (err as { code?: string })?.code ?? "unknown";
  switch (code) {
    case "permission-denied":
      return { status: "permission-denied", code };
    case "unavailable":
      return { status: "offline", code };
    case "unauthenticated":
      return { status: "permission-denied", code: "unauthenticated" };
    case "failed-precondition":
      return { status: "error", code };
    default:
      return { status: "error", code };
  }
}

function attachConnectivity(setStatus: (s: SyncStatus) => void): Unsubscribe {
  if (typeof window === "undefined") return () => {};
  const onOnline = () => setStatus("online");
  const onOffline = () => setStatus("offline");
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  setStatus(navigator.onLine ? "online" : "offline");
  return () => {
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
  };
}

function makeSubscription(
  snapshotUnsubscribe: Unsubscribe,
  initialStatus: SyncStatus = "connecting",
): SyncSubscription {
  let status: SyncStatus = initialStatus;
  const connectionUnsub = attachConnectivity((s) => {
    // Do not downgrade an explicit permission-denied to online/offline.
    if (status === "permission-denied") return;
    status = s;
  });
  return {
    unsubscribe: () => {
      snapshotUnsubscribe();
      connectionUnsub();
    },
    getStatus: () => status,
  };
}

function fromSnapshot<T>(
  snap: { docs: Array<{ id: string; data: () => Record<string, unknown> }> },
  map: (id: string, data: Record<string, unknown>) => T,
): T[] {
  return snap.docs.map((d) => map(d.id, d.data()));
}

/**
 * Subscribe to published, unarchived packages. Skips redundant emissions by
 * comparing a stable signature built from document ids + updatedAt, preventing
 * duplicate notifications after reconnects. Requires no admin data.
 */
export function subscribePackages(
  onChange: (packages: PackageDoc[]) => void,
  onError?: (err: Error) => void,
): SyncSubscription {
  let lastSignature = "";
  let status: SyncStatus = "connecting";
  const unsubscribe = onSnapshot(
    query(
      collection(getFirestoreDb(), PACKAGES_COLLECTION),
      where("published", "==", 1),
      where("archived", "==", 0),
    ),
    (snap) => {
      const packages = fromSnapshot(snap, (id, data) => ({ id, ...data }) as unknown as PackageDoc);
      // Stable dedupe key: document ids in order plus their updatedAt.
      const signature = packages.map((p) => `${p.id}:${String(p.updatedAt)}`).join("|");
      if (signature === lastSignature) return;
      lastSignature = signature;
      status = "online";
      onChange(packages);
    },
    (err) => {
      const { status: s, code } = classifySyncError(err);
      status = s;
      onError?.(err);
      if (process.env.NODE_ENV !== "production") {
        // Surface the code in development only; never log raw tokens or data.
        console.warn("[firestore-sync] packages listener error:", code);
      }
    },
  );
  return makeSubscription(unsubscribe, status);
}

/**
 * Subscribe to the signed-in user's own bookings.
 *
 * IMPORTANT: `customerUid` MUST be the authenticated Firebase UID from the
 * session (e.g. `auth.currentUser.uid`). The security rules enforce that a
 * client can only read bookings where customerId == uid, so a mismatched uid
 * simply returns no data / denied. We never trust a caller-supplied customer id
 * that differs from the session; the caller is responsible for passing the
 * session-derived uid (see `subscribeCustomerBookingsForUid`).
 */
export function subscribeCustomerBookings(
  customerUid: string,
  onChange: (bookings: BookingDoc[]) => void,
  onError?: (err: Error) => void,
): SyncSubscription {
  let lastSignature = "";
  let status: SyncStatus = "connecting";
  const unsubscribe = onSnapshot(
    query(collection(getFirestoreDb(), BOOKINGS_COLLECTION), where("customerId", "==", customerUid)),
    (snap) => {
      const bookings = fromSnapshot(snap, (id, data) => ({ id, ...data }) as unknown as BookingDoc);
      const signature = bookings.map((b) => `${b.id}:${b.status}:${String(b.updatedAt)}`).join("|");
      if (signature === lastSignature) return;
      lastSignature = signature;
      status = "online";
      onChange(bookings);
    },
    (err) => {
      const { status: s, code } = classifySyncError(err);
      status = s;
      onError?.(err);
      if (process.env.NODE_ENV !== "production") {
        console.warn("[firestore-sync] bookings listener error:", code);
      }
    },
  );
  return makeSubscription(unsubscribe, status);
}

/** Convenience: subscribe to a single booking by id (rules enforce owner/admin/staff). */
export function subscribeBooking(
  bookingId: string,
  onChange: (booking: BookingDoc | null) => void,
  onError?: (err: Error) => void,
): SyncSubscription {
  let status: SyncStatus = "connecting";
  const unsubscribe = onSnapshot(
    doc(getFirestoreDb(), BOOKINGS_COLLECTION, bookingId),
    (snap) => {
      if (snap.exists()) onChange({ id: snap.id, ...snap.data() } as unknown as BookingDoc);
      else onChange(null);
      status = "online";
    },
    (err) => {
      const { status: s, code } = classifySyncError(err);
      status = s;
      onError?.(err);
      if (process.env.NODE_ENV !== "production") {
        console.warn("[firestore-sync] booking listener error:", code);
      }
    },
  );
  return makeSubscription(unsubscribe, status);
}

export interface AuthManagedSubscription {
  /** Call with the session uid on sign-in/account change, or null on sign-out. */
  setUser: (uid: string | null) => void;
  /** Unsubscribe everything and stop tracking. */
  unsubscribe: () => void;
  getStatus: () => SyncStatus;
  currentUid: () => string | null;
}

/**
 * Wraps a subscriber with authentication-state-aware cleanup: when the auth
 * user changes (sign-in, sign-out, account switch) the old listener is
 * unsubscribed and a new one is created for the new uid (or none on sign-out).
 */
export function subscribeWithAuthCleanup(
  subscribe: (uid: string) => SyncSubscription,
): AuthManagedSubscription {
  let current: SyncSubscription | null = null;
  let currentUid: string | null = null;

  const apply = (uid: string | null) => {
    if (uid === currentUid) return;
    current?.unsubscribe();
    current = null;
    currentUid = uid;
    if (uid) current = subscribe(uid);
  };

  return {
    setUser: apply,
    unsubscribe: () => {
      current?.unsubscribe();
      current = null;
      currentUid = null;
    },
    getStatus: () => current?.getStatus() ?? "offline",
    currentUid: () => currentUid,
  };
}
