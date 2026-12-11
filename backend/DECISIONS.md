# Backend decisions and status

This file records implementation choices where the backend prompt, target
design, and prototype differ, plus the current non-goals.

## Configuration and technology

- The backend prompt takes precedence over the design proposal: SQLite is used
  instead of the proposal's PostgreSQL recommendation. SQLite-specific pragmas
  and transaction control are kept in `app/db/`.
- Python supports 3.11+, with the local `.python-version` pin at 3.14.
- All IDs are UUIDs. Money is integer minor units (centimes), with DZD and two
  decimal places. JSON money values are decimal strings.
- The fixed delivery charge is 40,000 minor units (400.00 DZD), configured in
  settings and copied onto each order.
- Datetimes are stored as UTC and returned timezone-aware.
- The default development access-token and webhook secrets are refused outside
  development. Production must provide separate secrets of at least 32
  characters.

## Roles and accounts

- API roles are `shopper`, `vendor`, `driver`, `warehouse`, `stock_manager`, and
  `admin`. The frontend's `stock` role maps to API role `stock_manager`.
- Public registration accepts only shopper, vendor, and driver. Shoppers are
  immediately approved. Vendor and driver registrations remain pending and
  can read their profile but cannot use role-protected routes until approved.
- Seeded vendor and driver demo accounts are pending. The seeded catalog is
  fixture data, linked to the demo vendor profile; this keeps the public demo
  catalog populated without granting the pending account vendor actions.
- Product vendor display labels mirror the three values in `seed.js`, although
  the sample products are owned by one demo vendor account. `Product.vendor_display_name`
  is therefore display data, while `vendor_id` remains the ownership key.
- Blocked users are rejected on every authenticated request, even if a token
  remains unexpired. Admins cannot block themselves. No unblock/reactivation
  endpoint is provided in v1.
- Staff accounts can only be made by an admin or the development/operations
  script; public registration rejects staff roles.

## Catalog, orders, stock, and delivery

- Category slugs are stable public filters; category and product IDs remain
  UUIDs. Product records carry display name, description, image URL, vendor
  label, and low-stock threshold for the UI.
- Checkout accepts product IDs, quantities, address text, and payment method
  only. Duplicate product lines are merged. Product prices, category/product
  availability, inventory, delivery fee, and totals come from the server.
- Orders retain address and product display/price snapshots. Later catalog
  edits do not change historical orders.
- The `Idempotency-Key` is unique per shopper; a matching retry returns the
  saved order and a changed request with the same key returns 409.
- SQLite writes start with `BEGIN IMMEDIATE`. Reservations are created during
  checkout without expiry, consumed when an order is shipped, and released on
  cancellation. Conditional inventory updates and constraints prevent
  overselling and reducing on-hand stock below reservations.
- Stock movement rows are append-only through the API. Initial seed stock,
  manual adjustments, and shipped orders have audit movements.
- Order states are `pending → confirmed → shipped → delivered`, with allowed
  cancellations from pending or confirmed. Vendor readiness is recorded but
  does not block warehouse confirmation or shipping.
- Warehouse staff assign one approved available driver and a planned date
  manually. A driver may have one active delivery at a time; availability is
  restored after delivery completion or cancellation.
- Shopper, vendor, driver, and staff object access is scoped server-side.
  Another user's object is returned as 404.

## Payments

- Methods are `cash`, `transfer`, and `card`; payment status is separate from
  order status. Transfer/card must be paid before confirmation; cash must be
  collected for the exact order total before delivery completion.
- Card payments use an interface with a mock provider. No real payment gateway
  or card-data collection exists.
- Webhook signatures are HMAC-SHA256 over the raw request body; the separate
  timestamp header is checked against a configurable tolerance. Processed
  provider/event IDs are unique, and duplicate payloads are idempotent.
- Transfer payment verification is an explicit admin action. A paid cancelled
  order is not refunded automatically; an admin records a full refund with a
  reason. Refunds are records only—there is no real provider refund operation.
- A retry creates a new payment row. A database partial unique index and
  service checks prevent more than one successful payment per order.

## Display fields and API assumptions

- User display name and phone, address label/recipient/phone/city/postal code,
  product description/image/vendor/category/price/stock, order customer/address,
  item snapshots, fee/total, driver assignment/date, and movement author/reason
  are stored or snapshotted for the UI.
- Product images are URLs (the demo uses `/placeholder.svg`); there is no
  upload/storage service.
- The seed script uses demo password environment variables. Re-seeding updates
  catalog and stock to the sample baseline, recording any stock delta, but
  leaves existing passwords and approval states unchanged.
- Sales summary counts delivered orders and sums their totals; it is not an
  accounting or payment reconciliation report.

## Not implemented / later work

- The frontend is connected for shopper, warehouse, vendor, driver, stock, and
  admin user-approval workflows. Admin transfer/refund and category/product
  management endpoints do not yet have dedicated frontend screens.
- The card provider is mocked, and bank transfers are manually verified.
- No password reset, email verification, refresh-token/revocation flow,
  rate-limiting, notification service, or production deployment configuration.
- SQLite WAL is suitable for local development and a single-host prototype;
  production scaling, backups, and hosting need a separate decision.
- Vendor fulfillment readiness is informational and does not gate dispatch.
- The development seed and API do not create an order history fixture; demo
  orders are created by using the checkout API.
