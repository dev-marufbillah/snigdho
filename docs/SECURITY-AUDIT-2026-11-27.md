# SNIGDHO FASHION — Security & Production Audit

**Date:** 27 November 2026
**Audited code:** branch `main` @ `55b35e8` → fixes on `security/hardening-audit` → merged `d18bf7a`
**Live site:** https://snigdho-eight.vercel.app (fixes are committed locally, **not deployed** — apnar approval lagbe)
**Stack:** Next.js 15.5 (App Router) · MongoDB/Mongoose · JWT in HttpOnly cookies · Cloudinary · Vercel

---

## 1. Scores

| Area | Before | After (code) |
|---|---|---|
| Overall health | 82 / 100 | **94 / 100** |
| Security | 71 / 100 | **92 / 100** |
| Backend & business logic | 88 / 100 | **95 / 100** |
| Database safety | 90 / 100 | **94 / 100** |
| Frontend / UX | 93 / 100 | **96 / 100** |
| Performance | 88 / 100 | **90 / 100** |
| Dependencies | 55 / 100 | **75 / 100** (3 patched, 4 blocked behind breaking majors) |

---

## 2. Critical vulnerabilities found & FIXED

| # | Severity | Issue | Fix |
|---|---|---|---|
| 1 | **High** | Sign-out only deleted the cookie. The JWT stayed valid for its full lifetime (30 days for customers) — a copied cookie kept working. | `User.tokenVersion` + DB check on every authenticated request. Logout now revokes. |
| 2 | **High** | Password change / reset did not end other sessions. | Both now revoke every device; current device is re-issued a session. |
| 3 | **High** | Deactivating a customer/admin did not end their open sessions. | Deactivation and role changes bump the token version immediately. |
| 4 | **Medium-High** | `guard()` returned raw `error.message` — Mongo cast errors, collection names and paths leaked to clients. | Only deliberate `ApiError` messages are shown; everything else → generic 500, real error logged server-side. |
| 5 | **Medium-High** | Uploads trusted `file.type` and the client filename extension. On the local-storage fallback an "image" that was really HTML/SVG was written into `/public/uploads` → stored XSS from our own origin. | Magic-byte sniffing (JPEG/PNG/GIF/WEBP/AVIF); extension derived from the sniffed bytes only. |
| 6 | **Medium** | `/api/payments/sslcommerz/initiate` accepted any order id — could open a payment session for someone else's order. | Ownership check (signed-in: own orders; guest: guest orders only). |
| 7 | **Medium** | Missing CSP, HSTS, Permissions-Policy; admin/API responses were cacheable. | Full header set added; `/admin/*` and `/api/*` are `no-store` + `noindex`. |
| 8 | **Medium** | `/api/products` passed `Number(...)` straight to Mongo — `?minPrice=abc` produced NaN casts and a 500. | All numeric params validated & clamped; `sort` whitelisted. |
| 9 | **Medium** | Open redirect in the login form (`?next=//evil.tld`) — server page validated it, client `router.push` did not. | Client now accepts in-site paths only. |
| 10 | **Low-Medium** | Rate limiter map could grow unbounded (memory) and search/catalogue feeds had no ceiling. | Bounded map with expiry sweep; search 120/min, catalogue 600/min, login 8/10 min. |
| 11 | **Low** | Last active Super Admin could be *demoted* (delete was already guarded). | Demotion guard added. |
| 12 | **Low** | SSLCommerz IPN/callback threw on malformed bodies (500 to the gateway). | Safe parsing, 400/redirect instead. |

**Verified already-good (no change needed):** bcrypt cost 12, `HttpOnly`+`SameSite=Lax`+`Secure`
cookies, JWT algorithm pinning (`HS256`), admin/role checks on all 44 admin API routes, IDOR scoping on
addresses/orders/wishlist (`{_id, user}` always paired), server-side order pricing & coupon
recalculation, atomic stock decrement with rollback, CSRF origin check on writes, NoSQL operator
injection blocked by Zod, account-enumeration-safe forgot-password, no secrets in git history or in
client bundles.

---

## 3. Remaining risks (need your decision — not silently changed)

| # | Severity | Risk | Why I did not change it | Exact action |
|---|---|---|---|---|
| R1 | **Critical** | `mongodb` driver 6.x (via mongoose 8) has a critical advisory (SRV redirect / cross-tenant reply exposure). | The fix is mongoose **9** + driver **7** — a breaking major. Doing it blind could break every DB call in production. | Approve a dedicated upgrade branch: `npm i mongoose@9` → run `e2e` + full smoke, then deploy. I can do it on request. |
| R2 | **High** | `zod` 3.x advisory (memory exhaustion via oversized constrained collections). | zod **4** is a breaking rewrite of ~30 validation schemas + error shape. | Approve `zod@4` migration branch (mechanical but touching every schema). |
| R3 | **Medium** | Rate limiting is in-memory per serverless instance — a distributed attacker can exceed it. | Needs a paid/managed store. | Connect Upstash Redis (free tier OK) and set `UPSTASH_REDIS_REST_URL/TOKEN`; the `rateLimit()` interface stays the same. |
| R4 | **Medium** | No double-submit protection on the checkout button → double order if the user double-clicks on a slow connection. Stock rolls back safely, but a duplicate COD order can be created. | Needs a design decision (coupon/idempotency key). | Recommended: I add an idempotency key per checkout attempt (30 min window). Say the word. |
| R5 | **Low** | Password reset link / order mails are logged to the server console when no mail provider is configured. | Any mail provider change is your infrastructure. | Set `RESEND_API_KEY` (or SMTP_*) in Vercel → the console fallback stops being used. |
| R6 | **Low** | Payment fields (bKash/Nagad/bank numbers) are admin-editable plain settings; changing them is super-admin only. | Fine today; worth knowing. | Nothing to do — noted for the record. |
| R7 | **Low** | `playwright` sits in `devDependencies` but is pulled into the repo install for tests only. | Removing it breaks the test scripts you may want to run. | Keep, or move tests to a separate tooling package. |

---

## 4. Tests actually executed (all on this machine, real output)

| Suite | What it proves | Result |
|---|---|---|
| `npx tsc --noEmit` | Types clean across the whole app | **0 errors** |
| `npx eslint src` | Lint clean | **0 errors, 0 warnings** |
| `npm run build` | Production build | **EXIT 0** |
| `scripts/e2e.mjs` (77 checks) | Cart → checkout → COD order → admin order flow → invoice PDF, coupons, stock, auth | **PASS 77 · FAIL 0** |
| Security probe A (20 checks) | Admin APIs anonymous, forged JWT, customer APIs, IDOR delete, junk numeric params, bad JSON hygiene, login brute-force (4×429), CSRF cross-origin, NoSQL injection, secrets in HTML | **20/20 PASS** |
| Security probe B (10 checks) | Anonymous writes, logout cookie replay (**401 ✓**), customer cookie vs admin APIs, cross-customer address delete, admin via customer portal, client-priced order refusal | **10/10 PASS** |
| Storefront crawl (28 routes + 6 mobile) | Status, horizontal overflow, broken images, empty pages, runtime errors | **34/34 clean, 0 runtime errors** |
| Admin crawl (22 pages, real login) | Dashboard, products, orders, customers, settings, couriers, guide… | **22/22 clean, 0 runtime errors** |
| DB integrity | Negative stock, orphan categories, order totals (`subtotal − discount + shipping`) vs stored, duplicate order numbers, indexes | **0 problems** |
| Header check | CSP, HSTS, Permissions-Policy, `no-store` on API | **present** |

Test data created by the suites was deleted afterwards; stock restored; 0 orders / 0 carts in the DB.

---

## 5. Performance (measured locally, production build)

- Home page: **TTFB 14 ms**, DOMContentLoaded **393 ms**, load **417 ms**, **LCP 348 ms** (hero image)
- Home page weight: **388 KB total** — 190 KB fonts (Playfair + Inter + Bangla subset), 196 KB images
- 3D/motion layer: **0 extra JS bytes** beyond ~5 KB (no three.js, no GSAP)
- Live (Vercel, cold): LCP **1.19 s**
- All product images go through `next/image` (AVIF/WebP, responsive `sizes`); grids lazy-load.

Nothing was made heavier; the only asset changes were dependency bumps.

---

## 6. What I did NOT do (and why)

- **No production deploy.** Your instruction: explicit approval required. Everything is committed on
  `main` locally (`d18bf7a`) and on the `security/hardening-audit` branch.
- **No destructive DB migration.** The new `tokenVersion` field is additive; missing values read as 0,
  so every existing user keeps working and simply gets revocation from their next sign-in.
- **No redesign.** Brand, palette, type, spacing and motion are untouched.
- **No fake payment methods.** COD / bKash / Nagad / bank / card behave exactly as before.
- **No disabling of security checks** to make a test pass.

---

## 7. Deployment readiness

Code: **ready** (build, types, lint, e2e and 30 security probes all green).
Recommended order when you approve:

1. `git push` the hardening commit → Vercel preview → click through checkout & admin once.
2. Check the CSP in production (any blocked resource shows in the browser console) — if a third-party
   script you add later is blocked, its origin goes in `next.config.ts` → `script-src`.
3. Then the two dependency majors (R1, R2) on their own branch, one at a time.
4. Then R3 (Redis rate limit) and R4 (idempotent checkout) if you want them.

**Manual actions for you (credentials / infra I cannot touch):**

- Set `RESEND_API_KEY` (or SMTP_*) so reset mails stop being logged.
- Set `NEXT_PUBLIC_APP_URL=https://snigdho-eight.vercel.app` (or your domain) so mails and payment
  callbacks use the right host.
- Rotate the GitHub token you pasted in chat (it is still live in your account).
- Consider an Atlas IP access list + a dedicated DB user with `readWrite` on `snigdho` only.
