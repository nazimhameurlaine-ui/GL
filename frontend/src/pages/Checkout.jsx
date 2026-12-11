import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useStore } from "../store/Store";
import { Button, ButtonLink, Card, Field, Textarea } from "../components/ui";
import { formatPrice, getDeliveryFee } from "../lib/helpers";

export function CheckoutSteps({ step }) {
  return (
    <div className="mb-6 flex gap-2">
      {["Livraison", "Paiement", "Confirmation"].map((label, i) => (
        <div
          key={label}
          className={`flex-1 border-t-4 pt-2 text-sm font-medium ${i <= step ? "border-brand text-brand" : "border-line text-muted"}`}
        >
          {label}
        </div>
      ))}
    </div>
  );
}

export function CheckoutGuard() {
  const { cart } = useStore();
  return cart.length ? null : <Navigate to="/panier" replace />;
}

export function Summary({ total }) {
  return (
    <Card className="lg:sticky lg:top-24">
      <h2 className="mb-3 text-base font-semibold">Résumé</h2>
      <div className="flex justify-between text-sm">
        <span>Sous-total</span>
        <b>{formatPrice(total)}</b>
      </div>
      <div className="mt-2 flex justify-between text-sm">
        <span>Livraison</span>
        <b>{formatPrice(getDeliveryFee())}</b>
      </div>
      <div className="mt-3 flex justify-between border-t border-line pt-3 font-display text-lg font-bold">
        <span>Total</span>
        <span>{formatPrice(total + getDeliveryFee())}</span>
      </div>
    </Card>
  );
}

export function Checkout() {
  const { cart, user, products } = useStore();
  const [address, setAddress] = useState(user?.address || "");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  if (cart.length === 0) return <CheckoutGuard />;
  const subtotal = cart.reduce(
    (n, l) =>
      n + (products.find((p) => p.id === l.productId)?.price || 0) * l.quantity,
    0,
  );
  const submit = (e) => {
    e.preventDefault();
    if (address.trim().length < 8) {
      setError("Entrez une adresse complète.");
      return;
    }
    sessionStorage.setItem("checkoutAddress", address);
    navigate("/paiement");
  };
  return (
    <>
      <CheckoutSteps step={0} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <h2 className="mb-4 font-display text-xl font-semibold">
            Adresse de livraison
          </h2>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Adresse complète" htmlFor="address" error={error}>
              <Textarea
                id="address"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (error) setError("");
                }}
                aria-describedby={error ? "address-error" : undefined}
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/panier" variant="secondary">
                Retour au panier
              </ButtonLink>
              <Button type="submit">Continuer vers le paiement</Button>
            </div>
          </form>
        </Card>
        <Summary total={subtotal} />
      </div>
    </>
  );
}
