import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../store/Store";
import { Button, Card, EmptyState, Field, Input, Select } from "../components/ui";
import { ProductGrid } from "../components/ui/Shop";
import { categories } from "../data/seed";

export function Results() {
  const [params, setParams] = useSearchParams();
  const { products } = useStore();
  const [open, setOpen] = useState(false);
  const q = (params.get("q") || "").toLowerCase();
  const cat = params.get("cat") || "";
  const max = params.get("max") || "";
  const filtered = products.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!cat || p.categoryId === cat) &&
      (!max || p.price <= Number(max)),
  );
  const set = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  };
  const filters = (
    <>
      <Field label="Catégorie" htmlFor="cat">
        <Select
          id="cat"
          value={cat}
          onChange={(e) => set("cat", e.target.value)}
        >
          <option value="">Toutes</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Prix maximum" htmlFor="price">
        <Input
          id="price"
          type="number"
          min="0"
          value={max}
          onChange={(e) => set("max", e.target.value)}
          placeholder="Tous les prix"
        />
      </Field>
    </>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <div>
        <Button
          className="w-full lg:hidden"
          variant="secondary"
          onClick={() => setOpen(!open)}
        >
          Filtres
        </Button>
        {open && <Card className="mt-3 space-y-4 lg:hidden">{filters}</Card>}
        <aside className="hidden space-y-4 lg:block">
          <h2 className="font-display text-xl font-semibold">Filtres</h2>
          {filters}
        </aside>
      </div>
      <section>
        <p className="mb-4 text-sm text-muted">
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
        </p>
        {filtered.length ? (
          <ProductGrid products={filtered} />
        ) : (
          <EmptyState
            title="Aucun produit ne correspond à ces filtres."
            action={
              <Button variant="secondary" onClick={() => setParams({})}>
                Effacer les filtres
              </Button>
            }
          />
        )}
      </section>
    </div>
  );
}
