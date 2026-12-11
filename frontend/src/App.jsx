import { useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Check,
  CircleCheck,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  Package,
  Truck,
} from "lucide-react";
import { StoreProvider, useStore } from "./store/Store";
import {
  AuthLayout,
  DriverLayout,
  PublicLayout,
  RequireRole,
  StaffLayout,
} from "./components/layouts";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  QuantityStepper,
  RadioCard,
  SegmentedControl,
  Select,
  StatusBadge,
  Switch,
  Textarea,
} from "./components/ui";
import { DataTable } from "./components/ui/Table";
import {
  CategoryChips,
  ProductGrid,
  StockIndicator,
} from "./components/ui/Shop";
import { categories } from "./data/seed";
import { formatDate, formatPrice, getDeliveryFee } from "./lib/helpers";
import { STATUS } from "./lib/status";

function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/resultats" element={<Results />} />
            <Route path="/produit/:id" element={<Product />} />
            <Route path="/panier" element={<Cart />} />
            <Route
              path="/validation"
              element={
                <RequireRole roles={["shopper"]}>
                  <Checkout />
                </RequireRole>
              }
            />
            <Route
              path="/paiement"
              element={
                <RequireRole roles={["shopper"]}>
                  <Payment />
                </RequireRole>
              }
            />
            <Route
              path="/confirmation"
              element={
                <RequireRole roles={["shopper"]}>
                  <Confirmation />
                </RequireRole>
              }
            />
            <Route
              path="/commandes"
              element={
                <RequireRole roles={["shopper"]}>
                  <Orders />
                </RequireRole>
              }
            />
            <Route
              path="/commandes/:id"
              element={
                <RequireRole roles={["shopper"]}>
                  <OrderDetail />
                </RequireRole>
              }
            />
          </Route>
          <Route path="/connexion" element={<SignIn />} />
          <Route path="/inscription" element={<SignUp />} />
          <Route
            element={
              <RequireRole roles={["warehouse", "stock", "admin"]}>
                <StaffLayout />
              </RequireRole>
            }
          >
            <Route
              path="/magasin"
              element={
                <RequireRole roles={["warehouse"]}>
                  <WarehouseDashboard />
                </RequireRole>
              }
            />
            <Route
              path="/magasin/commandes"
              element={
                <RequireRole roles={["warehouse"]}>
                  <WarehouseOrders />
                </RequireRole>
              }
            />
            <Route
              path="/magasin/livraisons/:id"
              element={
                <RequireRole roles={["warehouse"]}>
                  <Dispatch />
                </RequireRole>
              }
            />
            <Route
              path="/stock"
              element={
                <RequireRole roles={["stock"]}>
                  <Stock />
                </RequireRole>
              }
            />
            <Route
              path="/stock/mise-a-jour"
              element={
                <RequireRole roles={["stock"]}>
                  <StockUpdate />
                </RequireRole>
              }
            />
            <Route
              path="/stock/historique"
              element={
                <RequireRole roles={["stock"]}>
                  <StockHistory />
                </RequireRole>
              }
            />
            <Route
              path="/admin"
              element={
                <RequireRole roles={["admin"]}>
                  <AdminDashboard />
                </RequireRole>
              }
            />
            <Route
              path="/admin/stock"
              element={
                <RequireRole roles={["admin"]}>
                  <AdminStock />
                </RequireRole>
              }
            />
            <Route
              path="/admin/travail"
              element={
                <RequireRole roles={["admin"]}>
                  <WorkActivity />
                </RequireRole>
              }
            />
          </Route>
          <Route
            element={
              <RequireRole roles={["driver"]}>
                <DriverLayout />
              </RequireRole>
            }
          >
            <Route path="/livreur" element={<DriverHome />} />
            <Route path="/livreur/:id" element={<DriverOrder />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}

function Home() {
  const { products } = useStore();
  const [category, setCategory] = useState("");
  const shown = category
    ? products.filter((p) => p.categoryId === category)
    : products.filter((_, i) => i < 8);
  return (
    <div className="space-y-8">
      <CategoryChips
        categories={categories}
        active={category}
        onChange={setCategory}
      />
      <section className="space-y-4">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {category ? "Produits" : "Produits en vedette"}
        </h1>
        <ProductGrid products={shown} />
      </section>
    </div>
  );
}
function Results() {
  const [params, setParams] = useSearchParams();
  const { products } = useStore();
  const [open, setOpen] = useState(false);
  const q = (params.get("q") || "").toLowerCase();
  const cat = params.get("cat") || "";
  const max = params.get("max") || "";
  const filtered = products.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!cat || p.categoryId === cat) &&
      (!max || p.price <= Number(max)),
  );
  const set = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  };
  const filters = (
    <>
      <Field label="Catégorie" htmlFor="cat">
        <Select
          id="cat"
          value={cat}
          onChange={(e) => set("cat", e.target.value)}
        >
          <option value="">Toutes</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Prix maximum" htmlFor="price">
        <Input
          id="price"
          type="number"
          min="0"
          value={max}
          onChange={(e) => set("max", e.target.value)}
          placeholder="Tous les prix"
        />
      </Field>
    </>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <div>
        <Button
          className="w-full lg:hidden"
          variant="secondary"
          onClick={() => setOpen(!open)}
        >
          Filtres
        </Button>
        {open && <Card className="mt-3 space-y-4 lg:hidden">{filters}</Card>}
        <aside className="hidden space-y-4 lg:block">
          <h2 className="font-display text-xl font-semibold">Filtres</h2>
          {filters}
        </aside>
      </div>
      <section>
        <p className="mb-4 text-sm text-muted">
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
        </p>
        {filtered.length ? (
          <ProductGrid products={filtered} />
        ) : (
          <EmptyState
            title="Aucun produit ne correspond à ces filtres."
            action={
              <Button variant="secondary" onClick={() => setParams({})}>
                Effacer les filtres
              </Button>
            }
          />
        )}
      </section>
    </div>
  );
}
function Product() {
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
function Cart() {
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

function CheckoutSteps({ step }) {
  return (
    <div className="mb-6 flex gap-2">
      {["Livraison", "Paiement", "Confirmation"].map((label, i) => (
        <div
          key={label}
          className={`flex-1 border-t-4 pt-2 text-sm font-medium ${i <= step ? "border-brand text-brand" : "border-line text-muted"}`}
        >
          {label}
        </div>
      ))}
    </div>
  );
}
function CheckoutGuard() {
  const { cart } = useStore();
  return cart.length ? null : <Navigate to="/panier" replace />;
}
function Checkout() {
  const { cart, user, products } = useStore();
  const [address, setAddress] = useState(user?.address || "");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  if (cart.length === 0) return <CheckoutGuard />;
  const subtotal = cart.reduce(
    (n, l) =>
      n + (products.find((p) => p.id === l.productId)?.price || 0) * l.quantity,
    0,
  );
  const submit = (e) => {
    e.preventDefault();
    if (address.trim().length < 8) {
      setError("Entrez une adresse complète.");
      return;
    }
    sessionStorage.setItem("checkoutAddress", address);
    navigate("/paiement");
  };
  return (
    <>
      <CheckoutSteps step={0} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <h2 className="mb-4 font-display text-xl font-semibold">
            Adresse de livraison
          </h2>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Adresse complète" htmlFor="address" error={error}>
              <Textarea
                id="address"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (error) setError("");
                }}
                aria-describedby={error ? "address-error" : undefined}
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/panier" variant="secondary">
                Retour au panier
              </ButtonLink>
              <Button type="submit">Continuer vers le paiement</Button>
            </div>
          </form>
        </Card>
        <Summary total={subtotal} />
      </div>
    </>
  );
}
function Summary({ total }) {
  return (
    <Card className="lg:sticky lg:top-24">
      <h2 className="mb-3 text-base font-semibold">Résumé</h2>
      <div className="flex justify-between text-sm">
        <span>Sous-total</span>
        <b>{formatPrice(total)}</b>
      </div>
      <div className="mt-2 flex justify-between text-sm">
        <span>Livraison</span>
        <b>{formatPrice(getDeliveryFee())}</b>
      </div>
      <div className="mt-3 flex justify-between border-t border-line pt-3 font-display text-lg font-bold">
        <span>Total</span>
        <span>{formatPrice(total + getDeliveryFee())}</span>
      </div>
    </Card>
  );
}
function Payment() {
  const { cart, products, dispatch } = useStore();
  const [method, setMethod] = useState("card");
  const navigate = useNavigate();
  if (cart.length === 0) return <CheckoutGuard />;
  const total =
    cart.reduce(
      (n, l) =>
        n +
        (products.find((p) => p.id === l.productId)?.price || 0) * l.quantity,
      0,
    ) + getDeliveryFee();
  const confirm = () => {
    dispatch({
      type: "CREATE_ORDER",
      order: {
        items: cart,
        address:
          sessionStorage.getItem("checkoutAddress") || "Adresse de livraison",
        fee: getDeliveryFee(),
        total,
        paymentMethod: method,
        driverId: null,
        plannedDate: null,
        createdAt: new Date().toISOString(),
      },
    });
    navigate("/confirmation");
  };
  return (
    <>
      <CheckoutSteps step={1} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <h1 className="mb-4 font-display text-xl font-semibold">Paiement</h1>
          <div className="space-y-3">
            <RadioCard
              name="payment"
              value="card"
              checked={method === "card"}
              onChange={() => setMethod("card")}
              title="Carte bancaire"
              description="Mode démonstration"
            />
            <RadioCard
              name="payment"
              value="cash"
              checked={method === "cash"}
              onChange={() => setMethod("cash")}
              title="Espèces à la livraison"
            />
            <RadioCard
              name="payment"
              value="transfer"
              checked={method === "transfer"}
              onChange={() => setMethod("transfer")}
              title="Virement bancaire"
            />
          </div>
          {method === "card" && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Numéro de carte">
                <Input inputMode="numeric" placeholder="4242 4242 4242 4242" />
              </Field>
              <Field label="Expiration">
                <Input placeholder="12/30" />
              </Field>
              <Field label="CVC">
                <Input inputMode="numeric" placeholder="123" />
              </Field>
            </div>
          )}
          {method === "transfer" && (
            <Alert className="mt-4" type="info">
              Effectuez le virement sur les coordonnées affichées à la
              confirmation de cette commande.
            </Alert>
          )}
          <Button className="mt-6 w-full" onClick={confirm}>
            Confirmer la commande
          </Button>
        </Card>
        <Summary total={total - getDeliveryFee()} />
      </div>
    </>
  );
}
function Confirmation() {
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

function Orders() {
  const { orders, user } = useStore();
  const [tab, setTab] = useState("current");
  const mine = orders.filter(
    (o) => o.customer === user?.name || o.customer === "Amine Client",
  );
  const shown = mine.filter((o) =>
    tab === "current"
      ? ["pending", "confirmed", "shipped"].includes(o.status)
      : ["delivered", "cancelled"].includes(o.status),
  );
  return (
    <>
      <PageHeader title="Mes commandes" />
      <SegmentedControl
        options={[
          { value: "current", label: "En cours" },
          { value: "past", label: "Passées" },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="mt-4 space-y-3">
        {shown.length ? (
          shown.map((o) => (
            <Card
              key={o.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <Link
                  to={`/commandes/${o.id}`}
                  className="font-semibold text-brand"
                >
                  {o.id}
                </Link>
                <p className="text-sm text-muted">
                  {formatDate(o.createdAt)} · {formatPrice(o.total)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <StatusBadge status={o.status} />
                <Link
                  to={`/commandes/${o.id}`}
                  className="text-sm font-medium text-brand underline"
                >
                  Voir
                </Link>
              </div>
            </Card>
          ))
        ) : (
          <EmptyState title="Aucune commande dans cette section." />
        )}
      </div>
    </>
  );
}
function OrderRoute({ status, history = [] }) {
  if (status === "cancelled")
    return <Alert type="danger">Cette commande a été annulée.</Alert>;
  const order = ["pending", "confirmed", "shipped", "delivered"];
  const index = order.indexOf(status);
  return (
    <ol className="flex flex-col sm:flex-row">
      {order.map((s, i) => {
        const reached = i <= index;
        const current = i === index;
        const data = STATUS[s];
        const Icon =
          s === "pending"
            ? Clock
            : s === "confirmed"
              ? data.icon
              : s === "shipped"
                ? Truck
                : CircleCheck;
        const reachedData = history.find((h) => h.status === s);
        return (
          <li
            key={s}
            aria-current={current ? "step" : undefined}
            className="relative flex flex-1 items-start gap-3 pb-6 last:pb-0 sm:flex-col sm:items-center sm:pb-0 sm:text-center"
          >
            <span
              className={`relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2 ${reached ? (current ? "border-signal bg-signal text-ink" : "border-brand bg-brand text-white") : "border-line-strong bg-surface text-muted"}`}
            >
              {reached && !current ? (
                <Check className="size-5" />
              ) : (
                <Icon className="size-5" />
              )}
            </span>
            {i < 3 && (
              <span
                className={`absolute left-5 top-10 h-[calc(100%-2.5rem)] w-0.5 -translate-x-1/2 sm:left-1/2 sm:top-5 sm:h-0.5 sm:w-full sm:translate-x-0 sm:-translate-y-1/2 ${i < index ? "bg-brand" : "bg-line"}`}
              />
            )}
            <div>
              <p className="font-medium">{data.label}</p>
              {reachedData && (
                <p className="text-sm text-muted">
                  {formatDate(reachedData.date)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
function OrderDetail() {
  const { id } = useParams();
  const { orders, products } = useStore();
  const order = orders.find((o) => o.id === id);
  if (!order)
    return (
      <EmptyState
        title="Commande introuvable."
        action={<ButtonLink to="/commandes">Retour aux commandes</ButtonLink>}
      />
    );
  return (
    <>
      <PageHeader
        title={`Commande ${order.id}`}
        back={{ to: "/commandes", label: "Retour aux commandes" }}
      />
      <Card>
        <OrderRoute status={order.status} history={order.statusHistory} />
      </Card>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">Articles</h2>
          <div className="space-y-3">
            {order.items.map((l, i) => {
              const p = products.find((x) => x.id === l.productId);
              return (
                <div key={i} className="flex justify-between text-sm">
                  <span>
                    {l.quantity} × {p?.name}
                  </span>
                  <b>{formatPrice((p?.price || 0) * l.quantity)}</b>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">Adresse</h2>
          <p>{order.address}</p>
          <p className="mt-3 text-sm text-muted">
            Livraison : {formatPrice(order.fee)} · Total :{" "}
            {formatPrice(order.total)}
          </p>
        </Card>
      </div>
    </>
  );
}

function SignIn() {
  const { users, dispatch } = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const u = users.find((x) => x.email === email && x.password === password);
    if (!u) {
      setError("Email ou mot de passe incorrect.");
      return;
    }
    dispatch({ type: "SET_USER", value: u });
    const homes = {
      shopper: "/",
      warehouse: "/magasin",
      stock: "/stock",
      admin: "/admin",
      driver: "/livreur",
    };
    navigate(params.get("next") || homes[u.role], { replace: true });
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
          <Button type="submit" className="w-full">
            Se connecter
          </Button>
        </form>
        <div className="mt-6 border-t border-line pt-4 text-sm text-muted">
          <p className="mb-2 font-medium text-ink">Comptes de démonstration</p>
          {[
            "client@demo.test",
            "magasin@demo.test",
            "stock@demo.test",
            "admin@demo.test",
            "livreur@demo.test",
          ].map((v) => (
            <p key={v}>{v} — demo1234</p>
          ))}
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
function SignUp() {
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

function WarehouseDashboard() {
  const { orders } = useStore();
  const pending = orders.filter((o) => o.status === "pending").length;
  const confirmed = orders.filter((o) => o.status === "confirmed").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  return (
    <>
      <PageHeader title="Tableau de bord" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [pending, "À traiter", "pending"],
          [confirmed, "À expédier", "confirmed"],
          [delivered, "Livrées", "delivered"],
        ].map(([value, label, status]) => (
          <Link
            key={status}
            to={`/magasin/commandes?status=${status}`}
            className="rounded-xl border border-line bg-surface p-4 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">
              {value}
            </p>
          </Link>
        ))}
      </div>
      <h2 className="mb-3 mt-8 font-display text-xl font-semibold">
        Commandes récentes
      </h2>
      <DataTable
        headers={["Numéro", "Client", "Date", "Total", "Statut", "Action"]}
      >
        {orders.slice(0, 8).map((o) => (
          <tr
            key={o.id}
            className="border-b border-line last:border-0 hover:bg-brand-soft/40"
          >
            <td className="px-4 py-3">
              <Link
                className="font-medium text-brand"
                to={`/magasin/commandes?status=${o.status}`}
              >
                {o.id}
              </Link>
            </td>
            <td className="px-4 py-3">{o.customer}</td>
            <td className="px-4 py-3">{formatDate(o.createdAt)}</td>
            <td className="px-4 py-3 text-right tabular-nums">
              {formatPrice(o.total)}
            </td>
            <td className="px-4 py-3">
              <StatusBadge status={o.status} />
            </td>
            <td className="px-4 py-3">
              <Link
                className="font-medium text-brand"
                to={`/magasin/commandes?status=${o.status}`}
              >
                Voir
              </Link>
            </td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
function WarehouseOrders() {
  const { orders, dispatch } = useStore();
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(params.get("date") || "");
  const status = params.get("status") || "";
  const filtered = orders.filter(
    (o) =>
      (!status || o.status === status) &&
      (!date || o.createdAt.startsWith(date)),
  );
  const setStatus = (v) => {
    const next = new URLSearchParams(params);
    v ? next.set("status", v) : next.delete("status");
    setParams(next);
  };
  const confirm = (o) =>
    dispatch({
      type: "UPDATE_ORDER",
      id: o.id,
      status: "confirmed",
      values: { status: "confirmed" },
    });
  return (
    <>
      <PageHeader title="Commandes" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <Field label="Statut" htmlFor="status">
          <Select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Tous</option>
            <option value="pending">En attente</option>
            <option value="confirmed">Confirmée</option>
            <option value="shipped">Expédiée</option>
            <option value="delivered">Livrée</option>
            <option value="cancelled">Annulée</option>
          </Select>
        </Field>
        <Field label="Date" htmlFor="date">
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </div>
      {filtered.length ? (
        <DataTable
          headers={["Numéro", "Client", "Date", "Total", "Statut", "Action"]}
        >
          {filtered.map((o) => (
            <tr
              key={o.id}
              className="border-b border-line last:border-0 hover:bg-brand-soft/40"
            >
              <td className="px-4 py-3 font-medium">{o.id}</td>
              <td className="px-4 py-3">{o.customer}</td>
              <td className="px-4 py-3">{formatDate(o.createdAt)}</td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatPrice(o.total)}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={o.status} />
              </td>
              <td className="px-4 py-3">
                {o.status === "pending" ? (
                  <Button size="sm" onClick={() => confirm(o)}>
                    Confirmer
                  </Button>
                ) : o.status === "confirmed" ? (
                  <ButtonLink size="sm" to={`/magasin/livraisons/${o.id}`}>
                    Organiser la livraison
                  </ButtonLink>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
            </tr>
          ))}
        </DataTable>
      ) : (
        <EmptyState title="Aucune commande ne correspond aux filtres." />
      )}
    </>
  );
}
function Dispatch() {
  const { id } = useParams();
  const { orders, drivers, dispatch } = useStore();
  const navigate = useNavigate();
  const order = orders.find((o) => o.id === id);
  const [driverId, setDriverId] = useState(
    drivers.find((d) => d.available)?.id || "",
  );
  const [date, setDate] = useState("");
  if (!order)
    return (
      <EmptyState
        title="Commande introuvable."
        action={
          <ButtonLink to="/magasin/commandes">Retour aux commandes</ButtonLink>
        }
      />
    );
  const save = (e) => {
    e.preventDefault();
    if (!date || date < new Date().toISOString().slice(0, 10)) return;
    dispatch({
      type: "UPDATE_ORDER",
      id: order.id,
      values: { driverId, plannedDate: date },
    });
    dispatch({ type: "TOAST", message: "Livraison organisée" });
    navigate("/magasin/commandes");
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
            <Field label="Livreur" htmlFor="driver">
              <Select
                id="driver"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
              >
                {drivers
                  .filter((d) => d.available)
                  .map((d) => (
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
            <Button type="submit" className="w-full">
              Enregistrer
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}

function Stock() {
  const { products } = useStore();
  const [search, setSearch] = useState("");
  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );
  const low = products.filter((p) => p.stock > 0 && p.stock <= p.lowStock);
  return (
    <>
      <PageHeader
        title="Stock"
        actions={
          <ButtonLink to="/stock/historique" variant="secondary">
            Voir l’historique
          </ButtonLink>
        }
      />
      {low.length && (
        <Alert type="danger">
          Stock faible pour {low.length} produit{low.length > 1 ? "s" : ""}.
        </Alert>
      )}
      <div className="mb-4 mt-4">
        <Field label="Rechercher un produit" htmlFor="stock-search">
          <Input
            id="stock-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom du produit"
          />
        </Field>
      </div>
      <DataTable
        headers={["Produit", "Catégorie", "Niveau", "Statut", "Action"]}
      >
        {filtered.map((p) => {
          const cat = categories.find((c) => c.id === p.categoryId);
          return (
            <tr
              key={p.id}
              className="border-b border-line last:border-0 hover:bg-brand-soft/40"
            >
              <td className="px-4 py-3 font-medium">{p.name}</td>
              <td className="px-4 py-3">{cat?.name}</td>
              <td className="px-4 py-3 tabular-nums">{p.stock}</td>
              <td className="px-4 py-3">
                <StockIndicator stock={p.stock} />
              </td>
              <td className="px-4 py-3">
                <ButtonLink size="sm" to={`/stock/mise-a-jour?product=${p.id}`}>
                  Mettre à jour
                </ButtonLink>
              </td>
            </tr>
          );
        })}
      </DataTable>
    </>
  );
}
function StockUpdate() {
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
function StockHistory() {
  const { movements, products } = useStore();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filtered = movements.filter(
    (m) =>
      (!from || m.date.slice(0, 10) >= from) &&
      (!to || m.date.slice(0, 10) <= to),
  );
  return (
    <>
      <PageHeader
        title="Historique"
        back={{ to: "/stock", label: "Retour au stock" }}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <Field label="Du" htmlFor="from">
          <Input
            id="from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Au" htmlFor="to">
          <Input
            id="to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
      </div>
      {filtered.length ? (
        <DataTable headers={["Date", "Produit", "Quantité", "Motif", "Auteur"]}>
          {filtered.map((m) => {
            const p = products.find((x) => x.id === m.productId);
            return (
              <tr key={m.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">{formatDate(m.date)}</td>
                <td className="px-4 py-3">{p?.name}</td>
                <td
                  className={`px-4 py-3 text-right tabular-nums ${m.quantity >= 0 ? "text-success" : "text-danger"}`}
                >
                  {m.quantity >= 0 ? "+" : ""}
                  {m.quantity}
                </td>
                <td className="px-4 py-3">{m.reason}</td>
                <td className="px-4 py-3">{m.author}</td>
              </tr>
            );
          })}
        </DataTable>
      ) : (
        <EmptyState title="Aucun mouvement pour cette période." />
      )}
    </>
  );
}

function AdminDashboard() {
  const { orders, users } = useStore();
  const sales = orders
    .filter((o) => o.status === "delivered")
    .reduce((n, o) => n + o.total, 0);
  const counts = [
    "pending",
    "confirmed",
    "shipped",
    "delivered",
    "cancelled",
  ].map((s) => orders.filter((o) => o.status === s).length);
  const widths = ["w-1/12", "w-1/6", "w-1/3", "w-1/2", "w-full"];
  return (
    <>
      <PageHeader
        title="Administration"
        actions={
          <>
            <ButtonLink to="/admin/stock" variant="secondary">
              Stock
            </ButtonLink>
            <ButtonLink to="/admin/travail">Suivi du travail</ButtonLink>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [sales, "Ventes"],
          [orders.length, "Commandes"],
          [users.length + 3, "Utilisateurs"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-sm text-muted">{l}</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">
              {typeof v === "number" && l === "Ventes" ? formatPrice(v) : v}
            </p>
          </div>
        ))}
      </div>
      <Card className="mt-6">
        <h2 className="mb-4 font-display text-xl font-semibold">
          Commandes par statut
        </h2>
        <div className="space-y-3">
          {["pending", "confirmed", "shipped", "delivered", "cancelled"].map(
            (s, i) => (
              <div key={s}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{STATUS[s].label}</span>
                  <b>{counts[i]}</b>
                </div>
                <div className="h-2 rounded-full bg-canvas">
                  <div
                    className={`h-2 rounded-full bg-brand ${counts[i] ? widths[Math.min(counts[i] - 1, widths.length - 1)] : "w-0"}`}
                  />
                </div>
              </div>
            ),
          )}
        </div>
      </Card>
    </>
  );
}
function AdminStock() {
  const { products } = useStore();
  const [search, setSearch] = useState("");
  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeader title="Consultation du stock" />
      <div className="mb-4">
        <Field label="Rechercher" htmlFor="admin-search">
          <Input
            id="admin-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>
      </div>
      <DataTable headers={["Produit", "Catégorie", "Niveau", "Statut"]}>
        {filtered.map((p) => (
          <tr key={p.id} className="border-b border-line last:border-0">
            <td className="px-4 py-3">{p.name}</td>
            <td className="px-4 py-3">
              {categories.find((c) => c.id === p.categoryId)?.name}
            </td>
            <td className="px-4 py-3 text-right tabular-nums">{p.stock}</td>
            <td className="px-4 py-3">
              <StockIndicator stock={p.stock} />
            </td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
function WorkActivity() {
  const [role, setRole] = useState("Tous");
  const activity = [
    {
      person: "Sara Magasin",
      role: "Magasin",
      task: "Confirmation de commande",
      status: "confirmed",
      time: "10:42",
    },
    {
      person: "Nabil Stock",
      role: "Stock",
      task: "Réception fournisseur",
      status: "delivered",
      time: "09:18",
    },
    {
      person: "Yacine Livreur",
      role: "Livraison",
      task: "Commande récupérée",
      status: "shipped",
      time: "Hier 16:30",
    },
  ];
  const filtered =
    role === "Tous" ? activity : activity.filter((a) => a.role === role);
  return (
    <>
      <PageHeader title="Suivi du travail" />
      <SegmentedControl
        options={[
          { value: "Tous", label: "Tous" },
          { value: "Magasin", label: "Magasin" },
          { value: "Stock", label: "Stock" },
          { value: "Livraison", label: "Livraison" },
        ]}
        value={role}
        onChange={setRole}
      />
      <div className="mt-4">
        <DataTable headers={["Personne", "Rôle", "Tâche", "Statut", "Heure"]}>
          {filtered.map((a, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              <td className="px-4 py-3">{a.person}</td>
              <td className="px-4 py-3">{a.role}</td>
              <td className="px-4 py-3">{a.task}</td>
              <td className="px-4 py-3">
                <StatusBadge status={a.status} />
              </td>
              <td className="px-4 py-3">{a.time}</td>
            </tr>
          ))}
        </DataTable>
      </div>
    </>
  );
}

function DriverHome() {
  const { orders } = useStore();
  const [available, setAvailable] = useState(true);
  const assigned = orders.filter(
    (o) => o.driverId === "d1" && ["confirmed", "shipped"].includes(o.status),
  );
  return (
    <>
      <PageHeader title="Mes livraisons" />
      <Card className="flex items-center justify-between">
        <div>
          <p className="font-semibold">
            {available ? "Disponible" : "Indisponible"}
          </p>
          <p className="text-sm text-muted">Visibilité pour les affectations</p>
        </div>
        <Switch
          checked={available}
          onChange={setAvailable}
          label="Disponibilité"
        />
      </Card>
      {assigned.length ? (
        <div className="space-y-3">
          {assigned.map((o) => (
            <Link
              key={o.id}
              to={`/livreur/${o.id}`}
              className="block rounded-xl border border-line bg-surface p-4 hover:border-brand focus-visible:outline-2 focus-visible:outline-brand"
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold">{o.id}</p>
                <StatusBadge status={o.status} />
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm">
                <MapPin className="size-5 text-brand" />
                {o.address}
              </p>
              <p className="mt-2 font-display text-lg font-bold">
                {o.total} DA
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucune livraison assignée." />
      )}
    </>
  );
}
function DriverOrder() {
  const { id } = useParams();
  const { orders, products, dispatch } = useStore();
  const navigate = useNavigate();
  const [collected, setCollected] = useState(false);
  const [cashRecorded, setCashRecorded] = useState(false);
  const order = orders.find((o) => o.id === id);
  if (!order)
    return (
      <EmptyState
        title="Livraison introuvable."
        action={<ButtonLink to="/livreur">Retour aux livraisons</ButtonLink>}
      />
    );
  const collect = () => {
    dispatch({
      type: "UPDATE_ORDER",
      id: order.id,
      status: "shipped",
      values: { status: "shipped" },
    });
    dispatch({ type: "TOAST", message: "Livraison récupérée" });
    setCollected(true);
  };
  const deliver = () => {
    if (order.paymentMethod === "cash" && !cashRecorded) return;
    dispatch({
      type: "UPDATE_ORDER",
      id: order.id,
      status: "delivered",
      values: { status: "delivered" },
    });
    dispatch({ type: "TOAST", message: "Livraison terminée" });
    navigate("/livreur");
  };
  return (
    <>
      <PageHeader
        title={`Livraison ${order.id}`}
        back={{ to: "/livreur", label: "Retour" }}
      />
      <Card>
        <div className="flex gap-3">
          <MapPin className="mt-1 size-5 shrink-0 text-brand" />
          <div>
            <p className="text-sm text-muted">Livraison</p>
            <p>{order.address}</p>
            <a
              href="https://maps.google.com"
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm font-medium text-brand"
            >
              Ouvrir la carte
            </a>
          </div>
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 font-display text-xl font-semibold">Articles</h2>
        {order.items.map((l, i) => {
          const p = products.find((x) => x.id === l.productId);
          return (
            <div
              key={i}
              className="flex justify-between border-b border-line py-3 text-sm last:border-0"
            >
              <span>
                {l.quantity} × {p?.name}
              </span>
              <StatusBadge status={order.status} />
            </div>
          );
        })}
      </Card>
      {order.paymentMethod === "cash" && (
        <Card className="bg-signal-soft">
          <p className="text-sm text-muted">Montant à encaisser</p>
          <p className="font-display text-3xl font-bold tabular-nums">
            {formatPrice(order.total)}
          </p>
          <Field label="Montant encaissé" htmlFor="cash">
            <Input id="cash" type="number" value={order.total} readOnly />
          </Field>
          <Button
            className="mt-3 w-full"
            size="lg"
            onClick={() => {
              setCashRecorded(true);
              dispatch({ type: "TOAST", message: "Encaissement enregistré" });
            }}
          >
            Confirmer l’encaissement
          </Button>
        </Card>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={
          order.status === "shipped" ? false : order.status === "delivered"
        }
        onClick={
          order.status === "confirmed" ||
          (!collected && order.status === "confirmed")
            ? collect
            : deliver
        }
      >
        {order.status === "confirmed" ||
        (!collected && order.status === "confirmed")
          ? "Marquer comme récupérée"
          : "Marquer comme livrée"}
      </Button>
    </>
  );
}

export default App;
