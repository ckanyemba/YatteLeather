// Keep in sync with CATEGORIES in server/src/models/Product.js.
export const CATEGORIES = [
  { slug: "bags", label: "Bags" },
  { slug: "jackets", label: "Jackets" },
  { slug: "wallets", label: "Wallets" },
  { slug: "belts", label: "Belts" },
  { slug: "shoes", label: "Shoes" },
  { slug: "accessories", label: "Accessories" },
] as const;

export const CATEGORY_SLUGS: string[] = CATEGORIES.map((c) => c.slug);
