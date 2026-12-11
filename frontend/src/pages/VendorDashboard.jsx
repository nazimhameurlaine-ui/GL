import { useState } from "react";
import { useStore } from "../store/Store";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "../components/ui";
import { api } from "../lib/api";
import { formatDate, formatPrice } from "../lib/helpers";

const initialProduct = {
  category_id: "",
  name: "",
  description: "",
  image_url: "",
  price: "",
  low_stock_threshold: 5,
};

export function VendorDashboard() {
  const {
    categories,
    vendorOrders,
    vendorProducts,
    dispatch,
    reload,
  } = useStore();
  const [product, setProduct] = useState(initialProduct);
  const [error, setError] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  const markReady = async (fulfillmentId) => {
    setError("");
    try {
      await api.markFulfillmentReady(fulfillmentId);
      await reload();
      dispatch({ type: "TOAST", message: "Commande prête pour le retrait" });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const createProduct = async (event) => {
    event.preventDefault();
    setError("");
    setSavingProduct(true);
    try {
      await api.createVendorProduct({
        ...product,
        low_stock_threshold: Number(product.low_stock_threshold),
        active: true,
      });
      setProduct(initialProduct);
      await reload();
      dispatch({ type: "TOAST", message: "Produit ajouté au catalogue" });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingProduct(false);
    }
  };

  return (
    <>
      <PageHeader title="Espace vendeur" />
      {error && <Alert type="danger">{error}</Alert>}
      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">
          Commandes à préparer
        </h2>
        {vendorOrders.length ? (
          <div className="space-y-3">
            {vendorOrders.map((order) => (
              <Card key={order.fulfillment_id}>
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      Commande {order.order_id}
                    </p>
                    <p className="text-sm text-muted">
                      {order.customer} · {formatDate(order.created_at)}
                    </p>
                    <p className="text-sm text-muted">{order.address}</p>
                  </div>
                  <p className="font-semibold">
                    {formatPrice(Number(order.total))}
                  </p>
                </div>
                <ul className="my-3 space-y-1 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.quantity} × {item.product_name}
                    </li>
                  ))}
                </ul>
                {order.fulfillment_status === "pending" ? (
                  <Button
                    size="sm"
                    onClick={() => markReady(order.fulfillment_id)}
                  >
                    Marquer prête
                  </Button>
                ) : (
                  <p className="text-sm text-success">Prête pour le retrait</p>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="Aucune commande à préparer." />
        )}
      </section>

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">
          Ajouter un produit
        </h2>
        <Card>
          <form
            onSubmit={createProduct}
            className="grid gap-3 sm:grid-cols-2"
          >
            <Field label="Nom du produit">
              <Input
                value={product.name}
                onChange={(event) =>
                  setProduct({ ...product, name: event.target.value })
                }
                required
              />
            </Field>
            <Field label="Catégorie">
              <Select
                value={product.category_id}
                onChange={(event) =>
                  setProduct({ ...product, category_id: event.target.value })
                }
                required
              >
                <option value="">Choisir une catégorie</option>
                {categories.map((category) => (
                  <option key={category.apiId} value={category.apiId}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Prix (DZD)">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={product.price}
                onChange={(event) =>
                  setProduct({ ...product, price: event.target.value })
                }
                required
              />
            </Field>
            <Field label="URL de l’image">
              <Input
                type="url"
                value={product.image_url}
                onChange={(event) =>
                  setProduct({ ...product, image_url: event.target.value })
                }
              />
            </Field>
            <Field label="Seuil de stock faible">
              <Input
                type="number"
                min="0"
                value={product.low_stock_threshold}
                onChange={(event) =>
                  setProduct({
                    ...product,
                    low_stock_threshold: event.target.value,
                  })
                }
                required
              />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea
                value={product.description}
                onChange={(event) =>
                  setProduct({ ...product, description: event.target.value })
                }
              />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={savingProduct}>
                {savingProduct ? "Enregistrement…" : "Ajouter le produit"}
              </Button>
            </div>
          </form>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">
          Mes produits
        </h2>
        {vendorProducts.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {vendorProducts.map((item) => (
              <Card key={item.id}>
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm text-muted">{item.categoryName}</p>
                <p className="mt-2 font-semibold">{formatPrice(item.price)}</p>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="Vous n’avez pas encore ajouté de produit." />
        )}
      </section>
    </>
  );
}
