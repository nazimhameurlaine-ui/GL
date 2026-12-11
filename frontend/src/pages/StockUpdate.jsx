import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store/Store";
import { Alert, Button, Card, Field, Input, PageHeader, Select } from "../components/ui";

export function StockUpdate() {
  const [params] = useSearchParams();
  const { products, dispatch } = useStore();
  const [id, setId] = useState(params.get("product") || products[0]?.id);
  const [quantity, setQuantity] = useState(0);
  const [reason, setReason] = useState("Réception fournisseur");
  const navigate = useNavigate();
  const product = products.find((p) => p.id === id);
  const save = (e) => {
    e.preventDefault();
    if (!product || product.stock + Number(quantity) < 0) return;
    dispatch({
      type: "UPDATE_STOCK",
      productId: id,
      quantity: Number(quantity),
      reason,
    });
    dispatch({ type: "TOAST", message: "Stock mis à jour" });
    navigate("/stock/historique");
  };
  return (
    <>
      <PageHeader
        title="Mettre à jour le stock"
        back={{ to: "/stock", label: "Retour au stock" }}
      />
      <Card className="max-w-xl">
        <form onSubmit={save} className="space-y-4">
          <Field label="Produit" htmlFor="product">
            <Select
              id="product"
              value={id}
              onChange={(e) => setId(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Quantité signée"
            hint="Utilisez un nombre négatif pour retirer du stock."
            htmlFor="quantity"
          >
            <Input
              id="quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
          <Field label="Motif" htmlFor="reason">
            <Select
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              <option>Réception fournisseur</option>
              <option>Commande client</option>
              <option>Perte ou casse</option>
              <option>Inventaire</option>
            </Select>
          </Field>
          <Alert type="info">
            Stock actuel : {product?.stock ?? 0} · Nouveau stock :{" "}
            {Math.max(0, (product?.stock || 0) + Number(quantity || 0))}
          </Alert>
          <Button type="submit" className="w-full">
            Enregistrer
          </Button>
        </form>
      </Card>
    </>
  );
}
