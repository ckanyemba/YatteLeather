import { Router } from "express";
import Product, { CATEGORIES } from "../models/Product.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { destroyImage } from "../config/cloudinary.js";

const router = Router();

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const toList = (v) =>
  Array.isArray(v) ? v : typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];

function pickProductFields(body) {
  const fields = {};
  for (const k of ["name", "description", "price", "category", "stock", "featured", "images"]) {
    if (body[k] !== undefined) fields[k] = body[k];
  }
  if (body.sizes !== undefined) fields.sizes = toList(body.sizes);
  if (body.colors !== undefined) fields.colors = toList(body.colors);
  return fields;
}

// GET /api/products?category=bags&q=tote&featured=true&page=1&limit=12&sort=price|-price|newest
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { category, q, featured, sort = "newest" } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit) || 12));

    const filter = {};
    if (category && CATEGORIES.includes(category)) filter.category = category;
    if (featured === "true") filter.featured = true;
    if (q) filter.$text = { $search: q };

    const sortBy = { price: { price: 1 }, "-price": { price: -1 }, newest: { createdAt: -1 } }[sort] || {
      createdAt: -1,
    };

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit),
      Product.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) || 1, categories: CATEGORIES });
  })
);

router.get(
  "/:slug",
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ slug: req.params.slug });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  })
);

router.post(
  "/",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const fields = pickProductFields(req.body);
    if (!fields.name) return res.status(400).json({ message: "Name is required" });
    const product = await Product.create({ ...fields, slug: req.body.slug || slugify(fields.name) });
    res.status(201).json(product);
  })
);

router.put(
  "/:id",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const fields = pickProductFields(req.body);
    let removedIds = [];
    if (fields.images) {
      const keep = new Set(fields.images.map((i) => i.publicId));
      removedIds = product.images.map((i) => i.publicId).filter((id) => !keep.has(id));
    }
    Object.assign(product, fields);
    if (req.body.slug) product.slug = slugify(req.body.slug);
    await product.save();
    // Only after a successful save, so a rejected edit never deletes images still in use.
    await Promise.allSettled(removedIds.map((id) => destroyImage(id)));
    res.json(product);
  })
);

router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    await Promise.allSettled(product.images.map((i) => destroyImage(i.publicId)));
    res.json({ ok: true });
  })
);

export default router;
