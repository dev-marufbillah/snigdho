# SNIGDHO FASHION — LIVE (deployed 28 Nov 2026)

## Live URL

**https://snigdho-eight.vercel.app**

| What | Value |
| --- | --- |
| Vercel project | `snigdho` — `prj_Wgtm27KHEwbHeiAgxkGQAOYXcERR` (team `marufsalauddin76-2291`) |
| GitHub repo | https://github.com/dev-marufbillah/snigdho (public, `main`) |
| Production deployment | `dpl_UEGr7wr2grPvnZU2PWCFdyAmCgnV` — READY, promoted, alias assigned |
| Region | `iad1` (Washington) — move to Singapore/Bangalore later for BD latency |
| Node | 26.x (Vercel default) |

`snigdho.vercel.app` is **not** ours (another account has it) — Vercel assigned `snigdho-eight`.

## Environment variables (Production + Preview)

| Key | Value |
| --- | --- |
| `MONGODB_URI` | Atlas cluster `ac-0vxcxk2-shard-00-0x.cntlnq5.mongodb.net`, db `snigdho`, user `snigdho` (encrypted) |
| `AUTH_SECRET` | 48-byte random, generated at deploy time (encrypted) |
| `NEXT_PUBLIC_APP_URL` | `https://snigdho-eight.vercel.app` |
| `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_NAME` | `admin@snigdho.com` / `Super Admin` |
| `SSLCOMMERZ_LIVE` | `false` → checkout offers **Cash on Delivery only** |

## Verified on the live site (not local)

| Check | Result |
| --- | --- |
| `/` `/shop` `/categories` `/collections` `/about` `/contact` `/faq` `/search` `/sale` `/best-sellers` `/new-arrivals` `/cart` `/wishlist` `/login` `/admin/login` | **200** |
| `/account/orders`, `/checkout` (guest) | **307 → sign-in** (guest gate works in production) |
| `/api/products` | **200, 8 products from Atlas** (`Ribbed Wool Beanie` first) |
| `/robots.txt`, `/sitemap.xml` | serve the real domain, sitemap lists `/about /contact /faq /track-order` |
| Admin sign-in | `POST /api/auth/admin-login` → 200 `super_admin`; `/admin/orders` 200; `/api/admin/orders` 200 |
| Customer sign-in | `POST /api/auth/login` → 200, session cookie set, `/api/notifications` 200 |
| Admin blocked on the storefront login | 403 "Admin accounts must sign in through the admin portal." |
| Customer blocked from admin APIs | 401 |
| CSRF origin guard | cross-origin POST → 403; same-origin → 200 |
| Live order placed as customer | `SNG-8496632164`, total ৳17,800, tracking code issued, stock decremented |
| Receipt | owner 200 and contains the order number; guest 403 |
| Admin **confirmed** the order | 200 → customer notification "Order confirmed · SNG-8496632164" appeared |
| Admin invoice | 200 and contains the order number |

## What broke and how it was fixed

1. **First production build was rejected** — `errorCode VULNERABLE_NEXTJS_VERSION` (CVE-2025-66478): `next@15.5.4` is on Vercel's block-list.
   → upgraded `next` **and** `eslint-config-next` to **15.5.29** (same 15.5 line, no source changes). Re-verified locally: `tsc` 0, `eslint` 0, `next build` clean, **e2e 63/63, RBAC 55/55, payments 23/23**. Commit `536e21f`.
2. **`NEXT_PUBLIC_APP_URL`** was guessed as `snigdho.vercel.app` before the project existed; Vercel actually assigned `snigdho-eight.vercel.app`. Corrected the env var and redeployed — sitemap/robots/canonical URLs now match.
3. **`snigdho-marufsalauddin76-2291.vercel.app`** (the branch alias) is behind **Vercel Authentication** — use `snigdho-eight.vercel.app`, or turn Deployment Protection off in project settings if you want the branch URL public too.

## Still missing (unchanged, honest)

| Missing | Effect on the live site |
| --- | --- |
| Cloudinary keys | admin image uploads go to ephemeral disk and vanish on the next deploy; the 8 seeded demo images still work (shipped in `public/`) |
| SSLCommerz live keys | COD only |
| Email provider | password-reset link only in the server log |
| Real catalogue/content | 8 demo products, demo copy |
| Custom domain | `*.vercel.app` only; none owned on this Vercel account |
| Region | `iad1`; switch to `sin1`/`bom1` for Bangladeshi shoppers |
| Hobby plan | non-commercial terms — a real shop should move to Pro |

## Repo housekeeping note

The GitHub **token you pasted** was used only for the push and **never stored** — no git remote, no `.git/config`, no credential file contains it (verified). **Revoke it now**: GitHub → Settings → Developer settings → Personal access tokens → Delete `snigdho-push` (or whichever token was generated).
