/**
 * Firestore Security Rules test suite (uses @firebase/rules-unit-testing).
 *
 * Execute with the Firestore emulator running:
 *   firebase emulators:exec --only firestore "npx tsx --test tests/rules.test.ts"
 *
 * Requires firebase-tools + @firebase/rules-unit-testing and network to fetch
 * the emulator. If unavailable, tests skip (never pass silently).
 *
 * These tests target firestore.rules as written for the Phase 4 repair:
 *  - no client booking creation
 *  - no client history/payment/ownership edits
 *  - no client package deletion
 *  - single event subcollection, append-only, client-write denied
 *  - users cannot change role/status/firebaseUid
 *  - default deny
 */

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */

import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const PROJECT_ID = "demo-bookingnear-rules";
const RULES = readFileSync(resolve(import.meta.dirname, "..", "firestore.rules"), "utf8");

type RulesEnv = {
  authenticatedContext: (uid: string, claims?: Record<string, unknown>) => { firestore: () => unknown };
  unauthenticatedContext: () => { firestore: () => unknown };
  clearFirestore?: () => Promise<void>;
};

let RT: {
  initializeTestEnvironment: (opts: {
    projectId: string;
    firestore: { rules: string; host: string; port: number };
  }) => Promise<RulesEnv>;
} | null = null;
let env: RulesEnv | null = null;
let dbFailed = false;

before(async () => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    RT = require("@firebase/rules-unit-testing") as unknown as typeof RT;
    env = (await RT!.initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: { rules: RULES, host: "127.0.0.1", port: 8080 },
    })) as unknown as RulesEnv;
  } catch {
    dbFailed = true;
  }
});

function skipIfNoEmulator(t: any) {
  if (dbFailed) {
    t.skip("Firestore emulator / @firebase/rules-unit-testing not available");
    return false;
  }
  return true;
}

import { doc, getDoc, setDoc, updateDoc, deleteDoc } from "firebase/firestore";

async function seedUser(firestore: any, uid: string, role: string, status = "ACTIVE") {
  await setDoc(doc(firestore, "users", uid), { role, status, email: `${uid}@test.local`, name: uid });
}

async function seedPackage(firestore: any, id = "pkg1") {
  await setDoc(doc(firestore, "packages", id), {
    name: "Test Package",
    slug: "test-package",
    published: 1,
    archived: 0,
    adultPricePaise: 100000,
    currency: "NPR",
  });
}

async function seedBooking(firestore: any, id: string, owner: string, opts: Record<string, unknown> = {}) {
  await setDoc(doc(firestore, "bookings", id), {
    reference: `BN-${id}`,
    customerId: owner,
    packageId: "pkg1",
    status: opts.status ?? "PENDING",
    paymentStatus: opts.paymentStatus ?? "UNPAID",
    assignedStaffId: opts.assignedStaffId ?? null,
    totalPricePaise: 100000,
    history: [
      {
        status: opts.status ?? "PENDING",
        previous: null,
        changedBy: owner,
        at: new Date().toISOString(),
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

beforeEach(() => {
  if (env) void env.clearFirestore?.();
});

test("rules: published package is world-readable", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const db = env!.authenticatedContext("reader").firestore();
  await seedUser(db as any, "reader", "CUSTOMER");
  await seedPackage(db as any);
  await assert.doesNotReject(async () => {
    await getDoc(doc(db as any, "packages/pkg1"));
  });
});

test("rules: anonymous can read published package", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const db = env!.unauthenticatedContext().firestore();
  await seedPackage(db as any);
  await assert.doesNotReject(async () => getDoc(doc(db as any, "packages/pkg1")));
});

test("rules: customer cannot read another customer's booking", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedUser(admin as any, "u2", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1");

  const u2 = env!.authenticatedContext("u2").firestore();
  await assert.rejects(getDoc(doc(u2 as any, "bookings/b1")), (e: { code: string }) => e.code === "permission-denied");
});

test("rules: customers cannot create bookings directly (server-only)", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    setDoc(doc(u1 as any, "bookings/newbooking"), {
      reference: "BN-X",
      customerId: "u1",
      packageId: "pkg1",
      status: "PENDING",
      paymentStatus: "UNPAID",
      assignedStaffId: null,
      totalPricePaise: 100000,
      history: [{ status: "PENDING", previous: null, changedBy: "u1", at: new Date().toISOString() }],
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    (e: { code: string }) => e.code === "permission-denied",
  );
});

test("rules: customer cannot modify booking ownership/admin fields or history", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1");

  const u1 = env!.authenticatedContext("u1").firestore();
  // ownership change
  await assert.rejects(
    updateDoc(doc(u1 as any, "bookings/b1"), { customerId: "u2" }),
    (e: { code: string }) => e.code === "permission-denied",
  );
  // history tampering
  await assert.rejects(
    updateDoc(doc(u1 as any, "bookings/b1"), { history: [{ status: "CONFIRMED", previous: "PENDING", changedBy: "u1", at: new Date().toISOString() }] }),
    (e: { code: string }) => e.code === "permission-denied",
  );
  // price tampering
  await assert.rejects(
    updateDoc(doc(u1 as any, "bookings/b1"), { totalPricePaise: 1 }),
    (e: { code: string }) => e.code === "permission-denied",
  );
});

test("rules: customer may request cancellation only (status-only, allowed fields)", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1", { status: "PENDING" });

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.doesNotReject(
    updateDoc(doc(u1 as any, "bookings/b1"), { status: "CANCELLATION_REQUESTED" })
  );
  // but cannot jump to CONFIRMED
  await assert.rejects(
    updateDoc(doc(u1 as any, "bookings/b1"), { status: "CONFIRMED" }),
    (e: { code: string }) => e.code === "permission-denied",
  );
});

test("rules: staff cannot read unassigned bookings; can read assigned", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "staff1", "STAFF");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1", { assignedStaffId: "staff1" });
  await seedBooking(admin as any, "b2", "u1", { assignedStaffId: null });

  const staff = env!.authenticatedContext("staff1").firestore();
  await assert.doesNotReject(getDoc(doc(staff as any, "bookings/b1")));
  await assert.rejects(getDoc(doc(staff as any, "bookings/b2")), (e: { code: string }) => e.code === "permission-denied");
});

test("rules: staff cannot tamper paymentStatus or history on assigned booking", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "staff1", "STAFF");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1", { assignedStaffId: "staff1" });

  const staff = env!.authenticatedContext("staff1").firestore();
  await assert.rejects(
    updateDoc(doc(staff as any, "bookings/b1"), { paymentStatus: "PAID" }),
    (e: { code: string }) => e.code === "permission-denied",
  );
  await assert.rejects(
    updateDoc(doc(staff as any, "bookings/b1"), { history: [] }),
    (e: { code: string }) => e.code === "permission-denied",
  );
  // status-only update is allowed for assigned staff
  await assert.doesNotReject(
    updateDoc(doc(staff as any, "bookings/b1"), { status: "CONFIRMED" })
  );
});

test("rules: customers cannot create packages; only admins", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    setDoc(doc(u1 as any, "packages/pkgX"), { name: "x", published: 1, archived: 0 }),
    (e: { code: string }) => e.code === "permission-denied",
  );
});

test("rules: clients cannot delete packages (server/Admin SDK only)", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "super1", "SUPER_ADMIN");
  await seedPackage(admin as any, "pkg2");

  const superDb = env!.authenticatedContext("super1").firestore();
  await assert.rejects(deleteDoc(doc(superDb as any, "packages/pkg2")), (e: { code: string }) => e.code === "permission-denied");
});

test("rules: users cannot change their own role, status, or firebaseUid", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    updateDoc(doc(u1 as any, "users/u1"), { role: "ADMIN" }),
    (e: { code: string }) => e.code === "permission-denied",
  );
  await assert.rejects(
    updateDoc(doc(u1 as any, "users/u1"), { status: "DISABLED" }),
    (e: { code: string }) => e.code === "permission-denied",
  );
  await assert.rejects(
    updateDoc(doc(u1 as any, "users/u1"), { firebaseUid: "some-uid" }),
    (e: { code: string }) => e.code === "permission-denied",
  );
});

test("rules: idempotency/locks/slug-locks are not client-writable", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  const u1 = env!.authenticatedContext("u1").firestore();
  for (const path of [
    "idempotency/key1",
    "bookingLocks/u1::pkg1::2027-01-01",
    "packageSlugLocks/test-package",
  ]) {
    await assert.rejects(
      setDoc(doc(u1 as any, path), { result: {} }),
      (e: { code: string }) => e.code === "permission-denied",
      `expected denial for ${path}`,
    );
  }
});

test("rules: events subcollection is append-only and client-write denied", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1");

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    setDoc(doc(u1 as any, "bookings/b1/events/e1"), { type: "STATUS_CHANGED" }),
    (e: { code: string }) => e.code === "permission-denied",
  );
});

test("rules: missing user document denies access (fail closed)", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  // Seed the package via admin so it exists and is published.
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedPackage(admin as any, "pkg1");
  // A signed-in principal with no users/{uid} doc -> role() cannot resolve -> deny.
  const ghost = env!.authenticatedContext("ghost").firestore();
  await assert.rejects(getDoc(doc(ghost as any, "packages/pkg1")), (e: { code: string }) => e.code === "permission-denied");
});

test("rules: default deny for unmatched collections", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    setDoc(doc(u1 as any, "someRandomCollection/foo"), { a: 1 }),
    (e: { code: string }) => e.code === "permission-denied",
  );
});
