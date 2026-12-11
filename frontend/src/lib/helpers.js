export function formatPrice(value) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
  }).format(value);
}

export function getDeliveryFee() {
  return 400;
}

export function formatDate(value) {
  return new Intl.DateTimeFormat("fr-DZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
