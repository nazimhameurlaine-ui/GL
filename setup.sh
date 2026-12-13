#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_URL="http://127.0.0.1:8000"
FRONTEND_URL="http://127.0.0.1:5173"

if ! command -v uv >/dev/null 2>&1; then
  echo "uv is required. Install it from https://docs.astral.sh/uv/ and rerun this script." >&2
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are required. Install Node.js LTS and rerun this script." >&2
  exit 1
fi

if [[ ! -f "$BACKEND_DIR/.env" ]]; then
  cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
  echo "Created backend/.env from the example."
  echo "Set all six DEMO_*_PASSWORD values in backend/.env, then rerun ./run.sh."
  exit 1
fi

echo "Installing backend dependencies..."
(cd "$BACKEND_DIR" && uv sync --locked)
echo "Installing frontend dependencies..."
(cd "$FRONTEND_DIR" && npm ci)

echo "Checking demo account passwords..."
(
  cd "$BACKEND_DIR" && uv run python - <<'PY'
from app.core.config import get_settings

settings = get_settings()
roles = ("shopper", "vendor", "driver", "warehouse", "stock_manager", "admin")
missing = [
    f"DEMO_{role.upper()}_PASSWORD"
    for role in roles
    if getattr(settings, f"demo_{role}_password") is None
    or not getattr(settings, f"demo_{role}_password").get_secret_value()
]
if missing:
    print("Set non-empty values for: " + ", ".join(missing) + " in backend/.env")
    raise SystemExit(1)
PY
)

echo "Applying database migrations..."
(cd "$BACKEND_DIR" && uv run alembic upgrade head)

if (cd "$BACKEND_DIR" && uv run python -c '
from sqlalchemy import func, select
from app.db.session import SessionLocal
from app.models import Product

with SessionLocal() as session:
    raise SystemExit(0 if session.scalar(select(func.count()).select_from(Product)) else 1)
'); then
  echo "Development catalog already exists; leaving its data unchanged."
else
  echo "Seeding development accounts and catalog..."
  (cd "$BACKEND_DIR" && uv run python -m scripts.seed)
fi

for port in 8000 5173; do
  if (echo >/dev/tcp/127.0.0.1/"$port") >/dev/null 2>&1; then
    echo "Port $port is already in use. Stop the existing server and rerun ./setup.sh." >&2
    exit 1
  fi
done

backend_pid=""
frontend_pid=""
cleanup() {
  trap - EXIT INT TERM
  if [[ -n "$frontend_pid" ]] && kill -0 "$frontend_pid" 2>/dev/null; then
    kill "$frontend_pid" 2>/dev/null || true
  fi
  if [[ -n "$backend_pid" ]] && kill -0 "$backend_pid" 2>/dev/null; then
    kill "$backend_pid" 2>/dev/null || true
  fi
  [[ -z "$frontend_pid" ]] || wait "$frontend_pid" 2>/dev/null || true
  [[ -z "$backend_pid" ]] || wait "$backend_pid" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
