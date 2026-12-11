# Ecom 2026 frontend

The frontend is a React single-page application built with Vite. It uses React
Router for page navigation and Tailwind CSS for styling. The UI text is mainly
in French.

## Requirements

- Node.js LTS, which includes npm

## Install and run

From this directory:

```bash
npm ci
npm run dev
```

The frontend expects the API at `http://127.0.0.1:8000/api/v1` by default. To
use a different API URL, copy `.env.example` to `.env` and set
`VITE_API_BASE_URL`. Restart Vite after changing environment variables.

Run the backend in another terminal by following [`../backend/README.md`](../backend/README.md).
Then open the local URL printed by Vite (usually `http://localhost:5173`).
Stop either development server with `Ctrl+C`.

Useful scripts:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

Run `npm ci` again if `package.json` or `package-lock.json` changes.

## Current implementation

The app loads the catalog, account, orders, stock, and workflow data from the
FastAPI backend. Authentication uses a bearer token; the shopping cart is the
only application data persisted in browser storage. The seed catalog file is a
reference for the development backend seed, not the live frontend data source.

Use the seeded accounts created by the backend setup. Their email addresses
are:

| Role | Email |
|---|---|
| Shopper | `client@demo.test` |
| Warehouse | `magasin@demo.test` |
| Stock manager | `stock@demo.test` |
| Admin | `admin@demo.test` |
| Vendor | `vendeur@demo.test` (requires approval) |
| Driver | `livreur@demo.test` (requires approval) |

Set the passwords in `backend/.env`; there are no built-in frontend passwords.
Vendor and driver accounts start pending and can be approved in the admin
user-management page. Card payments are mock-only; no card information is
requested or stored.

## Code layout

- `src/App.jsx` defines routes and role-protected areas.
- `src/pages/` contains the shopper, warehouse, stock, admin, and driver pages.
- `src/components/` contains shared layouts and UI components.
- `src/store/Store.jsx` contains API-backed application state and cart
  persistence.
- `src/lib/api.js` and `src/lib/adapters.js` implement HTTP requests and
  translate API records to frontend view models.

Product and design requirements are documented in `../docs/`.
