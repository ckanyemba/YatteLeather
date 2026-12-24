// Starts the API against an in-memory MongoDB and a fake Cloudinary.
// Every variable is set here and dotenv is pointed at a missing file, so server/.env is never used.
import http from "node:http";
import { once } from "node:events";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

export async function startApi() {
  const mongo = await MongoMemoryServer.create();

  const cloudinaryCalls = [];
  const cloudinary = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      cloudinaryCalls.push({ url: req.url, body });
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ result: "ok", secure_url: "https://res.cloudinary.com/x/new.png", public_id: "new" }));
    });
  });
  cloudinary.listen(0, "127.0.0.1");
  await once(cloudinary, "listening");

  Object.assign(process.env, {
    DOTENV_CONFIG_PATH: "test/no-such.env",
    NODE_ENV: "test",
    VERCEL: "1", // export the app without listening on PORT
    CLIENT_URL: "http://localhost:3000",
    MONGODB_URI: mongo.getUri("yatte-test"),
    JWT_SECRET: "test-secret",
    GOOGLE_CLIENT_ID: "test-client-id",
    ADMIN_EMAILS: "",
    CLOUDINARY_CLOUD_NAME: "test",
    CLOUDINARY_API_KEY: "test",
    CLOUDINARY_API_SECRET: "test",
    CLOUDINARY_FOLDER: "test",
    CLOUDINARY_URL: `cloudinary://test:test@test?upload_prefix=http://127.0.0.1:${cloudinary.address().port}`,
  });

  const { default: app } = await import("../src/index.js");
  const { default: User } = await import("../src/models/User.js");
  const { default: Product } = await import("../src/models/Product.js");
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.init(), Product.init()]); // build unique and text indexes first

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}/api`;

  return {
    cloudinaryCalls,
    Product,
    User,
    async login(name, role = "customer") {
      const user = await User.create({ googleId: name, email: `${name}@example.com`, name, role });
      return jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
    },
    async request(method, path, { token, body, form, headers = {} } = {}) {
      const res = await fetch(base + path, {
        method,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(body && { "Content-Type": "application/json" }),
          ...headers,
        },
        body: form ?? (body && JSON.stringify(body)),
      });
      return { status: res.status, headers: res.headers, data: await res.json() };
    },
    async stop() {
      server.closeAllConnections();
      server.close();
      cloudinary.closeAllConnections();
      cloudinary.close();
      await mongoose.disconnect();
      await mongo.stop();
    },
  };
}
