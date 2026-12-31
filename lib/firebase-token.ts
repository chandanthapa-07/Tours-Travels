/**
 * Server-side Firebase ID-token verification (single entry point).
 *
 * Delegates to the Firebase Admin SDK verifier in ./firebase-admin-token, which
 * performs real cryptographic signature validation and enforces the Bookingnear
 * project/issuer. The previous Identity Toolkit REST approach has been removed
 * because it relied on an endpoint whose claim coverage is harder to guarantee
 * and could be misconfigured.
 *
 * Never call this from a client bundle. It imports "server-only".
 */
export {
  verifyFirebaseIdToken as verifyIdToken,
  FirebaseAuthError,
  EXPECTED_PROJECT_ID,
  EXPECTED_ISSUER,
  type VerifiedFirebaseIdentity,
} from "./firebase-admin-token";

export type { DecodedIdToken } from "firebase-admin/auth";