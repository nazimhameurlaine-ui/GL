import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../store/Store";
import { Button, ButtonLink, EmptyState, Field, Input, PageHeader, Select, StatusBadge } from "../components/ui";
import { DataTable } from "../components/ui/Table";
import { formatDate, formatPrice } from "../lib/helpers";

export function WarehouseOrders() {
  const { orders, dispatch } = useStore();
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(params.get("date") || "");
  const status = params.get("status") || "";
  const filtered = orders.filter(
    (o) =>
      (!status || o.status === status) &&
      (!date || o.createdAt.startsWith(date)),
  );
  const setStatus = (v) => {
    const next = new URLSearchParams(params);
    v ? next.set("status", v) : next.delete("status");
    setParams(next);
  };
  const confirm = (o) =>
    dispatch({
      type: "UPDATE_ORDER",
      id: o.id,
      status: "confirmed",
      values: { status: "confirmed" },
    });
  return (
    <>
      <PageHeader title="Commandes" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <Field label="Statut" htmlFor="status">
          <Select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Tous</option>
            <option value="pending">En attente</option>
            <option value="confirmed">Confirmée</option>
            <option value="shipped">Expédiée</option>
            <option value="delivered">Livrée</option>
            <option value="cancelled">Annulée</option>
          </Select>
        </Field>
        <Field label="Date" htmlFor="date">
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </div>
      {filtered.length ? (
        <DataTable
          headers={["Numéro", "Client", "Date", "Total", "Statut", "Action"]}
        >
          {filtered.map((o) => (
            <tr
              key={o.id}
              className="border-b border-line last:border-0 hover:bg-brand-soft/40"
            >
              <td className="px-4 py-3 font-medium">{o.id}</td>
              <td className="px-4 py-3">{o.customer}</td>
              <td className="px-4 py-3">{formatDate(o.createdAt)}</td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatPrice(o.total)}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={o.status} />
              </td>
              <td className="px-4 py-3">
                {o.status === "pending" ? (
                  <Button size="sm" onClick={() => confirm(o)}>
                    Confirmer
                  </Button>
                ) : o.status === "confirmed" ? (
                  <ButtonLink size="sm" to={`/magasin/livraisons/${o.id}`}>
                    Organiser la livraison
                  </ButtonLink>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
            </tr>
          ))}
        </DataTable>
      ) : (
        <EmptyState title="Aucune commande ne correspond aux filtres." />
      )}
    </>
  );
}
