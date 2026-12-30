import mongoose from "mongoose";

let connecting = null;

/** Connect once and reuse the connection (important on Vercel, where the module stays warm between requests). */
export async function connectDB(uri) {
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    mongoose.set("strictQuery", true);
    connecting = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000 })
      .then(() => console.log(`MongoDB connected: ${mongoose.connection.host}`))
      .catch((err) => {
        connecting = null; // allow a retry on the next request
        throw err;
      });
  }
  await connecting;
}
