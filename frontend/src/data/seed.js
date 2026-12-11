/** @typedef {{id:string,name:string}} Category */
/** @typedef {{id:string,name:string,vendor:string,categoryId:string,price:number,stock:number,lowStock:number,image:string,description:string}} Product */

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

export const products = names.map((entry, index) => {
  const category = categories.find((item) => item.name === entry[1]);
  return {
    id: `p${index + 1}`,
    name: entry[0],
    vendor: ["Atelier Atlas", "Maison Dzair", "Les Vergers du Sud"][
      index % 3
    ],
    categoryId: category.id,
    price: [
      1650, 2200, 980, 450, 3200, 2800, 3900, 2100, 600, 1450, 850, 700, 2400,
      5600, 1800, 2600,
    ][index],
    stock: [12, 3, 0, 24, 8, 2, 15, 0, 20, 5, 18, 9, 7, 4, 11, 1][index],
    lowStock: 5,
    image: "/placeholder.svg",
    description: "Produit sélectionné avec soin auprès d’une boutique locale.",
  };
});
