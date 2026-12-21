/**
 * Firestore Security Rules test suite (uses @firebase/rules-unit-testing).
 *
 * Execute with the Firestore emulator running:
 *   firebase emulators:exec --only firestore "npx tsx --test tests/rules.test.ts"
 *
 * If @firebase/rules-unit-testing or the emulator is unavailable, the suite
 * reports "skipped" rather than passing silently.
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

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";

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
    paymentStatus: "UNPAID",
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

test("rules: customer cannot modify booking ownership/admin fields", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1");

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    updateDoc(doc(u1 as any, "bookings/b1"), { customerId: "u2", status: "CONFIRMED" }),
    (e: { code: string }) => e.code === "permission-denied"
  );
});

test("rules: customer may request cancellation of own pending/confirmed booking", async (t) => {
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
});

test("rules: admin can read all bookings and update status", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");
  await seedPackage(admin as any);
  await seedBooking(admin as any, "b1", "u1");

  await assert.doesNotReject(getDoc(doc(admin as any, "bookings/b1")));
  await assert.doesNotReject(
    updateDoc(doc(admin as any, "bookings/b1"), { status: "CONFIRMED" })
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

test("rules: customers cannot create packages; only admins", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    setDoc(doc(u1 as any, "packages/pkgX"), { name: "x", published: 1, archived: 0 }),
    (e: { code: string }) => e.code === "permission-denied"
  );
});

test("rules: super admin can delete a package with no bookings; admin cannot", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "super1", "SUPER_ADMIN");
  await seedPackage(admin as any, "pkg2");

  const nonSuper = env!.authenticatedContext("admin1").firestore();
  await assert.rejects(deleteDoc(doc(nonSuper as any, "packages/pkg2")), (e: { code: string }) => e.code === "permission-denied");

  const superDb = env!.authenticatedContext("super1").firestore();
  await assert.doesNotReject(deleteDoc(doc(superDb as any, "packages/pkg2")));
});

test("rules: users cannot change their own role", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  await seedUser(admin as any, "u1", "CUSTOMER");

  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    updateDoc(doc(u1 as any, "users/u1"), { role: "ADMIN" }),
    (e: { code: string }) => e.code === "permission-denied"
  );
});

test("rules: idempotency collection is not client-writable", async (t) => {
  if (!skipIfNoEmulator(t)) return;
  const admin = env!.authenticatedContext("admin1").firestore();
  await seedUser(admin as any, "admin1", "ADMIN");
  const u1 = env!.authenticatedContext("u1").firestore();
  await assert.rejects(
    setDoc(doc(u1 as any, "idempotency/key1"), { result: {} }),
    (e: { code: string }) => e.code === "permission-denied"
  );
});