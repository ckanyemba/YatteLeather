import { Router } from "express";
import mongoose from "mongoose";
import Order, { ORDER_STATUSES } from "../models/Order.js";
import Product from "../models/Product.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";

const router = Router();
router.use(requireAuth);

const releaseStock = (items) =>
  Promise.all(items.map((it) => Product.updateOne({ _id: it.product }, { $inc: { stock: it.quantity } })));

/** Take stock for every item, or for none. Returns the item that was short, or null on success. */
async function reserveStock(items) {
  const reserved = [];
  for (const it of items) {
    const r = await Product.updateOne(
      { _id: it.product, stock: { $gte: it.quantity } },
      { $inc: { stock: -it.quantity } }
    );
    if (r.modifiedCount !== 1) {
      await releaseStock(reserved);
      return it;
    }
    reserved.push(it);
  }
  return null;
}

/**
 * POST /api/orders  { items: [{ productId, quantity, size, color }], shippingAddress }
 * Prices are taken from the database, never from the client. Stock is decremented atomically.
 */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { items, shippingAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0)
      return res.status(400).json({ message: "Cart is empty" });

    const ids = items.map((i) => i.productId).filter((id) => mongoose.isValidObjectId(id));
    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map((p) => [p._id.toString(), p]));

    const orderItems = [];
    for (const i of items) {
      const p = byId.get(String(i.productId));
      const quantity = Math.max(1, parseInt(i.quantity) || 1);
      if (!p) return res.status(400).json({ message: "A product in your cart no longer exists" });
      if (p.stock < quantity) return res.status(400).json({ message: `Not enough stock for ${p.name}` });
      orderItems.push({
        product: p._id,
        name: p.name,
        image: p.images[0]?.url,
        price: p.price,
        size: i.size,
        color: i.color,
        quantity,
      });
    }

    // Reserve stock; roll back if any item fails (concurrent purchase).
    const short = await reserveStock(orderItems);
    if (short) return res.status(409).json({ message: `${short.name} just sold out` });

    const total = Math.round(orderItems.reduce((s, it) => s + it.price * it.quantity, 0) * 100) / 100;
    try {
      const order = await Order.create({ user: req.user._id, items: orderItems, total, shippingAddress });
      res.status(201).json(order);
    } catch (err) {
      await releaseStock(orderItems);
      throw err;
    }
  })
);

router.get(
  "/mine",
  asyncHandler(async (req, res) => {
    res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
  })
);

router.get(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.json(await Order.find().populate("user", "name email").sort({ createdAt: -1 }).limit(200));
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!order.user.equals(req.user._id) && req.user.role !== "admin")
      return res.status(403).json({ message: "Forbidden" });
    res.json(order);
  })
);

// Cancelling returns the items to stock; reopening a cancelled order takes them again.
router.patch(
  "/:id/status",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.status === status) return res.json(order);

    const reopening = order.status === "cancelled";
    if (reopening) {
      const short = await reserveStock(order.items);
      if (short)
        return res.status(409).json({ message: `Not enough stock of ${short.name} to reopen this order` });
    }

    // Matching the old status means simultaneous updates can't move the stock twice.
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { status },
      { returnDocument: "after", runValidators: true }
    );
    if (!updated) {
      if (reopening) await releaseStock(order.items);
      return res.status(409).json({ message: "This order was just changed. Refresh and try again." });
    }
    if (status === "cancelled") await releaseStock(order.items);
    res.json(updated);
  })
);

export default router;
