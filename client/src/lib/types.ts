export type User = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: "customer" | "admin";
};

export type ProductImage = {
  url: string;
  /** Cloudinary public_id, or "unsplash/<photo id>" for hotlinked Unsplash photos. */
  publicId: string;
  alt?: string;
  /** Photographer credit (Unsplash photos only). */
  credit?: { name: string; url: string };
};

export type Product = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  category: string;
  sizes: string[];
  colors: string[];
  images: ProductImage[];
  stock: number;
  featured: boolean;
};

export type ProductList = {
  items: Product[];
  total: number;
  page: number;
  pages: number;
  categories: string[];
};

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  image?: string;
  price: number;
  size?: string;
  color?: string;
  quantity: number;
};

export type ShippingAddress = {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  country: string;
};

export type Order = {
  _id: string;
  items: (Omit<CartItem, "productId" | "slug"> & { product: string })[];
  total: number;
  shippingAddress: ShippingAddress;
  status: "pending" | "paid" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
  user?: { name: string; email: string } | string;
};
