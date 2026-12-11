import { Link } from "react-router-dom";
import { formatPrice } from "../../lib/helpers";
import { cn } from "../../lib/cn";

export function StockIndicator({ stock }) {
  if (stock <= 0)
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium bg-danger-soft text-danger">
        Rupture
      </span>
    );
  if (stock <= 5)
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium bg-signal-soft text-signal-ink">
        Stock faible
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium bg-success-soft text-success">
      En stock
    </span>
  );
}
export function ProductGrid({ products }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <Link
          key={p.id}
          to={`/produit/${p.id}`}
          className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <img
            src={p.image}
            alt={p.name}
            className="aspect-square w-full object-cover bg-canvas"
          />
          <div className="flex flex-1 flex-col gap-1 p-3">
            <h3 className="line-clamp-2 font-semibold group-hover:text-brand">
              {p.name}
            </h3>
            <p className="mt-auto font-display text-lg font-bold tabular-nums">
              {formatPrice(p.price)}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function CategoryChips({ categories, active, onChange }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      <button
        onClick={() => onChange("")}
        className={cn(
          "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium",
          active
            ? "border-line bg-surface hover:border-brand"
            : "border-brand bg-brand-soft text-brand",
        )}
      >
        Toutes
      </button>
      {categories.map((c) => (
        <button
          key={c.id}
          onClick={() => onChange(c.id)}
          className={cn(
            "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium",
            active === c.id
              ? "border-brand bg-brand-soft text-brand"
              : "border-line bg-surface hover:border-brand hover:text-brand",
          )}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}
