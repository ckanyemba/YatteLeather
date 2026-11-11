# YatteLeather

An online clothing store.

| Part | Stack | Folder |
|------|-------|--------|
| API server | Node.js, Express, MongoDB (Mongoose), Google sign-in, Cloudinary image uploads | [`server/`](server) |
| Web client | Next.js 16 (App Router, Tailwind CSS), deploys to Vercel | [`client/`](client) |

## Features

- Product catalogue with categories (men, women, kids, accessories), search, sorting and pagination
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

## Run locally

```bash
# 1. API
cd server
cp .env.example .env        # fill in the values
npm install
npm run seed                # optional: adds sample products
npm run dev                 # http://localhost:5000

# 2. Client (in a second terminal)
cd client
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL and NEXT_PUBLIC_GOOGLE_CLIENT_ID
npm install
npm run dev                 # http://localhost:3000
```

To get admin access, add your Google email to `ADMIN_EMAILS` in `server/.env`, then sign in. The **Admin** link appears in the navbar.

## Environment variables

**server/.env**

| Variable | Description |
|----------|-------------|
| `PORT` | API port (default 5000) |
| `NODE_ENV` | Set to `production` when deployed. This makes cookies cross-site and secure. |
| `CLIENT_URL` | Allowed client origins, comma-separated, e.g. `http://localhost:3000,https://kingswear.vercel.app` |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | A long random string |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `ADMIN_EMAILS` | Google emails that get the admin role, comma-separated |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary credentials |
| `CLOUDINARY_FOLDER` | Cloudinary folder for uploads (default `YatteLeather`) |

**client/.env.local**

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | API base URL, e.g. `http://localhost:5000` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | The same Google client ID as the server |
| `NEXT_PUBLIC_CURRENCY` | ISO currency code used to display prices (default `USD`) |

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

**Client → Vercel.** Import the repo into Vercel, set **Root Directory** to `client`, and add the three `NEXT_PUBLIC_*` environment variables.

**Server → any Node host** (Render, Railway, Fly.io, a VPS). Use root directory `server`, start command `npm start`, and set the server env vars with `NODE_ENV=production`. Set `CLIENT_URL` to your Vercel URL. Then add the Vercel URL to the Google OAuth authorised JavaScript origins.
# YatteLeather
# YatteLeather
