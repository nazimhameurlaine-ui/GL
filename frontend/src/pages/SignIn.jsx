import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useStore } from "../store/Store";
import { AuthLayout } from "../components/layouts";
import { Alert, Button, Card, Field, Input } from "../components/ui";

export function SignIn() {
  const { signIn } = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await signIn(email, password);
      const homes = {
        shopper: "/",
        warehouse: "/magasin",
        stock: "/stock",
        admin: "/admin",
        driver: "/livreur",
        vendor: "/vendeur",
      };
      navigate(params.get("next") || homes[user.role], { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <AuthLayout>
      <Card>
        <h1 className="mb-6 font-display text-2xl font-bold">Connexion</h1>
        <form onSubmit={submit} className="space-y-4">
          {error && <Alert type="danger">{error}</Alert>}
          <Field label="Email" htmlFor="email">
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          <Field label="Mot de passe" htmlFor="password">
            <div className="relative">
              <Input
                id="password"
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                aria-label={
                  show ? "Masquer le mot de passe" : "Afficher le mot de passe"
                }
                onClick={() => setShow(!show)}
                className="absolute right-1 top-1 grid size-9 place-items-center"
              >
                {show ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
            </div>
          </Field>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
        <div className="mt-6 border-t border-line pt-4 text-sm text-muted">
          <p className="mb-2 font-medium text-ink">
            Comptes de démonstration
          </p>
          {[
            "client@demo.test",
            "magasin@demo.test",
            "stock@demo.test",
            "admin@demo.test",
          ].map((v) => (
            <p key={v}>{v}</p>
          ))}
          <p className="mt-2">
            Les mots de passe sont ceux définis dans `backend/.env`.
          </p>
          <p className="mt-2">
            Les comptes vendeur et livreur doivent d’abord être approuvés par
            l’administrateur.
          </p>
        </div>
        <p className="mt-4 text-center text-sm">
          Nouveau client ?{" "}
          <Link className="font-medium text-brand" to="/inscription">
            Créer un compte
          </Link>
        </p>
      </Card>
    </AuthLayout>
  );
}
