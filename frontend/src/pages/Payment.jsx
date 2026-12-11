import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store/Store";
import { Alert, Button, Card, Field, Input, RadioCard } from "../components/ui";
import { getDeliveryFee } from "../lib/helpers";
import { CheckoutGuard, CheckoutSteps, Summary } from "./Checkout";

export function Payment() {
  const { cart, products, dispatch } = useStore();
  const [method, setMethod] = useState("card");
  const navigate = useNavigate();
  if (cart.length === 0) return <CheckoutGuard />;
  const total =
    cart.reduce(
      (n, l) =>
        n +
        (products.find((p) => p.id === l.productId)?.price || 0) * l.quantity,
      0,
    ) + getDeliveryFee();
  const confirm = () => {
    dispatch({
      type: "CREATE_ORDER",
      order: {
        items: cart,
        address:
          sessionStorage.getItem("checkoutAddress") || "Adresse de livraison",
        fee: getDeliveryFee(),
        total,
        paymentMethod: method,
        driverId: null,
        plannedDate: null,
        createdAt: new Date().toISOString(),
      },
    });
    navigate("/confirmation");
  };
  return (
    <>
      <CheckoutSteps step={1} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <h1 className="mb-4 font-display text-xl font-semibold">Paiement</h1>
          <div className="space-y-3">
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
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Numéro de carte">
                <Input inputMode="numeric" placeholder="4242 4242 4242 4242" />
              </Field>
              <Field label="Expiration">
                <Input placeholder="12/30" />
              </Field>
              <Field label="CVC">
                <Input inputMode="numeric" placeholder="123" />
              </Field>
            </div>
          )}
          {method === "transfer" && (
            <Alert className="mt-4" type="info">
              Effectuez le virement sur les coordonnées affichées à la
              confirmation de cette commande.
            </Alert>
          )}
          <Button className="mt-6 w-full" onClick={confirm}>
            Confirmer la commande
          </Button>
        </Card>
        <Summary total={total - getDeliveryFee()} />
      </div>
    </>
  );
}
