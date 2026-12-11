import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import { StoreProvider } from "./store/Store";
import {
  DriverLayout,
  PublicLayout,
  RequireRole,
  StaffLayout,
} from "./components/layouts";
import {
  AdminDashboard,
  AdminStock,
  AdminUsers,
  Cart,
  Checkout,
  Confirmation,
  Dispatch,
  DriverHome,
  DriverOrder,
  Home,
  OrderDetail,
  Orders,
  Payment,
  Product,
  Results,
  SignIn,
  SignUp,
  Stock,
  StockHistory,
  StockUpdate,
  WarehouseDashboard,
  WarehouseOrders,
  WorkActivity,
  VendorDashboard,
} from "./pages";
import { useStore } from "./store/Store";

function AppRoutes() {
  const { initialized, startupError } = useStore();
  if (!initialized) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <p>Connexion au serveur…</p>
      </main>
    );
  }
  if (startupError) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="max-w-lg space-y-3 text-center">
          <h1 className="font-display text-xl font-bold">
            Le serveur est indisponible
          </h1>
          <p role="alert" className="text-muted">
            {startupError}
          </p>
          <button
            type="button"
            className="rounded-lg bg-brand px-4 py-2 font-medium text-white"
            onClick={() => window.location.reload()}
          >
            Réessayer
          </button>
        </div>
      </main>
    );
  }
  return (
    <BrowserRouter>
      <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route
              path="/vendeur"
              element={
                <RequireRole roles={["vendor"]}>
                  <VendorDashboard />
                </RequireRole>
              }
            />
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
              path="/magasine"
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
              path="/admin/utilisateurs"
              element={
                <RequireRole roles={["admin"]}>
                  <AdminUsers />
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
  );
}

function App() {
  return (
    <StoreProvider>
      <AppRoutes />
    </StoreProvider>
  );
}

export default App;
