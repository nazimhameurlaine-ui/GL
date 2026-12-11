# Ecom 2026 backend

FastAPI REST API for the Ecom 2026 React frontend. The frontend uses this API
for authentication, catalog, orders, payments, stock, and staff/vendor
workflows.

## Requirements

- Python 3.11 or newer. `.python-version` pins the development environment to
  Python 3.14; `uv` can install the pinned interpreter if needed.
- [uv](https://docs.astral.sh/uv/)

The database is SQLite and needs no separate server.

## Setup

From this directory:

```sh
uv sync
cp .env.example .env
```

Edit `.env` before seeding. Set all six demo passwords to non-empty values:

```dotenv
DEMO_SHOPPER_PASSWORD=
DEMO_VENDOR_PASSWORD=
DEMO_DRIVER_PASSWORD=
DEMO_WAREHOUSE_PASSWORD=
DEMO_STOCK_MANAGER_PASSWORD=
DEMO_ADMIN_PASSWORD=
```

These are environment-only credentials; the seed never uses a built-in demo
password. Keep `.env` private (it is ignored by Git). `APP_ENV` defaults to
`development`. Before deploying, set `APP_ENV=production` and replace both
`SECRET_KEY` and `WEBHOOK_SECRET` with independent random values of at least
32 characters. The application refuses to start outside development with a
default or placeholder secret.

Apply migrations, seed development data, and start the API:

```sh
uv run alembic upgrade head
uv run python -m scripts.seed
uv run uvicorn app.main:app --reload
```

The seed command is development-only and idempotent. It creates categories,
the 16 catalog products, inventory and initial stock movements, and one user
for each role. Re-running it restores the seeded products and stock baseline;
it does not reset existing users' passwords or approval statuses.

OpenAPI UI: <http://127.0.0.1:8000/docs>  
Health check: <http://127.0.0.1:8000/health>

In another terminal, start the frontend from the repository root:

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Open the Vite URL (usually <http://localhost:5173>). The frontend API URL can
be overridden with `VITE_API_BASE_URL` in `frontend/.env`.

## Demo accounts

Use the password from the matching environment variable above:

| Role | Email | Initial state |
|---|---|---|
| Shopper | `client@demo.test` | Approved |
| Vendor | `vendeur@demo.test` | Pending admin approval |
| Driver | `livreur@demo.test` | Pending admin approval |
| Warehouse | `magasin@demo.test` | Approved |
| Stock manager | `stock@demo.test` | Approved |
| Admin | `admin@demo.test` | Approved |

The frontend calls its stock role `stock`; the API role is `stock_manager`.
Seeded product display names retain the three shop labels from `seed.js`, while
the sample products are owned by the single demo vendor profile. The seeded
catalog is fixture data; pending users still cannot use vendor or driver
actions.

## Creating a staff account

Set these variables in `.env`, then run `uv run python -m scripts.create_staff`:

```dotenv
STAFF_NAME=Warehouse Staff
STAFF_EMAIL=staff@example.com
STAFF_PHONE=0555000000
STAFF_PASSWORD=
STAFF_ROLE=warehouse
```

`STAFF_ROLE` must be `warehouse`, `stock_manager`, or `admin`. Staff roles
cannot be selected through public registration. An admin can also create a
staff account with `POST /api/v1/admin/staff`.

## API outline

All domain routes use `/api/v1`; `/health` is at the root.

| Area | Routes |
|---|---|
| Authentication | `POST /auth/register`, `POST /auth/token`, `GET /me` |
| Addresses | `GET/POST /me/addresses`, `PUT/DELETE /me/addresses/{id}` |
| Catalog | `GET /categories`, `GET /products`, `GET /products/{id}` |
| Shopper orders | `POST/GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `POST /orders/{id}/payments` |
| Warehouse | `GET /warehouse/orders`, `GET /warehouse/drivers`, confirm/cancel warehouse orders, `PUT /orders/{id}/delivery` |
| Driver | `GET /driver/deliveries`, update assigned delivery status, record cash collection |
| Vendor | list orders, mark owned fulfillments ready, manage owned products |
| Stock | `GET /stock`, `GET /stock/movements`, `POST /stock/movements` |
| Admin | manage users, categories and products; create staff; verify transfers; record refunds; view sales summary |
| Webhooks | `POST /webhooks/payments` |

List routes are paginated with `limit` and `offset`. API errors use one envelope:

```json
{
  "error": {
    "code": "insufficient_stock",
    "message": "Available stock has changed."
  }
}
```

The API uses bearer access tokens. Card, transfer and cash methods are
represented by separate payment records. Card intents use a mock provider;
no real gateway is configured. The webhook requires `X-Payment-Signature`
(HMAC-SHA256 hex over the raw body) and `X-Payment-Timestamp` (Unix seconds).
Card numbers and security codes are neither accepted nor stored.
For a complete local shopper-to-driver demonstration, choose cash on delivery.
Card payments remain pending until the signed mock webhook is processed, and
bank transfers need admin verification.

Prices and totals are calculated by the server, stored as integer minor units,
and returned as decimal strings. The configured delivery fee is 400.00 DZD,
matching the frontend prototype.

## Tests and checks

```sh
uv run pytest
uv run ruff check .
uv run ruff format --check .
```

The tests use isolated file-backed SQLite databases, including concurrent
checkout coverage. For an empty local database, `uv run alembic upgrade head`
applies the complete schema.