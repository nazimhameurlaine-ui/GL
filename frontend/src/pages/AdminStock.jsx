import { useState } from "react";
import { useStore } from "../store/Store";
import { Field, Input, PageHeader } from "../components/ui";
import { DataTable } from "../components/ui/Table";
import { StockIndicator } from "../components/ui/Shop";
import { categories } from "../data/seed";

export function AdminStock() {
  const { products } = useStore();
  const [search, setSearch] = useState("");
  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeader title="Consultation du stock" />
      <div className="mb-4">
        <Field label="Rechercher" htmlFor="admin-search">
          <Input
            id="admin-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>
      </div>
      <DataTable headers={["Produit", "Catégorie", "Niveau", "Statut"]}>
        {filtered.map((p) => (
          <tr key={p.id} className="border-b border-line last:border-0">
            <td className="px-4 py-3">{p.name}</td>
            <td className="px-4 py-3">
              {categories.find((c) => c.id === p.categoryId)?.name}
            </td>
            <td className="px-4 py-3 text-right tabular-nums">{p.stock}</td>
            <td className="px-4 py-3">
              <StockIndicator stock={p.stock} />
            </td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
