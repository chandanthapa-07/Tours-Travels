/**
 * SERVER-ONLY Firestore instance using the Firebase Admin SDK.
 *
 * Admin SDK bypasses Firestore Security Rules by design. Every function using
 * this instance must perform its own authorization (the service layer does,
 * via the resolved principal/role). Never expose this to clients.
 *
 * Targets the configured named Firestore database (FIRESTORE_DATABASE_ID) when
 * set, otherwise the project default database.
 */
import "server-only";

import {
  initializeApp,
  getApps,
  type App,
} from "firebase-admin/app";
import {
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";

let adminApp: App | null = null;

function getAdminApp(): App {
  if (adminApp) return adminApp;
  const existing = getApps();
  if (existing.length > 0) {
    adminApp = existing[0];
    return adminApp;
  }
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("Firebase project id not configured for Admin Firestore (set FIREBASE_PROJECT_ID).");
  }
  adminApp = initializeApp({ projectId }, "bookingnear-admin-firestore");
  return adminApp;
}

export function getAdminFirestore(): Firestore {
  const db = getFirestore(getAdminApp());
  const databaseId = process.env.FIRESTORE_DATABASE_ID;
  if (databaseId) {
    // Named database support (Firestore Admin SDK).
    try {
      // @ts-expect-error - `database()` is available in recent Admin SDK versions.
      return db.database(databaseId);
    } catch {
      // Fall back to default if the installed SDK lacks named-database support.
      return db;
    }
  }
  return db;
}