import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MapPin } from "lucide-react";
import { useStore } from "../store/Store";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  StatusBadge,
} from "../components/ui";
import { formatPrice } from "../lib/helpers";
import { api } from "../lib/api";
import { toDelivery } from "../lib/adapters";

export function DriverOrder() {
  const { id } = useParams();
  const { orders, dispatch } = useStore();
  const navigate = useNavigate();
  const [cashRecorded, setCashRecorded] = useState(false);
  const [error, setError] = useState("");
  const order = orders.find((o) => o.id === id);
  if (!order)
    return (
      <EmptyState
        title="Livraison introuvable."
        action={<ButtonLink to="/livreur">Retour aux livraisons</ButtonLink>}
      />
    );
  const updateStatus = async (status) => {
    setError("");
    try {
      const delivery = await api.updateDriverDelivery(order.deliveryId, status);
      const updated = toDelivery(delivery);
      dispatch({
        type: "UPDATE_ORDER",
        id: order.id,
        values: updated,
      });
      if (status === "shipped") {
        dispatch({ type: "TOAST", message: "Livraison récupérée" });
      } else {
        dispatch({ type: "TOAST", message: "Livraison terminée" });
        navigate("/livreur");
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  const recordCash = async () => {
    setError("");
    try {
      await api.collectCash(order.deliveryId, order.total.toFixed(2));
      dispatch({
        type: "UPDATE_ORDER",
        id: order.id,
        values: { paymentStatus: "collected" },
      });
      setCashRecorded(true);
      dispatch({ type: "TOAST", message: "Encaissement enregistré" });
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  return (
    <>
      <PageHeader
        title={`Livraison ${order.id}`}
        back={{ to: "/livreur", label: "Retour" }}
      />
      {error && <Alert type="danger">{error}</Alert>}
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
        {order.items.map((l, i) => (
            <div
              key={i}
              className="flex justify-between border-b border-line py-3 text-sm last:border-0"
            >
              <span>
                {l.quantity} × {l.productName}
              </span>
              <span>
                {formatPrice(l.lineTotal)} · <StatusBadge status={order.status} />
              </span>
            </div>
          ))}
      </Card>
      {order.paymentMethod === "cash" && order.status === "shipped" && (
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
            disabled={cashRecorded || order.paymentStatus === "collected"}
            onClick={recordCash}
          >
            {cashRecorded || order.paymentStatus === "collected"
              ? "Encaissement confirmé"
              : "Confirmer l’encaissement"}
          </Button>
        </Card>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={
          order.status === "delivered" ||
          order.status === "cancelled" ||
          (order.status === "shipped" &&
            (order.paymentMethod === "cash"
              ? order.paymentStatus !== "collected" && !cashRecorded
              : order.paymentStatus !== "paid"))
        }
        onClick={() =>
          updateStatus(order.status === "confirmed" ? "shipped" : "delivered")
        }
      >
        {order.status === "confirmed"
          ? "Marquer comme récupérée"
          : "Marquer comme livrée"}
      </Button>
    </>
  );
}
