# Ecom 2026: Backend Design Proposal

This design records the intended backend architecture and flows derived from
the page, use-case, and navigation documents. The FastAPI/SQLAlchemy backend and
frontend integration are now implemented. For runnable setup and actual
decisions/limitations, see [`backend/README.md`](../backend/README.md) and
[`backend/DECISIONS.md`](../backend/DECISIONS.md).

The frontend now calls the API for authentication, catalog, orders, stock, and
role-specific workflows. It stores only the cart and bearer token in browser
storage. The backend remains a development/demo system: card payments use a
mock provider and the configured database is SQLite.

## 1. Proposed system architecture

```mermaid
flowchart LR
    Browser["React + Vite frontend"]
    API["FastAPI REST API"]
    Auth["Authentication and role authorization<br/>(protected routes)"]
    Services["Domain services<br/>catalog, orders, stock, delivery"]
    ORM["SQLAlchemy models and sessions"]
    DB[("SQLite database<br/>current implementation")]
    PSP["Payment provider interface<br/>(mock now; external adapter later)"]

    Browser -->|"HTTPS / JSON"| API
    API --> Auth
    API --> Services
    Services --> ORM
    ORM --> DB
    Services -->|"Create payment intent"| PSP
    PSP -->|"Signed payment webhook"| API
```

Keep the API organized by domain rather than putting business logic in route
handlers. FastAPI routes validate request/response schemas, authentication
dependencies establish the user and role, and service functions perform
transactional business operations through SQLAlchemy. The current implementation
uses SQLite and Alembic migrations.

## 2. Checkout sequence

This sequence replaces the prototype's local-only checkout flow. The browser
may send product IDs and quantities, but the server must look up prices, stock,
delivery fees, and totals itself.

```mermaid
sequenceDiagram
    actor Shopper
    participant UI as React frontend
    participant API as FastAPI
    participant Auth as Auth dependency
    participant Service as Order service
    participant DB as SQLAlchemy / database
    participant Pay as Payment provider

    Shopper->>UI: Submit address, cart lines, and payment method
    UI->>API: POST /api/v1/orders + Idempotency-Key
    API->>Auth: Validate access token and shopper role
    Auth-->>API: Authenticated shopper
    API->>Service: Create order request
    Service->>DB: Begin SQLite write transaction, load products and inventory
    DB-->>Service: Current prices and available quantities
    Service->>Service: Recalculate totals and validate stock
    Service->>DB: Create order, item snapshots, reservation,<br/>payment record, and initial status history
    Service->>DB: Commit transaction
    DB-->>Service: Saved order
    opt Online card payment
        Service->>Pay: Create payment intent using server-calculated amount
        Pay-->>Service: Payment intent reference
        Service->>DB: Begin new transaction and save provider reference
        Service->>DB: Commit payment reference
    end
    Service-->>API: Order and payment instructions
    API-->>UI: 201 Created, order ID, totals, next action
    UI-->>Shopper: Show confirmation or payment step
    opt Payment provider confirms payment
        Pay->>API: Signed payment webhook
        API->>Service: Verify event and update payment once
        Service->>DB: Save paid/failed status
    end
```

Use an idempotency key so a retry does not create duplicate orders. Keep order
and payment status separate: an order can be `pending` while payment is
`pending`, `paid`, or awaiting cash collection. Never accept a client-supplied
total as authoritative and never store card numbers or security codes. If
payment-provider setup fails after order creation, leave the payment pending
and make retries safe; a browser redirect alone must never mark it paid.

## 3. Fulfillment and delivery sequence

This follows the warehouse flow (confirm, assign a driver and date), vendor flow
(mark fulfillment ready), and driver flow (mark collected/shipped, then
delivered).

```mermaid
sequenceDiagram
    actor Vendor
    actor Warehouse
    actor Driver
    participant UI as Staff / driver frontend
    participant API as FastAPI
    participant Service as Fulfillment service
    participant DB as Database

    opt If vendor fulfillment is enabled
        Vendor->>UI: View assigned order items
        UI->>API: GET /api/v1/vendor/orders
        API->>Service: Restrict results to this vendor
        Service->>DB: Load vendor fulfillment groups
        DB-->>Service: Vendor's order items
        Service-->>UI: Assigned items
        Vendor->>UI: Mark items ready
        UI->>API: PATCH /api/v1/vendor/fulfillments/{id}
        API->>Service: Check ownership and allowed transition
        Service->>DB: Save ready status
        DB-->>Service: Commit
        Service-->>UI: Updated fulfillment
    end

    Warehouse->>UI: Confirm a pending order
    UI->>API: POST /api/v1/warehouse/orders/{id}/confirm
    API->>Service: Authorize warehouse role and validate transition
    Service->>DB: Update order status and append status history
    DB-->>Service: Commit
    Service-->>UI: Confirmed order

    Warehouse->>UI: Choose driver and planned date
    UI->>API: PUT /api/v1/orders/{id}/delivery
    API->>Service: Validate driver availability and order
    Service->>DB: Create/update delivery assignment
    DB-->>Service: Commit
    Service-->>UI: Delivery assignment

    Driver->>UI: Mark order collected
    UI->>API: PATCH /api/v1/driver/deliveries/{id}/status
    API->>Service: Authorize assigned driver and validate transition
    Service->>DB: Set order to shipped and append history
    DB-->>Service: Commit
    Service-->>UI: Updated delivery

    opt Cash on delivery
        Driver->>UI: Record cash collected
        UI->>API: POST /api/v1/driver/deliveries/{id}/cash-collection
        API->>Service: Validate amount and assigned driver
        Service->>DB: Record collection and update payment status
        DB-->>Service: Commit
    end
    Driver->>UI: Mark delivery complete
    UI->>API: PATCH /api/v1/driver/deliveries/{id}/status
    API->>Service: Validate delivery and payment rules
    Service->>DB: Set order to delivered and append history
    DB-->>Service: Commit
    Service-->>UI: Completed delivery
```

Every transition must be checked on the server against the current state and
the caller's role. A status update should append history in the same database
transaction; do not allow clients to directly set arbitrary statuses.

## 4. Conceptual data model (CDM)

This domain-level model describes business concepts and key attributes; its
types are illustrative, not database storage declarations. `VendorFulfillment`
groups items from the same vendor for preparation; the warehouse still
coordinates one delivery for the order.

```mermaid
classDiagram
    class User {
        UUID id
        string email
        string role
        string account_status
    }
    class Address {
        UUID id
        UUID user_id
        string address_text
        boolean is_default
    }
    class VendorProfile {
        UUID id
        UUID user_id
        string approval_status
        string pickup_address
    }
    class DriverProfile {
        UUID id
        UUID user_id
        string approval_status
        boolean available
    }
    class Category {
        UUID id
        string name
        boolean active
    }
    class Product {
        UUID id
        UUID vendor_id
        UUID category_id
        string name
        decimal unit_price
        string currency
        boolean active
    }
    class Inventory {
        UUID product_id
        int on_hand
        int reserved
    }
    class StockMovement {
        UUID id
        UUID product_id
        UUID changed_by
        int quantity_delta
        string reason
        UUID order_id
    }
    class Order {
        UUID id
        UUID shopper_id
        string status
        string delivery_address_snapshot
        decimal subtotal
        decimal delivery_fee
        decimal total
        string currency
    }
    class OrderItem {
        UUID id
        UUID order_id
        UUID product_id
        int quantity
        decimal unit_price_snapshot
        string product_name_snapshot
    }
    class InventoryReservation {
        UUID id
        UUID order_item_id
        int quantity
        string status
    }
    class VendorFulfillment {
        UUID id
        UUID order_id
        UUID vendor_id
        string status
        datetime ready_at
    }
    class Delivery {
        UUID id
        UUID order_id
        UUID driver_id
        date planned_date
        datetime collected_at
        datetime delivered_at
    }
    class Payment {
        UUID id
        UUID order_id
        string method
        string status
        decimal amount
        string provider_reference
    }
    class OrderStatusHistory {
        UUID id
        UUID order_id
        UUID changed_by
        string status
        datetime changed_at
    }

    User "1" --> "0..*" Address : owns
    User "1" --> "0..1" VendorProfile : may have
    User "1" --> "0..1" DriverProfile : may have
    VendorProfile "1" --> "0..*" Product : lists
    Category "1" --> "0..*" Product : classifies
    Product "1" --> "1" Inventory : has
    Product "1" --> "0..*" StockMovement : records
    User "0..1" --> "0..*" StockMovement : records as actor
    Order "0..1" --> "0..*" StockMovement : may cause
    User "1" --> "0..*" Order : places
    Order "1" *-- "1..*" OrderItem : contains
    Product "1" --> "0..*" OrderItem : referenced by
    OrderItem "1" --> "0..1" InventoryReservation : reserves
    Order "1" --> "0..*" VendorFulfillment : split by vendor
    VendorProfile "1" --> "0..*" VendorFulfillment : prepares
    VendorFulfillment "1" --> "1..*" OrderItem : groups
    Order "1" --> "0..1" Delivery : fulfilled by
    DriverProfile "1" --> "0..*" Delivery : assigned
    Order "1" --> "0..*" Payment : paid through
    Order "1" *-- "1..*" OrderStatusHistory : records
    User "0..1" --> "0..*" OrderStatusHistory : changes
```

The conceptual diagram intentionally omits implementation details such as
idempotency keys, payment-provider event deduplication, and audit metadata.
Optional conceptual features are not necessarily implemented; see the class
diagram below and [`backend/DECISIONS.md`](../backend/DECISIONS.md) for the
current model and scope. The conceptual model expresses business expectations
(for example, each product has inventory); the implementation diagram shows
database cardinalities, which may permit missing related rows.

## 5. Implementation class diagram

This class diagram reflects the SQLAlchemy entities in
`backend/app/models/entities.py`, including their persisted attributes and
foreign-key relationships. Multiplicities describe what the schema permits;
application rules may require more (for example, at least one order item).
Monetary amounts are stored as integer minor units (centimes); API schemas
format them for display. `VendorFulfillment` groups order items by vendor,
while each order may have at most one delivery assignment. Payment attempts
are separate records, so an order may have multiple payment records.

```mermaid
classDiagram
    class User {
        UUID id
        string email
        string password_hash
        string name
        string phone
        string role
        string account_status
        datetime created_at
        datetime updated_at
    }
    class Address {
        UUID id
        UUID user_id
        string label
        string recipient_name
        string phone
        string address_text
        string city
        string postal_code
        boolean is_default
        datetime created_at
    }
    class VendorProfile {
        UUID id
        UUID user_id
        string approval_status
        string pickup_address
    }
    class DriverProfile {
        UUID id
        UUID user_id
        string approval_status
        boolean available
    }
    class Category {
        UUID id
        string name
        string slug
        boolean active
    }
    class Product {
        UUID id
        UUID vendor_id
        UUID category_id
        string name
        string vendor_display_name
        string description
        string image_url
        int price_minor
        string currency
        boolean active
        int low_stock_threshold
        datetime created_at
        datetime updated_at
    }
    class Inventory {
        UUID product_id
        int on_hand
        int reserved
        datetime updated_at
    }
    class StockMovement {
        UUID id
        UUID product_id
        UUID changed_by
        int quantity_delta
        string reason
        UUID order_id
        datetime created_at
    }
    class Order {
        UUID id
        UUID shopper_id
        string idempotency_key
        string request_hash
        string status
        string delivery_address_snapshot
        string recipient_name_snapshot
        string phone_snapshot
        string city_snapshot
        int subtotal_minor
        int delivery_fee_minor
        int total_minor
        string currency
        datetime created_at
        datetime updated_at
    }
    class VendorFulfillment {
        UUID id
        UUID order_id
        UUID vendor_id
        string status
        datetime ready_at
    }
    class OrderItem {
        UUID id
        UUID order_id
        UUID product_id
        UUID vendor_fulfillment_id
        int quantity
        int unit_price_minor
        int line_total_minor
        string product_name_snapshot
        string product_description_snapshot
        string image_url_snapshot
    }
    class InventoryReservation {
        UUID id
        UUID order_item_id
        int quantity
        string status
        datetime created_at
        datetime updated_at
    }
    class Delivery {
        UUID id
        UUID order_id
        UUID driver_id
        date planned_date
        datetime collected_at
        datetime delivered_at
    }
    class Payment {
        UUID id
        UUID order_id
        string method
        string status
        int amount_minor
        string currency
        string provider_reference
        UUID collected_by
        datetime collected_at
        UUID verified_by
        datetime verified_at
        UUID refunded_by
        datetime refunded_at
        string refund_reason
        datetime created_at
        datetime updated_at
    }
    class OrderStatusHistory {
        UUID id
        UUID order_id
        UUID changed_by
        string status
        string note
        datetime changed_at
    }
    class ProcessedWebhookEvent {
        UUID id
        string provider
        string event_id
        string payload_hash
        datetime received_at
    }

    User "1" --> "0..*" Address : owns
    User "1" --> "0..1" VendorProfile : may have
    User "1" --> "0..1" DriverProfile : may have
    VendorProfile "1" --> "0..*" Product : lists
    Category "1" --> "0..*" Product : classifies
    Product "1" --> "0..1" Inventory : has
    Product "1" --> "0..*" StockMovement : records
    User "0..1" --> "0..*" StockMovement : records as actor
    Order "0..1" --> "0..*" StockMovement : may cause
    User "1" --> "0..*" Order : places
    Order "1" *-- "0..*" OrderItem : contains
    Product "1" --> "0..*" OrderItem : referenced by
    OrderItem "1" --> "0..1" InventoryReservation : reserves
    Order "1" --> "0..*" VendorFulfillment : split by vendor
    VendorProfile "1" --> "0..*" VendorFulfillment : prepares
    VendorFulfillment "1" --> "0..*" OrderItem : groups
    Order "1" --> "0..1" Delivery : fulfilled by
    DriverProfile "1" --> "0..*" Delivery : assigned
    Order "1" --> "0..*" Payment : paid through
    Order "1" *-- "0..*" OrderStatusHistory : records
    User "0..1" --> "0..*" OrderStatusHistory : changes
    User "0..1" --> "0..*" Payment : collects
    User "0..1" --> "0..*" Payment : verifies
    User "0..1" --> "0..*" Payment : refunds
```

Important modeling rules:

- Keep the order's delivery address and each order item's name and unit price as
  snapshots. Product or profile edits must not rewrite past orders.
- Calculate `total` on the server from the saved item prices and delivery fee.
  The implementation stores integer minor units (centimes) in DZD and formats
  money as decimal strings in the API.
- Treat `available` stock as `on_hand - reserved`. Reserve stock atomically
  during checkout to prevent overselling; the implementation consumes
  reservations when an order ships and releases them on cancellation. Checkout
  reservations do not expire automatically.
- Record manual stock changes and order-related stock changes as auditable
  movements. Treat the movement log as append-only; correct mistakes with a
  compensating movement. Prevent `on_hand` or `reserved` from becoming negative.
- Keep payment status independent from order status. Cash collection and bank
  transfer verification require explicit backend records; a UI confirmation is
  not proof of payment.
- The current cart is browser-local. The first API integration can submit its
  lines at checkout; a persisted `Cart`/`CartItem` model is optional if carts
  later need to sync across devices.

## 6. Stock adjustment sequence

This follows the stock update screen: an authorized stock manager submits a
signed quantity delta and reason. The inventory update and audit record must
succeed or fail together.

```mermaid
sequenceDiagram
    actor Manager as Stock manager
    participant UI as React frontend
    participant API as FastAPI
    participant Service as Stock service
    participant DB as SQLAlchemy / database

    Manager->>UI: Choose product, quantity delta, and reason
    UI->>API: POST /api/v1/stock/movements
    API->>Service: Authorize stock role and validate request
    Service->>DB: BEGIN IMMEDIATE transaction and read inventory
    DB-->>Service: Current on-hand and reserved quantities
    alt Adjustment would reduce on-hand below reserved
        Service-->>API: Reject adjustment
        API-->>UI: 409 Conflict
    else Adjustment is valid
        Service->>DB: Update inventory and insert stock movement
        Service->>DB: Commit
        DB-->>Service: Saved movement and stock level
        Service-->>API: Updated inventory
        API-->>UI: 201 Created, movement and current stock
    end
```

The database design should ensure an adjustment cannot reduce on-hand stock
below the quantity already reserved for orders.

## 7. State models

These state models reflect the implemented backend transitions.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> confirmed: warehouse confirms
    confirmed --> shipped: assigned driver collects
    shipped --> delivered: driver completes delivery
    pending --> cancelled: if cancellation policy permits
    confirmed --> cancelled: only if cancellation policy permits
    delivered --> [*]
    cancelled --> [*]
```

Payment is a separate lifecycle. `collected` applies to cash on delivery;
provider-backed card payments need verified webhooks, and transfers need a
defined verification process.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> paid: provider confirms card or staff verifies transfer
    pending --> collected: driver records cash
    pending --> failed: provider reports failure
    paid --> refunded: authorized refund
    failed --> [*]
    paid --> [*]
    collected --> [*]
    refunded --> [*]
```

A retry creates a new `Payment` attempt for the order; it does not reopen the
failed attempt.

## 8. API boundary

Use versioned JSON endpoints; return Pydantic response schemas rather than
SQLAlchemy objects directly.

| Domain | Example endpoint | Access |
|---|---|---|
| Auth | `POST /api/v1/auth/register`, `POST /api/v1/auth/token`, `GET /api/v1/me` | Public for registration/token; authenticated for profile |
| Catalog | `GET /api/v1/products`, `GET /api/v1/products/{id}`, `GET /api/v1/categories` | Public reads |
| Orders | `POST /api/v1/orders`, `GET /api/v1/orders`, `GET /api/v1/orders/{id}` | Shopper; only own orders |
| Warehouse | `GET /api/v1/warehouse/orders`, `POST /api/v1/warehouse/orders/{id}/confirm`, `PUT /api/v1/orders/{id}/delivery` | Warehouse role |
| Stock | `GET /api/v1/stock`, `POST /api/v1/stock/movements` | Stock role; admin read access |
| Driver | `GET /api/v1/driver/deliveries`, `PATCH /api/v1/driver/deliveries/{id}/status` | Assigned driver |
| Vendor | `GET /api/v1/vendor/orders`, `PATCH /api/v1/vendor/fulfillments/{id}` | Vendor role; planned workflow |
| Admin | User, approval, category, and reporting endpoints | Admin role |

The implementation and response schemas are in `backend/app/api/v1/` and
`backend/app/schemas/`. Object-level access is enforced as well as roles: a
shopper may only read their orders, and a driver may only update assigned
deliveries.

## 9. Diagramme de contrôle

Ce diagramme montre le contrôle d'une requête côté backend, depuis la réception
par l'API jusqu'au retour de la réponse. Les routes publiques, protégées et les
webhooks suivent des chemins de validation distincts. Les opérations qui
modifient l'état utilisent une transaction SQLAlchemy; les écritures SQLite
démarrent avec `BEGIN IMMEDIATE`.

```mermaid
flowchart TD
    Client["Client React"] -->|"Requête HTTP JSON"| Router["Route API versionnée"]
    Router --> Kind{"Type de route"}

    Kind -->|"Publique"| PublicSchema["Validation Pydantic"]
    PublicSchema -->|"Entrée invalide"| Reject422["422 Unprocessable Entity"]
    PublicSchema -->|"Valide"| PublicRead["Lecture catalogue"]
    PublicRead --> DBRead["SQLAlchemy / SQLite"]
    DBRead --> Response["Réponse JSON"]

    Kind -->|"Protégée"| Auth["Valider jeton et compte"]
    Auth -->|"Jeton invalide / compte bloqué"| Reject401["401 Unauthorized"]
    Auth -->|"Utilisateur authentifié"| Role["Vérifier rôle et accès à l'objet"]
    Role -->|"Refus"| Reject403["403 / 404 selon la ressource"]
    Role -->|"Autorisé"| ProtectedSchema["Validation Pydantic"]
    ProtectedSchema -->|"Entrée invalide"| Reject422
    ProtectedSchema -->|"Valide"| Service["Service métier"]
    Service --> Transaction["BEGIN IMMEDIATE / transaction SQLAlchemy"]
    Transaction --> Rules{"Règles métier et transition valides?"}
    Rules -->|"Stock insuffisant ou conflit"| Conflict["Rollback / erreur 4xx"]
    Rules -->|"Valide"| Write["Créer ou modifier les données"]
    Write --> History["Enregistrer historique si nécessaire"]
    History --> Commit["Commit SQLAlchemy"]
    Commit -->|"Succès"| Response
    Commit -->|"Erreur technique"| Rollback["Rollback / erreur 500"]
    Conflict --> Response
    Rollback --> Response

    Kind -->|"Webhook paiement"| Signature["Vérifier HMAC et horodatage"]
    Signature -->|"Invalide"| RejectWebhook["401 / webhook rejeté"]
    Signature -->|"Valide"| WebhookTransaction["BEGIN IMMEDIATE / transaction SQLAlchemy"]
    WebhookTransaction --> Idempotency["Chercher provider + event ID"]
    Idempotency -->|"Déjà traité, même payload"| DuplicateRollback["Rollback"]
    Idempotency -->|"Event ID réutilisé avec autre payload"| WebhookConflict["Rollback / 409"]
    Idempotency -->|"Nouvel événement"| PaymentUpdate["Mettre à jour Payment et enregistrer l'événement"]
    PaymentUpdate --> Commit
    Reject401 --> Response
    Reject403 --> Response
    RejectWebhook --> Response
    WebhookConflict --> Response
    DuplicateRollback --> Ack
    Ack --> Response
```

Le diagramme distingue l'authentification (`qui est l'utilisateur`),
l'autorisation (`a-t-il le rôle nécessaire`) et les règles métier (`l'opération
est-elle autorisée dans l'état actuel`). Les contrôles sont répétés côté
backend même si le frontend masque une action ou affiche un bouton.

## 10. Implementation decisions

The original design questions were resolved as recorded in
[`backend/DECISIONS.md`](../backend/DECISIONS.md). That file documents the
currency/fee, approval, cancellation, reservation, payment, and SQLite choices,
plus remaining limitations.

## 11. Implementation status

The setup, schema/migrations, authentication, catalog, transactional checkout,
warehouse/vendor/driver workflows, stock movements, payment records, admin API,
and React API integration described here have been implemented. Some admin
payment and catalog-management operations remain available through the API
without dedicated frontend screens.

Do not treat the frontend's role guard, demo accounts, local totals, or
`localStorage` as security or authoritative business data.
