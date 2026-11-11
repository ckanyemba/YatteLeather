// Seeds sample leather products, with photos from Unsplash.
//
//   npm run seed                    add/update products; keeps photos already fetched
//   npm run seed -- --refresh-images  fetch new photos for every product
//
// Needs UNSPLASH_ACCESS_KEY in server/.env (free: https://unsplash.com/oauth/applications).
// The free "demo" tier allows 50 requests/hour; a full run uses about 3 per product.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { findProductImages } from "./config/unsplash.js";
import Product from "./models/Product.js";

const refreshImages = process.argv.includes("--refresh-images");

// `imageQuery` is the Unsplash search used to find the product's photos.
const products = [
  {
    name: "Heritage Leather Tote",
    slug: "heritage-leather-tote",
    description:
      "Roomy everyday tote cut from full-grain cowhide. Hand-stitched handles, an inner zip pocket, and leather that darkens beautifully with age.",
    price: 189,
    category: "bags",
    colors: ["Cognac", "Espresso"],
    stock: 18,
    featured: true,
    imageQuery: "brown leather tote bag",
  },
  {
    name: "Voyager Weekender",
    slug: "voyager-weekender",
    description:
      "A weekend bag in waxed leather with brass hardware, a detachable shoulder strap and a padded base.",
    price: 249,
    category: "bags",
    colors: ["Tan", "Dark Brown"],
    stock: 10,
    featured: true,
    imageQuery: "leather duffel bag",
  },
  {
    name: "Satchel Crossbody",
    slug: "satchel-crossbody",
    description: "Compact crossbody satchel with buckle closures and an adjustable strap.",
    price: 129,
    category: "bags",
    colors: ["Cognac", "Black"],
    stock: 22,
    imageQuery: "leather satchel crossbody",
  },
  {
    name: "Rider Leather Jacket",
    slug: "rider-leather-jacket",
    description:
      "Classic biker jacket in soft lambskin with an asymmetric zip, quilted lining and snap-down lapels.",
    price: 329,
    category: "jackets",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "Brown"],
    stock: 12,
    featured: true,
    imageQuery: "leather biker jacket",
  },
  {
    name: "Aviator Shearling Jacket",
    slug: "aviator-shearling-jacket",
    description: "Sheepskin flight jacket with a shearling collar and lining for real winter warmth.",
    price: 449,
    category: "jackets",
    sizes: ["M", "L", "XL"],
    colors: ["Brown"],
    stock: 6,
    imageQuery: "brown leather aviator jacket",
  },
  {
    name: "Classic Bifold Wallet",
    slug: "classic-bifold-wallet",
    description: "Slim bifold with six card slots and a full-length note pocket, edge-painted by hand.",
    price: 49,
    category: "wallets",
    colors: ["Tan", "Brown", "Black"],
    stock: 60,
    featured: true,
    imageQuery: "leather wallet",
  },
  {
    name: "Minimal Card Holder",
    slug: "minimal-card-holder",
    description: "Four-slot card holder in vegetable-tanned leather. Fits a front pocket without a bulge.",
    price: 29,
    category: "wallets",
    colors: ["Natural", "Cognac"],
    stock: 80,
    imageQuery: "leather card holder",
  },
  {
    name: "Full-Grain Leather Belt",
    slug: "full-grain-leather-belt",
    description: "35 mm belt from a single strip of full-grain leather with a solid brass buckle.",
    price: 59,
    category: "belts",
    sizes: ["32", "34", "36", "38", "40"],
    colors: ["Brown", "Black"],
    stock: 45,
    featured: true,
    imageQuery: "leather belt buckle",
  },
  {
    name: "Chelsea Boots",
    slug: "chelsea-boots",
    description: "Pull-on Chelsea boots with elastic side panels, a leather lining and a Goodyear-welted sole.",
    price: 219,
    category: "shoes",
    sizes: ["40", "41", "42", "43", "44", "45"],
    colors: ["Brown", "Black"],
    stock: 20,
    featured: true,
    imageQuery: "brown leather chelsea boots",
  },
  {
    name: "Derby Brogues",
    slug: "derby-brogues",
    description: "Open-laced brogues in burnished calf leather. Dress them up or down.",
    price: 179,
    category: "shoes",
    sizes: ["40", "41", "42", "43", "44"],
    colors: ["Oxblood", "Tan"],
    stock: 15,
    imageQuery: "leather brogue shoes",
  },
  {
    name: "Leather Key Fob",
    slug: "leather-key-fob",
    description: "A small loop of offcut leather on a brass ring. Nothing goes to waste.",
    price: 15,
    category: "accessories",
    colors: ["Cognac", "Black"],
    stock: 100,
    imageQuery: "leather keychain",
  },
  {
    name: "Journal Cover",
    slug: "journal-cover",
    description: "Refillable A5 notebook cover with a wrap-around tie. Comes with one notebook.",
    price: 39,
    category: "accessories",
    colors: ["Natural", "Brown"],
    stock: 35,
    imageQuery: "leather journal notebook",
  },
];

// Sample products from the old clothing-store template; removed so they don't fail validation.
const LEGACY_SLUGS = [
  "royal-linen-shirt",
  "crown-denim-jacket",
  "empress-wrap-dress",
  "little-prince-hoodie",
  "sovereign-leather-belt",
];

await connectDB(process.env.MONGODB_URI);

const { deletedCount } = await Product.deleteMany({ slug: { $in: LEGACY_SLUGS } });
if (deletedCount) console.log(`Removed ${deletedCount} old template products`);

const existing = new Map(
  (await Product.find({ slug: { $in: products.map((p) => p.slug) } }, "slug images").lean()).map((p) => [
    p.slug,
    p.images,
  ])
);
const usedPhotoIds = new Set(
  [...existing.values()].flat().map((i) => i.publicId.replace(/^unsplash\//, ""))
);

let fetched = 0;
for (const { imageQuery, ...p } of products) {
  const current = existing.get(p.slug) ?? [];
  let images = current;

  if (refreshImages || current.length === 0) {
    try {
      images = await findProductImages(imageQuery, { count: 2, exclude: usedPhotoIds });
      images.forEach((i) => usedPhotoIds.add(i.publicId.replace(/^unsplash\//, "")));
      fetched++;
      console.log(`  ${p.name}: ${images.length} photo(s) — ${images.map((i) => i.credit.name).join(", ")}`);
    } catch (err) {
      console.error(`  ${p.name}: could not fetch photos (${err.message})`);
      if (/UNSPLASH_ACCESS_KEY|401/.test(err.message)) {
        await mongoose.disconnect();
        process.exit(1);
      }
    }
  }

  await Product.updateOne({ slug: p.slug }, { $set: { sizes: [], ...p, images } }, { upsert: true });
}

console.log(`Seeded ${products.length} products (fetched photos for ${fetched})`);
await mongoose.disconnect();
