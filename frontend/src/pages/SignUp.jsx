import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store/Store";
import { AuthLayout } from "../components/layouts";
import { Alert, Button, Card, Field, Input, RadioCard, Textarea } from "../components/ui";

export function SignUp() {
  const { dispatch } = useStore();
  const navigate = useNavigate();
  const [role, setRole] = useState("shopper");
  const [pending, setPending] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (role === "shopper") {
      dispatch({
        type: "SET_USER",
        value: {
          id: "new",
          name: "Nouvel utilisateur",
          email: "client@demo.test",
          password: "demo1234",
          role: "shopper",
        },
      });
      navigate("/");
    } else setPending(true);
  };
  return (
    <AuthLayout wide>
      <Card>
        <h1 className="mb-6 font-display text-2xl font-bold">
          Créer un compte
        </h1>
        {pending ? (
          <Alert type="success">En attente d’approbation</Alert>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { value: "shopper", title: "Client" },
                { value: "vendor", title: "Vendeur" },
                { value: "driver", title: "Livreur" },
              ].map((r) => (
                <RadioCard
                  key={r.value}
                  name="role"
                  value={r.value}
                  checked={role === r.value}
                  onChange={() => setRole(r.value)}
                  title={r.title}
                />
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nom">
                <Input required />
              </Field>
              <Field label="Email">
                <Input type="email" required />
              </Field>
              <Field label="Téléphone">
                <Input required />
              </Field>
              <Field label="Mot de passe">
                <Input type="password" required />
              </Field>
            </div>
            <Field label={role === "vendor" ? "Adresse de retrait" : "Adresse"}>
              <Textarea required />
            </Field>
            <Button type="submit" className="w-full">
              Créer le compte
            </Button>
          </form>
        )}
        <p className="mt-4 text-center text-sm">
          Déjà inscrit ?{" "}
          <Link className="font-medium text-brand" to="/connexion">
            Se connecter
          </Link>
        </p>
      </Card>
    </AuthLayout>
  );
}
