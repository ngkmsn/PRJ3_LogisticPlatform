#!/usr/bin/env bash
# Resets the local demo to a known, tidy state.
#
#   1. Deletes all order, assignment, tracking and notification data (orders, status history,
#      assignments, driver GPS, inbox/outbox events, notifications, dead letters).
#   2. Keeps every account: users, roles and driver profiles in user_db are not touched.
#   3. Runs scripts/demo-data.sh to create a fresh, small set of demo orders.
#
# Runs against the Postgres container from docker-compose.yml, so it works both for the
# infrastructure-only setup and for `docker compose --profile app up`. The backend must be
# running for step 3 (it seeds through the API gateway).
#
# Usage: bash scripts/reset-demo.sh --yes            reset and reseed
#        bash scripts/reset-demo.sh --yes --no-seed  only delete the data
set -euo pipefail

PG_CONTAINER="${PG_CONTAINER:-logistics-postgres}"
PG_USER="${POSTGRES_USER:-postgres}"
GATEWAY="${GATEWAY:-http://localhost:8080}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

confirmed=false
seed=true
for arg in "$@"; do
  case "$arg" in
    --yes) confirmed=true ;;
    --no-seed) seed=false ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

if [[ "$confirmed" != true ]]; then
  cat >&2 <<'EOF'
This permanently deletes every order, assignment, GPS position and notification in the local
databases (accounts and driver profiles are kept), then creates fresh demo orders.
Run again with --yes to continue:  bash scripts/reset-demo.sh --yes
EOF
  exit 1
fi

if ! docker exec "$PG_CONTAINER" pg_isready -q -U "$PG_USER" >/dev/null 2>&1; then
  echo "ERROR: Postgres container '$PG_CONTAINER' is not running. Start it with: docker compose up -d" >&2
  exit 1
fi

wipe() {
  local db=$1 tables=$2
  docker exec -i "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -q -U "$PG_USER" -d "$db" \
    -c "TRUNCATE TABLE $tables RESTART IDENTITY CASCADE;"
  echo "  $db: cleared $tables"
}

echo "Deleting demo data..."
wipe order_db        "order_status_history, order_items, outbox_events, orders"
wipe shipment_db     "assignment_history, assignments, shipments, driver_locations, inbox_events, outbox_events, dead_letter_messages"
wipe notification_db "notifications, inbox_events"

if [[ "$seed" != true ]]; then
  echo "Done (no reseed)."
  exit 0
fi

echo "Waiting for the API gateway at $GATEWAY..."
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null "$GATEWAY/q/health/ready"; then break; fi
  sleep 2
done
if ! curl -fsS -o /dev/null "$GATEWAY/q/health/ready"; then
  echo "ERROR: the gateway is not ready; start the backend, then run: bash scripts/demo-data.sh" >&2
  exit 1
fi

GATEWAY="$GATEWAY" bash "$SCRIPT_DIR/demo-data.sh"
