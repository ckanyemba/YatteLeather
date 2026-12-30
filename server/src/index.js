import "dotenv/config"; // must be first so env is loaded before other modules read it
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import uploadRoutes from "./routes/upload.js";
import { errorHandler, notFound } from "./middleware/error.js";

const missing = ["MONGODB_URI", "JWT_SECRET", "GOOGLE_CLIENT_ID"].filter((k) => !process.env[k]);
if (missing.length) {
  // Throw rather than process.exit(), so the error shows up in Vercel's function logs.
  throw new Error(`Missing required env vars: ${missing.join(", ")}. See server/.env.example.`);
}

const app = express();
const origins = (process.env.CLIENT_URL || "http://localhost:3000").split(",").map((s) => s.trim());

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: origins, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.get("/api/health", (req, res) => res.json({ ok: true }));

// Connect to MongoDB on first request. connectDB reuses the connection, so warm
// serverless invocations on Vercel (and every request locally) skip the handshake.
app.use(async (req, res, next) => {
  try {
    await connectDB(process.env.MONGODB_URI);
    next();
  } catch (err) {
    next(err);
  }
});
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/upload", uploadRoutes);

app.use(notFound);
app.use(errorHandler);

// On Vercel the exported app is the request handler; locally we start a server.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  connectDB(process.env.MONGODB_URI)
    .then(() => app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`)))
    .catch((err) => {
      console.error("Failed to connect to MongoDB:", err.message);
      process.exit(1);
    });
}

export default app;
