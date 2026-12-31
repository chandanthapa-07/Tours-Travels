import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "bn-flow-"));
process.env.DB_PATH = path.join(dir, "flow.db");

let db: typeof import("../lib/db");
let auth: typeof import("../lib/auth");
let booking: typeof import("../lib/booking");

before(async () => {
  db = await import("../lib/db");
  auth = await import("../lib/auth");
  booking = await import("../lib/booking");
});

test("register → login verification → booking → payment → revenue", async () => {
  const d = db.getDb();

  // Register a customer through the real auth service
  const user = await auth.registerUser("Flow Customer", "flow@test.local", "password1");
  assert.equal(user.role, "CUSTOMER");
  assert.ok(user.id);

  // Wrong password rejected, correct accepted
  const bad = await auth.verifyUser("flow@test.local", "nope");
  const good = await auth.verifyUser("flow@test.local", "password1");
  assert.equal(bad, null);
  assert.equal(good.id, user.id);

  // Deactivated accounts cannot log in
  d.prepare("UPDATE users SET status = 'DISABLED' WHERE id = ?").run(user.id);
  const disabled = await auth.verifyUser("flow@test.local", "password1");
  assert.equal(disabled, null);
  d.prepare("UPDATE users SET status = 'ACTIVE' WHERE id = ?").run(user.id);

  // Create a priced package and book it
  const pkgId = "flow-pkg";
  const now = Math.floor(Date.now() / 1000);
  d.prepare(
    `INSERT INTO packages (id,name,slug,adultPricePaise,currency,published,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?)`
  ).run(pkgId, "Flow Package", "flow-pkg", 2000000, "NPR", 1, now, now);

  const res = booking.createBooking({
    customerId: user.id,
    packageId: pkgId,
    travelDate: "2027-06-01",
    adults: 2,
    children: 0,
    rooms: 1,
  });
  assert.equal(res.ok, true);
  assert.equal(res.totalPricePaise, 4000000);

  // Record a payment (as an admin would) and confirm revenue aggregation
  const payId = "flow-pay";
  d.prepare(
    `INSERT INTO payments (id,reference,bookingId,customerId,amountPaise,currency,method,status,recordedBy,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  ).run(payId, "PAY-FLOW", res.bookingId, user.id, 4000000, "NPR", "BANK_TRANSFER", "PAID", user.id, now, now);
  d.prepare("UPDATE bookings SET paymentStatus = 'PAID' WHERE id = ?").run(res.bookingId);

  const revenue = d.prepare("SELECT COALESCE(SUM(amountPaise),0) s FROM payments WHERE status='PAID'").get().s;
  assert.equal(revenue, 4000000);

  // Confirm booking and verify history + notification
  booking.changeBookingStatus(res.bookingId, "CONFIRMED", user.id, "Paid in full");
  const hist = d.prepare("SELECT COUNT(*) c FROM bookingStatusHistory WHERE bookingId = ?").get(res.bookingId).c;
  const notes = d.prepare("SELECT COUNT(*) c FROM notifications WHERE userId = ?").get(user.id).c;
  assert.ok(hist >= 2);
  assert.ok(notes >= 1);

  // Ownership: another customer cannot see this booking's data via scoped query
  const other = await auth.registerUser("Other", "other@test.local", "password1");
  const scoped = d.prepare("SELECT id FROM bookings WHERE customerId = ?").all(other.id);
  assert.equal(scoped.length, 0);
});