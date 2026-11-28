# Deploying SNIGDHO FASHION — GitHub → Vercel

_This is the exact list. Steps marked **[you]** need your accounts; steps marked **[me]** I do the moment you have handed over the input._

---

## 0. Current situation (checked live, 28 Nov 2026)

| Thing | State |
| --- | --- |
| Your Vercel team | `team_m7Ywv0695gIjk9ohEe376Jn8` — connected and reachable |
| Github connector in this conversation | **not available** (only Vercel is connected), so I cannot create or push a repository myself |
| `snigdho` project on Vercel | does not exist yet — **no project has been touched or created** |
| MongoDB | only a **local** database (`127.0.0.1`) — Vercel cannot reach it |
| Cloudinary | not configured |
| SSLCommerz | sandbox only |

Run this any time to see the same thing from the code's point of view:

```bash
npm run check:deploy          # or: node scripts/check-deploy.mjs .env.production
```

---

## 1. What I need from you

| # | Input | Why | How to get it |
| --- | --- | --- | --- |
| A | **MongoDB Atlas connection string** | Vercel is serverless; a local database is unreachable | atlas.mongodb.com → free M0 cluster → Database Access (user/password) → Network Access → allow `0.0.0.0/0` → Connect → Drivers → copy `mongodb+srv://…` |
| B | **Confirmation to create the Vercel project** | You earlier said deployment was yours; I need a clear "yes, deploy" before I touch your account | just say so |
| C | **Domain** (optional) | For `https://snigdho.com` instead of `snigdho.vercel.app` | you buy/own it; DNS goes to Vercel |
| D | Cloudinary account (free tier is fine) | Otherwise admin image uploads disappear on each deploy | cloudinary.com → Dashboard → cloud name / API key / secret |
| E | SSLCommerz live credentials (later) | To accept real payments | SSLCommerz merchant panel |

Only **A** (and a clear go-ahead) is truly blocking. D and E can come after the first deploy.

---

## 2. Code side — nothing is left to write

| Step | State |
| --- | --- |
| Production build passes | ✅ `next build` clean, 63 routes |
| Two production-only hard requirements are enforced by the code | ✅ missing `MONGODB_URI` / `AUTH_SECRET` throws instead of silently starting |
| Pre-deploy env check | ✅ `npm run check:deploy` (added today) |
| `.env.example` documents every variable | ✅ |
| Seed script for the first admin + demo content | ✅ `npm run seed` |
| No secrets committed | ✅ `.env.local` is excluded from the zip and from git |

**Note:** your Vercel project list shows an existing project (`aronno`) whose environment variables are from a *different* app (`DATABASE_URL`, `BETTER_AUTH_*`). Those do **not** match this codebase — I will not copy them. `snigdho` will get its own project and its own variables.

---

## 3. The steps, in order

### Step 1 — Push the code to GitHub  **[you, or connect GitHub here]**
```bash
cd snigdho
git init
git add .
git commit -m "SNIGDHO FASHION — initial commit"
git branch -M main
git remote add origin git@github.com:<you>/snigdho.git
git push -u origin main
```
(The zip you already have contains everything except `node_modules`, `.next`, `.env.local`.)
If you turn on the **GitHub** app for this conversation, I can do this part myself once a repository name is agreed.

### Step 2 — Create the database  **[you]**
Atlas → free M0 → user + password → allow all IPs → copy the `mongodb+srv://…/snigdho` string.
Then, once, from your machine (or I run it against your Atlas URI here):
```bash
MONGODB_URI="<atlas-uri>" npm run seed
```
This creates the admin account, 7 categories, 8 products, 3 hero slides, collections, coupons, shipping rules and the info pages.

### Step 3 — Create the Vercel project  **[me, after your go-ahead]**
I will use `create_project` with:
- name `snigdho`, framework `nextjs`
- repository `dev-marufbillah/snigdho`, branch `main`
- environment variables (Production + Preview):

| Key | Value |
| --- | --- |
| `MONGODB_URI` | your Atlas URI |
| `AUTH_SECRET` | freshly generated 48-byte random string |
| `NEXT_PUBLIC_APP_URL` | `https://snigdho.vercel.app` (or your domain) |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | from Cloudinary, if you have it |
| `SSLCOMMERZ_STORE_ID` / `_STORE_PASSWORD` / `SSLCOMMERZ_LIVE=false` | sandbox, or blank for COD-only |

No project settings beyond that — the defaults detect Next.js correctly.

### Step 4 — First deploy  **[me]**
`create_deployment` → production → `https://snigdho.vercel.app`.
Then I check: `/`, `/shop`, `/categories`, `/login`, `/admin/login`, `/api/products` all 200, and no build warnings about missing env.

### Step 5 — Verify on the live site  **[me]**
- `/robots.txt` and `/sitemap.xml` return your domain
- Register a test customer → add to bag → checkout → order confirmation
- Admin login → approve the order → the customer's bell shows the notification
- Receipt download opens and prints
- Mobile 390px has no horizontal scroll

### Step 6 — Custom domain  **[you + me]**
You point the domain's DNS at Vercel (`A 76.76.21.21` / `CNAME cname.vercel-dns.com`), or I add it with `add_project_domain` once you name it.

### Step 7 — After launch  **[you → me]**
| Task | Effect |
| --- | --- |
| Cloudinary keys | admin uploads become permanent |
| SSLCommerz live keys + `SSLCOMMERZ_LIVE=true` + IPN URL `https://<domain>/api/payments/ipn` | real online payments |
| Email provider (Resend/Postmark) | password reset + order emails instead of console logs |
| Courier API (Pathao/Steadfast) | bookings from the admin |
| GA4 / Meta Pixel ids | analytics + ads |

---

## 4. Things that will simply not work until they are done

| Missing | Consequence on the live site |
| --- | --- |
| Atlas URI | every page 500s — the app refuses to run without a database |
| `AUTH_SECRET` | login/session breaks (it refuses to start in production without it) |
| Cloudinary | product images uploaded from the admin vanish after the next deploy; the 8 seeded demo images still work because they ship in `public/` |
| SSLCommerz | checkout shows **Cash on Delivery only** (this is handled gracefully, not an error) |
| Email provider | password-reset link only appears in the server log |

---

## 5. Quick answers

- **Can it be deployed for free?** Yes — Vercel Hobby + MongoDB Atlas M0 covers a launch; the hobby plan is for non-commercial use, so a real shop should move to Pro ($20/mo) eventually.
- **How long?** ~20 minutes once I have the Atlas URI and your go-ahead; the seed + verification adds another 15.
- **Will my local demo data move?** No. The local database is not copied — run the seed against Atlas, or I can export the current data to a JSON/`mongorestore` file for you.
