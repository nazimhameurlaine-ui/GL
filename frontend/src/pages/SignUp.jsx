import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store/Store";
import { api } from "../lib/api";
import { AuthLayout } from "../components/layouts";
import { Alert, Button, Card, Field, Input, RadioCard, Textarea } from "../components/ui";

export function SignUp() {
  const { signIn } = useStore();
  const navigate = useNavigate();
  const [role, setRole] = useState("shopper");
  const [pending, setPending] = useState(false);
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    address: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.register({ ...values, role });
      if (role === "shopper") {
        await signIn(values.email, values.password);
        navigate("/", { replace: true });
      } else {
        setPending(true);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <AuthLayout wide>
      <Card>
        <h1 className="mb-6 font-display text-2xl font-bold">
          Créer un compte
        </h1>
        {pending ? (
          <Alert type="success">
            Votre compte est créé et en attente d’approbation. Vous pourrez
            vous connecter une fois approuvé.
          </Alert>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && <Alert type="danger">{error}</Alert>}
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
                <Input
                  value={values.name}
                  onChange={update("name")}
                  autoComplete="name"
                  required
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={values.email}
                  onChange={update("email")}
                  autoComplete="email"
                  required
                />
              </Field>
              <Field label="Téléphone">
                <Input
                  value={values.phone}
                  onChange={update("phone")}
                  autoComplete="tel"
                  required
                />
              </Field>
              <Field label="Mot de passe">
                <Input
                  type="password"
                  value={values.password}
                  onChange={update("password")}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </Field>
            </div>
            <Field label={role === "vendor" ? "Adresse de retrait" : "Adresse"}>
              <Textarea
                value={values.address}
                onChange={update("address")}
                minLength={8}
                required
              />
            </Field>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Création…" : "Créer le compte"}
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
