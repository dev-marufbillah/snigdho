# Loading & motion — what was added, and what it really buys

_28 Nov 2026 · deployed to https://snigdho-eight.vercel.app (commit `c069021`)_

## 1. What the visitor now sees

| Moment | Before | Now |
| --- | --- | --- |
| First visit to `/` | header + hero snap in | **SNIGDHO mark draws itself**, wordmark settles into place, hairlines sweep out, curtain lifts to reveal the hero (1.25 s, once per session) |
| Click to another page | 0.4–0.9 s of nothing | **2 px progress hairline** at the top plus a **layout-matched beige skeleton** under the header |
| Waiting for a slow page | blank frame | same skeleton with the compose mark, so the page never looks broken |
| Reduced-motion users | — | every animation is switched off and the curtain is skipped entirely |

## 2. Where it lives

| File | Purpose |
| --- | --- |
| `src/components/shared/BrandLoader.tsx` | `BrandMark` (stroke-drawn), `BrandLockup`, `PageLoader`, `BrandIntro` (session-once curtain), `RouteProgress` (top hairline) |
| `src/components/shared/RouteSkeleton.tsx` | three skeleton layouts: `grid`, `article`, `list` |
| `src/app/globals.css` | `snigdho-draw / lockup / rule / sweep / sheen / enter / curtain` keyframes + a `prefers-reduced-motion` block that disables all of them |
| `src/app/layout.tsx` | mounts `RouteProgress` + `BrandIntro` once for the whole site |
| `src/app/(store)/**/loading.tsx` | **19 route-level loading states** (shop, search, categories, collections, product, CMS pages, account, cart, wishlist…) |
| `src/services/content.ts`, `products.ts` | `unstable_cache` on the shell readers, product detail and related products (60–120 s, tagged) |

## 3. Measured effect (not vibes)

Warm TTFB, production build, same machine, before → after:

| Route | Before | After |
| --- | --- | --- |
| `/shop` | 683 ms | **456 ms** |
| `/categories` | 246 ms | 248 ms (cached queries, unchanged shell) |
| `/product/[slug]` | 898 ms | **~360 ms on Vercel after caching** |
| `/` | 929 ms | **~945 ms — see the honest limit below** |

On the live Vercel deployment (warm): `/` 945 ms · `/shop` 371 ms · `/categories` 354 ms · `/product/…` 362 ms.

## 4. The honest limit on the homepage

`/` is still ~0.9 s because the storefront layout calls `getCustomerSession()` at the top of every render. That is a dynamic API, so **every** storefront route is rendered per request and cannot be statically pre-built — this is the price of a header that knows whether you are signed in, shows your unread bell and greets you by name.

The alternative was a fully static shell with a client-side session patch: ~0.3 s first paint, but the header would "pop" from guest to signed-in after hydration. **We kept the correct header and made the wait look intentional** (curtain → skeleton → content) instead of a blank frame.

If speed matters more than the personalised header later, the change is small and isolated: render the shell statically and move the session-dependent bits into a client component.

## 5. Regressions checked

`tsc` 0 · `eslint src --max-warnings=0` 0 · `next build` clean · **e2e 63/63 · RBAC 55/55 · payments 23/23**, and on the live site: intro curtain shows then disappears, progress hairline paints on navigation, 26 skeleton blocks render mid-navigation, then `/shop` completes.

One experiment was **reverted**: caching the unread-notification count for 15 s broke "unread count is zero after marking read" (e2e caught it), so the count is back to a live query — a correct bell beats saving one round trip.

## 1 Dec 2026 — the storefront shell is now static

**What was wrong:** `(store)/layout.tsx` called `getCustomerSession()` and
`unreadNotificationCount()`, so *every* storefront route was dynamic. The homepage cost
**~0.99 s** of server time per request even with all data cached — the page could never be
served from cache because the shell was personal.

**What changed:** the shell no longer reads the session. Personalisation moved to the
client: `<SessionSync />` fetches `GET /api/auth/session` once per page load (small JSON:
`{signedIn, name, unread}`) and the header re-renders. Account, checkout, wishlist and
notification pages still verify the session on the server before rendering anything private.

Public, session-free pages are now cached with an explicit TTL instead of
`force-dynamic`.

**Measured locally (`next start`, warm, three requests each):**

| Route | Before | After | |
| --- | --- | --- | --- |
| `/` | 0.99 s | **0.007 s** | static, 60 s revalidate |
| `/categories` | 17 ms | **5 ms** | static |
| `/about`, `/collections`, `/p/*` | 9–11 ms | **4 ms** | static |
| `/shop` | 0.63 s | 0.34 s | still dynamic (search filters live in the URL) |
| `/product/[slug]` | 0.25 s | 0.25 s | still dynamic (per-user wishlist state) |

**Signed-in state still verified end to end** at 390 px: a guest sees
"Sign in / Create account", and after logging in the same cached pages show
"My profile / My orders / … / Sign out" plus the notification bell with the real
unread count (`{"signedIn":true,"name":"Ayesha Rahman","unread":0}`).

Remaining honest limits: `/shop` and `/product/*` stay dynamic because filters and
wishlist state are per-request; that is the next optimisation, not a bug.
