import { useStore } from "../store/Store";
import { ButtonLink, Card, EmptyState, QuantityStepper } from "../components/ui";
import { formatPrice, getDeliveryFee } from "../lib/helpers";

export function Cart() {
  const { cart, products, dispatch } = useStore();
  const lines = cart
    .map((l) => ({ ...l, product: products.find((p) => p.id === l.productId) }))
    .filter((l) => l.product);
  const subtotal = lines.reduce((n, l) => n + l.product.price * l.quantity, 0);
  if (!lines.length)
    return (
      <EmptyState
        title="Votre panier est vide."
        action={<ButtonLink to="/">Continuer</ButtonLink>}
      />
    );
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <Card className="divide-y divide-line p-0">
        {lines.map((l) => (
          <div
            key={l.productId}
            className="flex gap-4 border-b border-line py-4 last:border-0 px-4 first:pt-4"
          >
            <img
              src={l.product.image}
              alt={l.product.name}
              className="size-20 shrink-0 rounded-lg object-cover sm:size-24"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{l.product.name}</p>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                <QuantityStepper
                  value={l.quantity}
                  onChange={(q) =>
                    dispatch({
                      type: "SET_CART_QTY",
                      productId: l.productId,
                      quantity: q,
                    })
                  }
                  stock={l.product.stock}
                />
                <div className="text-right">
                  <p className="font-display text-lg font-bold tabular-nums">
                    {formatPrice(l.product.price * l.quantity)}
                  </p>
                  <button
                    onClick={() =>
                      dispatch({ type: "REMOVE_CART", productId: l.productId })
                    }
                    className="text-sm text-danger underline"
                  >
                    Retirer
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </Card>
      <Card className="lg:sticky lg:top-24">
        <div className="flex justify-between text-sm">
          <span>Sous-total</span>
          <b>{formatPrice(subtotal)}</b>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span>Livraison</span>
          <b>{formatPrice(getDeliveryFee())}</b>
        </div>
        <div className="mt-3 flex justify-between border-t border-line pt-3 font-display text-lg font-bold">
          <span>Total</span>
          <span>{formatPrice(subtotal + getDeliveryFee())}</span>
        </div>
        <ButtonLink to="/validation" className="mt-4 w-full">
          Passer la commande
        </ButtonLink>
        <ButtonLink to="/" variant="secondary" className="mt-2 w-full">
          Continuer
        </ButtonLink>
      </Card>
    </div>
  );
}
