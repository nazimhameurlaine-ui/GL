# Ecom 2026: Page Design

An e-commerce website where shoppers buy from vendors, warehouse and stock staff handle orders and inventory, and drivers deliver.

## Frontend implementation status

This document describes the planned product scope; it is not a checklist of fully working features. The current React frontend is a client-side prototype with seeded data and browser-local state, not a backend-connected application. Its routes cover the shopper, warehouse, stock, driver, and some admin screens. The account page, vendor product/order screens, and admin approvals, user/product/category management, and dedicated orders-and-sales page do not currently have routes.

Current routes are listed in [the navigation document](ecom2026-navigation.md). Sign-in checks bundled demo users, and sign-up is a UI demonstration; neither communicates with a server.

The proposed backend API, data model, and request flows are documented in [the backend design proposal](ecom2026-backend-design.md).

## Pages (28)

The "Wireframe" column gives the page number in the French mock-ups. "None" means the page still needs one.

### Public and shoppers

| # | Page | What goes in | What comes back | Wireframe |
|---|---|---|---|---|
| 1 | Home | Search words, category choice | Categories, featured products | P1 |
| 2 | Search results | Filters (category, price) | Matching products with photo and price | P2 |
| 3 | Product | Quantity, "add to cart" | Product details, stock, vendor | P3 |
| 4 | Sign up | Role, name, email, phone, password, address (pickup address for vendors) | Account, or "awaiting approval" | P6 |
| 5 | Sign in | Email, password | The right area for your role | P5 |
| 6 | My account | Edited details | Saved profile | None |
| 7 | Cart | Quantity changes, removals | Items and total | P4 |
| 8 | Checkout | Address, card, cash or bank transfer | Delivery fee, final total, confirmation | P7, P8, P9 |
| 9 | My orders | Order selection | Past and current orders | P10 |
| 10 | Order tracking | Nothing, view only | Items and delivery status | P11 |

### Vendors

| # | Page | What goes in | What comes back | Wireframe |
|---|---|---|---|---|
| 11 | My products | Edit or remove, add product | Product list with stock | None |
| 12 | Add/edit product | Name, price, photos, description, category, stock | Product preview | None |
| 13 | Incoming orders | "Ready for pickup" | Items to prepare | None |

### Warehouse keeper

| # | Page | What goes in | What comes back | Wireframe |
|---|---|---|---|---|
| 26 | Warehouse dashboard | Order selection | Orders to process, to ship, delivered | P12 |
| 27 | Order management | Filters (status, date) | Order list with status | P13 |
| 28 | Delivery planning | Driver, planned date | Assigned delivery | P14 |

### Stock management

| # | Page | What goes in | What comes back | Wireframe |
|---|---|---|---|---|
| 20 | Stock management | Update stock | Stock levels | P15 |
| 21 | Stock movements | Filter by date | Movement history | P17 |
| 22 | Inventory update | Product, quantity, reason | Updated stock | P16 |

### Drivers

| # | Page | What goes in | What comes back | Wireframe |
|---|---|---|---|---|
| 14 | My deliveries | Available or unavailable | Assigned orders | P21 |
| 15 | Delivery details | Status updates, cash collected | Pickup and drop-off addresses, amount due | P22 |

### Admins

| # | Page | What goes in | What comes back | Wireframe |
|---|---|---|---|---|
| 16 | Approvals | Approve or reject | Pending vendors and drivers | None |
| 17 | Users and products | Block or remove | Searchable lists | None |
| 18 | Categories | Add, rename, delete | Category list | None |
| 19 | Orders and sales | Date range | Orders and totals | None |
| 23 | Dashboard (admin) | View statistics | Sales, orders, users | P18 |
| 24 | Consult stock (read only) | Search product | Stock info | P19 |
| 25 | Track work | View activity | Work status | P20 |

## Order status

The frontend prototype currently uses **Pending → Confirmed → Shipped → Delivered**, or **Cancelled** (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`). It has no `prepared` status. Confirm whether the intended workflow needs a separate preparation status before treating this as the final business rule.

## To settle

- Vendors have no wireframes yet.
- Drivers: the wireframe has the warehouse keeper pick the driver. Our earlier choice was automatic assignment.
- Is the status after "Pending" called "Confirmed" or "Prepared"?
- Who can cancel an order, and until when?
- How is the delivery fee calculated?
