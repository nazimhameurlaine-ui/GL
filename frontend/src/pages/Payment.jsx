import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store/Store";
import { Alert, Button, Card, RadioCard } from "../components/ui";
import { getDeliveryFee } from "../lib/helpers";
import { api } from "../lib/api";
import { toOrder } from "../lib/adapters";
import { CheckoutGuard, CheckoutSteps, Summary } from "./Checkout";

function getIdempotencyKey(orderRequest) {
  const fingerprint = JSON.stringify(orderRequest);
  const storageKey = "ecom2026_order_request";
  let previous = null;
  const saved = sessionStorage.getItem(storageKey);
  if (saved) {
    try {
      previous = JSON.parse(saved);
    } catch {
      sessionStorage.removeItem(storageKey);
    }
  }
  if (previous?.fingerprint === fingerprint) return previous.key;
  const key = crypto.randomUUID();
  sessionStorage.setItem(storageKey, JSON.stringify({ fingerprint, key }));
  return key;
}

export function Payment() {
  const { cart, products, dispatch } = useStore();
  const [method, setMethod] = useState("cash");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  if (cart.length === 0) return <CheckoutGuard />;
  const total =
    cart.reduce(
      (n, l) =>
        n +
        (products.find((p) => p.id === l.productId)?.price || 0) * l.quantity,
      0,
    ) + getDeliveryFee();
  const confirm = async () => {
    setError("");
    setSubmitting(true);
    try {
      const orderRequest = {
        items: cart.map((line) => ({
          product_id: line.productId,
          quantity: line.quantity,
        })),
        address: sessionStorage.getItem("checkoutAddress") || "",
        payment_method: method,
      };
      const response = await api.createOrder(
        orderRequest,
        getIdempotencyKey(orderRequest),
      );
      sessionStorage.removeItem("ecom2026_order_request");
      sessionStorage.removeItem("checkoutAddress");
      dispatch({ type: "ADD_ORDER", order: toOrder(response) });
      navigate("/confirmation");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <>
      <CheckoutSteps step={1} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <h1 className="mb-4 font-display text-xl font-semibold">Paiement</h1>
          <div className="space-y-3">
            {error && <Alert type="danger">{error}</Alert>}
            <RadioCard
              name="payment"
              value="card"
              checked={method === "card"}
              onChange={() => setMethod("card")}
              title="Carte bancaire"
              description="Mode démonstration"
            />
            <RadioCard
              name="payment"
              value="cash"
              checked={method === "cash"}
              onChange={() => setMethod("cash")}
              title="Espèces à la livraison"
            />
            <RadioCard
              name="payment"
              value="transfer"
              checked={method === "transfer"}
              onChange={() => setMethod("transfer")}
              title="Virement bancaire"
            />
          </div>
          {method === "card" && (
            <Alert className="mt-4" type="info">
              Paiement carte simulé, en attente d’un webhook de confirmation.
              Aucune donnée de carte ne doit être saisie. Pour tester la
              livraison complète, choisissez le paiement à la livraison.
            </Alert>
          )}
          {method === "transfer" && (
            <Alert className="mt-4" type="info">
              Le virement reste en attente de vérification par
              l’administrateur. Pour tester la livraison complète, choisissez
              le paiement à la livraison.
            </Alert>
          )}
          <Button
            className="mt-6 w-full"
            onClick={confirm}
            disabled={submitting}
          >
            {submitting ? "Enregistrement…" : "Confirmer la commande"}
          </Button>
        </Card>
        <Summary total={total - getDeliveryFee()} />
      </div>
    </>
  );
}
