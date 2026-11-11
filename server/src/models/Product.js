import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    // Cloudinary public_id, or "unsplash/<photo id>" for photos hotlinked from Unsplash.
    publicId: { type: String, required: true },
    alt: { type: String, default: "" },
    // Photographer credit, required by the Unsplash API guidelines. Empty for Cloudinary uploads.
    credit: {
      type: new mongoose.Schema({ name: String, url: String }, { _id: false }),
      default: undefined,
    },
  },
  { _id: false }
);

export const CATEGORIES = ["bags", "jackets", "wallets", "belts", "shoes", "accessories"];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, enum: CATEGORIES, required: true },
    sizes: [{ type: String }],
    colors: [{ type: String }],
    images: [imageSchema],
    stock: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text" });

export default mongoose.model("Product", productSchema);
