import { useState } from "react";
import { useStore } from "../store/Store";
import { EmptyState, Field, Input, PageHeader } from "../components/ui";
import { DataTable } from "../components/ui/Table";
import { formatDate } from "../lib/helpers";

export function StockHistory() {
  const { movements, products } = useStore();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filtered = movements.filter(
    (m) =>
      (!from || m.date.slice(0, 10) >= from) &&
      (!to || m.date.slice(0, 10) <= to),
  );
  return (
    <>
      <PageHeader
        title="Historique"
        back={{ to: "/stock", label: "Retour au stock" }}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <Field label="Du" htmlFor="from">
          <Input
            id="from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Au" htmlFor="to">
          <Input
            id="to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
      </div>
      {filtered.length ? (
        <DataTable headers={["Date", "Produit", "Quantité", "Motif", "Auteur"]}>
          {filtered.map((m) => {
            const p = products.find((x) => x.id === m.productId);
            return (
              <tr key={m.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">{formatDate(m.date)}</td>
                <td className="px-4 py-3">{p?.name}</td>
                <td
                  className={`px-4 py-3 text-right tabular-nums ${m.quantity >= 0 ? "text-success" : "text-danger"}`}
                >
                  {m.quantity >= 0 ? "+" : ""}
                  {m.quantity}
                </td>
                <td className="px-4 py-3">{m.reason}</td>
                <td className="px-4 py-3">{m.author}</td>
              </tr>
            );
          })}
        </DataTable>
      ) : (
        <EmptyState title="Aucun mouvement pour cette période." />
      )}
    </>
  );
}
