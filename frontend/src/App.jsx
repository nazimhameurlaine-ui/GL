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
} from "./pages";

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

export default App;
