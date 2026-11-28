# Deployment guide — Vercel + MongoDB Atlas + Cloudinary

> **Honesty note:** this guide has been written and reasoned through, but the app has
> **not** been deployed from this workspace — that requires your Vercel/MongoDB/Cloudinary
> accounts and credentials. Everything below is exactly what needs to be done; nothing
> here is claimed to have been executed.

---

## 0. Prerequisites

* A Vercel account and the repo pushed to GitHub/GitLab/Bitbucket.
* A MongoDB Atlas cluster (`docs/DATABASE.md` §1).
* A Cloudinary account (free tier is fine) — required in production, because the local
  disk upload fallback does not persist on serverless functions.

---

## 1. Prepare the database

1. Create the Atlas cluster and database user.
2. Network Access → allow Vercel (`0.0.0.0/0`, or your egress ranges).
3. Copy the SRV URI with the database name: `…mongodb.net/snigdho?retryWrites=true&w=majority`.
4. Locally, point `MONGODB_URI` at Atlas and run the seed once so the super admin,
   settings and content exist:

```bash
MONGODB_URI="mongodb+srv://…" npx tsx scripts/seed.ts
```

Nothing else needs to be migrated; collections and indexes are created automatically
(the unique/text indexes are declared in `src/models/index.ts`).

---

## 2. Cloudinary

1. Dashboard → *Product Environment Credentials*: note **Cloud name**, **API Key**, **API Secret**.
2. Optional: create a folder (default `snigdho`) for uploads.
3. Uploads are server-signed; the secret never reaches the browser.

---

## 3. Deploy to Vercel

```bash
npm i -g vercel     # or use the dashboard "Import Project"
vercel              # link the project (first run)
vercel --prod
```

Framework preset: **Next.js** (auto-detected). Build command `npm run build`, output `.next`.
Node 20.x. No custom `vercel.json` is needed.

### Environment variables (Project → Settings → Environment Variables)

| Key | Value | Environments |
| --- | --- | --- |
| `MONGODB_URI` | Atlas SRV URI | Production, Preview |
| `AUTH_SECRET` | 48+ random bytes, base64url — generate with `npm run setup` locally | Production, Preview |
| `NEXT_PUBLIC_APP_URL` | `https://your-domain.com` (no trailing slash) | Production, Preview |
| `CLOUDINARY_CLOUD_NAME` | from Cloudinary | Production, Preview |
| `CLOUDINARY_API_KEY` | from Cloudinary | Production, Preview |
| `CLOUDINARY_API_SECRET` | from Cloudinary (secret) | Production, Preview |
| `CLOUDINARY_UPLOAD_FOLDER` | `snigdho` | Production, Preview |

`INITIAL_ADMIN_*` are only needed for seeding and should not be set on Vercel.

Redeploy after adding variables — they are baked in at build time for `NEXT_PUBLIC_*`.

---

## 4. Post-deploy checklist

- [ ] `https://your-domain.com` loads the split hero with no layout shift.
- [ ] `/shop` lists products; filters, sort and pagination work.
- [ ] A product page shows variants, reviews and related items.
- [ ] Add to cart → checkout → place a COD order → confirmation shows the order number.
- [ ] `/track-order` finds that order with its phone number.
- [ ] `/admin/login` accepts the super admin; dashboard shows real numbers from your DB.
- [ ] Create a product with an image upload — confirm the image URL is a Cloudinary URL.
- [ ] Place an order beyond stock and confirm it is rejected.
- [ ] Cancel an order and confirm stock returns in the product form.
- [ ] Update Shipping and Store settings; confirm checkout and the announcement bar change.
- [ ] `/sitemap.xml` and `/robots.txt` reference the production domain.
- [ ] Signed out, `/admin/dashboard` redirects to login; admin APIs return 401.
- [ ] `npm run lint`, `npm run typecheck`, `npm run build` pass on your machine/CI.
- [ ] Mobile: hero, nav drawer, product page, cart and checkout are usable at 390 px.

---

## 5. Custom domain & SEO

1. Vercel → Domains → add your domain, follow the DNS records; TLS is automatic.
2. Update `NEXT_PUBLIC_APP_URL` and redeploy.
3. Google Search Console → submit `https://your-domain.com/sitemap.xml`.
4. Set the default OG image and meta in **Admin → Store Settings → SEO**.

---

## 6. Operations

* **Backups:** enable Atlas Cloud Backup; take a manual snapshot before bulk content changes.
* **Logs:** Vercel → Deployment → Functions logs (API errors are logged with an `[api]` prefix).
* **Rate limiting:** the built-in limiter is per-instance in memory. For multi-instance
  guarantees, swap `rateLimit()` in `src/lib/api.ts` for an Upstash Redis implementation —
  the call signature is the only thing that needs to change.
* **Scaling:** all pages that read the DB are `force-dynamic`; product/catalogue reads are
  indexed, and the connection is pooled and cached per lambda.
* **Security headers** are set in `next.config.ts` (HSTS, `X-Content-Type-Options`,
  `X-Frame-Options`, referrer policy, permissions policy).
* **Rollback:** Vercel keeps immutable deployments — promote a previous one instantly.

---

## 7. Enabling online payments (SSLCommerz)

The integration is complete; it only needs credentials.

1. Create a merchant account at <https://developer.sslcommerz.com> (sandbox) or
   <https://sslcommerz.com> (live) and note the **Store ID** and **Store Password**.
2. Set on Vercel (Production *and* Preview):

   | Key | Value |
   | --- | --- |
   | `SSLCOMMERZ_STORE_ID` | your store id |
   | `SSLCOMMERZ_STORE_PASSWORD` | your store password |
   | `SSLCOMMERZ_LIVE` | `false` for sandbox, `true` for live |

3. Redeploy. Checkout now offers **bKash · Card · Nagad** alongside Cash on Delivery, and
   `/api/payments/sslcommerz/*` becomes active. With the variables unset the online option
   is hidden and the routes return 503 — so it is safe to deploy before the account is ready.
4. Confirm the callbacks are reachable: `https://your-domain.com/api/payments/sslcommerz/callback`
   and `.../ipn` (they are passed to the gateway automatically on each session).
5. Smoke test with a sandbox transaction: place an order, pay, and check the admin order shows
   **online · paid** with a transaction reference. Then replay the callback once — the order must
   stay paid and must not be modified twice.
6. Only set `SSLCOMMERZ_LIVE=true` after a successful sandbox run.

To run the payment suite locally: `npm run stub-gateway` in one terminal (test-only stub),
then `npm run test:payments`.
