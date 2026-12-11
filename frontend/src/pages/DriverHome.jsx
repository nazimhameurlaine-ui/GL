import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { useStore } from "../store/Store";
import { Card, EmptyState, PageHeader, StatusBadge } from "../components/ui";
import { formatPrice } from "../lib/helpers";

export function DriverHome() {
  const { orders } = useStore();
  const assigned = orders.filter((order) =>
    ["confirmed", "shipped"].includes(order.status),
  );
  return (
    <>
      <PageHeader title="Mes livraisons" />
      <Card className="flex items-center justify-between">
        <div>
          <p className="font-semibold">Affectations de livraison</p>
          <p className="text-sm text-muted">
            La disponibilité est gérée automatiquement selon vos livraisons.
          </p>
        </div>
      </Card>
      {assigned.length ? (
        <div className="space-y-3">
          {assigned.map((o) => (
            <Link
              key={o.id}
              to={`/livreur/${o.id}`}
              className="block rounded-xl border border-line bg-surface p-4 hover:border-brand focus-visible:outline-2 focus-visible:outline-brand"
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold">{o.id}</p>
                <StatusBadge status={o.status} />
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm">
                <MapPin className="size-5 text-brand" />
                {o.address}
              </p>
              <p className="mt-2 font-display text-lg font-bold">
                {formatPrice(o.total)}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucune livraison assignée." />
      )}
    </>
  );
}
