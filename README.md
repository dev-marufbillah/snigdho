# SNIGDHO FASHION

A production-ready premium fashion e-commerce platform for Bangladesh — Next.js 15 (App Router), TypeScript, MongoDB/Mongoose, Tailwind CSS v4. Every piece of storefront content (products, categories, collections, hero slides, navigation, footer, pages, delivery charges, coupons, settings) is stored in MongoDB and managed from the admin dashboard. Nothing is hardcoded.

---

## 1. Feature overview

### Storefront (32 pages)

| Area | Routes |
| --- | --- |
| Home | `/` — full-bleed split hero, featured categories, new arrivals, best sellers, collections, banner, offer strip, testimonials, newsletter |
| Catalogue | `/shop` (filter by category, size, colour, price, availability, on-sale · sort · search · pagination), `/categories/[slug]`, `/collections`, `/collections/[slug]`, `/new-arrivals`, `/best-sellers`, `/sale`, `/search` |
| Product | `/product/[slug]` — gallery, variant matrix with per-variant stock, reviews, related products, wishlist, JSON-LD structured data |
| Cart & checkout | `/cart`, `/checkout` (guest or signed-in, live server-side totals, coupon, COD + SSLCommerz hosted checkout), `/order-confirmation`, `/track-order` |
| Account | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/account` (dashboard), `/account/orders`, `/account/orders/[id]`, `/account/profile`, `/account/addresses`, `/wishlist` |
| Info | `/about`, `/contact`, `/faq`, `/p/shipping-policy`, `/p/return-refund-policy`, `/p/privacy-policy`, `/p/terms-conditions`, `/p/[slug]` (any CMS page), `404` |
| SEO | `/sitemap.xml`, `/robots.txt`, per-page metadata, Open Graph, Product & Breadcrumb JSON-LD |

### Admin dashboard (`/admin`, 23 pages)

Dashboard analytics (real DB aggregates + charts), products (variants, stock, images, SEO, duplicate, publish/unpublish), categories & subcategories, collections, homepage builder (hero slides + section visibility/order), banners, navigation, footer, page CMS, orders (status workflow, notes, invoice printing, filters), customers, coupons, reviews moderation, testimonials, newsletter (with CSV export), shipping rules, store settings, admin users & roles, activity logs.

### Payments

Cash on Delivery is always available. Online payment (bKash / Nagad / cards / bank) runs
through **SSLCommerz hosted checkout**, so card data never touches this app:

1. Checkout creates the order unpaid and calls `POST /api/payments/sslcommerz/initiate`, which
   prices the session **from the stored order** (never from the request body).
2. The shopper pays on the gateway page and is redirected back to
   `POST /api/payments/sslcommerz/callback`.
3. The callback is only trusted after **two independent checks**: the `verify_sign` MD5
   signature, and a server-to-server `validationserverAPI` call confirming the transaction.
   The confirmed amount must equal the order total.
4. `POST /api/payments/sslcommerz/ipn` handles the server-to-server notification, so an order
   still settles if the browser never comes back.
5. Applying an outcome is idempotent — a paid order is never modified again, so replayed
   callbacks, duplicate IPNs and the redirect racing each other cannot double-apply.

Without `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` the online option is hidden at
checkout and the payment routes return a clean 503 instead of failing at the gateway.

### Order lifecycle & inventory

`pending → confirmed → processing → shipped → delivered`, with `cancelled` and `returned` as terminal states. Stock is decremented atomically at order creation using a conditional update on the matching variant, so concurrent checkouts cannot oversell. Stock is restored exactly once when an order is cancelled or returned.

---

## 2. Local setup

```bash
# 1. install
npm install

# 2. generate .env.local (creates it, fills MONGODB_URI + a fresh AUTH_SECRET)
npm run setup

# 3. database — either a local mongod, or point MONGODB_URI at Atlas
mongod --dbpath ./.mongodb/data --port 27017 --wiredTigerCacheSizeGB 0.25

# 4. seed the super admin + demo content (idempotent)
npm run seed

# 5. run
npm run dev            # http://localhost:3000
```

### "Missing required environment variable MONGODB_URI"?

That error means `.env.local` does not exist yet. Run:

```bash
npm run setup
```

It creates the file, generates a real `AUTH_SECRET`, and sets
`MONGODB_URI=mongodb://127.0.0.1:27017/snigdho`. If your database lives elsewhere
(Atlas), edit that one line afterwards.

In **development** the app also boots without `.env.local` at all — it falls back to
`localhost:27017/snigdho` and prints a warning. In **production** a missing
`MONGODB_URI` or `AUTH_SECRET` still hard-fails on purpose, so a real deployment can
never silently run on a default secret.

After seeding, sign in at `/admin/login` with the credentials printed from your `.env.local` (`INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`).

Alternatively import a dump: `mongodump`/`mongorestore` commands are in [`docs/DATABASE.md`](docs/DATABASE.md).

---

## 3. Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string (Atlas or local) |
| `AUTH_SECRET` | yes | HMAC secret for signed session cookies — 48+ random bytes |
| `NEXT_PUBLIC_APP_URL` | yes | Canonical site URL, no trailing slash (used in metadata, sitemap, emails) |
| `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` / `INITIAL_ADMIN_NAME` | seed only | Super admin created by `scripts/seed.ts` — never read at runtime |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_UPLOAD_FOLDER` | optional | Image storage. Without them uploads fall back to a local disk driver that only works in development. |

No secret is ever imported into a client component: only `NEXT_PUBLIC_*` values reach the browser, and the only one is the app URL.

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

---

## 4. Scripts

| Command | What it does |
| --- | --- |
| `npm run setup` | Creates `.env.local` with a generated `AUTH_SECRET` and local defaults |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve `.next` |
| `npm run lint` | ESLint (0 errors, 0 warnings) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seed` | Seed super admin + demo content (idempotent) |
| `npm run test:e2e` | HTTP end-to-end suite against a running server (45 assertions: auth, RBAC, catalogue, pricing, coupons, order placement, oversell protection, tracking, status lifecycle, stock restore, admin CRUD, validation, rate limiting, public submissions) |
| `npm run test:permissions` | Server-side RBAC matrix (55 assertions across all five roles) |
| `npm run test:payments` | Payment integration against the local stub gateway (23 assertions: initiate, valid/forged/tampered callbacks, IPN, replay, cancellation) |
| `npm run stub-gateway` | Starts the stub gateway on port 4999 (test-only) |

Both suites need a server already running (`npm run dev` or `npm start`) and accept `BASE_URL` to point elsewhere.

---

## 5. Security

* Passwords hashed with bcrypt (cost 12); hashes never leave the server.
* Sessions are signed JWTs in `httpOnly`, `sameSite=lax`, `secure`-in-production cookies. Admin and customer sessions are separate cookies with separate scopes and an 8-hour expiry.
* Every sensitive operation is authorised **server-side** — in the API route and again in the protected layout. `src/middleware.ts` only redirects anonymous visitors early; it is never the authorisation boundary.
* Granular RBAC: `super_admin`, `admin`, `manager`, `editor`, `order_manager`, each with an explicit permission list in `src/lib/permissions/index.ts`. Only `super_admin` can manage admin users; an admin cannot demote or delete themselves, and the last active super admin cannot be removed.
* All request bodies validated with Zod; every API returns a uniform JSON envelope `{ ok, data }` / `{ ok:false, error, code, fieldErrors }` — no HTML error pages.
* Fixed-window rate limiting on login, registration, password reset, orders, contact, newsletter and uploads.
* Uploads: MIME + 5 MB limit, randomised filenames, images only.
* Money is always recomputed server-side (`/api/checkout/quote` and the order service); the browser never decides price, discount or shipping.
* Product/order data never trusts client-supplied prices, and stock decrements are conditional atomic updates.

---

## 6. Documentation

* [`docs/DATABASE.md`](docs/DATABASE.md) — collections, fields, indexes, relationships, Atlas setup.
* [`docs/ADMIN_GUIDE.md`](docs/ADMIN_GUIDE.md) — day-to-day instructions for every admin screen and each role.
* [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Vercel + Atlas + Cloudinary, required env vars, post-deploy checklist.

---

## 7. Project structure

```
src/
├─ app/
│  ├─ (store)/          # public storefront (32 pages)
│  ├─ admin/            # login + (protected) dashboard (23 pages)
│  ├─ api/              # 59 route handlers (auth, account, admin, public)
│  ├─ sitemap.ts robots.ts
│  └─ layout.tsx not-found.tsx globals.css
├─ components/          # 53 components: ui/, admin/, homepage/, products/, account/, checkout/, cart/, navigation/, layout/, shared/
├─ lib/                 # env, db, auth, permissions, api helpers, validations, services glue, cloudinary
├─ models/              # 21 Mongoose models + interfaces + indexes
├─ services/            # orders, pricing, shipping, coupons, products, content, settings
├─ store/               # zustand cart mirror (server cart stays authoritative)
└─ types/
scripts/                # seed.ts, e2e.mjs, test-permissions.mjs
docs/                   # database, admin, deployment guides
```

---

## 8. Known limitations

See section 6 of the final delivery report (`docs/DELIVERY_REPORT.md`) and the honest notes below:

* **Online payments are integrated but have never run against live SSLCommerz credentials.** The
  full flow — initiate, signature check, server-side validation, IPN, replay safety, cancellation —
  is verified against a stub gateway that implements the same contract (`scripts/stub-gateway.mjs`).
  Add real sandbox credentials to `SSLCOMMERZ_*` to go live; nothing else needs to change.
* **Forgot-password e-mail is not wired to a mail provider.** The token flow is implemented and the reset page works when given a valid token, but delivery requires an SMTP/Resend key that does not exist in this environment. In development the reset link is logged to the server console.
* **Cloudinary is optional.** Without credentials, uploads go to local disk and therefore do not persist on a serverless host such as Vercel — configure Cloudinary before going live.
* Rate limiting is in-memory per instance; behind multiple instances use Redis (documented in `docs/DEPLOYMENT.md`).
