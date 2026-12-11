const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1"
).replace(/\/$/, "");
const TOKEN_KEY = "ecom2026_access_token";

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function queryString(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }
  const value = query.toString();
  return value ? `?${value}` : "";
}

async function request(path, options = {}) {
  const {
    method = "GET",
    data,
    headers = {},
    authenticated = true,
  } = options;
  const requestHeaders = { Accept: "application/json", ...headers };
  const token = authenticated ? getAccessToken() : null;
  if (token) requestHeaders.Authorization = `Bearer ${token}`;

  let body;
  if (data !== undefined) {
    if (typeof data === "string") {
      body = data;
    } else {
      requestHeaders["Content-Type"] = "application/json";
      body = JSON.stringify(data);
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body,
    });
  } catch (cause) {
    throw new Error(
      `Could not reach the backend at ${API_BASE_URL}. Check that it is running.`,
      { cause },
    );
  }

  if (!response.ok) {
    let payload;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const detail = Array.isArray(payload?.detail)
      ? payload.detail.map((item) => item.msg).join(" ")
      : payload?.detail;
    const error = new Error(
      payload?.error?.message ||
        detail ||
        `Backend request failed (${response.status}).`,
    );
    error.status = response.status;
    error.code = payload?.error?.code;
    if (token && response.status === 401) {
      window.dispatchEvent(new Event("ecom2026:unauthorized"));
    }
    throw error;
  }
  if (response.status === 204) return null;
  return response.json();
}

async function getAll(path, params = {}) {
  const items = [];
  let offset = 0;
  let page;
  do {
    page = await request(
      `${path}${queryString({ ...params, limit: 100, offset })}`,
    );
    items.push(...page.items);
    offset += page.limit;
  } while (offset < page.total);
  return items;
}

export const api = {
  getCategories: () => getAll("/categories"),
  getProducts: (params) => getAll("/products", params),
  register: (data) =>
    request("/auth/register", { method: "POST", data, authenticated: false }),
  login: (email, password) =>
    request("/auth/token", {
      method: "POST",
      data: new URLSearchParams({ username: email, password }).toString(),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      authenticated: false,
    }),
  getMe: () => request("/me"),
  getOrders: () => getAll("/orders"),
  createOrder: (data, idempotencyKey) =>
    request("/orders", {
      method: "POST",
      data,
      headers: { "Idempotency-Key": idempotencyKey },
    }),
  cancelOrder: (orderId) =>
    request(`/orders/${orderId}/cancel`, { method: "POST" }),
  getWarehouseOrders: (params) => getAll("/warehouse/orders", params),
  getAvailableDrivers: () => getAll("/warehouse/drivers"),
  confirmWarehouseOrder: (orderId) =>
    request(`/warehouse/orders/${orderId}/confirm`, { method: "POST" }),
  assignDelivery: (orderId, data) =>
    request(`/orders/${orderId}/delivery`, { method: "PUT", data }),
  getDriverDeliveries: () => getAll("/driver/deliveries"),
  updateDriverDelivery: (deliveryId, status) =>
    request(`/driver/deliveries/${deliveryId}/status`, {
      method: "PATCH",
      data: { status },
    }),
  collectCash: (deliveryId, amount) =>
    request(`/driver/deliveries/${deliveryId}/cash-collection`, {
      method: "POST",
      data: { amount },
    }),
  getStock: (search) => getAll("/stock", { search }),
  getStockMovements: (params) => getAll("/stock/movements", params),
  adjustStock: (data) =>
    request("/stock/movements", { method: "POST", data }),
  getAdminUsers: (params) => getAll("/admin/users", params),
  approveUser: (userId) =>
    request(`/admin/users/${userId}/approve`, { method: "POST" }),
  blockUser: (userId) =>
    request(`/admin/users/${userId}/block`, { method: "POST" }),
  createStaff: (data) =>
    request("/admin/staff", { method: "POST", data }),
  getSalesSummary: () => request("/admin/reports/sales"),
  getVendorOrders: () => getAll("/vendor/orders"),
  markFulfillmentReady: (fulfillmentId) =>
    request(`/vendor/fulfillments/${fulfillmentId}`, {
      method: "PATCH",
      data: { status: "ready" },
    }),
  getVendorProducts: () => getAll("/vendor/products"),
  createVendorProduct: (data) =>
    request("/vendor/products", { method: "POST", data }),
};
