import { useState } from "react";
import { useParams } from "react-router-dom";
import { Check, CircleCheck, Clock, Truck } from "lucide-react";
import { useStore } from "../store/Store";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
} from "../components/ui";
import { formatDate, formatPrice } from "../lib/helpers";
import { STATUS } from "../lib/status";
import { api } from "../lib/api";
import { toOrder } from "../lib/adapters";

function OrderRoute({ status, history = [] }) {
  if (status === "cancelled")
    return <Alert type="danger">Cette commande a été annulée.</Alert>;
  const order = ["pending", "confirmed", "shipped", "delivered"];
  const index = order.indexOf(status);
  return (
    <ol className="flex flex-col sm:flex-row">
      {order.map((s, i) => {
        const reached = i <= index;
        const current = i === index;
        const data = STATUS[s];
        const Icon =
          s === "pending"
            ? Clock
            : s === "confirmed"
              ? data.icon
              : s === "shipped"
                ? Truck
                : CircleCheck;
        const reachedData = history.find((h) => h.status === s);
        return (
          <li
            key={s}
            aria-current={current ? "step" : undefined}
            className="relative flex flex-1 items-start gap-3 pb-6 last:pb-0 sm:flex-col sm:items-center sm:pb-0 sm:text-center"
          >
            <span
              className={`relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2 ${reached ? (current ? "border-signal bg-signal text-ink" : "border-brand bg-brand text-white") : "border-line-strong bg-surface text-muted"}`}
            >
              {reached && !current ? (
                <Check className="size-5" />
              ) : (
                <Icon className="size-5" />
              )}
            </span>
            {i < 3 && (
              <span
                className={`absolute left-5 top-10 h-[calc(100%-2.5rem)] w-0.5 -translate-x-1/2 sm:left-1/2 sm:top-5 sm:h-0.5 sm:w-full sm:translate-x-0 sm:-translate-y-1/2 ${i < index ? "bg-brand" : "bg-line"}`}
              />
            )}
            <div>
              <p className="font-medium">{data.label}</p>
              {reachedData && (
                <p className="text-sm text-muted">
                  {formatDate(reachedData.date)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const { orders, dispatch, reload } = useStore();
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const order = orders.find((o) => o.id === id);
  if (!order)
    return (
      <EmptyState
        title="Commande introuvable."
        action={<ButtonLink to="/commandes">Retour aux commandes</ButtonLink>}
      />
    );
  const cancel = async () => {
    setError("");
    setCancelling(true);
    try {
      const updated = toOrder(await api.cancelOrder(order.id));
      dispatch({ type: "UPDATE_ORDER", id: order.id, values: updated });
      await reload();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setCancelling(false);
    }
  };
  return (
    <>
      <PageHeader
        title={`Commande ${order.id}`}
        back={{ to: "/commandes", label: "Retour aux commandes" }}
        actions={
          order.status === "pending" && (
            <Button
              variant="secondary"
              onClick={cancel}
              disabled={cancelling}
            >
              {cancelling ? "Annulation…" : "Annuler la commande"}
            </Button>
          )
        }
      />
      {error && <Alert type="danger">{error}</Alert>}
      <Card>
        <OrderRoute status={order.status} history={order.statusHistory} />
      </Card>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">Articles</h2>
          <div className="space-y-3">
            {order.items.map((l, i) => {
              return (
                <div key={i} className="flex justify-between text-sm">
                  <span>
                    {l.quantity} × {l.productName}
                  </span>
                  <b>{formatPrice(l.lineTotal)}</b>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">Adresse</h2>
          <p>{order.address}</p>
          <p className="mt-3 text-sm text-muted">
            Livraison : {formatPrice(order.fee)} · Total :{" "}
            {formatPrice(order.total)}
          </p>
        </Card>
      </div>
    </>
  );
}
