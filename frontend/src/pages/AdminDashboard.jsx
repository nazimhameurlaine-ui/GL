import { useStore } from "../store/Store";
import { ButtonLink, Card, PageHeader } from "../components/ui";
import { formatPrice } from "../lib/helpers";
import { STATUS } from "../lib/status";

export function AdminDashboard() {
  const { orders, users } = useStore();
  const sales = orders
    .filter((o) => o.status === "delivered")
    .reduce((n, o) => n + o.total, 0);
  const counts = [
    "pending",
    "confirmed",
    "shipped",
    "delivered",
    "cancelled",
  ].map((s) => orders.filter((o) => o.status === s).length);
  const widths = ["w-1/12", "w-1/6", "w-1/3", "w-1/2", "w-full"];
  return (
    <>
      <PageHeader
        title="Administration"
        actions={
          <>
            <ButtonLink to="/admin/stock" variant="secondary">
              Stock
            </ButtonLink>
            <ButtonLink to="/admin/travail">Suivi du travail</ButtonLink>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [sales, "Ventes"],
          [orders.length, "Commandes"],
          [users.length + 3, "Utilisateurs"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-sm text-muted">{l}</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">
              {typeof v === "number" && l === "Ventes" ? formatPrice(v) : v}
            </p>
          </div>
        ))}
      </div>
      <Card className="mt-6">
        <h2 className="mb-4 font-display text-xl font-semibold">
          Commandes par statut
        </h2>
        <div className="space-y-3">
          {["pending", "confirmed", "shipped", "delivered", "cancelled"].map(
            (s, i) => (
              <div key={s}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{STATUS[s].label}</span>
                  <b>{counts[i]}</b>
                </div>
                <div className="h-2 rounded-full bg-canvas">
                  <div
                    className={`h-2 rounded-full bg-brand ${counts[i] ? widths[Math.min(counts[i] - 1, widths.length - 1)] : "w-0"}`}
                  />
                </div>
              </div>
            ),
          )}
        </div>
      </Card>
    </>
  );
}
