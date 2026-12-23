# Firebase Integration — Implementation Status & Migration Guide

> Scope: complete the actual Firebase integration for the Bookingnear website while
> preserving the existing UI, SQLite backend, and authorization architecture.

## 1. What was actually implemented

### Firestore data model
Collections (see `lib/firestore-service.ts`):

- `packages/{id}` — mirrors the SQLite `packages` table, plus `archived` and
  `sqliteId`. Fields preserve the original schema (prices in paise, currency,
  durations, inclusions/exclusions, itinerary, cancellation policy, featured,
  published).
- `bookings/{id}` — mirrors the SQLite `bookings` table, plus `customerId`,
  `customerEmail`, `customerName`, `packageName`, `destinationName`,
  `assignedStaffId`, `adminNote`, `sqliteId`, `idempotencyKey`, and an append-only
  `history` array capturing every status change.
- `bookingEvents/{id}` — mirror event log (server-written only).
- `users/{uid}` — Firebase UID → profile/role. This is the identity mapping
  between Firebase Auth and the website/Android app.
- `idempotency/{key}` — server-only dedupe keys for booking creation.

### Booking status workflow
`lib/firestore-service.ts` defines `BOOKING_TRANSITIONS` enforcing
`PENDING → UNDER_REVIEW → CONFIRMED/REJECTED → COMPLETED/CANCELLED`
plus `CANCELLATION_REQUESTED` as an intermediate state. Terminal states
(`REJECTED`, `COMPLETED`, `CANCELLED`) cannot be re-transitioned. Every change
appends to `history` with previous status, new status, actor, role, note, and
timestamp, and writes a `bookingEvents` document.

### Validation & idempotency
- Server-side validation of package fields, participant counts, room counts,
  and allowed status transitions before any write.
- Duplicate package prevention via unique `slug` check and pre-existing id check.
- Duplicate booking prevention (same customer/package/date while not terminal).
- Idempotency keys prevent double-submitted bookings from creating duplicates.

### Authentication
- Website remains backed by SQLite (`lib/auth.ts`), which is the authoritative
  identity store for the existing UI. Firebase Auth is the shared identity
  provider used by the website and the Android app.
- A Firebase-only account is **not** auto-promoted to `ADMIN` and cannot obtain
  website access until a `users/{uid}` document with a non-default role is
  created through a privileged path.
- Server endpoints verify Firebase ID tokens via
  `lib/firebase-token.ts` (Identity Toolkit `verify:checkIdToken`) and resolve the
  role from Firestore `users/{uid}` — never trust a client-supplied role.

### Security rules (`firestore.rules`)
- Customers/agents read only their own bookings; staff read only assigned
  bookings; admins read all.
- Customers cannot change customerId, package, or admin fields; only request
  cancellation on their own PENDING/CONFIRMED booking.
- Users cannot change their own role/status.
- Only SUPER_ADMIN can delete packages with no bookings.
- `idempotency` and `bookingEvents` are not client-writable.
- Default deny for all other paths.

## 2. Android integration status: BLOCKED

No Android source code exists in this repository. Nothing was fabricated.
The expected contracts are documented below so the Android developer can
implement against them.

### Android / website shared auth contract
1. Sign in with Firebase Email/Password (same project
   `gen-lang-client-0553347868`).
2. Obtain the Firebase ID token and send it as
   `Authorization: Bearer <idToken>` to any privileged server endpoint.
3. The server resolves the role from `users/{uid}` in Firestore. If no mapping
   exists, the request is denied (fail-closed).

### Expected Firestore structures (Android-readable per rules)
- `packages`: public read of `{published == 1 && archived != 1}`.
- `bookings`: a client may read only where `customerId == uid` (or staff
  assignment). Use a query with `where("customerId", "==", uid)`.
- Writes to `bookings` from a client are restricted to creating a PENDING
  document owned by the caller; admin transitions should go through a trusted
  server/Admin SDK path.

### Required Android work (not done here)
- Add Firebase Android SDK (`google-services.json`), initialize Auth/Firestore.
- Implement the same login/registration and token handling as the website.
- Subscribe to `packages` and own `bookings` with lifecycle-aware listeners and
  cleanup; handle offline/reconnect and deduplicate by document id.

## 3. Migration strategy (SQLite → Firestore identity)

1. Keep SQLite as the authoritative website store during the transition.
2. For each user, create a Firebase Auth account only if one does not exist,
   then write `users/{uid}` with the existing SQLite role and status. Never
   infer a role from email/password success.
3. Store the Firebase UID in the SQLite `users.firebaseUid` column (add via
   migration) so the website can resolve the same human across both stores.
4. Cutover only after a parallel-run: compare counts and roles per user, and
   ensure no Firebase-only account has an admin role.
5. Passwords are NOT migrated to Firebase (Firestore/Firebase Auth uses its own
   credential store). Users must reset passwords once during cutover, or the
   project owner must decide on a one-time hash-import path (not implemented,
   as it requires secure secret handling).

## 4. Deployment / manual steps required from the project owner

1. Create/add a Web app in Firebase Console for
   `gen-lang-client-0553347868` and copy its config into `.env`
   (`NEXT_PUBLIC_FIREBASE_*`). Do not commit secrets.
2. Enable Email/Password provider in Firebase Console > Authentication > Sign-in
   method.
3. Create/select the Firestore database
   `ai-studio-android-bookingn-99de37a2-ed9b-47c9-aaa0-71340d042a28`.
4. Deploy rules (dry-run first):
   ```bash
   firebase deploy --only firestore:rules --project gen-lang-client-0553347868
   # or: FIREBASE_PROJECT=... ./scripts/deploy-firestore-rules.sh
   ```
   Review `firestore.rules` in the console's Rules Playground before deploying.
5. Create `users/{uid}` documents for admins/staff/agents with the correct roles
   through a privileged server path or the console (never client-side).
6. If using Admin SDK privileged operations, provision a dedicated service
   account with only the required Firebase/Firestore roles (no Owner/Editor),
   point `GOOGLE_APPLICATION_CREDENTIALS` at it, and keep the key secret/git-ignored.
7. Set `FIRESTORE_DATABASE_ID` if not using the default database.

## 5. Test status

- TypeScript: all non-test source typechecks cleanly. `tests/*.test.ts` have
  pre-existing type errors (unchanged by this work).
- Lint: modified files clean (only a benign unused-helper warning remains in
  `lib/firebase-token.ts`).
- Runtime tests: 9 pre-existing failures because this environment runs Node 20
  without the `node:sqlite` built-in module; the 11 rules tests skip because the
  Firestore emulator/`@firebase/rules-unit-testing` is unavailable offline.
- Firestore read/write, sync, and rules tests require the emulator plus
  `firebase-tools`/`@firebase/rules-unit-testing`, which could not be installed
  (no network in this environment). They are written and ready but NOT executed.

## 6. Files

Created:
- `lib/firebase.ts` (real client/config, replaced stub)
- `lib/firebase-token.ts` (server ID-token verification)
- `lib/firestore-service.ts` (packages/bookings CRUD, transitions, validation, idempotency)
- `lib/firestore-sync.ts` (client listeners, offline/reconnect, dedupe)
- `firestore.rules`, `firestore.json`, `firestore.indexes.json`
- `scripts/deploy-firestore-rules.sh`
- `tests/rules.test.ts`
- `FIRESTORE_INTEGRATION_STATUS.md` (this file)

Modified:
- `lib/auth.ts` (removed Firebase→ADMIN promotion and duplicate-registration fallback; SQLite authoritative)
- `lib/roles.ts` (exported types, added token-based role helper path)
- `app/admin/actions.ts` (removed bogus imports; mirrors package CRUD and booking status to Firestore best-effort)
- `.env.example` (Firebase vars)
- `package.json` (`test:rules` script; `firebase` runtime dependency)
- `lib/firebase.ts` was the prior stub (see created)
---

## 9. CRITICAL SECURITY & AUTH REPAIR (post-audit) — STATUS

See the chat report. Summary of changes in this phase:

- Signed HMAC-SHA256 sessions (`lib/session.ts`), CSRF double-submit (`lib/csrf.ts`),
  hardened middleware, secure cookie flags, DB-resolved roles.
- Firebase Admin SDK server token verification (`lib/firebase-admin-token.ts`,
  re-exported via `lib/firebase-token.ts`) enforcing aud/iss/exp/iat/uid; typed
  Firebase authz helpers in `lib/roles.ts`.
- Idempotent `firebaseUid` SQLite migration (nullable, unique non-null index).
- Atomic Firestore writes via transactions with scoped idempotency keys,
  request fingerprints, and duplicate/slug lock documents.
- Rewritten `firestore.rules`: no client booking create/history/payment/ownership
  edits, no client package delete, single events subcollection, users cannot
  change role/status/firebaseUid, default deny.
- `firebase.json` (named-DB array form) + deploy script with ID verification,
  rules/index separation, dry-run, and wrong-DB guard.
- `lib/firestore-sync.ts`: auth-aware cleanup, session-derived identity,
  error classification, stable dedupe.
- Tests: `tests/session.test.ts`, `tests/firebase-authz.test.ts`,
  `tests/firestore-sync.test.ts`, expanded `tests/rules.test.ts`.

### Test results (this environment)
- Source typecheck: 0 errors. (15 total errors are pre-existing in
  `tests/flow.test.ts` / `tests/platform.test.ts`, baseline-identical.)
- ESLint on changed files: clean.
- Build: compiles (excluding the pre-existing test type errors).
- `npm test`: 29 pass, 9 fail (pre-existing `node:sqlite` unavailable on Node 20),
  15 skipped (Firestore emulator/`@firebase/rules-unit-testing` not installable offline).
  Rules and live token verification are NOT executed — see blockers.

### Not done / blocked
- No deploy performed. No Firebase credentials available. Rules and live token
  verification require the emulator/real project and were not executed.
- Account linking (verified dual-ownership) is documented but NOT implemented.
