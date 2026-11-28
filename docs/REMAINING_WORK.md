# Remaining work — after the live deployment (28 Nov 2026)

> **Update:** the site is now live at **https://snigdho-eight.vercel.app** (GitHub `dev-marufbillah/snigdho`, Vercel project `snigdho`).
> Deployment evidence and the pre-launch verification are in `docs/LIVE_DEPLOYMENT.md`.
> The items below are what is *still* open.

# SNIGDHO FASHION — what is left

_Written 28 Nov 2026. Everything below is stated honestly: ✅ means built and verified with a real
run, ⚠️ means built but only verifiable with your credentials, ❌ means not built yet._

---

## 1. Fixed in this round

| Item | What was wrong | What it does now | Proof |
| --- | --- | --- | --- |
| "VIEW ALL" panel under Home | Every nav item opened a panel on hover, because the header didn't check whether an item had children. Home had a single seeded child (`All Products`), so hovering plain links popped an empty "VIEW ALL →" box | Only items that really have a panel open one — **Shop** (image mega menu) and **Collections**. Home, About, Contact are plain links with no chevron, no panel | Hover test: `Home: 0 panels · About: 0 · Contact: 0 · Shop: 1 · Collections: 1`; screenshots `nav-home-hover.png`, `nav-shop-hover.png` |

---

## 2. What is finished (verified, not claimed)

| Area | State |
| --- | --- |
| Storefront | ✅ 34 pages — home, categories browser, category/collection pages, product, cart, checkout, confirmation, tracking, auth, account, wishlist, notifications, search, info pages, 404 |
| Admin panel | ✅ 24 screens — dashboard, orders, products, categories, **category browser**, collections, coupons, customers, homepage/slider, banners, navigation, footer, pages, reviews, testimonials, newsletter, shipping, settings, admin users, activity logs |
| Hero slider | ✅ unlimited slides from the admin (`+ ADD SLIDE`), each with desktop + mobile image, order, visibility, CTA |
| Members-only shopping | ✅ Add to Bag, Wishlist and Checkout all require an account, with `?next=` return |
| Notifications | ✅ order placed → confirmed → processing → shipped → delivered, in-app bell + inbox, admin "Approve & order notify" button, idempotent per status |
| Receipt | ✅ customer can open/download a printable A4 receipt from the order page (owner + admin only) |
| Payments | ⚠️ SSLCommerz hosted checkout integrated and **verified against a stub gateway** (23 assertions) — needs live credentials |
| Quality gates | ✅ `tsc` 0 · `eslint` 0 · `next build` clean · **141/141** HTTP assertions (63 e2e + 55 RBAC + 23 payments) · 0px horizontal overflow at 390/768/1024/1440 |

---

## 3. Remaining — must be done with your accounts / decisions

| # | Item | Why it needs you | Effort |
| --- | --- | --- | --- |
| 1 | **Deployment** (Vercel) | You said "leave deployment to me". Needs a MongoDB Atlas URI, and the repo pushed | ~20 min |
| 2 | **Live SSLCommerz** | Replace the sandbox store id/password with your merchant credentials, set the IPN URL to the deployed domain, run one real ৳10 test | ~30 min |
| 3 | **Email / SMS provider** | Password-reset links are currently printed to the server log; order notifications are in-app only. Resend/Postmark + an SMS gateway (SSL Wireless, BulkSMSBD) need API keys | ~half day |
| 4 | **Cloudinary (or S3)** | Uploads work and are validated, but on Vercel the local disk is ephemeral — images must go to Cloudinary | ~2 hours |
| 5 | **Real product photography + copy** | The site ships with 8 seeded demo products and 3 stock hero images. Your catalogue, prices, sizes and photos are the real content | your side |
| 6 | **Domain + business email** | e.g. `snigdho.com` + `hello@snigdho.com`, then update Settings → store name, phone, address, socials | ~1 hour |
| 7 | **Legal pages review** | Privacy, return & refund, shipping, terms are sensible drafts — have them reviewed for Bangladesh (Consumer Rights Protection Act) | your side |
| 8 | **Courier integration** | Pathao / Steadfast / RedX booking from the admin. Currently you copy the tracking code manually | ~1–2 days |
| 9 | **Analytics + Meta Pixel** | Not installed (deliberately — no tracking without consent). Needs your GA4 / Pixel IDs | ~2 hours |
| 10 | **bKash direct** | Only via SSLCommerz right now; a direct bKash merchant account is a separate integration | ~1 day |

### Small polish items still open (optional)

- Product page: size guide modal with your real measurements.
- Admin: bulk product import (CSV) — you will likely want this when the catalogue grows past ~50 items.
- Admin: low-stock email digest.
- Storefront: "recently viewed" rail (the data model is there, no UI yet).
- Accessibility pass with a screen reader on the checkout form (labelled inputs exist; not yet tested end-to-end).
- Lighthouse run on the deployed domain (needs #1 first).

---

## 4. Known gaps, stated plainly

- **Not deployed.** Nothing is live.
- **Payments are stub-verified only.**
- **No email provider** — password reset link appears in the server console in development.
- **Local-disk uploads** do not survive a Vercel redeploy until Cloudinary is wired.
- The demo database (products, categories, testimonials) is sample content, not your catalogue.
