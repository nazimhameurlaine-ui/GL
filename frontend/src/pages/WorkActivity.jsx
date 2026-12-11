import { useStore } from "../store/Store";
import { EmptyState, PageHeader } from "../components/ui";
import { DataTable } from "../components/ui/Table";
import { formatDate } from "../lib/helpers";

export function WorkActivity() {
  const { movements } = useStore();
  return (
    <>
      <PageHeader title="Activité du stock" />
      {movements.length ? (
        <DataTable
          headers={["Date", "Auteur", "Produit", "Motif", "Quantité"]}
        >
          {movements.map((movement) => (
            <tr
              key={movement.id}
              className="border-b border-line last:border-0"
            >
              <td className="px-4 py-3">{formatDate(movement.date)}</td>
              <td className="px-4 py-3">{movement.author}</td>
              <td className="px-4 py-3">{movement.productName}</td>
              <td className="px-4 py-3">{movement.reason}</td>
              <td
                className={`px-4 py-3 text-right tabular-nums ${movement.quantity >= 0 ? "text-success" : "text-danger"}`}
              >
                {movement.quantity > 0 ? "+" : ""}
                {movement.quantity}
              </td>
            </tr>
          ))}
        </DataTable>
      ) : (
        <EmptyState title="Aucun mouvement de stock enregistré." />
      )}
    </>
  );
}
