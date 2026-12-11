import { useState } from "react";
import { useStore } from "../store/Store";
import { CategoryChips, ProductGrid } from "../components/ui/Shop";
import { categories } from "../data/seed";

export function Home() {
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
