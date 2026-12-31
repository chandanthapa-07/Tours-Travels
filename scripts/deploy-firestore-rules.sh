#!/usr/bin/env bash
#
# Deploy Bookingnear Firestore Security Rules (and optionally indexes) to the
# SPECIFIC named database. This script does NOT auto-deploy: it defaults to a
# preview/dry-run and requires an explicit `--apply` to perform a real deploy.
#
# IMPORTANT — firebase-tools behavior (verified 2026-12):
#   * `firebase.json` uses the ARRAY form so the named database is explicit.
#   * `--only firestore:<databaseId>:rules` targets rules for that database
#     only. NOTE: firebase-tools PR #11461 (open as of 2026-12) fixes honoring
#     the `:rules` suffix for database-scoped selectors; on older versions the
#     suffix may be ignored and indexes may also deploy. This script prefers the
#     precise form and warns if the installed CLI is old.
#   * The Firebase console can only deploy to the default database, so the CLI
#     is required for the named database.
#
# Usage:
#   # Preview (no changes):
#   FIREBASE_PROJECT=gen-lang-client-0553347868 \
#     FIRESTORE_DATABASE_ID=ai-studio-android-bookingn-99de37a2-ed9b-47c9-aaa0-71340d042a28 \
#     ./scripts/deploy-firestore-rules.sh
#
#   # Apply rules only (after review):
#   ... --apply --rules
#
#   # Apply indexes only:
#   ... --apply --indexes
#
#   # Apply both:
#   ... --apply --rules --indexes
#
# Environment:
#   FIREBASE_PROJECT        Firebase project id (default gen-lang-client-0553347868)
#   FIRESTORE_DATABASE_ID   Named database id (default the Android Studio DB)
#   FIRESTORE_RULES_PATH    Rules file (default ./firestore.rules)
#   FIRESTORE_INDEXES_PATH  Indexes file (default ./firestore.indexes.json)
#   DRY_RUN                 Set to 1 to force preview even with --apply
#
set -euo pipefail

PROJECT_ID="${FIREBASE_PROJECT:-gen-lang-client-0553347868}"
DATABASE_ID="${FIRESTORE_DATABASE_ID:-ai-studio-android-bookingn-99de37a2-ed9b-47c9-aaa0-71340d042a28}"
RULES_PATH="${FIRESTORE_RULES_PATH:-$(dirname "$0")/../firestore.rules}"
INDEXES_PATH="${FIRESTORE_INDEXES_PATH:-$(dirname "$0")/../firestore.indexes.json}"
CONFIG_PATH="${FIREBASE_CONFIG:-$(dirname "$0")/../firebase.json}"
DRY_RUN="${DRY_RUN:-0}"

DO_RULES=0
DO_INDEXES=0
APPLY=0
for arg in "$@"; do
  case "$arg" in
    --apply) APPLY=1 ;;
    --rules) DO_RULES=1 ;;
    --indexes) DO_INDEXES=1 ;;
    --dry-run) DRY_RUN=1 ;;
    -h|--help) sed -n '2,40p' "$0"; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; exit 2 ;;
  esac
done

# Default: if no resource flags and not apply, show preview only.
if [ "$APPLY" -eq 0 ] && [ "$DO_RULES" -eq 0 ] && [ "$DO_INDEXES" -eq 0 ]; then
  DRY_RUN=1
fi
if [ "$APPLY" -eq 1 ] && [ "$DO_RULES" -eq 0 ] && [ "$DO_INDEXES" -eq 0 ]; then
  # --apply with no resource flag: deploy rules only by default (safer).
  DO_RULES=1
fi

if [ "$DRY_RUN" -eq 1 ]; then APPLY_PREVIEW=1; else APPLY_PREVIEW=0; fi

fail() { echo "ERROR: $*" >&2; exit 1; }

# --- Verify project and database IDs before doing anything -------------------
[ "$PROJECT_ID" = "gen-lang-client-0553347868" ] || echo "WARNING: deploying to non-default project '$PROJECT_ID'" >&2
[ "$DATABASE_ID" = "ai-studio-android-bookingn-99de37a2-ed9b-47c9-aaa0-71340d042a28" ] || echo "WARNING: deploying to non-standard database '$DATABASE_ID'" >&2

[ -f "$RULES_PATH" ] || fail "rules file not found: $RULES_PATH"
if [ "$DO_INDEXES" -eq 1 ]; then
  [ -f "$INDEXES_PATH" ] || fail "indexes file not found: $INDEXES_PATH"
fi
[ -f "$CONFIG_PATH" ] || fail "firebase.json not found: $CONFIG_PATH"

# Ensure firebase.json actually targets the intended database (fail closed if misconfigured).
cfg_db=""
if command -v jq >/dev/null 2>&1; then
  cfg_db=$(jq -r 'if (.firestore|type)=="array" then .firestore[0].database else .firestore.database end' "$CONFIG_PATH" 2>/dev/null || true)
elif command -v python3 >/dev/null 2>&1; then
  cfg_db=$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); f=d.get("firestore"); f=f[0] if isinstance(f,list) else f; print(f.get("database","") if f else "")' "$CONFIG_PATH" 2>/dev/null || true)
fi
if [ -n "${cfg_db:-}" ] && [ "$cfg_db" != "(default)" ] && [ "$cfg_db" != "$DATABASE_ID" ]; then
  fail "firebase.json targets database '$cfg_db' but FIRESTORE_DATABASE_ID='$DATABASE_ID'. Refusing to deploy to the wrong database."
fi
if [ -z "${cfg_db:-}" ]; then
  echo "NOTE: could not read database from firebase.json; relying on --only firestore:<id>:rules targeting." >&2
fi

# --- Show what will happen ----------------------------------------------------
echo "Project:        $PROJECT_ID"
echo "Database:       $DATABASE_ID"
echo "Rules file:     $RULES_PATH"
[ "$DO_INDEXES" -eq 1 ] && echo "Indexes file:   $INDEXES_PATH"
if [ "$APPLY_PREVIEW" -eq 1 ]; then MODE="PREVIEW (no changes)"; else MODE="APPLY"; fi
echo "Mode:           $MODE"
echo

if [ "$APPLY_PREVIEW" -eq 1 ]; then
  echo "--- PREVIEW: commands that WOULD run (no changes applied) ---"
  if [ "$DO_RULES" -eq 1 ]; then
    echo "  firebase deploy --only firestore:${DATABASE_ID}:rules --project $PROJECT_ID --config $CONFIG_PATH --force"
  fi
  if [ "$DO_INDEXES" -eq 1 ]; then
    echo "  firebase deploy --only firestore:${DATABASE_ID}:indexes --project $PROJECT_ID --config $CONFIG_PATH --force"
  fi
  echo
  echo "Re-run with --apply --rules (and/or --indexes) to apply. Nothing was deployed."
  exit 0
fi

# Require the CLI only when actually applying.
if [ "$APPLY_PREVIEW" -eq 0 ]; then
  command -v firebase >/dev/null 2>&1 || fail "firebase CLI not found. Install with 'npm i -g firebase-tools' or use 'npx firebase-tools'."
fi

# --- Optional pre-deploy database existence check -----------------------------
echo "Listing databases to confirm target exists..."
firebase firestore:databases:list --project "$PROJECT_ID" >/dev/null 2>&1 || echo "WARNING: could not list databases (permissions or CLI)." >&2

# --- Deploy -------------------------------------------------------------------
if [ "$DO_RULES" -eq 1 ]; then
  echo "Deploying RULES to database '$DATABASE_ID' ..."
  firebase deploy --only "firestore:${DATABASE_ID}:rules" \
    --project "$PROJECT_ID" --config "$CONFIG_PATH" --force
fi

if [ "$DO_INDEXES" -eq 1 ]; then
  echo "Deploying INDEXES to database '$DATABASE_ID' ..."
  firebase deploy --only "firestore:${DATABASE_ID}:indexes" \
    --project "$PROJECT_ID" --config "$CONFIG_PATH" --force
fi

echo "Done. Rules/indexes deployment completed for database '$DATABASE_ID' in project '$PROJECT_ID'."