import { useState } from "react";
import { useStore } from "../store/Store";
import { Alert, ButtonLink, Field, Input, PageHeader } from "../components/ui";
import { DataTable } from "../components/ui/Table";
import { StockIndicator } from "../components/ui/Shop";

export function Stock() {
  const { stockLevels } = useStore();
  const [search, setSearch] = useState("");
  const filtered = stockLevels.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );
  const low = stockLevels.filter(
    (p) => p.stock > 0 && p.stock <= p.lowStock,
  );
  return (
    <>
      <PageHeader
        title="Stock"
        actions={
          <ButtonLink to="/stock/historique" variant="secondary">
            Voir l’historique
          </ButtonLink>
        }
      />
      {low.length && (
        <Alert type="danger">
          Stock faible pour {low.length} produit{low.length > 1 ? "s" : ""}.
        </Alert>
      )}
      <div className="mb-4 mt-4">
        <Field label="Rechercher un produit" htmlFor="stock-search">
          <Input
            id="stock-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom du produit"
          />
        </Field>
      </div>
      <DataTable
        headers={["Produit", "Catégorie", "Niveau", "Statut", "Action"]}
      >
        {filtered.map((p) => {
          return (
            <tr
              key={p.id}
              className="border-b border-line last:border-0 hover:bg-brand-soft/40"
            >
              <td className="px-4 py-3 font-medium">{p.name}</td>
              <td className="px-4 py-3">{p.categoryName}</td>
              <td className="px-4 py-3 tabular-nums">{p.stock}</td>
              <td className="px-4 py-3">
                <StockIndicator stock={p.stock} />
              </td>
              <td className="px-4 py-3">
                <ButtonLink size="sm" to={`/stock/mise-a-jour?product=${p.id}`}>
                  Mettre à jour
                </ButtonLink>
              </td>
            </tr>
          );
        })}
      </DataTable>
    </>
  );
}
