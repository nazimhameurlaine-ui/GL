# Task: build the Ecom 2026 backend

Build a REST API in `backend/` using **FastAPI**, **SQLAlchemy 2.x** and **SQLite**.

## Before writing code

1. Read `ecom2026-backend-design.md` in full, including its Mermaid diagrams.
2. Inspect `frontend/`, especially `src/data/seed.js`, the routes, role names, checkout flow, delivery fee, and the fields each screen displays.
3. Check what already exists in `backend/`. Do not overwrite existing work without telling me.
4. Show me a short plan and any conflicts between the design, the frontend and this prompt. Wait for my OK.

**Precedence:** this prompt overrides the design file (for example, use SQLite, not PostgreSQL). The design file overrides the frontend on business and security rules. Use the frontend to find field names and UI data needs.

**Scope:** work only inside `backend/`. Do not modify `frontend/`. Connecting the frontend to the API is a later task.

## Stack

- Python 3.11+, FastAPI, Uvicorn
- SQLAlchemy 2.x typed style (`Mapped`, `mapped_column`), synchronous sessions, plain `def` route handlers
- Pydantic v2 and `pydantic-settings`
- Alembic, with `render_as_batch=True` for SQLite
- `PyJWT` for access tokens, `pwdlib[argon2]` for password hashing
- pytest with FastAPI `TestClient`

Use current stable releases.

## Package management: uv

This project uses **uv** for dependencies, the virtual environment and running commands.

- If a `pyproject.toml` or uv workspace already covers `backend/`, use it. Otherwise initialize the project in `backend/` with `uv init`.
- Add dependencies with `uv add`, and test tools with `uv add --dev`. Do not use `pip install` or create a `requirements.txt`.
- Commit `pyproject.toml` and `uv.lock`.
- Run everything through `uv run`.

## Structure

```
backend/
  app/
    main.py
    core/          # config, security, errors, dependencies
    db/            # engine, session, base, custom types
    models/
    schemas/
    services/      # business logic and transactions
    api/v1/        # thin route handlers, one module per domain
    payments/      # provider interface and mock provider
  alembic/
  scripts/         # seed data, create staff user
  tests/
  .env.example
  pyproject.toml
  uv.lock        # at the workspace root if there is a workspace
  README.md
  DECISIONS.md
```

Routes validate input, apply auth dependencies and call services. Services own business rules and transaction boundaries. Always return Pydantic schemas, never ORM objects.

## SQLite rules (important)

- On every connection set `PRAGMA foreign_keys=ON`, `journal_mode=WAL` and a `busy_timeout`.
- SQLite ignores `SELECT ... FOR UPDATE`, so do not rely on `with_for_update()`.
- Start write transactions with `BEGIN IMMEDIATE`, following SQLAlchemy's SQLite documentation on transaction control.
- Change stock and statuses with conditional updates and check the affected row count. For example: `UPDATE inventory SET reserved = reserved + :q WHERE product_id = :id AND on_hand - reserved >= :q`.
- Add CHECK constraints: `on_hand >= 0`, `reserved >= 0`, `reserved <= on_hand`, quantities > 0.
- Do not store money as float or SQLite `Numeric`. Store integer minor units (centimes) and expose decimal strings such as `"1250.00"` in JSON.
- Store datetimes in UTC and return them timezone-aware.
- Read `DATABASE_URL` from settings and keep SQLite-specific code in `db/`, to ease a later move to PostgreSQL.

## Data model

Implement the entities in section 4 of the design: User, Address, VendorProfile, DriverProfile, Category, Product, Inventory, StockMovement, Order, OrderItem, InventoryReservation, VendorFulfillment, Delivery, Payment, OrderStatusHistory. Use UUID primary keys.

Add what the design needs but the diagram omits:

- Order: `idempotency_key` and `request_hash`, unique on `(shopper_id, idempotency_key)`
- OrderItem: `vendor_fulfillment_id`
- A processed webhook events table, unique on `(provider, event_id)`
- Unique constraints on user email, one delivery per order, and one fulfillment per `(order, vendor)`
- Any display fields the frontend needs (name, phone, description, image URL, etc.). List these in `DECISIONS.md`.

## Business decisions for version 1

Record these in `DECISIONS.md` and keep the configurable values in settings.

**Roles:** `shopper`, `vendor`, `driver`, `warehouse`, `stock_manager`, `admin`. If the frontend uses different names, tell me in your plan.

**Accounts**
- Public registration allows only shopper, vendor and driver.
- Shoppers are approved immediately. Vendors and drivers start as pending until an admin approves them.
- Pending users can log in and read their profile, but cannot perform role actions.
- Blocked users are rejected on every authenticated request, even with a valid token.
- Staff accounts are created only by a script or an admin.

**Money:** DZD, 2 decimal places. The delivery fee is fixed, configured server-side, and matches the frontend's current value. Save the charged fee on the order.

**Stock**
- Reserve at checkout, with no automatic expiry in version 1.
- On `shipped`, consume the reservation: reduce both `on_hand` and `reserved`, and record a stock movement.
- On cancellation, release the reservation.
- Movements are append-only. Every change to `on_hand`, including initial stock, creates one.

**Order status**
- `pending → confirmed` (warehouse)
- `confirmed → shipped` (assigned driver)
- `shipped → delivered` (assigned driver)
- `pending → cancelled` (owning shopper, warehouse or admin)
- `confirmed → cancelled` (warehouse or admin)

Reject every other transition with 409. Each transition appends history in the same transaction.

**Delivery:** warehouse staff assign an approved, available driver and a planned date to a confirmed order. No automatic assignment.

**Vendor fulfillment:** create one group per vendor for each order. Vendors can mark their own group ready. This does not block warehouse confirmation or shipping.

**Payments**
- Methods: cash on delivery, bank transfer, card.
- Statuses: `pending`, `paid`, `collected`, `failed`, `refunded`.
- Card and transfer orders must be `paid` before warehouse confirmation.
- Cash orders must be `collected` before delivery completion. The collected amount must equal the order total.
- An admin verifies bank transfers through an explicit endpoint.
- Card payments use a **mock provider** behind an interface. No real gateway yet.
- The webhook verifies an HMAC-SHA256 signature over the raw body, rejects stale timestamps, checks amount and currency, and processes each event once.
- A retry creates a new Payment row. Never allow two successful payments for one order.
- Cancelling a paid order does not refund it automatically. An admin records the refund.
- Never accept or store card numbers or security codes.

## Checkout requirements

`POST /api/v1/orders` with an `Idempotency-Key` header:

- Accepts only product IDs, quantities, an address and a payment method.
- Looks up prices, stock, fee and totals server-side. Rejects client-supplied price or total fields.
- Rejects empty carts, inactive products or categories, and insufficient stock. Merge duplicate product lines.
- In one transaction: create the order, item snapshots, address snapshot, reservations, fulfillment groups, payment record and first history entry.
- Same key and same body returns the original order. Same key with a different body returns 409.
- Call the payment provider only after commit. If it fails, keep the order, leave payment pending and allow a safe retry.

## API (prefix `/api/v1`)

| Area | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/token`, `GET /me` |
| Addresses | list, create, update, delete under `/me/addresses` |
| Catalog (public) | `GET /products` (pagination, search, category filter), `GET /products/{id}`, `GET /categories` |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `POST /orders/{id}/payments` |
| Warehouse | `GET /warehouse/orders`, `GET /warehouse/drivers`, `POST /warehouse/orders/{id}/confirm`, `POST /warehouse/orders/{id}/cancel`, `PUT /orders/{id}/delivery` |
| Stock | `GET /stock`, `GET /stock/movements`, `POST /stock/movements` |
| Driver | `GET /driver/deliveries`, `PATCH /driver/deliveries/{id}/status`, `POST /driver/deliveries/{id}/cash-collection` |
| Vendor | `GET /vendor/orders`, `PATCH /vendor/fulfillments/{id}`, manage own products under `/vendor/products` |
| Admin | list users, approve or block, create staff, manage categories and products, verify transfers, record refunds, basic sales summary |
| Webhooks | `POST /webhooks/payments` |

Admins have read access to stock. Enforce object-level access as well as roles: shoppers see only their orders, drivers only their deliveries, vendors only their products and items. Return 404 for another user's object.

Use one consistent error format, with correct 401, 403, 404, 409 and 422 responses. Paginate all list endpoints. Allow CORS for the Vite dev origin from settings. No secrets in code, and refuse to start outside development with a default secret.

## Seed data

Write an idempotent, development-only seed script based on `seed.js`: categories, products, stock and one demo account per role. Take demo passwords from environment variables.

## Build order

Complete each phase, run the tests, and give me a short status before continuing.

1. Setup, settings, database, Alembic, health endpoint
2. Models and first migration
3. Authentication, roles, approval
4. Catalog and seed data
5. Checkout and cancellation
6. Warehouse, vendor and driver workflows
7. Stock adjustments
8. Payments and webhook
9. Admin endpoints, README

## Required tests

- Totals are calculated server-side and old orders survive product price changes
- Two concurrent checkouts for the last unit: exactly one succeeds (use a file-based SQLite database and separate sessions)
- Idempotent retry and key reuse with a different body
- Every allowed status transition, and representative forbidden ones
- Role and object-level authorization, including pending and blocked users
- A stock adjustment cannot take `on_hand` below `reserved`
- A failed operation leaves no partial rows
- Webhook with a bad signature, a duplicate event or a wrong amount
- Migrations apply cleanly to an empty database

## Done when

- All tests pass and you have shown me the output
- From a clean checkout, `uv sync`, `uv run alembic upgrade head`, the seed script (with `uv run`), `uv run uvicorn app.main:app --reload` and `uv run pytest` all work
- `/docs` shows every endpoint
- The README covers setup, environment variables, running, testing and demo accounts
- `DECISIONS.md` lists every assumption, deviation and unfinished item

Do not report something as working unless you have run it. If a requirement is unclear and affects security, money or stock, ask me instead of guessing.
