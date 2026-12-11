/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";
import { api, clearAccessToken, getAccessToken, setAccessToken } from "../lib/api";
import {
  toCategory,
  toDelivery,
  toMovement,
  toOrder,
  toProduct,
  toStockLevel,
  toUser,
} from "../lib/adapters";

const StoreContext = createContext(null);
const CART_KEY = "ecom2026_cart";

function loadCart() {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

const initial = {
  products: [],
  categories: [],
  orders: [],
  movements: [],
  stockLevels: [],
  drivers: [],
  staffUsers: [],
  salesSummary: null,
  vendorOrders: [],
  vendorProducts: [],
  cart: loadCart(),
  user: null,
  toasts: [],
  lastOrder: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_USER":
      return {
        ...state,
        user: action.value,
        lastOrder:
          state.user?.id === action.value?.id ? state.lastOrder : null,
      };
    case "CLEAR_USER":
      return {
        ...state,
        user: null,
        orders: [],
        movements: [],
        stockLevels: [],
        drivers: [],
        staffUsers: [],
        salesSummary: null,
        vendorOrders: [],
        vendorProducts: [],
        lastOrder: null,
      };
    case "SET_DATA":
      return { ...state, ...action.value };
    case "ADD_CART": {
      const product = state.products.find((p) => p.id === action.productId);
      if (!product || product.stock < 1) return state;
      const line = state.cart.find((item) => item.productId === action.productId);
      const cart = line
        ? state.cart.map((item) =>
            item.productId === action.productId
              ? {
                  ...item,
                  quantity: Math.min(
                    item.quantity + action.quantity,
                    product.stock,
                  ),
                }
              : item,
          )
        : [
            ...state.cart,
            {
              productId: action.productId,
              quantity: Math.min(action.quantity, product.stock),
            },
          ];
      return { ...state, cart };
    }
    case "SET_CART_QTY":
      return {
        ...state,
        cart: state.cart.map((item) => {
          if (item.productId !== action.productId) return item;
          const stock =
            state.products.find((product) => product.id === action.productId)
              ?.stock ?? 0;
          return { ...item, quantity: Math.min(action.quantity, stock) };
        }),
      };
    case "REMOVE_CART":
      return {
        ...state,
        cart: state.cart.filter((item) => item.productId !== action.productId),
      };
    case "CLEAR_CART":
      return { ...state, cart: [] };
    case "ADD_ORDER":
      return {
        ...state,
        orders: [action.order, ...state.orders],
        cart: [],
        lastOrder: action.order,
      };
    case "UPDATE_ORDER":
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === action.id ? { ...order, ...action.values } : order,
        ),
      };
    case "TOAST":
      return {
        ...state,
        toasts: [
          ...state.toasts,
          { id: `${Date.now()}-${Math.random()}`, message: action.message },
        ],
      };
    case "REMOVE_TOAST":
      return {
        ...state,
        toasts: state.toasts.filter((toast) => toast.id !== action.id),
      };
    default:
      return state;
  }
}

async function loadRoleData(user) {
  if (user.role === "shopper") {
    const orders = await api.getOrders();
    return { orders: orders.map(toOrder) };
  }
  if (user.role === "warehouse") {
    const [orders, drivers] = await Promise.all([
      api.getWarehouseOrders(),
      api.getAvailableDrivers(),
    ]);
    return {
      orders: orders.map(toOrder),
      drivers,
    };
  }
  if (user.role === "driver") {
    const deliveries = await api.getDriverDeliveries();
    return { orders: deliveries.map(toDelivery) };
  }
  if (user.role === "vendor") {
    const [vendorOrders, vendorProducts] = await Promise.all([
      api.getVendorOrders(),
      api.getVendorProducts(),
    ]);
    return {
      vendorOrders,
      vendorProducts: vendorProducts.map(toProduct),
    };
  }
  if (user.role === "stock" || user.role === "admin") {
    const [stock, movements] = await Promise.all([
      api.getStock(),
      api.getStockMovements(),
    ]);
    const data = {
      stockLevels: stock.map(toStockLevel),
      movements: movements.map(toMovement),
    };
    if (user.role === "admin") {
      const [staffUsers, salesSummary] = await Promise.all([
        api.getAdminUsers(),
        api.getSalesSummary(),
      ]);
      data.staffUsers = staffUsers;
      data.salesSummary = {
        ...salesSummary,
        grossSales: Number(salesSummary.gross_sales),
      };
    }
    return data;
  }
  return {};
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const [initialized, setInitialized] = useState(false);
  const [startupError, setStartupError] = useState("");

  const signOut = useCallback(() => {
    clearAccessToken();
    sessionStorage.removeItem("checkoutAddress");
    sessionStorage.removeItem("ecom2026_order_request");
    dispatch({ type: "CLEAR_USER" });
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const reload = useCallback(async () => {
    if (!state.user) return;
    const data = await loadRoleData(state.user);
    dispatch({ type: "SET_DATA", value: data });
  }, [state.user]);

  const signIn = useCallback(async (email, password) => {
    const result = await api.login(email, password);
    setAccessToken(result.access_token);
    const user = toUser(result.user);
    try {
      const data = await loadRoleData(user);
      dispatch({ type: "SET_USER", value: user });
      dispatch({ type: "SET_DATA", value: data });
      return user;
    } catch (error) {
      clearAccessToken();
      throw error;
    }
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      signOut();
      dispatch({
        type: "TOAST",
        message: "Votre session a expiré. Veuillez vous reconnecter.",
      });
    };
    window.addEventListener("ecom2026:unauthorized", onUnauthorized);
    return () =>
      window.removeEventListener("ecom2026:unauthorized", onUnauthorized);
  }, [signOut]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const [categories, products] = await Promise.all([
          api.getCategories(),
          api.getProducts(),
        ]);
        if (!active) return;
        dispatch({
          type: "SET_DATA",
          value: {
            categories: categories.map(toCategory),
            products: products.map(toProduct),
          },
        });

        if (getAccessToken()) {
          try {
            const user = toUser(await api.getMe());
            const data = await loadRoleData(user);
            if (!active) return;
            dispatch({ type: "SET_USER", value: user });
            dispatch({ type: "SET_DATA", value: data });
          } catch (error) {
            if ([401, 403].includes(error.status)) {
              clearAccessToken();
            } else {
              throw error;
            }
          }
        }
      } catch (error) {
        if (active) setStartupError(error.message);
      } finally {
        if (active) setInitialized(true);
      }
    }
    initialize();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {
      // Cart persistence is optional.
    }
  }, [state.cart]);

  return (
    <StoreContext.Provider
      value={{
        ...state,
        initialized,
        startupError,
        signIn,
        signOut,
        reload,
        dispatch,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
