/** @typedef {{id:string,name:string,email:string,password:string,role:string,address?:string}} User */
/** @typedef {{id:string,name:string}} Category */
/** @typedef {{id:string,name:string,vendor:string,categoryId:string,price:number,stock:number,lowStock:number,image:string,description:string}} Product */
/** @typedef {{productId:string,quantity:number}} CartLine */
/** @typedef {{id:string,items:Array,customer:string,address:string,fee:number,total:number,paymentMethod:string,status:string,statusHistory:Array,driverId:string|null,plannedDate:string|null,createdAt:string}} Order */
/** @typedef {{id:string,productId:string,quantity:number,reason:string,date:string,author:string}} StockMovement */
/** @typedef {{id:string,name:string,available:boolean}} Driver */

export const categories = [
  { id: "alimentation", name: "Alimentation" },
  { id: "maison", name: "Maison" },
  { id: "beaute", name: "Beauté" },
  { id: "electronique", name: "Électronique" },
  { id: "mode", name: "Mode" },
];

const names = [
  ["Huile d’olive 1L", "Alimentation"],
  ["Miel pur 500g", "Alimentation"],
  ["Café torréfié", "Alimentation"],
  ["Farine complète", "Alimentation"],
  ["Lampe de table", "Maison"],
  ["Set de couverts", "Maison"],
  ["Plaid coton", "Maison"],
  ["Panier en osier", "Maison"],
  ["Savon naturel", "Beauté"],
  ["Crème hydratante", "Beauté"],
  ["Huile essentielle", "Beauté"],
  ["Peigne artisanal", "Beauté"],
  ["Chargeur rapide", "Électronique"],
  ["Écouteurs sans fil", "Électronique"],
  ["Sac cabas", "Mode"],
  ["Chèche tissé", "Mode"],
];
export const products = names.map((n, i) => {
  const category = categories.find((c) => c.name === n[1]);
  return {
    id: `p${i + 1}`,
    name: n[0],
    vendor: ["Atelier Atlas", "Maison Dzair", "Les Vergers du Sud"][i % 3],
    categoryId: category.id,
    price: [
      1650, 2200, 980, 450, 3200, 2800, 3900, 2100, 600, 1450, 850, 700, 2400,
      5600, 1800, 2600,
    ][i],
    stock: [12, 3, 0, 24, 8, 2, 15, 0, 20, 5, 18, 9, 7, 4, 11, 1][i],
    lowStock: 5,
    image: "/placeholder.svg",
    description: "Produit sélectionné avec soin auprès d’une boutique locale.",
  };
});

export const users = [
  {
    id: "u1",
    name: "Amine Client",
    email: "client@demo.test",
    password: "demo1234",
    role: "shopper",
    address: "18 rue Didouche Mourad, Alger",
  },
  {
    id: "u2",
    name: "Sara Magasin",
    email: "magasin@demo.test",
    password: "demo1234",
    role: "warehouse",
  },
  {
    id: "u3",
    name: "Nabil Stock",
    email: "stock@demo.test",
    password: "demo1234",
    role: "stock",
  },
  {
    id: "u4",
    name: "Lina Admin",
    email: "admin@demo.test",
    password: "demo1234",
    role: "admin",
  },
  {
    id: "u5",
    name: "Yacine Livreur",
    email: "livreur@demo.test",
    password: "demo1234",
    role: "driver",
  },
];

export const drivers = [
  { id: "d1", name: "Yacine Benali", available: true },
  { id: "d2", name: "Meriem Saadi", available: true },
  { id: "d3", name: "Karim Touati", available: false },
];

const statuses = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "delivered",
  "delivered",
  "cancelled",
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];
export const orders = statuses.map((status, i) => ({
  id: `CMD-${String(2026001 + i)}`,
  items: [
    { productId: products[i % products.length].id, quantity: (i % 3) + 1 },
    { productId: products[(i + 4) % products.length].id, quantity: 1 },
  ],
  customer:
    i === 0
      ? "Amine Client"
      : [
          "Samia K.",
          "Riad M.",
          "Nora B.",
          "Walid A.",
          "Ines D.",
          "Adam R.",
          "Leila H.",
          "Sofiane T.",
          "Maya C.",
          "Omar Z.",
          "Dalia F.",
        ][i - 1],
  address:
    i % 2
      ? "27 avenue Souidani Boudjemaa, Alger"
      : "18 rue Didouche Mourad, Alger",
  fee: 400,
  total: i % 2 ? 4600 : 3200,
  paymentMethod: i % 3 === 0 ? "cash" : i % 3 === 1 ? "card" : "transfer",
  status,
  statusHistory: [
    { status: "pending", date: "2026-12-08T09:30:00" },
    ...(status !== "pending"
      ? [{ status: "confirmed", date: "2026-12-08T11:00:00" }]
      : []),
  ],
  driverId: ["shipped", "delivered"].includes(status)
    ? "d1"
    : status === "confirmed"
      ? "d2"
      : null,
  plannedDate: ["confirmed", "shipped", "delivered"].includes(status)
    ? "2026-12-12"
    : null,
  createdAt: new Date(
    Date.UTC(2026, 11, 8 - (i % 7), 10, i * 5),
  ).toISOString(),
}));

export const stockMovements = [
  {
    id: "m1",
    productId: "p2",
    quantity: -2,
    reason: "Commande client",
    date: "2026-12-10T14:20:00",
    author: "Sara Magasin",
  },
  {
    id: "m2",
    productId: "p5",
    quantity: 10,
    reason: "Réception fournisseur",
    date: "2026-12-09T09:10:00",
    author: "Nabil Stock",
  },
  {
    id: "m3",
    productId: "p10",
    quantity: -1,
    reason: "Commande client",
    date: "2026-12-08T16:30:00",
    author: "Sara Magasin",
  },
  {
    id: "m4",
    productId: "p6",
    quantity: -3,
    reason: "Perte ou casse",
    date: "2026-12-07T11:00:00",
    author: "Nabil Stock",
  },
  {
    id: "m5",
    productId: "p13",
    quantity: 8,
    reason: "Réception fournisseur",
    date: "2026-12-06T10:40:00",
    author: "Nabil Stock",
  },
  {
    id: "m6",
    productId: "p1",
    quantity: 12,
    reason: "Réception fournisseur",
    date: "2026-12-05T09:30:00",
    author: "Nabil Stock",
  },
  {
    id: "m7",
    productId: "p3",
    quantity: -2,
    reason: "Commande client",
    date: "2026-12-05T15:10:00",
    author: "Sara Magasin",
  },
  {
    id: "m8",
    productId: "p14",
    quantity: 4,
    reason: "Inventaire",
    date: "2026-12-04T11:20:00",
    author: "Nabil Stock",
  },
  {
    id: "m9",
    productId: "p8",
    quantity: -1,
    reason: "Perte ou casse",
    date: "2026-12-04T13:45:00",
    author: "Nabil Stock",
  },
  {
    id: "m10",
    productId: "p9",
    quantity: 15,
    reason: "Réception fournisseur",
    date: "2026-12-03T08:50:00",
    author: "Nabil Stock",
  },
  {
    id: "m11",
    productId: "p12",
    quantity: -2,
    reason: "Commande client",
    date: "2026-12-02T17:15:00",
    author: "Sara Magasin",
  },
  {
    id: "m12",
    productId: "p15",
    quantity: 6,
    reason: "Réception fournisseur",
    date: "2026-12-01T10:05:00",
    author: "Nabil Stock",
  },
  {
    id: "m13",
    productId: "p7",
    quantity: -1,
    reason: "Inventaire",
    date: "2026-11-30T14:30:00",
    author: "Nabil Stock",
  },
  {
    id: "m14",
    productId: "p11",
    quantity: -3,
    reason: "Commande client",
    date: "2026-11-29T12:10:00",
    author: "Sara Magasin",
  },
  {
    id: "m15",
    productId: "p16",
    quantity: 5,
    reason: "Réception fournisseur",
    date: "2026-11-28T09:40:00",
    author: "Nabil Stock",
  },
];
