import assert from "node:assert/strict";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import { startApi } from "./setup.js";

let api, request, admin, customer, other;
const address = { fullName: "Test", phone: "1", line1: "1 Road", city: "Cape Town", postalCode: "8001", country: "ZA" };

before(async () => {
  api = await startApi();
  request = api.request;
  admin = await api.login("admin", "admin");
  customer = await api.login("customer");
  other = await api.login("other");
});
after(() => api?.stop());

let tote;
beforeEach(async () => {
  await api.Product.deleteMany({});
  api.cloudinaryCalls.length = 0;
  tote = await api.Product.create({
    name: "Tote Bag",
    slug: "tote-bag",
    price: 1249.5,
    category: "bags",
    stock: 5,
    featured: true,
    images: [{ url: "https://res.cloudinary.com/x/a.png", publicId: "photo-a" }],
  });
});

const stock = async (product = tote) => (await api.Product.findById(product._id)).stock;
const line = (quantity, extra = {}) => ({ productId: tote.id, quantity, ...extra });
const order = (items, shippingAddress = address, token = customer) =>
  request("POST", "/orders", { token, body: { items, shippingAddress } });
const setStatus = (id, status, token = admin) =>
  request("PATCH", `/orders/${id}/status`, { token, body: { status } });

describe("general", () => {
  test("health and unknown routes", async () => {
    assert.equal((await request("GET", "/health")).status, 200);
    assert.equal((await request("GET", "/nope")).status, 404);
  });

  test("CORS allows only the client's origin", async () => {
    const allowed = await request("GET", "/health", { headers: { Origin: "http://localhost:3000" } });
    const refused = await request("GET", "/health", { headers: { Origin: "http://evil.test" } });
    assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal(refused.headers.get("access-control-allow-origin"), null);
  });
});

describe("auth", () => {
  test("rejects missing and invalid sessions", async () => {
    assert.equal((await request("GET", "/auth/me")).status, 401);
    assert.equal((await request("GET", "/auth/me", { token: "bad" })).status, 401);
  });

  test("accepts a session from the header or the cookie", async () => {
    assert.equal((await request("GET", "/auth/me", { token: customer })).data.user.name, "customer");
    assert.equal((await request("GET", "/auth/me", { headers: { Cookie: `yl_token=${customer}` } })).status, 200);
  });

  test("a stale token in one place doesn't block a valid one in the other", async () => {
    const staleCookie = await request("GET", "/auth/me", { token: customer, headers: { Cookie: "yl_token=stale" } });
    const staleHeader = await request("GET", "/auth/me", { token: "stale", headers: { Cookie: `yl_token=${customer}` } });
    assert.equal(staleCookie.status, 200);
    assert.equal(staleHeader.status, 200);
  });

  test("a database error is a 500, not a 401 that would sign the user out", async () => {
    const find = mock.method(api.User, "findById", () => Promise.reject(new Error("db down")));
    const log = mock.method(console, "error", () => {});
    try {
      assert.equal((await request("GET", "/auth/me", { token: customer })).status, 500);
    } finally {
      find.mock.restore();
      log.mock.restore();
    }
  });
});

describe("products", () => {
  test("lists with filters, sorting, search and pagination", async () => {
    await api.Product.create({ name: "Belt", slug: "belt", price: 300, category: "belts", stock: 1 });
    const list = async (query) => (await request("GET", `/products?${query}`)).data;
    assert.deepEqual((await list("sort=price")).items.map((p) => p.slug), ["belt", "tote-bag"]);
    assert.deepEqual((await list("sort=-price")).items.map((p) => p.slug), ["tote-bag", "belt"]);
    assert.equal((await list("category=belts")).total, 1);
    assert.equal((await list("featured=true")).total, 1);
    assert.equal((await list("q=tote")).total, 1);
    const page = await list("limit=1&page=2");
    assert.equal(page.pages, 2);
    assert.equal(page.items.length, 1);
  });

  test("finds one by slug", async () => {
    assert.equal((await request("GET", "/products/tote-bag")).data.name, "Tote Bag");
    assert.equal((await request("GET", "/products/missing")).status, 404);
  });

  test("only admins can create", async () => {
    const body = { name: "Card Wallet", price: 200, category: "wallets", colors: "Tan, Black" };
    assert.equal((await request("POST", "/products", { body })).status, 401);
    assert.equal((await request("POST", "/products", { token: customer, body })).status, 403);
    const created = await request("POST", "/products", { token: admin, body });
    assert.equal(created.status, 201);
    assert.equal(created.data.slug, "card-wallet");
    assert.deepEqual(created.data.colors, ["Tan", "Black"]);
    assert.equal((await request("POST", "/products", { token: admin, body })).status, 409);
  });

  test("a rejected edit doesn't delete images from Cloudinary", async () => {
    const res = await request("PUT", `/products/${tote.id}`, { token: admin, body: { images: [], price: -5 } });
    assert.equal(res.status, 400);
    assert.equal(api.cloudinaryCalls.length, 0);
    assert.equal((await api.Product.findById(tote.id)).images.length, 1);
  });

  test("a successful edit deletes only the removed images", async () => {
    const b = { url: "https://res.cloudinary.com/x/b.png", publicId: "photo-b" };
    await api.Product.updateOne({ _id: tote._id }, { $push: { images: b } });
    const res = await request("PUT", `/products/${tote.id}`, { token: admin, body: { images: [b] } });
    assert.equal(res.status, 200);
    assert.equal(api.cloudinaryCalls.length, 1);
    assert.match(api.cloudinaryCalls[0].url, /destroy/);
    assert.match(api.cloudinaryCalls[0].body, /photo-a/);
  });
});

describe("upload", () => {
  test("only admins can upload", async () => {
    const form = () => {
      const f = new FormData();
      f.append("images", new Blob(["x"], { type: "image/png" }), "a.png");
      return f;
    };
    assert.equal((await request("POST", "/upload", { token: customer, form: form() })).status, 403);
    assert.equal((await request("POST", "/upload", { token: admin, form: form() })).status, 201);
  });
});

describe("orders", () => {
  test("uses the server's price and takes stock", async () => {
    const res = await order([line(2, { price: 1 })]);
    assert.equal(res.status, 201);
    assert.equal(res.data.total, 2499);
    assert.equal(await stock(), 3);
  });

  test("a refused order leaves stock unchanged", async () => {
    assert.equal((await order([])).status, 400);
    assert.equal((await order([line(9)])).status, 400);
    assert.equal((await order([line(1)], {})).status, 400);
    // each line fits on its own, but not together
    assert.equal((await order([line(3, { size: "S" }), line(3, { size: "M" })])).status, 409);
    assert.equal(await stock(), 5);
  });

  test("never oversells to simultaneous buyers", async () => {
    await api.Product.updateOne({ _id: tote._id }, { stock: 1 });
    const results = await Promise.all(Array.from({ length: 10 }, () => order([line(1)])));
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.equal(await stock(), 0);
  });

  test("customers see only their own orders", async () => {
    const { data } = await order([line(1)]);
    assert.equal((await request("GET", `/orders/${data._id}`, { token: customer })).status, 200);
    assert.equal((await request("GET", `/orders/${data._id}`, { token: other })).status, 403);
    assert.equal((await request("GET", "/orders/mine", { token: other })).data.length, 0);
    assert.equal((await request("GET", "/orders", { token: customer })).status, 403);
    assert.equal((await request("GET", "/orders", { token: admin })).status, 200);
  });

  test("only admins can set a status, and it must be valid", async () => {
    const { data } = await order([line(1)]);
    assert.equal((await setStatus(data._id, "paid", customer)).status, 403);
    assert.equal((await setStatus(data._id, "nonsense")).status, 400);
    assert.equal((await setStatus(data._id, "paid")).data.status, "paid");
    assert.equal(await stock(), 4);
  });

  test("cancelling returns stock exactly once", async () => {
    const { data } = await order([line(2)]);
    await Promise.all(Array.from({ length: 5 }, () => setStatus(data._id, "cancelled")));
    assert.equal(await stock(), 5);
    assert.equal((await setStatus(data._id, "cancelled")).status, 200);
    assert.equal(await stock(), 5);
  });

  test("reopening a cancelled order takes stock again, or is refused if it's gone", async () => {
    const { data } = await order([line(2)]);
    await setStatus(data._id, "cancelled");
    assert.equal((await setStatus(data._id, "pending")).status, 200);
    assert.equal(await stock(), 3);

    await setStatus(data._id, "cancelled");
    await api.Product.updateOne({ _id: tote._id }, { stock: 1 });
    assert.equal((await setStatus(data._id, "pending")).status, 409);
    assert.equal(await stock(), 1);
    const saved = await request("GET", `/orders/${data._id}`, { token: admin });
    assert.equal(saved.data.status, "cancelled");
  });
});
