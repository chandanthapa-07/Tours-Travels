/**
 * Phase 6 tests: real-time sync helper logic (pure, no browser/Firestore).
 *
 * classifySyncError and the auth-managed subscription lifecycle are exercised
 * with injected subscribers. Actual snapshot behavior requires a browser +
 * Firestore (emulator/device) and is covered by manual/integration testing.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

test("classifySyncError maps permission-denied and unauthenticated correctly", async () => {
  const { classifySyncError } = await import("../lib/firestore-sync");
  assert.equal(classifySyncError({ code: "permission-denied" }).status, "permission-denied");
  assert.equal(classifySyncError({ code: "permission-denied" }).code, "permission-denied");
  assert.equal(classifySyncError({ code: "unauthenticated" }).status, "permission-denied");
});

test("classifySyncError maps unavailable to offline", async () => {
  const { classifySyncError } = await import("../lib/firestore-sync");
  assert.equal(classifySyncError({ code: "unavailable" }).status, "offline");
});

test("classifySyncError maps other failures to error", async () => {
  const { classifySyncError } = await import("../lib/firestore-sync");
  assert.equal(classifySyncError({ code: "failed-precondition" }).status, "error");
  assert.equal(classifySyncError(new Error("boom")).status, "error");
  assert.equal(classifySyncError(undefined).status, "error");
});

test("subscribeWithAuthCleanup unsubscribes the previous listener on account change", async () => {
  const { subscribeWithAuthCleanup } = await import("../lib/firestore-sync");

  const unsubscribed: string[] = [];
  const made: string[] = [];
  const fakeSub = (uid: string) => {
    made.push(uid);
    return { unsubscribe: () => { unsubscribed.push(uid); }, getStatus: () => "online" as const };
  };

  const managed = subscribeWithAuthCleanup(fakeSub);
  managed.setUser("uid-a");
  assert.deepEqual(made, ["uid-a"]);

  managed.setUser("uid-b"); // account switch -> unsubscribe a, subscribe b
  assert.deepEqual(unsubscribed, ["uid-a"]);
  assert.deepEqual(made, ["uid-a", "uid-b"]);
  assert.equal(managed.currentUid(), "uid-b");

  managed.setUser(null); // sign-out -> unsubscribe b, no new listener
  assert.deepEqual(unsubscribed, ["uid-a", "uid-b"]);
  assert.equal(managed.currentUid(), null);
  assert.equal(managed.getStatus(), "offline");

  managed.unsubscribe();
  // Idempotent: no extra unsubscribes.
  assert.deepEqual(unsubscribed, ["uid-a", "uid-b"]);
});

test("subscribeWithAuthCleanup does not resubscribe when uid is unchanged", async () => {
  const { subscribeWithAuthCleanup } = await import("../lib/firestore-sync");
  const made: string[] = [];
  const managed = subscribeWithAuthCleanup((uid) => {
    made.push(uid);
    return { unsubscribe: () => {}, getStatus: () => "online" as const };
  });
  managed.setUser("same");
  managed.setUser("same");
  assert.deepEqual(made, ["same"]);
});