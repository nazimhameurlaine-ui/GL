/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useReducer } from "react";
import {
  products as seedProducts,
  orders as seedOrders,
  stockMovements as seedMovements,
  users,
  drivers as seedDrivers,
} from "../data/seed";

const StoreContext = createContext(null);
const initial = {
  products: seedProducts,
  orders: seedOrders,
  movements: seedMovements,
  drivers: seedDrivers,
  cart: [],
  user: null,
  toasts: [],
  lastOrder: null,
};

function load() {
  try {
    return { ...initial, ...JSON.parse(localStorage.getItem("ecom2026")) };
  } catch {
    return initial;
  }
}

function reducer(state, action) {
  switch (action.type) {
    case "SET_USER":
      return { ...state, user: action.value };
    case "ADD_CART": {
      const line = state.cart.find((l) => l.productId === action.productId);
      const cart = line
        ? state.cart.map((l) =>
            l.productId === action.productId
              ? {
                  ...l,
                  quantity: Math.min(
                    l.quantity + action.quantity,
                    state.products.find((p) => p.id === action.productId)
                      ?.stock || 1,
                  ),
                }
              : l,
          )
        : [
            ...state.cart,
            { productId: action.productId, quantity: action.quantity },
          ];
      return { ...state, cart };
    }
    case "SET_CART_QTY":
      return {
        ...state,
        cart: state.cart.map((l) =>
          l.productId === action.productId
            ? { ...l, quantity: action.quantity }
            : l,
        ),
      };
    case "REMOVE_CART":
      return {
        ...state,
        cart: state.cart.filter((l) => l.productId !== action.productId),
      };
    case "CLEAR_CART":
      return { ...state, cart: [] };
    case "CREATE_ORDER": {
      const order = {
        ...action.order,
        id: `CMD-${2026900 + state.orders.length}`,
        status: "pending",
        statusHistory: [{ status: "pending", date: new Date().toISOString() }],
        customer: state.user?.name || "Client",
      };
      return {
        ...state,
        orders: [order, ...state.orders],
        cart: [],
        lastOrder: order,
      };
    }
    case "UPDATE_ORDER":
      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === action.id
            ? {
                ...o,
                ...action.values,
                statusHistory: action.status
                  ? [
                      ...o.statusHistory,
                      { status: action.status, date: new Date().toISOString() },
                    ]
                  : o.statusHistory,
              }
            : o,
        ),
      };
    case "UPDATE_STOCK": {
      const quantity = action.quantity;
      return {
        ...state,
        products: state.products.map((p) =>
          p.id === action.productId
            ? { ...p, stock: Math.max(0, p.stock + quantity) }
            : p,
        ),
        movements: [
          {
            id: `m${Date.now()}`,
            productId: action.productId,
            quantity,
            reason: action.reason,
            date: new Date().toISOString(),
            author: state.user?.name || "Gestionnaire",
          },
          ...state.movements,
        ],
      };
    }
    case "TOAST":
      return {
        ...state,
        toasts: [...state.toasts, { id: Date.now(), message: action.message }],
      };
    case "REMOVE_TOAST":
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.id),
      };
    default:
      return state;
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem("ecom2026", JSON.stringify(state));
    } catch {
      /* Persistence is optional. */
    }
  }, [state]);
  return (
    <StoreContext.Provider value={{ ...state, users, dispatch }}>
      {children}
    </StoreContext.Provider>
  );
}
export const useStore = () => useContext(StoreContext);
