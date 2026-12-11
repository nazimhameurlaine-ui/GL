import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  Select,
} from "../components/ui";
import { formatPrice } from "../lib/helpers";
import { api } from "../lib/api";

export function Dispatch() {
  const { id } = useParams();
  const { orders, drivers, dispatch, reload } = useStore();
  const navigate = useNavigate();
  const order = orders.find((o) => o.id === id);
  const [driverId, setDriverId] = useState(drivers[0]?.id || "");
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  if (!order)
    return (
      <EmptyState
        title="Commande introuvable."
        action={
          <ButtonLink to="/magasin/commandes">Retour aux commandes</ButtonLink>
        }
      />
    );
  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.assignDelivery(order.id, {
        driver_id: driverId,
        planned_date: date,
      });
      await reload();
      dispatch({ type: "TOAST", message: "Livraison organisée" });
      navigate("/magasin/commandes");
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  return (
    <>
      <PageHeader
        title={`Livraison ${order.id}`}
        back={{ to: "/magasin/commandes", label: "Retour aux commandes" }}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl font-semibold">Résumé</h2>
          <p className="mt-3">{order.customer}</p>
          <p className="text-sm text-muted">{order.address}</p>
          <p className="mt-3 font-display text-lg font-bold">
            {formatPrice(order.total)}
          </p>
        </Card>
        <Card>
          <form onSubmit={save} className="space-y-4">
            {error && <Alert type="danger">{error}</Alert>}
            <Field label="Livreur" htmlFor="driver">
              <Select
                id="driver"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                required
              >
                {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Date prévue" htmlFor="date">
              <Input
                id="date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </Field>
            <Button type="submit" className="w-full" disabled={!drivers.length}>
              Enregistrer
            </Button>
            {!drivers.length && (
              <p className="text-sm text-muted">
                Aucun livreur approuvé n’est actuellement disponible.
              </p>
            )}
          </form>
        </Card>
      </div>
    </>
  );
}
