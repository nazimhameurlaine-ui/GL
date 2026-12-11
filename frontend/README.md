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

Open the local URL printed by Vite (usually `http://localhost:5173`). Stop the
development server with `Ctrl+C`.

Useful scripts:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

Run `npm ci` again if `package.json` or `package-lock.json` changes.

## Current implementation

This is an interactive frontend prototype. It currently uses sample data from
`src/data/seed.js`; it does not make API requests to a backend. The store in
`src/store/Store.jsx` saves its state in the browser's `localStorage` under
`ecom2026`, so changes are local to that browser. Clear that site's local
storage to restore the initial sample state.

Sign-in and sign-up are also demonstrations, not real authentication or account
creation. The sign-up form does not create a persistent account. Demo sign-in
accounts all use the password `demo1234`:

| Role | Email |
|---|---|
| Shopper | `client@demo.test` |
| Warehouse | `magasin@demo.test` |
| Stock manager | `stock@demo.test` |
| Admin | `admin@demo.test` |
| Driver | `livreur@demo.test` |

## Code layout

- `src/App.jsx` defines routes and role-protected areas.
- `src/pages/` contains the shopper, warehouse, stock, admin, and driver pages.
- `src/components/` contains shared layouts and UI components.
- `src/store/Store.jsx` contains client-side application state and persistence.
- `src/data/seed.js` contains the prototype's sample products, users, orders,
  drivers, and stock movements.

Product and design requirements are documented in `../docs/`.
