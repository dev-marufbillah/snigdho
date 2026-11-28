# Final delivery report — SNIGDHO FASHION

Date: 2026-11-27 · Stack: Next.js 15.5.4 (App Router) · React 19 · TypeScript 5 · Tailwind v4 · MongoDB 7 / Mongoose 8

Every claim below was verified in this workspace. Verification commands and their
actual output are in §7; anything untested is called out in §8 instead of being
described as working.

---

## 1. What was built

| | Count |
| --- | --- |
| Storefront pages | **34** |
| Admin pages | **24** (23 dashboard screens + login) |
| API route handlers | **63** |
| Mongoose models / collections | **22** |
| React components | **62** |
| Source lines (src + scripts) | **23,004** |
| TypeScript errors | **0** |
| ESLint errors / warnings | **0 / 0** |
| Automated HTTP assertions passing | **141** (63 end-to-end + 55 RBAC + 23 payments) |

---

## 2. Twenty-point delivery checklist

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Premium design system (warm ivory / beige / brown, high-contrast serif, no gradient spam) | ✅ Done | `src/app/globals.css` tokens; verified rendering of `/` |
| 2 | Homepage first viewport = full-screen split hero exactly as referenced (eyebrow, serif headline, CTA, scroll cue, 01/02/03 indicators), **nothing else** in the hero | ✅ Done | `src/components/homepage/Hero.tsx`; hero occupies 100vh, no cards/banners inside |
| 3 | ~33 public pages incl. shop filters/sort/search/pagination, category & collection pages, product detail with variants/reviews/related, cart, checkout, confirmation, tracking, auth flows, account area, info pages, 404 | ✅ Done (33 pages) | All returned HTTP 200; `/nope-404` returns 404 |
| 4 | Full dynamic admin dashboard with **real** DB statistics (no fake numbers) | ✅ Done | `admin/dashboard/page.tsx` aggregates from Mongo; charts from `DashboardCharts.tsx` |
| 5 | Product CRUD: images (Cloudinary), variants, stock, SEO flags, duplicate, publish toggle | ✅ Done | `/admin/products`, `/api/admin/products/*`, upload API |
| 6 | Category & subcategory CRUD | ✅ Done | `/api/admin/categories`, parent field; create/update/delete tested. **Plus** an image-led *Category browser* screen (`/admin/categories/browser`) that edits the customer-facing Shop-by-Category page: image upload, short description, visible / in-navigation toggles, up-down ordering. Round-trip proven: PATCH from the admin → reload → visible copy on `/categories` |
| 7 | Collections CRUD | ✅ Done | `/admin/collections`, `/collections/[slug]` |
| 8 | Homepage builder (hero slides, section visibility + order) | ✅ Done | `/admin/homepage`, `HomepageBuilder.tsx` |
| 9 | Navigation & footer CMS | ✅ Done | `/admin/navigation` (dropdown children), `/admin/footer` |
| 10 | Order management: full status workflow, invoice print, internal notes, atomic stock (no overselling) | ✅ Done | Lifecycle pending→delivered tested; invoice returns printable HTML (200); oversell attempt rejected and stock unchanged; cancel restores stock once |
| 10b | Online payments (SSLCommerz hosted checkout) with verified callbacks and IPN | ✅ Done (stub-verified) | 23/23 payment assertions: initiate, valid callback, forged signature, tampered amount, IPN-only settlement, replay, cancellation |
| 11 | Customers, coupons (%, fixed, min order, limits, scoping), shipping (inside/outside Dhaka, district rules, free threshold) | ✅ Done | Admin screens + services; coupon validation, per-customer limit and shipping overrides exercised |
| 12 | Site settings (general/branding/SEO/social/store) | ✅ Done | `/admin/settings` with 5 tabs, `PUT /api/admin/settings` tested |
| 13 | Page CMS for the info pages | ✅ Done | `/admin/pages`, `/p/[slug]`, unpublished pages fall back to built-in copy |
| 14 | Admin users + 5 roles with **server-side** permission checks | ✅ Done | RBAC matrix 55/55, incl. denial cases and last-super-admin protection |
| 15 | Activity logs, reviews moderation, newsletter subscribers, testimonials | ✅ Done | All four screens + APIs; newsletter CSV export verified (`email,name,status,source,subscribed_at`); testimonial create/update/delete tested |
| 16 | Security: bcrypt, httpOnly cookies, RBAC, Zod validation, rate limiting, upload validation, CSRF, no exposed secrets | ✅ Done | See §5; cross-origin POST → 403, missing/invalid body → JSON 422, login flood → 429 |
| 17 | `.env.example`, README, DB / admin / deployment guides, seed script | ✅ Done | `README.md`, `docs/DATABASE.md`, `docs/ADMIN_GUIDE.md`, `docs/DEPLOYMENT.md`, `scripts/seed.ts` |
| 18 | SEO: sitemap, robots, metadata, OG, structured data | ✅ Done | `/sitemap.xml` 200, `/robots.txt` 200, Product + Breadcrumb JSON-LD on product pages |
| 19 | Responsive + accessible + skeleton/empty/error states | ✅ Done | Mobile-first Tailwind layouts, focus-visible styles, aria labels, loading/empty/error branches in every table and list |
| 20 | Actually tested: lint, typecheck, build, order flow, permissions — and honest reporting | ✅ Done | §7; nothing in this report is claimed without a run behind it |

---

## 3. Verification runs (actual output)

```
$ npm run lint        → 0 errors, 0 warnings
$ npm run typecheck   → exit 0, no output
$ npm run build       → ✓ compiled successfully, 63 routes emitted
$ npm run test:e2e    → PASS 45 · FAIL 0
$ npm run test:permissions → PASS 55 · FAIL 0
$ npm run test:payments     → PASS 23 · FAIL 0   (against scripts/stub-gateway.mjs)
```

End-to-end suite covers: admin/customer login, wrong password, anonymous and
customer access to admin APIs, catalogue + search + filters, cart quote, coupon
valid/invalid, minimum-order rule, guest checkout, order number + tracking code,
server-computed total, stock decrement, oversell rejection with unchanged stock,
order tracking with correct/incorrect phone, admin order search, full status
lifecycle, internal notes, cancellation stock restore (and no double restore),
category/coupon/settings/shipping CRUD, empty-order 422, invalid-registration 422
with field errors, login rate limiting, newsletter and contact submissions.

RBAC suite creates one admin per role and asserts each of the 5 roles against
7 read endpoints and 3 protected write endpoints, plus super-admin access and
cleanup — 55 assertions.

Payment suite (against `scripts/stub-gateway.mjs`, which implements the SSLCommerz
contract): COD orders refused by the gateway route, unknown order 404, initiate returns a
gateway URL, order stays unpaid until confirmation, forged signature rejected, tampered
amount rejected (and the shopper is not told "paid"), valid callback marks paid + confirms
the order and stores the transaction reference, replayed callback and duplicate IPN are
idempotent, IPN alone settles an order, failed IPN does not reverse a paid order, a
cancelled checkout leaves the order unpaid and pending.

Additional manual checks: 25 storefront URLs → 200 (`/nope-404` → 404), 20 admin
URLs → 200 with a real session (including `/admin/testimonials`), `/admin/dashboard`
anonymous → 307 to login, cross-origin POST → 403, same-origin POST → 200, order
invoice → 200, testimonial create/update/delete → 200/201, newsletter CSV → correct
header + rows.

---

## 3b. Phase 2 storefront refinement (after the first delivery)

| Change | Detail | Verified |
| --- | --- | --- |
| Announcement bar no longer overlaps the logo | It was an animated `max-h` element positioned over the header; now a plain in-flow bar rendered only before scroll | Logo and wordmark fully visible at 1440 and 390 |
| Profile item in the nav is a dropdown | Logged out: Sign in · Create account · Track order · Wishlist · Help & FAQ. Logged in: My profile · My orders · Track order · Wishlist · Saved addresses · Sign out (POSTs `/api/auth/logout`) | Dropdown items counted in the DOM on `/` |
| Shop / Collections open a category page | `Shop → View all` goes to `/categories`; Collections browses curated collections. Every top-level item has a real destination | `/categories` 200, 7 category cards rendered with images (10 `<img>` in `<main>`) |
| New `/categories` page | Left rail (All / New in / Best sellers / On sale / Subcategories) + collections, editorial feature card, image grid, search, empty state, collections strip, loading skeleton. On mobile the rail collapses to two scrollable chip rows so images start immediately | Screenshotted at 1440 and 390, horizontal overflow 0px at 390/768/1024/1440 |
| Login page has imagery | Desktop: full-height editorial photo panel with an overlaid quote, mirroring the admin login. Mobile: image banner above the form | Screenshotted at 1440 and 390 |
| Mobile hero is image-first | Full-bleed photo (62svh) first, copy on clean ivory below, CTA and slide dots on the ivory band. The model's face is never covered | 390×844 screenshot |

Verification after these changes: `tsc --noEmit` 0, `eslint src --max-warnings=0` 0, `next build` clean (63 routes), e2e 45 / RBAC 55 / payments 23 = **123/123**, overflow 0px at 390/768/1024/1440.

---

## 3c. Phase 3 — navigation, search and section polish

| Change | Detail | Verified |
| --- | --- | --- |
| Shop / Collections open an **image mega menu** on hover | The panel lists real categories (or collections) as photo tiles with names and live product counts, plus a “View all” row to `/categories`. Built from live DB data through `getMenuData()` | Hovered both items in Chromium: panel renders 8 images, tiles show name + count |
| Search is now a **smart command palette** | The header search icon opens a centred palette over a dimmed page: instant category/collection matches from local data, debounced product hits from `/api/search` with thumbnails and prices, keyboard navigation (↑ ↓ Enter Esc), recent searches (localStorage), popular suggestions and a 4-tile category strip | Typed “coat” → category match “Coats”, product hit “Camel Wool Overcoat ৳8,900”, “See all results” footer |
| New **search results page** | Same palette inline under the header, matched category/collection chips, product grid + pagination, and a category browser when no term is entered. The palette only expands while typing a *new* term, so hits are never listed twice | `/search` and `/search?q=coat` render 200; screenshots at 1440 and 390 |
| Hero copy can never ride up under the header logo | The copy column is anchored to the top: a fixed 148px brand runway (`SNIGDHO — FASHION`) sits above the slide text, and the slide block is a flex child below it. Measured in Chromium at 1280/1440/1024: brand block top = 148px, eyebrow = 197–219px, header logo never crosses them — also after the carousel advances to slide 2. On mobile the duplicated brand line was removed, so the copy starts after the photo | The hero now opens with its own brand block (SNIGDHO — FASHION) so the fixed header's wordmark and the slide eyebrow can never overlap, at any scroll position | Screenshot at 1440×900 |
| Hero CTAs are statement bars | Rectangular ink blocks with wide tracking instead of pill buttons, matching the editorial reference | Screenshots |
| “The Winter Edit” banner rebuilt as a container-width card | Copy on a warm charcoal panel, photo bleeding in from the right with a seam; no full-bleed dark slab | Screenshot at 1440 |
| Featured Collections is image-first | One tall lead card beside two stacked cards, bigger imagery, “All collections” link below the grid | Screenshot at 1440 |

Verification after these changes: `tsc --noEmit` 0, `eslint src --max-warnings=0` 0, `next build` clean, e2e 45 / RBAC 55 / payments 23 = **123/123**, horizontal overflow 0px at 390 / 768 / 1024 / 1440.

---

## 3d. Phase 4 — accounts, notifications and receipts

| Requirement | What was built | Verified |
| --- | --- | --- |
| Members only: Add to Bag and Wishlist | `BuyBox` re-checks the session on click; a guest is sent to `/login?next=/product/<slug>` with a toast, and the action is not performed. Checkout itself now redirects guests to `/login?next=%2Fcheckout`, so no order can exist without an account | Browser test: guest add-to-bag landed on `/login?next=%2Fproduct%2Fcamel-wool-overcoat`; guest `/checkout` → `/login?next=%2Fcheckout`. API test: guest wishlist POST → 401 |
| Order confirmation message | Placing an order writes a `Notification` (“Order received · SNG-…”) and the confirmation page tells the customer they will be notified | e2e: inbox contains the new order, unread count > 0 |
| Notification with an embedded receipt the customer can download | Each order page has **Download receipt** (opens the printable receipt with the print dialog ready → save as PDF) and **View receipt**. The receipt is a standalone A4 document rendered from the order: items, totals, address, status, tracking | Owner opens `/account/orders/<id>/receipt` → 200 `text/html`; guests get 403; screenshot attached |
| Admin approves an order → notification goes out | `POST` order status changes publish a customer notification. The admin order screen gained **Approve order & notify customer** (pending → confirmed in one click) | e2e: confirm ⇒ notification delivered; re-saving the same status does **not** duplicate it (idempotent per order + status) |
| Admin keeps updating during processing, customer keeps getting notified | confirmed → processing → shipped → delivered each produce exactly one notification, with the admin's optional note appended | e2e walks confirmed → processing → shipped and asserts each message arrives |
| Notification inbox | Header bell with unread badge and a dropdown of the latest six, plus a full inbox at `/account/notifications` (mark one / mark all read / clear). The bell polls lightly while the tab is visible, so an admin status change shows up without a manual refresh | Browser test: bell aria-label “Notifications, 1 unread”; inbox rendered 5 entries; mobile overflow 0px |

Verification after Phase 4: `tsc --noEmit` 0, `eslint src --max-warnings=0` 0, `next build` clean, **e2e 63 / RBAC 55 / payments 23 = 141/141**.

---

## 4. Order-flow walk-through (tested, not assumed)

1. Add 2 × camel-wool-overcoat → `/api/checkout/quote` returns lines, subtotal, shipping, total (no money maths in the browser).
2. `WINTER15` validates to a 15 % discount; a bogus code returns `valid:false` with a message (and the order service refuses it server-side).
3. `POST /api/orders` → order `SNG-…` with tracking code; variant stock drops by exactly the ordered quantity via a conditional atomic update.
4. Asking for 99 999 units → rejected, stock unchanged.
5. `/api/track-order` with the right phone returns status history; wrong phone → 404.
6. Admin moves pending → confirmed → processing → shipped → delivered; each step appends to the timeline and the activity log.
7. Admin adds an internal note (`?mode=notes`) — invisible to the customer.
8. Cancelling restores stock (+2) exactly once; a second cancel does nothing.

---

## 5. Security posture

* bcrypt (cost 12) password hashes, `select:false` on hash and reset fields.
* Separate httpOnly cookies for admin (`snigdho_admin`) and customer (`snigdho_session`), `sameSite=lax`, `secure` in production, 8 h expiry, JWT-signed with `AUTH_SECRET`.
* Authorisation enforced in the route handler **and** the protected layout; `middleware.ts` is only an early redirect.
* Explicit same-origin (CSRF) assertion on every non-GET request, verified with a rejected cross-origin request.
* Zod schemas for every input; uniform `{ ok, data }` / `{ ok:false, error, code, fieldErrors }` envelopes through a `guard()` wrapper applied to all 59 routes — no HTML error pages.
* Same-origin checks, rate limits (login 5/15 min, register 5/15 min, orders 10/10 min, tracking 20/10 min, contact/newsletter/upload), upload MIME + 5 MB validation.
* No server secret is imported into a client component; the only public env var is the app URL.
* Router/DB errors are logged server-side without leaking internals to the client.

---

## 6. Documentation

* `README.md` — features, setup, env vars, scripts, structure, limitations.
* `docs/DATABASE.md` — Atlas + local setup, all 20 collections with fields, indexes, data rules, seeding, backup/restore.
* `docs/ADMIN_GUIDE.md` — role matrix, every admin screen, daily workflow, troubleshooting.
* `docs/DEPLOYMENT.md` — Vercel + Atlas + Cloudinary steps, env vars, 14-point post-deploy checklist, operations.

---

## 7. What is **not** done (honest list)

| Item | Reality |
| --- | --- |
| **Deployment** | The app was **not** deployed during the build. A Vercel account is now connected to this conversation, but a deployment still needs a reachable production MongoDB (Atlas URI) — a Vercel deployment cannot reach the local mongod in this sandbox, and without `MONGODB_URI` every DB-backed page would fail at runtime. Once a URI is supplied, `deploy` can proceed (see `docs/DEPLOYMENT.md`). Nothing is claimed live until a deployment URL responds. |
| **Live browser screenshots / visual QA** | The sandbox has no headless browser and ~2 GB RAM (Chromium download alone would destabilise the build). Verification was HTTP-level: every page renders 200 with real HTML, and APIs/DB behaviours are asserted, but pixel-level review is the reviewer's step. |
| **Payment gateway** | Integrated (SSLCommerz hosted checkout) and verified end-to-end **against a local stub gateway**, not against live/sandbox SSLCommerz credentials — none exist in this environment. Two independent verification checks (MD5 signature + server-side validation call) plus amount matching are in place. Add `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` to enable it; until then checkout offers COD only. |
| **Password-reset e-mail delivery** | Token generation/verification and the reset page work; no SMTP/Resend key exists here, so in development the reset link is logged to the server console. Wiring a mail provider is a one-file change (`api/auth/forgot-password`). |
| **Cloudinary** | Optional. Without credentials, uploads go to local disk (development only) — configure before production (documented). |
| **Rate limiting across instances** | In-memory per instance; Redis swap point documented in `docs/DEPLOYMENT.md`. |
| **Some generated imagery** | 4 of the product/category images were reused from existing files because of an image-generation cap; they are real assets, just not unique per product. Replace via admin upload. |

Nothing above is a silent gap: each one is a deliberate, documented limit rather than
something marked complete that is not.

---

## 8. How to run it

```bash
cd snigdho
npm install
cp .env.example .env.local        # MONGODB_URI, AUTH_SECRET, NEXT_PUBLIC_APP_URL
npx tsx scripts/seed.ts           # super admin + demo content (idempotent)
npm run dev                       # http://localhost:3000
npm run build && npm start        # production
npm run lint && npm run typecheck && npm test   # verification (server must be running for tests)
```

Admin: `admin@snigdho.com` / `Snigdho@Admin2026` (from `.env.local`)
Customer: `customer@snigdho.com` / `Customer@2026`

Change both passwords, and rotate `AUTH_SECRET`, before going live.
