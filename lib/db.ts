import { DatabaseSync } from "node:sqlite";
import path from "path";
import crypto from "crypto";
import { destinations as seedDestinations, packages as seedPackages } from "./content";

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), "data", "bookingnear.db");
const randomUUID = () => crypto.randomUUID();

let singleton: DatabaseSync | null = null;

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'CUSTOMER',
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  phone TEXT,
  address TEXT,
  avatar TEXT,
  firebaseUid TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS destinations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  country TEXT,
  region TEXT,
  description TEXT,
  fullDescription TEXT,
  image TEXT,
  category TEXT,
  highlights TEXT,
  bestSeason TEXT,
  duration TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  seoTitle TEXT,
  seoDescription TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  destinationId TEXT REFERENCES destinations(id) ON DELETE SET NULL,
  shortDescription TEXT,
  description TEXT,
  coverImage TEXT,
  durationDays INTEGER,
  durationNights INTEGER,
  adultPricePaise INTEGER,
  childPricePaise INTEGER,
  currency TEXT NOT NULL DEFAULT 'NPR',
  maxParticipants INTEGER,
  minParticipants INTEGER,
  accommodation TEXT,
  transportation TEXT,
  meals TEXT,
  inclusions TEXT,
  exclusions TEXT,
  itinerary TEXT,
  cancellationPolicy TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  customerId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  packageId TEXT REFERENCES packages(id) ON DELETE SET NULL,
  destinationId TEXT REFERENCES destinations(id) ON DELETE SET NULL,
  packageName TEXT,
  destinationName TEXT,
  travelDate TEXT,
  returnDate TEXT,
  adults INTEGER NOT NULL DEFAULT 1,
  children INTEGER NOT NULL DEFAULT 0,
  rooms INTEGER NOT NULL DEFAULT 1,
  contactName TEXT,
  contactPhone TEXT,
  contactEmail TEXT,
  specialRequirements TEXT,
  emergencyContact TEXT,
  totalPricePaise INTEGER,
  currency TEXT NOT NULL DEFAULT 'NPR',
  status TEXT NOT NULL DEFAULT 'PENDING',
  paymentStatus TEXT NOT NULL DEFAULT 'UNPAID',
  assignedStaffId TEXT REFERENCES users(id) ON DELETE SET NULL,
  adminNote TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bookingStatusHistory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bookingId TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT,
  changedBy TEXT REFERENCES users(id) ON DELETE SET NULL,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS flightEnquiries (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  customerId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tripType TEXT,
  fromCity TEXT,
  toCity TEXT,
  departureDate TEXT,
  returnDate TEXT,
  adults INTEGER NOT NULL DEFAULT 1,
  children INTEGER NOT NULL DEFAULT 0,
  infants INTEGER NOT NULL DEFAULT 0,
  cabinClass TEXT,
  preferredAirline TEXT,
  requirements TEXT,
  status TEXT NOT NULL DEFAULT 'NEW',
  assignedStaffId TEXT REFERENCES users(id) ON DELETE SET NULL,
  quotation TEXT,
  adminNote TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  bookingId TEXT REFERENCES bookings(id) ON DELETE SET NULL,
  customerId TEXT REFERENCES users(id) ON DELETE SET NULL,
  amountPaise INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NPR',
  method TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  transactionRef TEXT,
  recordedBy TEXT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT,
  message TEXT,
  type TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  customerId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bookingId TEXT REFERENCES bookings(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL,
  comment TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  featured INTEGER NOT NULL DEFAULT 0,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS contactEnquiries (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT,
  subject TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  assignedStaffId TEXT REFERENCES users(id) ON DELETE SET NULL,
  adminNote TEXT,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS auditLogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actorId TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT,
  entityId TEXT,
  meta TEXT,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS websiteContent (
  key TEXT PRIMARY KEY,
  value TEXT,
  updatedAt INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customerId);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(bookingId);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId, read);
CREATE INDEX IF NOT EXISTS idx_dest_published ON destinations(published);
CREATE INDEX IF NOT EXISTS idx_pkg_published ON packages(published);
`;

function hashPassword(password: string, salt: string) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function seed() {
  const now = Math.floor(Date.now() / 1000);

  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userCount = (getDb().prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number }).c;
  if (userCount === 0 && adminEmail && adminPassword) {
    const salt = randomUUID();
    getDb()
      .prepare(
        "INSERT INTO users (id,name,email,passwordHash,role,status,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?)"
      )
      .run(
        randomUUID(),
        process.env.SEED_ADMIN_NAME || "Super Admin",
        adminEmail,
        `${salt}:${hashPassword(adminPassword, salt)}`,
        "SUPER_ADMIN",
        "ACTIVE",
        now,
        now
      );
  }

  const destCount = (getDb().prepare("SELECT COUNT(*) AS c FROM destinations").get() as { c: number }).c;
  if (destCount === 0) {
    const ins = getDb().prepare(
      `INSERT INTO destinations (id,name,slug,country,region,description,fullDescription,image,category,featured,published,createdAt,updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
    );
    for (const d of seedDestinations) {
      ins.run(
        randomUUID(),
        d.name,
        d.name.toLowerCase().replace(/\s+/g, "-"),
        d.region === "Worldwide" ? "Worldwide" : "Nepal",
        d.region,
        d.desc,
        d.desc,
        d.image,
        d.region === "Worldwide" ? "International" : "Domestic",
        d.name === "Pokhara" || d.name === "Everest Region" ? 1 : 0,
        1,
        now,
        now
      );
    }
  }

  const pkgCount = (getDb().prepare("SELECT COUNT(*) AS c FROM packages").get() as { c: number }).c;
  if (pkgCount === 0) {
    const ins = getDb().prepare(
      `INSERT INTO packages (id,name,slug,destinationId,shortDescription,description,coverImage,durationDays,currency,featured,published,inclusions,exclusions,itinerary,createdAt,updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    );
    const destRows = getDb().prepare("SELECT id,name FROM destinations").all() as { id: string; name: string }[];
    const destByName = new Map(destRows.map((d) => [d.name, d.id]));
    for (const p of seedPackages) {
      const days = parseInt(p.duration, 10) || 1;
      ins.run(
        randomUUID(),
        p.title,
        p.title.toLowerCase().replace(/\s+/g, "-"),
        destByName.get(p.destination) || null,
        p.desc,
        p.desc,
        p.image,
        days,
        "NPR",
        p.tag === "Adventure" || p.tag === "Culture" ? 1 : 0,
        1,
        "Accommodation, transport and guided sightseeing",
        "International flights and personal expenses",
        `Day 1: Arrival and welcome\nDay 2-${days}: Guided exploration and activities\nDay ${days}: Departure`,
        now,
        now
      );
    }
  }
}

/**
 * Idempotent, additive migrations for existing databases. Safe to run on every
 * startup: each step checks current schema before changing anything. Never
 * rewrites or drops existing rows/columns beyond adding the nullable firebaseUid.
 */
function runMigrations(db: DatabaseSync): void {
  const columns = db
    .prepare("PRAGMA table_info(users)")
    .all() as { name: string }[];
  if (!columns.some((c) => c.name === "firebaseUid")) {
    db.exec("ALTER TABLE users ADD COLUMN firebaseUid TEXT");
  }
  // Unique index only over non-null UIDs so many NULLs are allowed, but a given
  // Firebase UID can map to at most one SQLite account.
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_firebaseUid ON users(firebaseUid) WHERE firebaseUid IS NOT NULL",
  );
}

export function getDb(): DatabaseSync {
  if (singleton) return singleton;
  const db = new DatabaseSync(DB_PATH);
  db.exec(SCHEMA);
  runMigrations(db);
  singleton = db;
  seed();
  return db;
}

export function nowSec() {
  return Math.floor(Date.now() / 1000);
}

export { DB_PATH };