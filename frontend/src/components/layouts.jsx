import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Menu,
  X,
  Search,
  ShoppingCart,
  LogOut,
  LayoutDashboard,
  ClipboardList,
  Package,
  History,
  Users,
} from "lucide-react";
import { useStore } from "../store/Store";
import { cn } from "../lib/cn";

export function RequireRole({ roles, children }) {
  const { user } = useStore();
  const location = useLocation();
  if (!user)
    return (
      <Navigate
        to={`/connexion?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  if (!roles.includes(user.role)) {
    const home = {
      shopper: "/",
      vendor: "/vendeur",
      warehouse: "/magasin",
      stock: "/stock",
      admin: "/admin",
      driver: "/livreur",
    }[user.role];
    return <Navigate to={home || "/"} replace />;
  }
  return children;
}

export function ToastRegion() {
  const { toasts, dispatch } = useStore();
  useEffect(() => {
    const ids = toasts.map((t) => t.id);
    if (!ids.length) return;
    const timers = ids.map((id) =>
      setTimeout(() => dispatch({ type: "REMOVE_TOAST", id }), 3000),
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);
  return (
    <div
      className="fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:left-auto sm:items-end"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

export function PublicLayout() {
  const { cart, user, signOut } = useStore();
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    navigate(`/resultats?q=${encodeURIComponent(search.trim())}`);
  };
  const count = cart.reduce((n, l) => n + l.quantity, 0);
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="font-display text-xl font-bold text-brand">
            Ecom 2026
          </Link>
          <form
            onSubmit={submit}
            className="order-last flex w-full md:order-none md:mx-6 md:w-auto md:flex-1"
          >
            <label htmlFor="search" className="sr-only">
              Rechercher
            </label>
            <input
              id="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un produit"
              className="h-11 min-w-0 flex-1 rounded-l-lg border border-line-strong px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            />
            <button
              aria-label="Rechercher"
              className="h-11 rounded-r-lg bg-brand px-4 text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Search className="size-5" />
            </button>
          </form>
          <div className="ml-auto flex items-center gap-1">
            <Link
              to="/panier"
              aria-label={`Panier, ${count} articles`}
              className="relative grid size-11 place-items-center rounded-lg text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"
            >
              <ShoppingCart className="size-5" />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-signal px-1 text-xs font-bold text-ink">
                  {count}
                </span>
              )}
            </Link>
            {user ? (
              <>
                <Link
                  to={
                    {
                      shopper: "/commandes",
                      vendor: "/vendeur",
                      warehouse: "/magasin",
                      stock: "/stock",
                      admin: "/admin",
                      driver: "/livreur",
                    }[user.role] || "/"
                  }
                  className="hidden rounded-lg px-3 py-2 text-sm font-medium text-brand hover:bg-brand-soft sm:block"
                >
                  {user.role === "shopper"
                    ? "Mes commandes"
                    : "Mon espace"}
                </Link>
                <button
                  aria-label="Déconnexion"
                  onClick={signOut}
                  className="grid size-11 place-items-center text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <LogOut className="size-5" />
                </button>
              </>
            ) : (
              <Link
                to="/connexion"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
              >
                Se connecter
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>
      <ToastRegion />
    </>
  );
}

export function AuthLayout({ children, wide = false }) {
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-8">
      <div className={cn("w-full", wide ? "max-w-lg" : "max-w-md")}>
        <Link
          to="/"
          className="mb-4 block text-center font-display text-xl font-bold text-brand"
        >
          Ecom 2026
        </Link>
        {children}
      </div>
    </div>
  );
}

const staffLinks = {
  warehouse: [
    ["Tableau", "/magasin", LayoutDashboard],
    ["Commandes", "/magasin/commandes", ClipboardList],
  ],
  stock: [
    ["Stock", "/stock", Package],
    ["Mise à jour", "/stock/mise-a-jour", History],
    ["Historique", "/stock/historique", History],
  ],
  admin: [
    ["Tableau", "/admin", LayoutDashboard],
    ["Consultation stock", "/admin/stock", Package],
    ["Utilisateurs", "/admin/utilisateurs", Users],
    ["Activité du stock", "/admin/travail", Users],
  ],
};
export function StaffLayout() {
  const { user, signOut } = useStore();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const key = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  const links = staffLinks[user?.role] || [];
  const nav = (mobile = false) => (
    <nav
      className={mobile ? "flex flex-col gap-1" : "flex flex-1 flex-col gap-1"}
    >
      {links.map(([label, to, Icon]) => {
        const active = location.pathname === to;
        return (
          <NavLink
            key={to}
            to={to}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand",
              active &&
                "bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand",
            )}
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        );
      })}
    </nav>
  );
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="hidden border-r border-line bg-surface p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-1">
        <Link to="/" className="mb-4 font-display text-xl font-bold text-brand">
          Ecom 2026
        </Link>
        {nav()}
        <button
          onClick={signOut}
          className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-canvas"
        >
          <LogOut className="size-5" />
          Déconnexion
        </button>
      </aside>
      <header className="flex items-center justify-between border-b border-line bg-surface p-3 lg:hidden">
        <Link to="/" className="font-display text-xl font-bold text-brand">
          Ecom 2026
        </Link>
        <button
          aria-label="Ouvrir le menu"
          onClick={() => setOpen(true)}
          className="grid size-11 place-items-center focus-visible:outline-2 focus-visible:outline-brand"
        >
          <Menu />
        </button>
      </header>
      {open && (
        <>
          <button
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 bg-ink/50"
          />
          <aside
            role="dialog"
            aria-modal="true"
            className="fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-surface p-4 shadow-lg"
          >
            <button
              aria-label="Fermer"
              onClick={() => setOpen(false)}
              className="ml-auto grid size-11 place-items-center"
            >
              <X />
            </button>
            {nav(true)}
            <button
              onClick={signOut}
              className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium"
            >
              <LogOut className="size-5" />
              Déconnexion
            </button>
          </aside>
        </>
      )}
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>
      <ToastRegion />
    </div>
  );
}

export function DriverLayout() {
  const { signOut } = useStore();
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
        <Link
          to="/livreur"
          className="font-display text-xl font-bold text-brand"
        >
          Ecom 2026
        </Link>
        <button
          onClick={signOut}
          aria-label="Déconnexion"
          className="grid size-11 place-items-center text-brand"
        >
          <LogOut />
        </button>
      </header>
      <main className="mx-auto w-full max-w-lg space-y-4 px-4 py-4">
        <Outlet />
      </main>
      <ToastRegion />
    </>
  );
}
