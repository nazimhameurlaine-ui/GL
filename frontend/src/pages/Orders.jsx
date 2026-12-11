import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store/Store";
import { Card, EmptyState, PageHeader, SegmentedControl, StatusBadge } from "../components/ui";
import { formatDate, formatPrice } from "../lib/helpers";

export function Orders() {
  const { orders, user } = useStore();
  const [tab, setTab] = useState("current");
  const mine = orders.filter(
    (o) => o.customer === user?.name || o.customer === "Amine Client",
  );
  const shown = mine.filter((o) =>
    tab === "current"
      ? ["pending", "confirmed", "shipped"].includes(o.status)
      : ["delivered", "cancelled"].includes(o.status),
  );
  return (
    <>
      <PageHeader title="Mes commandes" />
      <SegmentedControl
        options={[
          { value: "current", label: "En cours" },
          { value: "past", label: "Passées" },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="mt-4 space-y-3">
        {shown.length ? (
          shown.map((o) => (
            <Card
              key={o.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <Link
                  to={`/commandes/${o.id}`}
                  className="font-semibold text-brand"
                >
                  {o.id}
                </Link>
                <p className="text-sm text-muted">
                  {formatDate(o.createdAt)} · {formatPrice(o.total)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <StatusBadge status={o.status} />
                <Link
                  to={`/commandes/${o.id}`}
                  className="text-sm font-medium text-brand underline"
                >
                  Voir
                </Link>
              </div>
            </Card>
          ))
        ) : (
          <EmptyState title="Aucune commande dans cette section." />
        )}
      </div>
    </>
  );
}
