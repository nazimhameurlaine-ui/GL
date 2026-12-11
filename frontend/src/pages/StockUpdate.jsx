import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store/Store";
import {
  Alert,
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  Select,
} from "../components/ui";
import { api } from "../lib/api";

export function StockUpdate() {
  const [params] = useSearchParams();
  const { stockLevels, dispatch, reload } = useStore();
  const [id, setId] = useState(params.get("product") || stockLevels[0]?.productId);
  const [quantity, setQuantity] = useState(0);
  const [reason, setReason] = useState("Réception fournisseur");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const product = stockLevels.find((p) => p.productId === id);
  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.adjustStock({
        product_id: id,
        quantity_delta: Number(quantity),
        reason,
      });
      await reload();
      dispatch({ type: "TOAST", message: "Stock mis à jour" });
      navigate("/stock/historique");
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  return (
    <>
      <PageHeader
        title="Mettre à jour le stock"
        back={{ to: "/stock", label: "Retour au stock" }}
      />
      <Card className="max-w-xl">
        <form onSubmit={save} className="space-y-4">
        {error && <Alert type="danger">{error}</Alert>}
          <Field label="Produit" htmlFor="product">
            <Select
              id="product"
              value={id}
              onChange={(e) => setId(e.target.value)}
            >
              {stockLevels.map((p) => (
                <option key={p.productId} value={p.productId}>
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
              required
              min={product ? -product.stock + product.reserved : undefined}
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
          <Button
            type="submit"
            className="w-full"
            disabled={!stockLevels.length || Number(quantity) === 0}
          >
            Enregistrer
          </Button>
        </form>
      </Card>
    </>
  );
}
