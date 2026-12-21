"use client";

import type { DocumentData } from "firebase/firestore";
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

export type SyncStatus = "connecting" | "online" | "offline" | "error";

export interface SyncSubscription {
  unsubscribe: () => void;
  getStatus: () => SyncStatus;
}

function attachConnectivity(setStatus: (s: SyncStatus) => void): Unsubscribe {
  if (typeof window === "undefined") return () => {};
  const onOnline = () => setStatus("online");
  const onOffline = () => setStatus("offline");
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  if (navigator.onLine) setStatus("online");
  else setStatus("offline");
  return () => {
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
  };
}

function makeSubscription(
  snapshotUnsubscribe: Unsubscribe,
  onError: (err: Error) => void
): SyncSubscription {
  let status: SyncStatus = "connecting";
  const connectionUnsub = attachConnectivity((s) => {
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
  snap: { docs: Array<{ id: string; data: () => DocumentData }> },
  map: (id: string, data: DocumentData) => T
): T[] {
  return snap.docs.map((d) => map(d.id, d.data()));
}

/**
 * Subscribe to published, unarchived packages. Skips redundant emissions by
 * comparing a cheap signature, which prevents duplicate notifications when the
 * server re-delivers a snapshot after reconnection.
 */
export function subscribePackages(
  onChange: (packages: PackageDoc[]) => void,
  onError?: (err: Error) => void
): SyncSubscription {
  let lastSignature = "";
  const unsubscribe = onSnapshot(
    query(
      collection(getFirestoreDb(), PACKAGES_COLLECTION),
      where("published", "==", 1),
      where("archived", "==", 0)
    ),
    (snap) => {
      const packages = fromSnapshot(snap, (id, data) => ({ id, ...data }) as unknown as PackageDoc);
      const signature = packages.map((p) => `${p.id}:${p.updatedAt}`).join("|");
      if (signature === lastSignature) return;
      lastSignature = signature;
      onChange(packages);
    },
    (err) => {
      if (err.code === "unavailable") {
        // Offline: Firestore serves cached data; surface connectivity.
        onError?.(err);
      } else {
        onError?.(err);
      }
    }
  );
  return makeSubscription(unsubscribe, onError ?? (() => {}));
}

/**
 * Subscribe to one customer's bookings. Firestore security rules guarantee a
 * caller only receives documents they own.
 */
export function subscribeCustomerBookings(
  customerId: string,
  onChange: (bookings: BookingDoc[]) => void,
  onError?: (err: Error) => void
): SyncSubscription {
  let lastSignature = "";
  const unsubscribe = onSnapshot(
    query(collection(getFirestoreDb(), BOOKINGS_COLLECTION), where("customerId", "==", customerId)),
    (snap) => {
      const bookings = fromSnapshot(snap, (id, data) => ({ id, ...data }) as unknown as BookingDoc);
      const signature = bookings.map((b) => `${b.id}:${b.status}:${b.updatedAt}`).join("|");
      if (signature === lastSignature) return;
      lastSignature = signature;
      onChange(bookings);
    },
    onError ?? (() => {})
  );
  return makeSubscription(unsubscribe, onError ?? (() => {}));
}

export function subscribeBooking(
  bookingId: string,
  onChange: (booking: BookingDoc | null) => void,
  onError?: (err: Error) => void
): SyncSubscription {
  const unsubscribe = onSnapshot(
    doc(getFirestoreDb(), BOOKINGS_COLLECTION, bookingId),
    (snap) => {
      if (snap.exists()) onChange({ id: snap.id, ...snap.data() } as unknown as BookingDoc);
      else onChange(null);
    },
    onError ?? (() => {})
  );
  return makeSubscription(unsubscribe, onError ?? (() => {}));
}