import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Use an isolated temp database and seed an admin before importing the DB layer.
const dir = mkdtempSync(path.join(tmpdir(), "bn-test-"));
process.env.DB_PATH = path.join(dir, "test.db");
process.env.SEED_ADMIN_EMAIL = "admin@test.local";
process.env.SEED_ADMIN_PASSWORD = "secret123";
process.env.SEED_ADMIN_NAME = "Test Admin";

let db: typeof import("../lib/db");
let money: typeof import("../lib/money");
let booking: typeof import("../lib/booking");

before(async () => {
  db = await import("../lib/db");
  money = await import("../lib/money");
  booking = await import("../lib/booking");
});

test("money conversions are decimal-safe", () => {
  assert.equal(money.toPaise(12.5), 1250);
  assert.equal(money.fromPaise(1250), 12.5);
  assert.equal(money.formatNpr(1250000), "NPR 12,500");
});

test("schema seeds destinations, packages and a super admin", () => {
  const d = db.getDb();
  const dest = d.prepare("SELECT COUNT(*) c FROM destinations").get().c;
  const pkg = d.prepare("SELECT COUNT(*) c FROM packages").get().c;
  const admin = d.prepare("SELECT role FROM users WHERE email = ?").get("admin@test.local");
  assert.ok(dest >= 6, "destinations seeded");
  assert.ok(pkg >= 6, "packages seeded");
  assert.equal(admin.role, "SUPER_ADMIN");
});

test("server-side price calculation", () => {
  assert.equal(booking.calculatePrice(1000000, 500000, 2, 1), 2500000);
  assert.equal(booking.calculatePrice(null, null, 2, 1), null);
});

function makeCustomer(email: string) {
  const id = `cust-${email}`;
  const now = Math.floor(Date.now() / 1000);
  db.getDb()
    .prepare("INSERT INTO users (id,name,email,passwordHash,role,status,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?)")
    .run(id, "Test Customer", email, "x:y", "CUSTOMER", "ACTIVE", now, now);
  return id;
}

function makePricedPackage(name: string, adult: number, child: number, max: number | null) {
  const id = `pkg-${name}`;
  const now = Math.floor(Date.now() / 1000);
  db.getDb()
    .prepare(
      `INSERT INTO packages (id,name,slug,destinationId,adultPricePaise,childPricePaise,currency,maxParticipants,minParticipants,published,createdAt,updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(id, name, name, null, adult, child, "NPR", max, 1, 1, now, now);
  return id;
}

test("booking creation calculates price and sets PENDING", () => {
  const cust = makeCustomer("a@test.local");
  const pkg = makePricedPackage("Test Trek", 1000000, 500000, 10);
  const res = booking.createBooking({
    customerId: cust,
    packageId: pkg,
    travelDate: "2027-01-10",
    adults: 2,
    children: 1,
    rooms: 1,
  });
  assert.equal(res.ok, true);
  assert.equal(res.totalPricePaise, 2500000);
  const row = db.getDb().prepare("SELECT status FROM bookings WHERE id = ?").get(res.bookingId);
  assert.equal(row.status, "PENDING");
});

test("duplicate pending submission is rejected", () => {
  const cust = makeCustomer("b@test.local");
  const pkg = makePricedPackage("Dup Tour", 1000000, 500000, 10);
  const first = booking.createBooking({ customerId: cust, packageId: pkg, travelDate: "2027-02-01", adults: 1, children: 0, rooms: 1 });
  assert.equal(first.ok, true);
  const second = booking.createBooking({ customerId: cust, packageId: pkg, travelDate: "2027-02-01", adults: 1, children: 0, rooms: 1 });
  assert.equal(second.ok, false);
});

test("availability limit is enforced server-side", () => {
  const cust = makeCustomer("c@test.local");
  const pkg = makePricedPackage("Small Group", 1000000, 500000, 2);
  const res = booking.createBooking({ customerId: cust, packageId: pkg, travelDate: "2027-03-01", adults: 3, children: 0, rooms: 1 });
  assert.equal(res.ok, false);
  assert.match(res.error, /maximum of 2/);
});

test("status change records history and notifies the customer", () => {
  const cust = makeCustomer("d@test.local");
  const pkg = makePricedPackage("Status Tour", 1000000, 500000, 10);
  const res = booking.createBooking({ customerId: cust, packageId: pkg, travelDate: "2027-04-01", adults: 1, children: 0, rooms: 1 });
  const adminId = db.getDb().prepare("SELECT id FROM users WHERE email = ?").get("admin@test.local").id;
  const ok = booking.changeBookingStatus(res.bookingId, "CONFIRMED", adminId, "Looks good");
  assert.equal(ok, true);
  const row = db.getDb().prepare("SELECT status FROM bookings WHERE id = ?").get(res.bookingId);
  const hist = db.getDb().prepare("SELECT COUNT(*) c FROM bookingStatusHistory WHERE bookingId = ?").get(res.bookingId).c;
  const notes = db.getDb().prepare("SELECT COUNT(*) c FROM notifications WHERE userId = ?").get(cust).c;
  assert.equal(row.status, "CONFIRMED");
  assert.ok(hist >= 2, "history has create + status rows");
  assert.ok(notes >= 1, "customer notified");
});

test("unpublished package cannot be booked", () => {
  const cust = makeCustomer("e@test.local");
  const id = "pkg-hidden";
  const now = Math.floor(Date.now() / 1000);
  db.getDb()
    .prepare(
      `INSERT INTO packages (id,name,slug,adultPricePaise,currency,published,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?)`
    )
    .run(id, "Hidden", "hidden", 1000000, "NPR", 0, now, now);
  const res = booking.createBooking({ customerId: cust, packageId: id, travelDate: "2027-05-01", adults: 1, children: 0, rooms: 1 });
  assert.equal(res.ok, false);
});