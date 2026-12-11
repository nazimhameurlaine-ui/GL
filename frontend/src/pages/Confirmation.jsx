import { Navigate } from "react-router-dom";
import { CircleCheck } from "lucide-react";
import { useStore } from "../store/Store";
import { ButtonLink } from "../components/ui";
import { formatPrice } from "../lib/helpers";
import { CheckoutSteps } from "./Checkout";

export function Confirmation() {
  const { lastOrder } = useStore();
  if (!lastOrder) return <Navigate to="/" replace />;
  return (
    <div className="mx-auto max-w-lg space-y-4 text-center">
      <CheckoutSteps step={2} />
      <CircleCheck className="mx-auto size-14 text-success" />
      <h1 className="font-display text-2xl font-bold">Commande confirmée</h1>
      <p className="text-muted">{lastOrder.id}</p>
      <p className="font-display text-lg font-bold">
        {formatPrice(lastOrder.total)}
      </p>
      <div className="flex justify-center gap-3">
        <ButtonLink to={`/commandes/${lastOrder.id}`}>
          Suivre la commande
        </ButtonLink>
        <ButtonLink to="/" variant="secondary">
          Continuer vos achats
        </ButtonLink>
      </div>
    </div>
  );
}
