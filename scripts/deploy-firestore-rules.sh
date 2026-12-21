#!/usr/bin/env bash
# Deploy Firestore Security Rules to the Bookingnear project.
#
# Prerequisites (manual, project owner):
#   - Firebase CLI authenticated:  firebase login
#   - The project gen-lang-client-0553347868 selected / linked
#
# Usage:
#   FIREBASE_PROJECT=gen-lang-client-0553347868 ./scripts/deploy-firestore-rules.sh
#
# NOTE: This only deploys rules. It does NOT deploy indexes or the database.
# The Firestore database id is the Android Studio default "ai-studio-android-..." ;
# confirm it exists in the console before deploying.

set -euo pipefail

PROJECT_ID="${FIREBASE_PROJECT:-gen-lang-client-0553347868}"
RULES_FILE="$(dirname "$0")/../firestore.rules"
CONFIG_FILE="$(dirname "$0")/../firestore.json"

if [ ! -f "$RULES_FILE" ]; then
  echo "Missing $RULES_FILE" >&2
  exit 1
fi

command -v firebase >/dev/null 2>&1 || {
  echo "firebase CLI not found. Install with: npm i -g firebase-tools" >&2
  exit 1
}

# Build a temporary firebase.json pointing at the rules and target database.
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

cat > "$TMP_DIR/firebase.json" <<JSON
{
  "firestore": {
    "rules": "$(basename "$RULES_FILE")",
    "indexes": "$(dirname "$CONFIG_FILE")/firestore.indexes.json"
  }
}
JSON

cp "$RULES_FILE" "$TMP_DIR/firestore.rules"
[ -f "$(dirname "$CONFIG_FILE")/firestore.indexes.json" ] && cp "$(dirname "$CONFIG_FILE")/firestore.indexes.json" "$TMP_DIR/" || true

cd "$TMP_DIR"
firebase deploy --only firestore:rules --project "$PROJECT_ID"

echo "Rules deployed to $PROJECT_ID"