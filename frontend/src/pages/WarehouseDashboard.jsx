import { Link } from "react-router-dom";
import { useStore } from "../store/Store";
import { PageHeader, StatusBadge } from "../components/ui";
import { DataTable } from "../components/ui/Table";
import { formatDate, formatPrice } from "../lib/helpers";

export function WarehouseDashboard() {
  const { orders } = useStore();
  const pending = orders.filter((o) => o.status === "pending").length;
  const confirmed = orders.filter((o) => o.status === "confirmed").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  return (
    <>
      <PageHeader title="Tableau de bord" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [pending, "À traiter", "pending"],
          [confirmed, "À expédier", "confirmed"],
          [delivered, "Livrées", "delivered"],
        ].map(([value, label, status]) => (
          <Link
            key={status}
            to={`/magasin/commandes?status=${status}`}
            className="rounded-xl border border-line bg-surface p-4 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">
              {value}
            </p>
          </Link>
        ))}
      </div>
      <h2 className="mb-3 mt-8 font-display text-xl font-semibold">
        Commandes récentes
      </h2>
      <DataTable
        headers={["Numéro", "Client", "Date", "Total", "Statut", "Action"]}
      >
        {orders.slice(0, 8).map((o) => (
          <tr
            key={o.id}
            className="border-b border-line last:border-0 hover:bg-brand-soft/40"
          >
            <td className="px-4 py-3">
              <Link
                className="font-medium text-brand"
                to={`/magasin/commandes?status=${o.status}`}
              >
                {o.id}
              </Link>
            </td>
            <td className="px-4 py-3">{o.customer}</td>
            <td className="px-4 py-3">{formatDate(o.createdAt)}</td>
            <td className="px-4 py-3 text-right tabular-nums">
              {formatPrice(o.total)}
            </td>
            <td className="px-4 py-3">
              <StatusBadge status={o.status} />
            </td>
            <td className="px-4 py-3">
              <Link
                className="font-medium text-brand"
                to={`/magasin/commandes?status=${o.status}`}
              >
                Voir
              </Link>
            </td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
