import { useStore } from "../store/Store";
import { ButtonLink, Card, PageHeader } from "../components/ui";
import { formatPrice } from "../lib/helpers";

export function AdminDashboard() {
  const { staffUsers, salesSummary } = useStore();
  const pending = staffUsers.filter(
    (user) => user.account_status === "pending",
  ).length;
  return (
    <>
      <PageHeader
        title="Administration"
        actions={
          <>
            <ButtonLink to="/admin/stock" variant="secondary">
              Stock
            </ButtonLink>
            <ButtonLink to="/admin/utilisateurs" variant="secondary">
              Utilisateurs
            </ButtonLink>
            <ButtonLink to="/admin/travail">Activité du stock</ButtonLink>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [formatPrice(salesSummary?.grossSales || 0), "Ventes livrées"],
          [salesSummary?.delivered_orders || 0, "Commandes livrées"],
          [pending, "Comptes à approuver"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-sm text-muted">{l}</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">{v}</p>
          </div>
        ))}
      </div>
      <Card className="mt-6">
        <h2 className="mb-2 font-display text-xl font-semibold">
          Utilisateurs enregistrés
        </h2>
        <p className="text-muted">
          {staffUsers.length} compte{staffUsers.length === 1 ? "" : "s"} au total.
        </p>
      </Card>
    </>
  );
}
