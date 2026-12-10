# Ecom 2026: Page Design

An e-commerce website where shoppers buy from several vendors in one order, and one driver collects and delivers it.

## Decisions so far

- **Roles:** shoppers, vendors, drivers, admins
- **Access:** anyone can browse; signing in is required to buy
- **Cart:** one combined order, even across vendors
- **Payment:** card online or cash on delivery
- **Vendors and drivers:** need admin approval
- **Drivers:** assigned to orders automatically

## Pages (19)

### Everyone

| # | Page | What goes in | What comes back |
|---|---|---|---|
| 1 | Home | Search words, category choice | Categories, featured products |
| 2 | Search results | Filters (category, price) | Matching products with photo and price |
| 3 | Product | Quantity, "add to cart" | Photos, description, price, stock, vendor |
| 4 | Sign up | Role, name, email, phone, password, address (pickup address for vendors) | Account, or "awaiting approval" |
| 5 | Sign in | Email, password | The right area for your role |
| 6 | My account | Edited details | Saved profile |

### Shoppers

| # | Page | What goes in | What comes back |
|---|---|---|---|
| 7 | Cart | Quantity changes, removals | Items and total |
| 8 | Checkout | Address, card or cash | Delivery fee, final total, confirmation |
| 9 | My orders | Order selection | Past and current orders |
| 10 | Order tracking | Nothing, view only | Items and delivery status |

### Vendors

| # | Page | What goes in | What comes back |
|---|---|---|---|
| 11 | My products | Edit or remove | Product list with stock |
| 12 | Add/edit product | Name, price, photos, description, category, stock | Product preview |
| 13 | Incoming orders | "Ready for pickup" | Items to prepare |

### Drivers

| # | Page | What goes in | What comes back |
|---|---|---|---|
| 14 | My deliveries | Available or unavailable | Assigned orders |
| 15 | Delivery details | Status updates, cash collected | Pickup and drop-off addresses, amount due |

### Admins

| # | Page | What goes in | What comes back |
|---|---|---|---|
| 16 | Approvals | Approve or reject | Pending vendors and drivers |
| 17 | Users and products | Block or remove | Searchable lists |
| 18 | Categories | Add, rename, delete | Category list |
| 19 | Orders and sales | Date range | Orders and totals |

## Order status

**Placed → Ready → Picked up → Delivered**

An order becomes "Ready" only when every vendor in it has marked their items ready.

## Open questions

- How is the delivery fee calculated?
- Can orders be cancelled, and until when?
- Can guests fill a cart before signing in? (Suggested: yes)
