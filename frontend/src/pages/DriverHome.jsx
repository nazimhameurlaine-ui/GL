import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { useStore } from "../store/Store";
import { Card, EmptyState, PageHeader, StatusBadge, Switch } from "../components/ui";

export function DriverHome() {
  const { orders } = useStore();
  const [available, setAvailable] = useState(true);
  const assigned = orders.filter(
    (o) => o.driverId === "d1" && ["confirmed", "shipped"].includes(o.status),
  );
  return (
    <>
      <PageHeader title="Mes livraisons" />
      <Card className="flex items-center justify-between">
        <div>
          <p className="font-semibold">
            {available ? "Disponible" : "Indisponible"}
          </p>
          <p className="text-sm text-muted">Visibilité pour les affectations</p>
        </div>
        <Switch
          checked={available}
          onChange={setAvailable}
          label="Disponibilité"
        />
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
                {o.total} DA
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
