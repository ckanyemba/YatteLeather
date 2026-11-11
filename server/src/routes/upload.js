import { Router } from "express";
import multer from "multer";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { destroyImage, uploadBuffer } from "../config/cloudinary.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) =>
    file.mimetype.startsWith("image/") ? cb(null, true) : cb(new Error("Only image files are allowed")),
});

// POST /api/upload  (multipart, field "images") -> [{ url, publicId }]
router.post(
  "/",
  requireAuth,
  requireAdmin,
  upload.array("images", 8),
  asyncHandler(async (req, res) => {
    if (!req.files?.length) return res.status(400).json({ message: "No files uploaded" });
    const results = await Promise.all(req.files.map((f) => uploadBuffer(f.buffer)));
    res.status(201).json(results.map((r) => ({ url: r.secure_url, publicId: r.public_id })));
  })
);

// DELETE /api/upload  { publicId }
router.delete(
  "/",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!req.body.publicId) return res.status(400).json({ message: "publicId required" });
    await destroyImage(req.body.publicId);
    res.json({ ok: true });
  })
);

export default router;
