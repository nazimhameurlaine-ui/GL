import { useState } from "react";
import { useParams } from "react-router-dom";
import { Package } from "lucide-react";
import { useStore } from "../store/Store";
import { Button, ButtonLink, EmptyState, QuantityStepper } from "../components/ui";
import { StockIndicator } from "../components/ui/Shop";
import { formatPrice } from "../lib/helpers";

export function Product() {
  const { id } = useParams();
  const { products, dispatch } = useStore();
  const product = products.find((p) => p.id === id);
  const [qty, setQty] = useState(1);
  if (!product)
    return (
      <EmptyState
        title="Produit introuvable."
        action={<ButtonLink to="/">Retour à l’accueil</ButtonLink>}
      />
    );
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <img
        src={product.image}
        alt={product.name}
        className="aspect-square w-full rounded-xl object-cover bg-canvas"
      />
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {product.name}
        </h1>
        <p className="text-sm text-muted">{product.vendor}</p>
        <p className="font-display text-lg font-bold tabular-nums">
          {formatPrice(product.price)}
        </p>
        <StockIndicator stock={product.stock} />
        <p className="text-base leading-relaxed">{product.description}</p>
        <div className="flex flex-wrap items-center gap-3">
          <QuantityStepper
            value={qty}
            onChange={setQty}
            stock={product.stock}
          />
          <Button
            disabled={!product.stock}
            onClick={() => {
              dispatch({
                type: "ADD_CART",
                productId: product.id,
                quantity: qty,
              });
              dispatch({ type: "TOAST", message: "Produit ajouté au panier" });
            }}
          >
            <Package className="size-4" />
            Ajouter au panier
          </Button>
        </div>
      </div>
    </div>
  );
}
