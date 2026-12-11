import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MapPin } from "lucide-react";
import { useStore } from "../store/Store";
import { Button, ButtonLink, Card, EmptyState, Field, Input, PageHeader, StatusBadge } from "../components/ui";
import { formatPrice } from "../lib/helpers";

export function DriverOrder() {
  const { id } = useParams();
  const { orders, products, dispatch } = useStore();
  const navigate = useNavigate();
  const [collected, setCollected] = useState(false);
  const [cashRecorded, setCashRecorded] = useState(false);
  const order = orders.find((o) => o.id === id);
  if (!order)
    return (
      <EmptyState
        title="Livraison introuvable."
        action={<ButtonLink to="/livreur">Retour aux livraisons</ButtonLink>}
      />
    );
  const collect = () => {
    dispatch({
      type: "UPDATE_ORDER",
      id: order.id,
      status: "shipped",
      values: { status: "shipped" },
    });
    dispatch({ type: "TOAST", message: "Livraison récupérée" });
    setCollected(true);
  };
  const deliver = () => {
    if (order.paymentMethod === "cash" && !cashRecorded) return;
    dispatch({
      type: "UPDATE_ORDER",
      id: order.id,
      status: "delivered",
      values: { status: "delivered" },
    });
    dispatch({ type: "TOAST", message: "Livraison terminée" });
    navigate("/livreur");
  };
  return (
    <>
      <PageHeader
        title={`Livraison ${order.id}`}
        back={{ to: "/livreur", label: "Retour" }}
      />
      <Card>
        <div className="flex gap-3">
          <MapPin className="mt-1 size-5 shrink-0 text-brand" />
          <div>
            <p className="text-sm text-muted">Livraison</p>
            <p>{order.address}</p>
            <a
              href="https://maps.google.com"
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm font-medium text-brand"
            >
              Ouvrir la carte
            </a>
          </div>
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 font-display text-xl font-semibold">Articles</h2>
        {order.items.map((l, i) => {
          const p = products.find((x) => x.id === l.productId);
          return (
            <div
              key={i}
              className="flex justify-between border-b border-line py-3 text-sm last:border-0"
            >
              <span>
                {l.quantity} × {p?.name}
              </span>
              <StatusBadge status={order.status} />
            </div>
          );
        })}
      </Card>
      {order.paymentMethod === "cash" && (
        <Card className="bg-signal-soft">
          <p className="text-sm text-muted">Montant à encaisser</p>
          <p className="font-display text-3xl font-bold tabular-nums">
            {formatPrice(order.total)}
          </p>
          <Field label="Montant encaissé" htmlFor="cash">
            <Input id="cash" type="number" value={order.total} readOnly />
          </Field>
          <Button
            className="mt-3 w-full"
            size="lg"
            onClick={() => {
              setCashRecorded(true);
              dispatch({ type: "TOAST", message: "Encaissement enregistré" });
            }}
          >
            Confirmer l’encaissement
          </Button>
        </Card>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={
          order.status === "shipped" ? false : order.status === "delivered"
        }
        onClick={
          order.status === "confirmed" ||
          (!collected && order.status === "confirmed")
            ? collect
            : deliver
        }
      >
        {order.status === "confirmed" ||
        (!collected && order.status === "confirmed")
          ? "Marquer comme récupérée"
          : "Marquer comme livrée"}
      </Button>
    </>
  );
}
