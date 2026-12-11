# Ecom 2026: front-end build prompt and design system

You are building the front end of **Ecom 2026**, an e-commerce website where shoppers buy from vendors, warehouse and stock staff handle orders and inventory, and drivers deliver. Read this whole file before writing code.

## 1. Scope

Build **the interface and user experience only**: the 22 screens in section 7, running on mock data in the browser.

- No backend, API calls, database, real authentication or real payment.
- Do **not** build vendor pages, “My account”, approvals, user/product moderation, category management or the admin orders/sales page. They have no wireframes yet.
- Every visible control must do something: navigate, change mock state or show feedback.
- If the French wireframes are in the repository, follow them for what each screen contains. This file governs how it looks and behaves.

## 2. Stack

- React + JavaScript + Vite (latest stable, `react` template). Components are `.jsx` files and other modules are `.js`; no TypeScript. Reuse the existing project if there is one.
- **Tailwind CSS v4** with `@tailwindcss/vite`. No `tailwind.config.js`; tokens live in `@theme`.
- `react-router` for routing, `lucide-react` for icons, `clsx` + `tailwind-merge` for class names.
- No component libraries (no MUI, Bootstrap, shadcn, etc.).

### Tailwind rules (mandatory)

1. **Style every React component with Tailwind utility classes.** No CSS modules, styled-components, inline `style` or custom CSS files. The only CSS file is `src/index.css` (section 3).
2. Use the classes given in sections 5–7 as written. If something is not specified, compose it from the same tokens.
3. Use token colors only (`bg-brand`, `text-ink`). No default palette (`bg-blue-500`) and no arbitrary hex values.
4. Never build class names by interpolation (`bg-${color}`). Use complete strings in a lookup object.
5. Always set a border color with a border (`border border-line`).
6. Mobile first: base classes are for phones, then `sm:`, `md:`, `lg:`.
7. Merge classes with `cn()`:

```js
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...inputs) => twMerge(clsx(inputs));
```

## 3. Design system

**Idea:** a clear shopfront and a calm operations desk, tied together by one thing: the parcel’s journey. The order route (`OrderRoute`) is the signature element. Keep everything else quiet, you will find the design system already in the @src/index.css file


Load both fonts from Google Fonts in `index.html` (Figtree 400/500/600, Bricolage Grotesque 600/700).

### Color use

| Token | Use |
|---|---|
| `brand` | Primary actions, links, active navigation |
| `signal` | Cart count, low stock, current step. Always with `text-ink`, never as text on white |
| `ink` / `muted` | Main text / secondary text |
| `line` / `line-strong` | Dividers / form control borders |
| `info`, `transit`, `success`, `danger` | Order status and feedback, always with a text label |

### Type scale

| Role | Classes |
|---|---|
| Page title | `font-display text-2xl font-bold tracking-tight sm:text-3xl` |
| Section title | `font-display text-xl font-semibold` |
| Card title | `text-base font-semibold` |
| Body | `text-base leading-relaxed` |
| Secondary | `text-sm text-muted` |
| Price | `font-display text-lg font-bold tabular-nums` |

### Spacing, shape, depth

- Spacing steps: 1, 2, 3, 4, 6, 8, 12. Page padding `px-4 py-6 sm:px-6 lg:px-8 lg:py-8`.
- Radius: controls `rounded-lg`, panels `rounded-xl`, badges and chips `rounded-full`.
- Panels use borders, not shadows. `shadow-lg` is only for toasts and drawers.
- Focus on every interactive element, referred to below as **FOCUS**: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`
- Motion only in response to an action: `transition-colors duration-150 motion-reduce:transition-none`.
- Light theme only.

## 4. Project structure and mock layer

```
src/
  components/{ui,layout,shop,staff,driver}/
  pages/{public,shop,warehouse,stock,admin,driver}/
  data/        seed data
  store/       React Context + useReducer
  content/fr.js   all visible text
  lib/         cn, formatPrice, formatDate, getDeliveryFee, status, constants
```

**Language:** all UI text is French, kept in `content/fr.js`. Code and file names are English. Use `<html lang="fr">`.

**Allowed values** (`lib/constants.js`). Use these instead of retyping the strings.

```js
export const ROLES = ["shopper", "warehouse", "stock", "admin", "driver"];
export const SIGN_UP_ROLES = ["shopper", "vendor", "driver"];
export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
export const PAYMENT_METHODS = ["card", "cash", "transfer"];
```

**Data shapes.** Describe these with JSDoc `@typedef` comments next to the seed data: `User`, `Category`, `Product` (with vendor name, price, stock, low-stock threshold, images), `CartLine`, `Order` (items, address, fee, total, payment method, status, dated status history, driver, planned date), `StockMovement` (product, quantity, reason, date, author) and `Driver` (name, available).

**Seed data:** 5 categories, 16 products (some low or out of stock), 12 orders covering every status, 3 drivers, 15 stock movements. Use local placeholder images (simple SVG files), no remote URLs.

**One shared store**, persisted to `localStorage` (wrapped in try/catch), so actions carry across roles:

1. A shopper places an order → `pending`.
2. The warehouse keeper confirms it on P13 → `confirmed`.
3. The warehouse keeper assigns a driver and date on P14.
4. The driver marks it collected → `shipped`, then delivered → `delivered`.

`cancelled` appears in seed data only; do not add a cancel button.

**Helpers:** `formatPrice` uses `Intl.NumberFormat("fr-DZ", { style: "currency", currency: "DZD" })`. `getDeliveryFee()` returns a flat 400. Keep both in one file so they are easy to change.

**Demo accounts** (password `demo1234`, listed on the sign-in page): `client@demo.test`, `magasin@demo.test`, `stock@demo.test`, `admin@demo.test`, `livreur@demo.test`. A `RequireRole` wrapper redirects signed-out users to `/connexion` and returns them afterwards. A signed-in user with the wrong role goes to their own home.

## 5. UI components (`components/ui`)

Each forwards native props and accepts `className`.

### Button
- Base: `inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50` + FOCUS
- `primary`: `bg-brand text-white hover:bg-brand-strong`
- `secondary`: `border border-line-strong bg-surface text-ink hover:bg-canvas`
- `ghost`: `text-brand hover:bg-brand-soft`
- `danger`: `bg-danger text-white hover:brightness-90`
- Sizes: `sm` `h-9 px-3 text-sm`; `md` `h-11 px-4 text-sm`; `lg` `h-12 px-6 text-base`
- Loading: `Loader2` icon with `size-4 animate-spin motion-reduce:animate-none`, button disabled
- Use `ButtonLink` (same classes on a router `Link`) for navigation

### Field, Input, Select, Textarea
- Field wrapper: `flex flex-col gap-1.5`; label `text-sm font-medium text-ink`; hint `text-sm text-muted`; error `flex items-center gap-1 text-sm text-danger`
- Control: `w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-muted disabled:bg-canvas disabled:text-muted aria-invalid:border-danger` + FOCUS
- Input and Select: add `h-11`. Textarea: add `min-h-24 py-2`
- Link errors with `aria-describedby`; validate on submit, then on change

### RadioCard (payment method, sign-up role)
- Label: `flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-4 hover:border-line-strong has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-brand`
- Native radio: `mt-1 size-4 accent-brand`

### Card
- `rounded-xl border border-line bg-surface p-4 sm:p-6`
- Never nest a Card in a Card.

### Badge and StatusBadge
- Badge: `inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium`

| Status | Label | Classes | Icon |
|---|---|---|---|
| pending | En attente | `bg-signal-soft text-signal-ink` | `Clock` |
| confirmed | Confirmée | `bg-info-soft text-info` | `ClipboardCheck` |
| shipped | Expédiée | `bg-transit-soft text-transit` | `Truck` |
| delivered | Livrée | `bg-success-soft text-success` | `CircleCheck` |
| cancelled | Annulée | `bg-danger-soft text-danger` | `CircleX` |

Define this map once in `lib/status.js`.

### DataTable
- Wrapper: `overflow-x-auto rounded-xl border border-line bg-surface`
- Table: `w-full min-w-xl text-left text-sm`
- Header cell: `border-b border-line bg-canvas px-4 py-3 font-semibold text-muted`
- Row: `border-b border-line last:border-0 hover:bg-brand-soft/40`
- Cell: `px-4 py-3`; numeric cells add `text-right tabular-nums`
- Rows that open something contain a real link or button.

### EmptyState
`flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong px-6 py-12 text-center`; icon `size-8 text-muted`; one sentence and one action.

### Alert
`flex gap-3 rounded-lg p-4 text-sm`, plus `bg-info-soft text-info`, `bg-success-soft text-success` or `bg-danger-soft text-danger`.

### Toast
- Region: `fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:left-auto sm:items-end` with `aria-live="polite"`
- Item: `flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg`

### QuantityStepper
- Group: `inline-flex items-center rounded-lg border border-line-strong bg-surface`
- Buttons: `grid size-11 cursor-pointer place-items-center hover:bg-canvas disabled:opacity-40` + FOCUS
- Value: `w-10 text-center font-semibold tabular-nums`
- Clamp between 1 and available stock.

### SegmentedControl
- Wrapper: `inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-line bg-surface p-1`
- Option: `cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium text-muted aria-pressed:bg-brand aria-pressed:text-white` + FOCUS

### Switch (driver availability)
- Button with `role="switch"`: `group relative h-7 w-12 shrink-0 cursor-pointer rounded-full bg-line-strong transition-colors aria-checked:bg-success` + FOCUS
- Thumb: `absolute left-1 top-1 size-5 rounded-full bg-white transition-transform group-aria-checked:translate-x-5 motion-reduce:transition-none`

### PageHeader
`mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between`; title, optional secondary line, optional actions. Optional back link above: `inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline`.

## 6. Layouts and domain components

### PublicLayout (P1–P4, P7–P11)
- Header: `sticky top-0 z-30 border-b border-line bg-surface`
- Inner: `mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8`
- Logo “Ecom 2026”: `font-display text-xl font-bold text-brand`
- SearchBar: `order-last flex w-full md:order-none md:mx-6 md:w-auto md:flex-1`; input `h-11 min-w-0 flex-1 rounded-l-lg border border-line-strong px-3`; button `h-11 rounded-r-lg bg-brand px-4 text-white hover:bg-brand-strong`; both with FOCUS
- Right side: `ml-auto flex items-center gap-1`. Cart link, and either “Se connecter” or “Mes commandes” + “Déconnexion”
- Cart count: `absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-signal px-1 text-xs font-bold text-ink`
- Main: `mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8`

### AuthLayout (P5, P6)
`grid min-h-dvh place-items-center px-4 py-8`; Card `w-full max-w-md`; logo link home above it.

### StaffLayout (P12–P20)
- Shell: `min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]`
- Sidebar: `hidden border-r border-line bg-surface p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-1`
- Nav link: `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-canvas hover:text-ink` + FOCUS; active: `bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand`
- Mobile: top bar `flex items-center justify-between border-b border-line bg-surface p-3 lg:hidden` and a drawer `fixed inset-y-0 left-0 z-40 w-72 bg-surface p-4 shadow-lg` with overlay `fixed inset-0 z-30 bg-ink/50`. Closes on Escape and navigation; trap focus.
- “Déconnexion” at the bottom (`mt-auto`)
- Links by role. Warehouse: Tableau, Commandes. Stock: Stock, Mise à jour, Historique. Admin: Tableau, Consultation stock, Suivi du travail.

### DriverLayout (P21, P22), phone first
Header `sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface px-4 py-3`; main `mx-auto w-full max-w-lg space-y-4 px-4 py-4`.

### OrderRoute (signature)
An ordered list of four stops: En attente, Confirmée, Expédiée, Livrée.
- List: `flex flex-col sm:flex-row`
- Stop: `relative flex flex-1 items-start gap-3 pb-6 last:pb-0 sm:flex-col sm:items-center sm:pb-0 sm:text-center`
- Marker: `relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2`
  - done: `border-brand bg-brand text-white` with `Check`
  - current: `border-signal bg-signal text-ink` with `Truck` or the status icon
  - upcoming: `border-line-strong bg-surface text-muted`
- Connector (not on the last stop): `absolute left-5 top-10 h-[calc(100%-2.5rem)] w-0.5 -translate-x-1/2 sm:left-1/2 sm:top-5 sm:h-0.5 sm:w-full sm:translate-x-0 sm:-translate-y-1/2`; done `bg-brand`, otherwise `bg-line`
- Under each label, show the date once reached. Mark the current stop `aria-current="step"`.
- A cancelled order shows a danger Alert instead.

### Shop components
- **ProductGrid:** `grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4`
- **ProductCard:** `group flex flex-col overflow-hidden rounded-xl border border-line bg-surface hover:border-brand`; image `aspect-square w-full object-cover bg-canvas`; body `flex flex-1 flex-col gap-1 p-3`; name `line-clamp-2 font-semibold group-hover:text-brand`; price `mt-auto`. Whole card is one link with FOCUS.
- **CategoryChips:** row `flex gap-2 overflow-x-auto pb-2`; chip `whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-brand hover:text-brand`
- **StockIndicator:** Badge. In stock `bg-success-soft text-success`; low `bg-signal-soft text-signal-ink`; out `bg-danger-soft text-danger`
- **CartLine:** `flex gap-4 border-b border-line py-4 last:border-0`; image `size-20 shrink-0 rounded-lg object-cover sm:size-24`; stepper, remove button, line price
- **OrderSummary:** Card with `lg:sticky lg:top-24`; rows `flex justify-between text-sm`; total `mt-3 flex justify-between border-t border-line pt-3 font-display text-lg font-bold`
- **CheckoutSteps:** `mb-6 flex gap-2`; step `flex-1 border-t-4 pt-2 text-sm font-medium`, reached `border-brand text-brand`, other `border-line text-muted`. Livraison, Paiement, Confirmation.
- **OrderCard:** Card `flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`; number, date, total, StatusBadge, link

### Staff and driver components
- **StatTile:** `rounded-xl border border-line bg-surface p-4`; label `text-sm text-muted`; value `mt-1 font-display text-3xl font-bold tabular-nums`
- **StatGrid:** `grid grid-cols-1 gap-3 sm:grid-cols-3`
- **FilterBar:** `mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end`
- **DeliveryCard:** `block rounded-xl border border-line bg-surface p-4 hover:border-brand` + FOCUS; order number, drop-off address, amount due, StatusBadge
- **AddressBlock:** `flex gap-3`; icon `mt-1 size-5 shrink-0 text-brand`; label “Retrait” or “Livraison”; address; link to call or open maps
- **CashPanel:** `rounded-xl bg-signal-soft p-4`; amount `font-display text-3xl font-bold tabular-nums`; amount-collected input and confirm button

## 7. Screens

Page grids below are exact. “Empty” means an EmptyState is required.

### Public and shopper

| ID | Route | Content, layout and behavior |
|---|---|---|
| P1 | `/` | Home. CategoryChips, then “Produits en vedette” in ProductGrid, sections `space-y-8`. No marketing hero: the header search is the entry point. Search goes to P2. |
| P2 | `/resultats` | `grid gap-6 lg:grid-cols-[16rem_1fr]`. Category and price filters, kept in URL query params; on mobile they open from a “Filtres” button. Result count, ProductGrid. Empty with “Effacer les filtres”. |
| P3 | `/produit/:id` | `grid gap-8 md:grid-cols-2`. Image gallery; name, vendor, price, StockIndicator, description, stepper, “Ajouter au panier” (toast, count updates). Disabled when out of stock. |
| P4 | `/panier` | `grid gap-6 lg:grid-cols-[1fr_22rem]`. CartLines and OrderSummary. “Continuer” → P1. “Passer la commande” → P7, through P5 if signed out. Empty. |
| P7 | `/validation` | CheckoutSteps. Same grid as P4. Address form, delivery fee, final total. “Retour au panier” → P4, “Continuer vers le paiement” → P8. |
| P8 | `/paiement` | CheckoutSteps and summary. RadioCards: Carte bancaire, Espèces à la livraison, Virement bancaire. Card shows fake number/expiry/CVC fields marked as a demo; never store them. Transfer shows placeholder instructions. Confirm creates the order, empties the cart, → P9. |
| P9 | `/confirmation` | `mx-auto max-w-lg text-center space-y-4`. Success icon, order number, total. Links to P10 and P1. Opening it without an order → P1. |
| P10 | `/commandes` | `space-y-3` list of OrderCards, SegmentedControl “En cours” / “Passées”. Empty. |
| P11 | `/commandes/:id` | View only. OrderRoute in a Card, then items and address. Back → P10. |

P7–P11 require the shopper role. Opening checkout with an empty cart → P4.

### Sign-in

| ID | Route | Content, layout and behavior |
|---|---|---|
| P5 | `/connexion` | AuthLayout. Email, password, show/hide, error for wrong credentials. Redirect: shopper → previous page or P1, warehouse → P12, stock → P15, admin → P18, driver → P21. Link to P6. |
| P6 | `/inscription` | AuthLayout with `max-w-lg` Card. RadioCards Client / Vendeur / Livreur, name, email, phone, password, address (labelled as pickup address for vendors). Client: signed in → P1. Vendor and driver: “En attente d’approbation” message. Link to P5. |

### Warehouse keeper

| ID | Route | Content, layout and behavior |
|---|---|---|
| P12 | `/magasin` | StatGrid: À traiter (pending), À expédier (confirmed), Livrées. Below, recent orders in DataTable. Tiles and rows → P13 with the filter set. |
| P13 | `/magasin/commandes` | FilterBar: status, date. DataTable: number, customer, date, total, StatusBadge, action. Pending: “Confirmer”. Confirmed: “Organiser la livraison” → P14. Empty. |
| P14 | `/magasin/livraisons/:id` | `grid gap-6 lg:grid-cols-2`. Order summary; form with available driver Select and planned date (not in the past). Save → toast, appears in P21, → P13. |

### Stock manager

| ID | Route | Content, layout and behavior |
|---|---|---|
| P15 | `/stock` | Low-stock Alert, search, DataTable: product, category, level, StockIndicator, “Mettre à jour” → P16. Link to P17. |
| P16 | `/stock/mise-a-jour` | Card `max-w-xl`. Product (preselected from query), signed quantity, reason Select. Preview current → new stock. Stock cannot go below 0. Save records a movement, → P17. |
| P17 | `/stock/historique` | FilterBar: from and to dates. DataTable: date, product, quantity (`text-success` with +, `text-danger` with −), reason, author. Link to P15. Empty. |

### Admin

| ID | Route | Content, layout and behavior |
|---|---|---|
| P18 | `/admin` | StatGrid: Ventes, Commandes, Utilisateurs. Orders per status as labelled bars (track `h-2 rounded-full bg-canvas`, fill `h-2 rounded-full bg-brand`, width from a fixed class lookup such as `w-1/12` to `w-full`). Links to P19 and P20. |
| P19 | `/admin/stock` | Search and read-only DataTable of stock. No edit controls. |
| P20 | `/admin/travail` | Recent activity DataTable: person, role, task, StatusBadge, time. SegmentedControl by role. View only. |

### Driver

| ID | Route | Content, layout and behavior |
|---|---|---|
| P21 | `/livreur` | Availability Card with Switch and text “Disponible” / “Indisponible”. Assigned DeliveryCards → P22. Empty. |
| P22 | `/livreur/:id` | Back → P21. AddressBlocks, items, StatusBadge. CashPanel only for cash orders. One full-width `lg` button: “Marquer comme récupérée” (confirmed), then “Marquer comme livrée” (shipped). Cash must be recorded before delivery can be marked. |

Unknown routes redirect to `/`. An unknown product or order ID shows an EmptyState with a link back.

## 8. Quality bar

- Works from 360px to 1440px with no page-level horizontal scroll.
- Semantic HTML, labelled controls, `alt` text, `aria-label` on icon-only buttons, keyboard operable throughout.
- Touch targets at least 44px on driver screens.
- Sentence case, no all-caps labels. Buttons say what they do. Errors say how to fix the problem.
- No build, lint or console errors.

## 9. Build order

Run `npm run build` after each step and fix errors before continuing. Give a short progress note after each.

1. Setup, `index.css`, `lib`, types, seed data, store, routes with placeholder pages.
2. UI components (section 5), with a temporary `/ui` page showing all variants and states.
3. Layouts and sign-in (P5, P6), role guards.
4. Shopper flow: P1–P4, P7–P11.
5. Warehouse P12–P14, stock P15–P17.
6. Admin P18–P20, driver P21–P22.
7. Remove `/ui`. Check every screen at 375px and 1280px, then walk one order from cart to delivered.

When finished, list any place where you departed from this file and why.
