# Snigdho Fashion — what is left before going live

_Written 27 November 2026. Every line names the file or the env var, so each item can be
ticked off without guesswork._

**Short answer:** the shop is already **deployed and usable** at
`https://snigdho-eight.vercel.app` — browsing, cart, COD checkout, order tracking,
notifications, invoices, the whole admin panel and the SEO basics all work. What is *not*
ready is the money path and the content: online payment is still in SSLCommerz **test mode**,
the catalogue is 12 demo products, and customer-facing email still needs a provider (shop alerts now reach the owner's Gmail keylessly through FormSubmit).

---

## P0 — must be done before you take a real order (2–3 hours of work + waiting time)

| # | What | Why it blocks launch | Where |
|---|------|----------------------|-------|
| 1 | **Turn on live online payment** | Checkout currently offers "bKash / Card / Nagad" with an amber **Test mode** badge — a real customer would not be charged. | Vercel env: `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_LIVE=true`. Apply for a merchant account at sslcommerz.com (1–3 days). Details: `docs/PAYMENTS.md` |
| 2 | **Real email delivery** | Shop alerts for contact enquiries now arrive **keylessly** via FormSubmit — one-time **Activate Form** click in the Gmail is all that is left (`CONTACT_INBOX`, default `marufsalauddin76@gmail.com`). Order confirmations, status updates, invoice mail, the customer acknowledgement and admin replies still need a provider. | Click the activation link, then add Vercel env `RESEND_API_KEY` (or `SMTP_HOST` + user/pass) and a verified `EMAIL_FROM` domain. Code: `src/lib/email.ts` (provider chain: Resend → FormSubmit relay → SMTP). |
| 3 | **Replace the demo catalogue** | 12 demo products with placeholder copy/prices. Category tree is `18` nodes with sub-sub-categories — everything is editable. | Admin → Products, or bulk via `docs/CSV_IMPORT.md` |
| 4 | **Real contact + social + policy details** | Footer still shows the demo phone `+8801302393194`, `hello@snigdho.com`, `House 12, Road 5, Gulshan 1`, and social URLs point at `facebook.com/snigdho` etc. A shop must publish a return address. | Admin → Footer, Admin → Pages (privacy / terms / shipping / return) |
| 5 | **Delivery charge + free-shipping threshold** | Banner says "Free delivery over ৳3,000" and checkout adds a delivery fee — confirm both numbers are yours. | Admin → Shipping, Admin → Store settings |
| 6 | **Stock and variant sanity** | Demo stock is pinned at 5 per variant. Real sizes/colours must exist or "Add to cart" is unavailable for sold-out sizes. | Admin → Products → Variants |

## P1 — before you announce the shop (half a day)

| # | What | Where |
|---|------|-------|
| 7 | **Domain** — buy `snigdho.com` (or `.com.bd`) and point it at Vercel; `NEXT_PUBLIC_SITE_URL` must match, otherwise canonical URLs and sitemap entries point at `*.vercel.app`. | `docs/DOMAIN_SETUP.md`, Vercel → Domains |
| 8 | **Search Console + sitemap submit** — `/sitemap.xml`, `/robots.txt` already exist. | Google Search Console |
| 9 | **Analytics + Meta Pixel** — none installed, so you cannot measure ads or see drop-off. | add `NEXT_PUBLIC_GA_ID` / pixel snippet in the root layout |
| 10 | **Courier integration** — orders are manual (you copy the address). Pathao / Steadfast / RedX API keys would automate label + tracking. | new `src/services/couriers/*` + admin order actions |
| 11 | **Bangla interface** — the whole UI is English only. For a Dhaka audience a `bn` toggle is usually worth it. | needs an i18n layer (next-intl) + all copy translated |
| 12 | **Product-page extras** — size guide, delivery/return accordion per product, "recently viewed". | `src/app/(store)/(with-header)/product/[slug]/page.tsx` |
| 13 | **Admin onboarding for staff** — roles exist (super admin / manager / editor); create real accounts instead of sharing the demo one. | Admin → Admin users, `docs/ADMIN_GUIDE.md` |

## P2 — nice to have later

| # | What |
|---|------|
| 14 | Wishlist emails / back-in-stock alerts (wishlist itself works) |
| 15 | Abandoned-cart recovery mail (carts are stored already) |
| 16 | Product reviews with photos (reviews + moderation exist, no upload) |
| 17 | Discount engine beyond coupon codes (e.g. "3 for 2", category-wide %) |
| 18 | Multi-currency / international shipping |
| 19 | A staff "print packing slip" batch view for the day's orders |
| 20 | Lighthouse pass on a real device + real product images (target 90+ mobile) |

---

## Already done and verified (so you do not re-ask for it)

- Contact form: inline field errors for short/invalid input (no more toast-only), keyless delivery
  to the owner's Gmail via FormSubmit (verified live: `delivery.shop = "emailed"`), and the admin
  thread now shows a "Mail delivery" note for every message.
- Mobile: whole site at 360 / 390 / 768 px, **0 overflow**, on 20+ routes.
- Mobile menu: accordion with the full category tree to any depth, tappable rows.
- Two named shops (**Men's Fashion** / **Women's Fashion**) with their own cats, subs and
  collections; nav order Home → Shop → Men's → Women's → Collections → About → Contact.
- Multi-category products, categories nested to any depth (storefront + admin + filters).
- Product cards: the "View product" bar rises on tap/hover only.
- Order timeline, tracking by phone + order number, account area, invoices (PDF), receipts.
- Admin: products, orders, categories, collections, coupons, customers, homepage, banners,
  navigation, footer, pages, reviews, testimonials, newsletter, shipping, settings, admins,
  activity logs — all responsive.
- Contact form end-to-end: stored, emailed to the shop with `reply-to` the customer, an
  acknowledgement to the customer, and an **Admin → Messages** inbox with replies.
- COD checkout end-to-end, SSLCommerz sandbox end-to-end (test mode), 23/23 payment
  forgery/security tests, 76 e2e assertions, permissions tests.
- Cloudinary image uploads configured.

## What "live" costs you

| Item | Time | Money |
|---|---|---|
| SSLCommerz merchant account | 1–3 days | setup often free, ~2–3% per txn |
| Resend email (or SMTP) | 30 min | free tier 3k mails/mo |
| Domain `.com` | 20 min | ~৳1,200–1,800 / year |
| Real product photos + copy | your time | — |
| Courier API (optional) | 1–2 days dev | free/paid per parcel |
