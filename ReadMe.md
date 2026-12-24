# YatteLeather

An online store for handcrafted leather goods: bags, jackets, wallets, belts, shoes and accessories.

| Part | Stack | Folder |
|------|-------|--------|
| API server | Node.js, Express, MongoDB (Mongoose), Google sign-in, Cloudinary image uploads | [`server/`](server) |
| Web client | Next.js 16 (App Router, Tailwind CSS, Three.js), deploys to Vercel | [`client/`](client) |

## Features

- Interactive 3D belt on the home page (Three.js), with a still image where WebGL is unavailable
- Product catalogue with categories (bags, jackets, wallets, belts, shoes, accessories), search, sorting and pagination
- Product pages with image gallery, size and colour selection
- Cart saved in the browser (localStorage)
- Sign in with Google. No passwords are stored.
- Checkout with shipping address. Prices and stock are checked on the server, and stock is reserved atomically.
- Order history for customers
- Admin panel for creating, editing and deleting products, uploading images to Cloudinary, and changing order status

There is no payment step. Orders are created as `pending`, and an admin marks them `paid`, `shipped` and so on.

## Prerequisites

1. **Node.js 20+**
2. **MongoDB**: a local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
3. **Google OAuth Client ID**: Google Cloud Console → APIs & Services → Credentials → *Create OAuth client ID* → *Web application*.
   Add these **Authorised JavaScript origins**: `http://localhost:3000` and your Vercel URL.
4. **Cloudinary account**: cloud name, API key and API secret from the dashboard
5. **Unsplash Access Key** (only for the sample data): create a free app at [unsplash.com/oauth/applications](https://unsplash.com/oauth/applications)

## Run locally

```bash
# 1. API
cd server
cp .env.example .env        # fill in the values
npm install
npm run seed                # optional: adds sample products with Unsplash photos
npm run dev                 # http://localhost:5000

# 2. Client (in a second terminal)
cd client
cp .env.example .env.local  # set API_URL and GOOGLE_CLIENT_ID
npm install
npm run dev                 # http://localhost:3000
```

## Tests

```bash
cd server
npm test
```

The API tests run against a temporary in-memory MongoDB and a fake Cloudinary, and ignore `server/.env`, so they never touch real data. The first run downloads a MongoDB binary.

## Sample data and Unsplash photos

`npm run seed` adds 12 sample leather products. For each one it searches the Unsplash API (for example "leather biker jacket") and stores two photos. The photos are hotlinked from `images.unsplash.com`, and each product page shows the photographer credit, as the [Unsplash API guidelines](https://unsplash.com/documentation#guidelines--crediting) require.

Running the seed again keeps the photos it already found. Run `npm run seed -- --refresh-images` to fetch new ones. The free Unsplash tier allows 50 requests an hour, and a full run uses about 36.

Images that an admin uploads go to Cloudinary as before. Unsplash photos are never deleted from Cloudinary, because they aren't stored there.

To get admin access, add your Google email to `ADMIN_EMAILS` in `server/.env`, then sign in. The **Admin** link appears in the navbar.

## Environment variables

**server/.env**

| Variable | Description |
|----------|-------------|
| `PORT` | API port (default 5000) |
| `NODE_ENV` | Set to `production` when deployed. This makes cookies cross-site and secure. |
| `CLIENT_URL` | Allowed client origins, comma-separated, e.g. `http://localhost:3000,https://yatte-leather.vercel.app` |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | A long random string |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `ADMIN_EMAILS` | Google emails that get the admin role, comma-separated |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary credentials |
| `CLOUDINARY_FOLDER` | Cloudinary folder for uploads (default `YatteLeather`) |
| `UNSPLASH_ACCESS_KEY` | Unsplash API key, used only by `npm run seed` |

**client/.env.local**

| Variable | Description |
|----------|-------------|
| `API_URL` | Express API URL, e.g. `http://localhost:5000`. The browser calls `/api` on the client's own domain and Next.js forwards it here, so the API URL is never sent to the browser. |
| `GOOGLE_CLIENT_ID` | The same Google client ID as the server |
| `CURRENCY` | ISO currency code used to display prices (default `ZAR`, shown as R) |

## API

| Method | Path | Access |
|--------|------|--------|
| GET | `/api/health` | public |
| POST | `/api/auth/google` `{ credential }` | public. Verifies the Google ID token and returns `{ user, token }`. |
| GET | `/api/auth/me` | signed in |
| POST | `/api/auth/logout` | public |
| GET | `/api/products?category=&q=&featured=&sort=newest\|price\|-price&page=&limit=` | public |
| GET | `/api/products/:slug` | public |
| POST / PUT / DELETE | `/api/products[/:id]` | admin |
| POST | `/api/upload` (multipart field `images`, up to 8 files, 5 MB each) | admin |
| DELETE | `/api/upload` `{ publicId }` | admin |
| POST | `/api/orders` `{ items: [{ productId, quantity, size, color }], shippingAddress }` | signed in |
| GET | `/api/orders/mine` | signed in |
| GET | `/api/orders/:id` | owner or admin |
| GET | `/api/orders` | admin |
| PATCH | `/api/orders/:id/status` `{ status }` | admin |

Requests are authenticated with an httpOnly cookie or an `Authorization: Bearer <token>` header. The client uses the header because browsers often block cross-site cookies.

## Deployment

**Client → Vercel.** Import the repo into Vercel, set **Root Directory** to `client`, and add `API_URL`, `GOOGLE_CLIENT_ID` and `CURRENCY` (`ZAR`). None of them use the `NEXT_PUBLIC_` prefix. Redeploy after changing them, because they are read at build time.

**Server → any Node host** (Render, Railway, Fly.io, a VPS). Use root directory `server`, start command `npm start`, and set the server env vars with `NODE_ENV=production`. Set `CLIENT_URL` to your Vercel URL. Then add the Vercel URL to the Google OAuth authorised JavaScript origins.
