# What is left — honest status, 28 Nov 2026 (evening)

Live: **https://snigdho-eight.vercel.app** · repo `dev-marufbillah/snigdho` · Vercel `prj_Wgtm27KHEwbHeiAgxkGQAOYXcERR`

## ✅ Finished and verified

| Area | Evidence |
| --- | --- |
| Storefront + admin | 34 + 24 screens, all 200 on the live site |
| Deployment | Vercel production, promoted, alias assigned; Atlas seeded |
| Auth & RBAC | admin/customer separation, CSRF origin guard, guest gates — 55 assertions |
| Orders, stock, coupons, invoices, tracking | 63 e2e assertions incl. a real live order `SNG-8496632164` |
| Payments | SSLCommerz sandbox flow — 23 assertions against a stub gateway |
| Notifications | in-app bell + inbox, per-status, idempotent |
| Mobile search | sheet works at 390/360 px, 0 px overflow, live hits |
| Loading & motion | brand intro curtain, progress hairline, 19 route skeletons, reduced-motion safe |
| Performance | shell queries cached; `/shop` 683 → 456 ms warm |
| **Transactional email** | Resend/SMTP layer, 4 templates, wired to reset + order + status; proven against a local SMTP catcher |
| **Low-stock automation** | `/api/cron/low-stock` + `vercel.json` daily cron, optional `CRON_SECRET` |
| **Integration probe** | `/api/config/public` reports storage/payments/email/analytics state |
| **Cloudinary storage** | keys live on Vercel; upload test wrote `snigdho/qa/…` and it served 200 from the CDN |
| **CSV bulk import** | `/admin/products/import` + template download; live dry run of a 3-row file → 3 valid, 0 failed |
| **Analytics** | GA4 + Meta Pixel, mounted but loading nothing until ids are set |

## ⏳ Waiting on you (nothing is blocked in code)

| # | Item | What I need | Time once given |
| --- | --- | --- | --- |
| 1 | ~~**Cloudinary**~~ ✅ **DONE 28 Nov** | cloud name `s6gf4zkf`, keys set as Vercel env vars, redeployed | verified: `/api/config/public` → `storage: cloudinary`, real upload → `res.cloudinary.com/...` 200, next/image optimizer 200 |
| 2 | **Email provider** — only needed now for *customer* mail (acknowledgement, admin replies). Shop alerts are keyless ✅ | `RESEND_API_KEY` (resend.com, free 100/day) or `SMTP_*` | 5 min: env var + redeploy + test reset mail |
| 3 | **Real catalogue** (you: admin yourself — tooling now ready) | nothing — add by hand at `/admin/products`, or bulk-load with **Admin → Products → Import CSV** (`/admin/products/import`). Template: workspace `snigdho-product-template.csv`, 3-row example: `snigdho-product-example.csv`, guide: `docs/CSV_IMPORT.md` | your pace |
| 4 | **Domain** (later) | a domain name | 10 min: `add_project_domain` + DNS |
| 5 | **SSLCommerz LIVE** — test mode is already working (see `docs/PAYMENTS.md`) | your merchant store id + password, then `SSLCOMMERZ_LIVE=true` | 30 min incl. a real ৳10 test |
| 6 | **Legal review** | Bangladesh Consumer Rights Act review of the 4 policy pages | your side |
| 7 | **Courier (Pathao/Steadfast/RedX)** | merchant API credentials + which courier | 1–2 days |

## Optional polish (not blocking launch)

- Size-guide modal with real measurements.
- "Recently viewed" rail (data exists, no UI).
- Screen-reader pass on checkout.
- Region move `iad1` → `sin1` for Bangladeshi latency (one call, ~2 min).
- Homepage's ~0.9 s first byte: static shell + client session patch (trade-off documented in `LOADING_AND_MOTION.md`).

## Deliberately NOT done

- **No tracking without consent** — analytics ships dark, you opt in with an id.
- **No fake payment success** — without SSLCommerz keys the site honestly offers COD only.
- **No fake emails** — without a provider the reset link is logged, not pretended.
- **No demo data pretending to be your catalogue** — the 8 products are labelled demo.

## Polish batch — shipped 30 Nov 2026

| Item | Status | Proof |
| --- | --- | --- |
| Size-guide drawer + "find my size" | ✅ **live** | portal drawer, tops/bottoms tabs, in/cm switch, height+weight suggestion; measured live at 390 px: opens, 6 rows (`XS 34" 28" 27"`), 0 px horizontal overflow |
| Recently-viewed rail | ✅ **live** | localStorage history, newest first, current product excluded; 3-page run → rail showed the other product, cart/history order correct |
| Checkout accessibility | ✅ **live deploy** | 10 fields, 0 unlabelled, errors render as `role="alert"` and every `aria-invalid` field is wired to a live error id (2/2 after empty submit) |
| Vercel region → `sin1` | ✅ **live** | deployment reports `originCacheRegion: sin1`, `regions: ["sin1"]`; warm TTFB after move `/shop` 420 ms · `/product` 515 ms · `/` 1078 ms (was `/shop` 371 ms on iad1 — see note) |
| CSV bulk import | ✅ (earlier today) | see `docs/CSV_IMPORT.md` |

> **Region note (honest):** moving functions to `sin1` did not make the numbers drop in these measurements —
> Vercel's edge cache in front of the alias still answers from the region nearest the *tester* (this sandbox is
> in the US), so the win only appears for shoppers in Bangladesh. The setting is confirmed live
> (`originCacheRegion: sin1`); a Bangladesh-side measurement is the only way to show the real gain.

## Payments — turned on in test mode (30 Nov 2026)

`/api/config/public` now reports `"payments": "test"` on the live site. Checkout shows the
bKash · Card · Nagad option with an amber **“Test mode — no real money moves”** badge.

**A real payment ran all the way through the deployed site**: order `SNG-5749059951` (৳2,020)
→ SSLCommerz sandbox → test card `4111…` → the gateway landed on
`/order-confirmation?order=SNG-5749059951&payment=paid`, and the database shows
`paymentStatus: paid`, `status: confirmed`, note `Paid via gateway · transaction 261130225243ozw8kUafFXy5CjV`.

Two genuine bugs were found and fixed on the way (details in `docs/PAYMENTS.md`):
the callback signature algorithm was invented rather than the documented one — every real
callback was being rejected as forged — and an empty `SSLCOMMERZ_API_BASE` produced a
relative URL so initiate always failed.

Also fixed: **the Taka sign rendered as a tofu box** (fonts were Latin-only subsets), so
every price showed `▯1,950`. Noto Sans Bengali is now a per-glyph fallback.

To take real money: add `SSLCOMMERZ_STORE_ID` + `SSLCOMMERZ_STORE_PASSWORD` and set
`SSLCOMMERZ_LIVE=true` in Vercel → nothing in the code changes.

## Fixed — the duplicated header (header ownership moved into route groups)

A visual regression shipped with the static-shell change: the live home page rendered
**`SNIGDHO / FASHION` twice**, the second bar overlapping the hero (390 px, after login,
screenshot `shots/header-signed-in-live.png`).

**Cause.** `(store)/layout.tsx` is prerendered (`revalidate = 60`) and chose between the
transparent home bar and the solid bar with a client `usePathname() === "/"` guard in
`StoreHeader.tsx`. That decision is invisible at build time, so the static payload could
carry both headers — and once the layout stopped being dynamic it did. Local `next start`
and `next dev` both looked correct, which is why it only showed up on production.

**Fix.** The header choice is now made once, by the server, at build time:

| File | Renders |
| --- | --- |
| `(store)/layout.tsx` | footer, cart drawer, `SessionSync` — **no header** |
| `(store)/(home)/page.tsx` | the transparent header over the hero (no announcement bar) |
| `(store)/(with-header)/layout.tsx` | the solid header + announcement bar for every other route |

`StoreHeader.tsx` is deleted so the path-conditional pattern cannot come back, and
`scripts/check-shell.mjs` (new, wired into `npm test`) reads the prerendered HTML and fails
the build if any storefront page carries more than one site header or if `/` ships an
announcement bar.

**Verified locally** (`next build` + `next start`, 390 px): exactly one site header on
`/`, `/about`, `/shop`, `/categories`, `/cart`; `/` transparent with 0 announcement bars;
130 routes unchanged; `/` still static. Suites: shell check, e2e 63/63, RBAC 55/55,
payments 23/23, `tsc` 0, eslint 0.

**Deploy status, honestly:** the fix is committed as `47309df` but **not yet on
`snigdho-eight.vercel.app`** — the sandbox no longer holds the GitHub push token or a
Vercel token (both were removed from the remote after the last push, as agreed), so this
one needs either a fresh token or a `git push` from your side. Everything else is ready.

## COD launch mode + invoice on delivery — shipped 30 Nov 2026

| Item | State | Proof |
| --- | --- | --- |
| Checkout is Cash-on-Delivery only | ✅ | `store.gatewayEnabled` defaults to `false`; live checkout renders *Cash on Delivery* and **no** bKash/Card/Nagad row, 0 payment radios hidden behind it |
| Server-side gate | ✅ | `createOrder()` throws `Online payment is not available yet` for any non-COD method while the toggle is off |
| Invoice unlocks on delivery | ✅ | `/account/orders/[id]/invoice` → 409 before, 200 `application/pdf` after; e2e asserts real `%PDF-1.4` bytes + attachment filename |
| Customer is told | ✅ | delivery notification title is “Delivered · invoice ready”; before delivery the order page explains when the PDF appears |
| PDF quality | ✅ | A4, 2 pages on a 26-line stress invoice, header repeats, long names wrap, totals block aligned; text is selectable (verified by extracting text) |

Turning online payment on later: **Settings → Store → “Online payment (bKash · Card · Nagad) at
checkout”** plus live SSLCommerz credentials. One toggle, no deploy.

## Critical fix — checkout submitted nothing (30 Nov 2026)

Found while verifying the COD-only launch, and it was **live on production**:

> Adding a piece to the bag and pressing **Place Order — Cash on Delivery** did nothing.
> No request was sent, no error appeared, the button just sat there.

**Cause.** `CheckoutForm` puts the cart in a Zustand store but validates the submit with
`checkoutSchema`, whose `items` array came from a hidden form field that was never filled
(`<input type="hidden" value="" {...register("items")} />`). zod therefore rejected every
submit with *“Your cart is empty”* — a message attached to no rendered field, so the UI
showed nothing at all. The earlier “COD works” checks only exercised `POST /api/orders`
directly, which is why this slipped through: **the API was tested, the form never was.**

**Fix.**
- the form mirrors the cart into `items` with `setValue` whenever it changes;
- the cart-level error now renders as a `role="alert"` line under the payment section;
- a catch-all message appears if any future schema key fails without an inline field, so a
  dead button can never happen silently again;
- `scripts/e2e.mjs` now drives the real form in a real browser (Playwright): places an order
  through the UI and asserts exactly one `POST /api/orders` plus the redirect to
  `/order-confirmation?order=SNG-…`. It also asserts COD is preselected and that the
  bKash/Card/Nagad row is disabled in COD-only mode.

**Verified locally after the fix** at 390 px, signed in as a customer:
add to bag → checkout → fill → Place Order → `POST /api/orders` → `/order-confirmation?order=SNG-6649910077`,
“Your order is confirmed”, total ৳1,920, tracking ref issued. e2e **76/76** (4 new),
tsc 0, eslint 0.

### Mobile fix — confirmation header overlapped (same session)

The order-confirmation card put the order number and the "Placed" date on one flex row.
At 360-390 px `SNG-6685363123` is wider than its half, so the date printed straight over
the digit tail (visible on the live screenshot). The card header now stacks on mobile and
only splits into two columns from `sm:` up; verified with a geometric check at 360 and
390 px — `overlap: false`, `overflow: 0`, plus a screenshot of each width.

## Mobile polish pass — drawer + receipt (1 Dec 2026)

Reported from a phone: the header looked doubled when the menu was open, and the
printable receipt ran off the right edge.

| Bug | Cause | Fix |
| --- | --- | --- |
| Two logos / two icon rows at once | Opening the drawer left the search sheet and account menu behind it; the header itself stayed fully visible under the drawer, so the drawer's logo and the header's logo were both on screen | The header bar fades out (`opacity-0`) and stops taking taps while the drawer is open; `openDrawer()` closes search + account menu + mega menu first; Escape now closes the drawer too |
| Receipt cut off on mobile | The receipt sheet is a fixed A4 layout (760 px max, 40 px gutters, two-column address block) with no small-screen rules | Added a `max-width: 640px` block: single-column address/order block, smaller gutters and type, full-width totals; `overflow-wrap: anywhere` so long emails/addresses can never push the layout sideways |

**Verified** at 360 / 390 / 430 px:
- header: exactly 1 visible logo and 1 icon set when closed; with the drawer open the
  header bar reads `opacity: 0`, the drawer sits at x=0, body scroll is locked, menu
  links work and navigate (`/shop`), and the X restores the header (`opacity: 1`).
- receipt: `scrollWidth === innerWidth`, `overflow: 0`, sheet 340 px wide at 360 px.
- a sweep of 17 storefront routes at all three widths: **0 overflowing routes**.
- mobile search from the header opens the sheet, closes the drawer, returns 1 hit for
  "scarf", 0 px overflow.

## Catalogue growth — categories, sizes, product seeding (2026-11-27)

| What | Where | Notes |
| --- | --- | --- |
| Homepage category strip | `src/components/homepage/Sections.tsx` | Desktop/tablet: full grid (3→4→6 columns) + a "View all · N categories" tile, so a new category is never hidden. Mobile: swipeable snap rail, 2 tiles + a peek of the third. Heading and eyebrow now come from the homepage section (`title` / `subtitle`). |
| Category picker per section | `src/components/admin/HomepageBuilder.tsx` → `Homepage → Sections → Featured categories` | Checkboxes with thumbnail + product count. Nothing ticked = every active category (so new ones appear automatically). Includes a "+ Add a new category" link that opens `/admin/categories` in a new tab. |
| New category from product form | `src/components/admin/ProductForm.tsx` | "+ Add a new category" link under the Category select. |
| Sizes | `src/components/admin/ProductForm.tsx` → Variants tab | Preset groups (letter / numeric 28–46 / kids / free) **plus a free-text box** — `40, 42, 3XL` in one go. Custom sizes get their own chip row with ×. Removing a size also drops its variants so stock can't drift. |
| Categories screen explainer | `src/app/admin/(protected)/categories/page.tsx` | A small panel says exactly where a new category appears: header menu (needs *Show in navigation*), homepage strip, `/categories`. |
| API fix | `src/lib/api/crud.ts` | Blank optional references (`parent: ""`) are normalised to `null` before Mongoose runs — creating a top-level category used to return **500 Cast to ObjectId failed**. This affected every CRUD route with an optional ref. |

Seeded catalogue additions (2026-11-27): categories `trousers`, `shirts`; products *Tailored Wool Trousers* (numeric sizes 28–40, ৳4,200) and *Brushed Oxford Shirt* (XS–XXL, ৳2,650), both published with variants and stock. Images live in `public/images/products/`.

Verified: e2e **76/0**, tsc 0, eslint 0, build 0; category create → edit → delete round-trip through the admin UI (`201`/`200`/`200`); homepage strip 0 px overflow at 390/1440; PDP size buttons 28–40 render.

## Shoes + shoe sizes (2026-11-27)

- Categories `womens-shoes` (Women's Shoes) and `mens-shoes` (Men's Shoes) with images, wired into the homepage strip and `/categories`.
- Products: *Leather Chelsea Boots* (৳5,500, UK 36–41, Cream/Black) and *Leather Derby Shoes* (৳6,200, EU 39–45, Brown/Black) — published, 5 units per variant.
- Product form Variants tab now groups sizes by kind — Letter · Waist · **Shoe — women (UK)** · **Shoe — men (EU)** · Kids · Free — and adds **Quick set** buttons (Garment XS–XL, Shoe UK 36–41, Shoe EU 39–45, Free size) that fill sizes *and* regenerate the variant grid in one click. The free-text box still accepts anything else (`44`, `UK 6.5`).
- Test data wiped again after the e2e run: orders `0`, stock reset to 5/variant, `soldCount` 0, QA buyers removed.

## Men's / Women's shops, shop sections and subcategories (2026-11-27)

| What | Where | Notes |
| --- | --- | --- |
| Shop section field | `ICategory.section`, `IProduct.section` (`men` \| `women` \| `both`) | One flag drives everything. Records created before the field existed have no value and are treated as `both`, so nothing disappeared from the storefront during the migration. |
| Two shop pages | `/men`, `/women` → `src/components/store/SectionShop.tsx` + `src/services/sectionShop.ts` | Editorial banner, category rail with counts and child names, new arrivals, best sellers, cross-link to the other shop. Data comes from one query. |
| Product filtering | `listProducts({ section })` | Matches `section` **or** `both` **or** missing — a shared piece appears in both shops. |
| Subcategory browsing | `src/services/products.ts` | A subcategory slug now resolves to `{ category: parent, subcategory: child }`. Before this, `/categories/<sub-slug>` rendered an empty grid because products store the parent in `category`. |
| Admin — categories | `CategoriesManager` | New **Shop section** picker in the modal, a colored Section column in the table, counts in the summary. A subcategory inherits its parent's section and the picker locks. |
| Admin — products | `ProductForm` | **Shop section** picker next to Category; the Category dropdown only lists categories for that shop (shared ones marked "(both shops)"). Changes re-validate the category so a piece can't be filed under the wrong shop. |
| Header nav | `navitems` | Women → Men → Shop → Collections → About → Contact, each with its own dropdown of categories. Managed in Admin → Navigation. |
| Sitemap | `src/app/sitemap.ts` | `/men`, `/women`, `/categories` added. |

Data: Jackets, Hoodies, Sweatshirts, Trousers, Shirts, Men's Shoes → men · Coats, Sweaters, Cardigans, Women's Shoes, Dresses, Women's Trousers → women · Accessories → both. Subcategories seeded: Boots, Heels & Flats (women), Derbies & Loafers, Sneakers (men); the Chelsea Boots / Derby Shoes products are filed in them.

Verified: `/men` and `/women` 200 at 1440/390 px with 0 overflow; `/categories/boots` lists the Chelsea Boots; e2e 76/0; tsc 0; eslint 0; build 0.

## Header menus are admin-controlled (2026-11-27)

- `INavItem.layout` (`auto` | `mega` | `list` | `plain`) decides how each dropdown is drawn.
  Admin → Navigation shows four style cards per item, plus **Quick add** buttons that pull
  every men's / women's / shared category into the dropdown in one click.
- Mega menu rewritten (`NavMegaMenu.tsx`): 4 photo tiles + a full "All categories" index +
  a subcategory row. A text-only menu is now a balanced two-column list instead of the
  180px sliver that wrapped "Women's Fashion" onto two lines.
- Women and Men each build their panel from their own categories (+ shared ones), matched by
  the `/categories/...` links stored on the nav item.
- Fixed: menu tiles showed "0 pieces" because the count aggregation matched `isActive` on
  products, which use `status`. Now counts published products.

## Admin panel on phones (2026-11-27)

Found by sweeping all 21 admin routes at 360 / 390 / 768 px:

| Page | Symptom | Fix |
| --- | --- | --- |
| Categories, Coupons, Pages, Admin Users, Category browser | `min-w-[…]` tables had **no scroll wrapper**, so the whole page scrolled sideways (447 px of overflow at 390) | each table now sits in `overflow-x-auto`, so only the table scrolls |
| Dashboard | stat cards forced full-width (8 cards = very long scroll) | `grid-cols-2` from the smallest screen, tighter type; long values truncate, hints clamp to two lines |
| Every page header | title + action button wrapped awkwardly | header stacks with tighter type on small screens |
| Modals | cramped at the edges | smaller outer padding on phones |

Storefront re-swept at 360 / 390 / 430 px across 24 routes: 0 overflowing routes. Admin re-swept: 0.

## Every admin page on a phone (2026-11-27)

Deep pass over the inner screens (product form tabs, order detail, category browser,
settings, shipping, footer, homepage builder, import, modals):

| Where | Problem | Fix |
| --- | --- | --- |
| Category browser | thumbnail + 56-unit-wide field column + order/save column fought for space, fields got squashed | stacks on phones, side-by-side from `sm`; order/save become one inline row |
| Order detail breadcrumb | the raw 24-char Mongo id pushed the avatar off screen | ids render as "detail", "Admin" hidden on phones, segments truncate |
| Footer link rows | label + URL inputs in one row squeezed both | stacked on phones, row from `sm` |
| Product colour picker | fixed `w-28` name field overflowed its row | full-width on phones |
| Icon-only actions (edit / delete / move) across 9 admin files | 20-24px tap targets | 40px hit area on touch, unchanged on desktop |
| Homepage hero rows | long headings clipped to one line | two lines, tighter leading |

Result: **24 admin routes at 360 px → 0 overflowing pages, 0 over-wide elements**.
Order detail verified with a real order (`SNG-2727687179`), then the test data was cleared.

## Second mobile sweep — tables get real phone layouts (2026-11-27)

The first pass fixed *overflow*. This pass fixed *usability*: several admin lists were
"responsive" only in the sense that they scrolled sideways, so on a 390 px phone you saw
2 of 6–8 columns and had to drag the table to read a phone number.

| Where | Problem | Fix |
| --- | --- | --- |
| Every shared `DataTable` page (products, orders, customers, reviews, testimonials, newsletter, activity logs) | 680 px-wide table scrolled sideways on phones | phones now render one stacked card per record — name/photo on top, every other column as a label→value line, row actions top-right; real table returns from `sm` up |
| Categories | 820 px table, 8 columns | stacked cards with section / slug / products / active / in-nav as label rows + 40 px edit, add-subcategory, delete |
| Coupons | 760 px table | stacked cards (discount, min order, usage, expiry, status) |
| Pages (CMS) | 680 px table | stacked cards (URL, status, SEO title) |
| Admin users & roles | 760 px table, role `<select>` inside a scrolling table | stacked cards, role select and status button usable with a thumb |
| Category browser → Subcategories tab | 520 px table | stacked cards (parent, slug, status) |
| Product form (edit + new) | 4 700 px tall; **Save & publish sat at the very bottom**, past every field | Publish card moved to the *top* of the form on phones (restored to the right-hand rail on desktop) **plus** a sticky bottom bar with Save & publish / Draft that follows you down the page |
| Product page → "You may also like" | a category with a single product produced an empty "More pieces coming soon" block | related products now top up from the rest of the catalogue, so the rail is never blank |

Storefront re-checked with a signed-in session: `/account`, `/account/orders`,
`/account/addresses`, `/wishlist`, `/cart` (with an item), `/checkout` — 0 overflow,
0 narrow inputs at 390 px.

Result: 12 admin list routes × 360 px and 390 px → **0 overflow, 0 sideways-only tables**.

Live verification of the second sweep (`cba416b` → production): **21 admin routes × 360 px and
390 px on https://snigdho-eight.vercel.app → 0 overflowing routes, 0 sideways-only tables**,
login state confirmed on every route (the first run accidentally measured the login page —
wait for `!pathname.startsWith("/admin/login")` before measuring).

## Two shops, every category, and the broken order tracker (2026-11-27)

### 1. Track Order / order detail: timeline overflow (reported with a screenshot)
The progress row was five equal flex columns whose labels could not wrap, so
"PENDING CONFIRMED PROCESSING SHIPPED DELIVERED" ran past the card and the last
steps were cut off. Replaced with one shared `OrderTimeline` component
(`src/components/account/OrderTimeline.tsx`):
- phones → vertical stepper, one step per line, current stage marked;
- ≥640 px → the original horizontal row, now with wrapping labels.
Used by `/track-order` **and** `/account/orders/[id]`.

### 2. Shops are named properly everywhere
`src/lib/shops.ts` is now the single source: `Men's Fashion` / `Women's Fashion` /
`Both shops`. Header menu, product form, category form, category browser, collection
cards, shop pages and the `/collections` badges all read from it (they used to say
"Men" / "Women" in some places and "Men's Fashion" in others).

### 3. Header order: Home → Women's Fashion → Men's Fashion → Shop → Collections → About → Contact
Applied to the live `navitems` rows and to `scripts/seed.ts`.

### 4. A product can belong to many categories
- Product form: pick the **Shop**, then tick **any number** of that shop's
  categories; the first tick is the *primary* (drives the URL). Each ticked
  category gets its own subcategory select.
- Model: `categories[]` and `subcategories[]` (primary `category` / `subcategory`
  kept for links and older products).
- Storefront filters now match either list, so a piece tagged Coats + Women's Shoes
  appears in both category pages (verified: chelsea boots listed under Accessories
  and Women's Shoes while both were ticked).
- Collections moved into the same "Basics" step as categories (one place to set
  merchandising), with a shop picker on each collection.

### 5. Every shop shows its own categories, subcategories and collections
- `/men` and `/women` gained a **Shop the edits** section listing that shop's
  collections (admin-managed, with shop picker).
- Admin → Category browser gained a shop switcher (All / Men's / Women's / Both)
  and shows each row's shop, so the two trees can be managed separately.
- Admin → Categories got a **New subcategory** button, a shop-aware parent picker
  and a modal title that reflects whether you are making a category or a subcategory.
- `/collections` cards now carry a Men's / Women's / Both badge.

Verification: 20 storefront routes + 22 admin routes × 360 px and 390 px →
**0 overflowing routes**; e2e **76 pass · 0 fail**; test orders wiped back to 0.

## Mobile header: account icon in, bell out (2026-11-27)

Phones showed **search · bell · bag** — the account icon was `hidden sm:block`, so
there was no way to reach the account (or sign in) from the header on a phone, and
the bell took the slot where the account belonged.

| Before (phone) | After (phone) |
| --- | --- |
| ☰ · logo · 🔍 🔔 🛍 | ☰ · logo · 🔍 👤 🛍 |

- Account is now the third icon and works at every width (tap opens the same menu
  on phones as hover does on desktop).
- Notifications moved **inside the account menu** as the first row, with the unread
  count badge; it is also listed in the mobile drawer footer ("My Account" ·
  "Notifications" · "Track Order").
- The `NotificationBell` dropdown is no longer mounted in the header (the component
  is kept for other use, but the header no longer renders two bells).

Verified: 10 storefront routes × 360/390 px → 0 overflow, header controls read
`Open menu · Search products · Account menu · Open cart`; menu opens with
`Notifications · My profile · My orders · Track order · Wishlist · Saved addresses · Sign out`;
e2e 76 pass · 0 fail; test orders wiped to 0.

## Header order and icon positions, third pass (2026-11-27)

**Menu order** (desktop nav + mobile drawer + fallback lists + `scripts/seed.ts` +
live `navitems` rows):
`Home · Shop · Men's Fashion · Women's Fashion · Collections · About · Contact`

The two shop labels are long, so the primary nav got `whitespace-nowrap`,
`gap-4 xl:gap-7` — the row stays a single line at 1024 / 1280 / 1440 px instead of
wrapping "Men's Fashion" onto two lines.

**Phone icon row** — bag and account swapped:
`☰ · logo · 🔍 · 🛍 · 👤` (desktop is unchanged: 🔍 👤 🛍).
The swap is CSS-only (`order-1` / `order-2` with `sm:order-none`), so both icons keep
their own markup, badge and dropdown. Tapping the last icon opens the account menu
with Notifications first.

Verified at 360/390 px: icon order `Search → Cart → Account`, 0 overflow, account menu
opens with "Notifications"; desktop nav order on /shop, /men and /women all read
Home · Shop · Men's Fashion · Women's Fashion · Collections · About · Contact;
e2e 76 pass · 0 fail; test orders wiped to 0.

## Category tree: every level, everywhere (2026-11-27)

The mega menu only ever printed **one** level of subcategories, so
`Women's Shoes → Boots → Chelsea Boots` silently stopped at Boots. The admin could not
create that third level either, and `/categories/<slug>` could not show it. Fixed end to end:

**Data + services**
- `getMenuData()` builds the category tree recursively, to any depth, and each parent's
  product count includes everything underneath it.
- `buildProductFilter({ category })` loads the tree once and matches the slug's whole
  subtree in `category`, `categories`, `subcategories` and the legacy
  `category`+`subcategory` pair (with ancestors), so a piece filed at depth 3 shows up on
  its own page *and* on every page above it.

**Storefront**
- Desktop mega menu: a left column of the shop's categories, then **one column per level**
  of the drill-down — Shoes | Boots | Chelsea Boots appear side by side. Resting state
  still shows four photo tiles. Category column scrolls past 24rem.
- Mobile drawer: the same tree, expandable at every level (level 1 open, deeper on tap).
- Category pages: breadcrumb now walks the full trail (Shop → Women's Shoes → Boots →
  Chelsea Boots) and an "In <category>" strip links the direct children.

**Admin**
- Categories table is fully recursive (depth badges `L3`…, indented), "Add subcategory"
  on every row, and the parent dropdown lists any category except itself/descendants.
- Product form: one subcategory select per level, so a product can be filed at any depth.

**Menu positioning**
- Dropdowns are now `fixed` at the measured bottom edge of the nav row instead of hanging
  off their own trigger. Previously "Shop" (2 lines) and "Men's Fashion" sat at different
  heights, so panels opened at mismatched heights and could hang off-screen at 1280px.

Verified: mega menu depth 3 at 1280px; drawer depth 2 at 360px; `/categories/boots` shows
the product filed under Chelsea Boots, breadcrumb + child chips correct; admin table shows
`↳ Chelsea Boots L3`; e2e 76 pass · 0 fail; 13 routes × 360/390/768 → 0 overflow.

## Mobile menu rebuilt as an accordion (2026-11-27)

The phone drawer printed every link at once: top-level items, each shop's whole category
tree and the admin "children" links in one ~3,900px flat scroll. Home sat on line one and
Shop / Men's / Women's were hundreds of pixels down, so nothing read as tappable and the
sections blurred together.

**New `MobileNav` component**
- One 48–52px row per top-level item (Home · Shop · Men's Fashion · Women's Fashion ·
  Collections · About · Contact), **only one section open at a time**.
- Plain links (Home / About / Contact) get the drawer's arrow, shop sections get +/−, so
  nothing looks like a dead label.
- Inside a section: an "All products / All of Men's Fashion" row, then the shop's own
  categories as 44px rows that expand to any depth (Shoes → Boots → Chelsea Boots), each
  with its own chevron and product count.
- Home / About / Contact no longer inherit a category tree (they used to sprout
  "Show … subcategories" buttons).
- The drawer's scroll area is `min-h-0 flex-1`, so the footer (Sign in · Notifications ·
  Track Order) is no longer pushed off-screen; it was sitting at y=844 on an 844px screen.

**Two layout bugs behind the "nothing is tappable" report**
- The header bar (`z-50`) sat *above* the drawer (`z-45`) and painted its translucent
  `bg-ivory/95 backdrop-blur` strip across the drawer's logo + close row. Its
  `backdrop-filter` layer froze that strip in Chromium, so the logo and ✕ **never
  painted** — the top ~95px of the drawer was blank. The bar is now `invisible` (and
  still non-interactive) while the drawer is open.
- Collapsed accordion panels needed `min-h-0` on the inner block, otherwise the `0fr` row
  kept its content height and every section stayed open.

Verified at 390px: 7 tidy top-level rows, Shop opens to the category list, depth 3
reachable, switching sections closes the previous one, tapping a category navigates and
closes the drawer; 13 routes × 360/390/768 → 0 overflow (also with the drawer open);
e2e 76 pass · 0 fail.

## Product card action: on tap, not on scroll (2026-11-27)

Showing the "View product" bar as every card scrolled into view turned the grid into a
wall of dark bars — the buyer asked for it to appear only on the card they actually
touch or hover, and to rise nicely from the bottom edge.

- `ProductCardReveal` now listens for `pointerdown` / `focusin` / `mouseenter` on the card
  (touch devices only) and adds `is-active`; tapping anywhere else removes it, and only
  one card can be active at a time (scoped to the `.product-grid`).
- Resting position is `translateY(calc(100% + 0.75rem))` with `opacity: 0`, so the bar
  slides up from **below** the photo's edge over 520ms `cubic-bezier(.22,1,.36,1)` while
  the second image fades in over 700ms.
- The scroll-based `is-revealed` behaviour was removed; `prefers-reduced-motion` skips
  the transition.
- Desktop is unchanged: CTA opacity 0 at rest, 1 on `:hover`.

Verified at 390px: at rest every card reads `opacity 0, translateY(47.75px)`; tapping one
card gives `opacity 1, translateY(0)` on that card only; an outside tap returns it to rest;
tapping the card still opens the product. Desktop hover still shows the bar; e2e 76/0.

## Footer socials: real TikTok mark (2026-11-27)

`socialIcon` in `Footer.tsx` mapped `tiktok` to the **Instagram** icon as a placeholder, so
a TikTok link showed Instagram's camera and the footer read as "facebook / instagram /
youtube / instagram". Added `components/shared/SocialIcons.tsx` with a proper TikTok glyph
(24px grid, `currentColor`, 1.5 stroke so it matches the Lucide marks beside it) and mapped
`tiktok` to it.

Verified on `/` at 1366px: four distinct icons, `aria-label="tiktok"` link now renders one
TikTok path; e2e 76 · 0.

## Nav caret: hidden until you need it (2026-11-27)

The boxed capsule caret was rejected — it added clutter to every row. The caret is now
**invisible at rest** and only appears on hover / while its panel is open:

- Absolutely positioned **centred under the label** (`left-1/2 -translate-x-1/2`,
  `bottom-[3px]`), so it never shifts the nav or needs extra width.
- Resting: `opacity-0 translate-y-1` · hover: fades in and rises to `translate-y-0` ·
  its panel open: stays visible and **flips 180°** (300ms, brand easing).
- No box, no border, 1.5px stroke — just the thin mark the design had before.

- `docs/LAUNCH_CHECKLIST.md` — the remaining work, grouped P0 (must fix before taking real
  orders), P1 (before announcing), P2 (nice to have), with the exact command/file for each.

## Policies, payment logos and manual payments (2026-11-27)

**Policy pages.** The footer, sitemap and Admin → Pages all linked to the bare slug
(`/shipping-policy`, `/return-refund-policy`, `/privacy-policy`, `/terms-conditions`) but the routes
only existed under `/p/…`, so all four 404'd. Four real routes now exist at the bare slugs, and the
copy was replaced with launch-ready text in `scripts/_pages.ts` (delivery charges and timelines,
7-day exchange window, COD, refund routes, what data is collected, consumer-rights framing) —
still editable in Admin → Pages. `/p/<slug>` remains the generic CMS route.

**Payment logos.** `components/shared/PaymentLogos.tsx` holds bKash, Nagad, Visa, Mastercard and a
neutral bank glyph as inline SVG — crisp at any size, no network request, no invented wordmarks.
They replaced the footer's plain "Cash on Delivery · bKash · Visa / Mastercard (coming soon)" line
with a real payment row, and they label the checkout cards.

**Manual payments (no gateway account needed).** `SiteSettings.payments` =
`{ bkash, nagad, bank }` with `{ enabled, number/account…, accountType, instructions }`, editable in
**Admin → Settings → Payments**. Checkout now offers four separate cards:

| Method | What happens |
| --- | --- |
| Cash on Delivery | unchanged |
| bKash | shop's number is shown, the shopper sends the money and types the TrxID |
| Nagad | same for Nagad |
| Bank transfer | bank name / account / branch / routing shown, shopper types the transfer reference |
| Card (Visa · Mastercard) | still gated behind SSLCommerz (`gatewayEnabled`) |

Enforcement: zod (`checkoutSchema.refine` → `paymentRef` required for bkash/nagad/bank, min 4 chars)
and `services/orders.ts` (method must be enabled in settings, reference must exist). The order stores
`paymentRef`; **Admin → Orders → detail** shows "Transaction ID … — check this against the wallet SMS,
then mark the order paid". `paymentMethod` enum extended to `bank`, and invoice labels updated.

**Verified:** checkout offers bKash + Nagad + bank + COD, bank disabled until filled in; POST without
a TrxID → `422 fieldErrors.paymentRef`; with one → `201` and the order shows `paymentMethod: bkash`,
`paymentRef: 8N7A2K4LQ1`; admin order page renders it. e2e **77 · 0**. Test orders/notifications
removed and the stock they consumed restored.

### Brand logos are owner-editable (2026-11-27)

The real vectors live in `public/payments/` (`bkash.svg`, `nagad.svg`, `visa.svg`, `mastercard.svg`)
and are rendered as plain `<img>` — no CDN, no fake redraw. **Admin → Settings → Payments → Brand
logos** stores an optional override per method in `settings.payments.logos`; empty = official
artwork, so "Official" is a reset button. Wired through `paymentLogoSrc()` in
`components/shared/PaymentLogos.tsx`.

Card networks are shown as ONE lockup (`CardNetworksLogo`: Visa | Mastercard in a single plate) on
the checkout card and in the footer. The bank row stays a neutral glyph until the owner sets a bank
— no bank's mark is implied — but they can upload their own in the same panel.

**Upload caveat:** the `/api/uploads` route refuses to write to the ephemeral `/public` folder in
production; it needs `CLOUDINARY_*`. If those keys are missing the editor now tells the owner to
paste a URL instead of failing silently. The URL field is the reliable path and was verified
end-to-end: PUT → Mongo → footer + checkout render the new file → "Official" restores the default.

### Card + bank are one block (2026-11-27, owner correction)

The owner wants Visa, Mastercard and the bank mark **together**. Checkout now renders them as a
single bordered block holding two radios — Card and Bank transfer — under one lockup
(`CardNetworksLogo` with `bankSrc`). The footer shows the same three marks in one plate next to
bKash and Nagad. Each radio still submits its own `paymentMethod` (`card` | `bank`).

Rules kept intact: Card stays disabled until SSLCommerz is configured; the Bank transfer row is
hidden entirely while the shop has no account details (a dead option is worse than no option), and
appears automatically once Admin → Settings → Payments is filled in — verified both states.

### Staff shortcut on the storefront profile icon (2026-11-27)

Staff sign in at `/admin/login`; that handler now writes **both** cookies — the admin JWT and a
storefront `snigdho_session` (role `customer`, lifetime capped at the admin 8 h) with `viewerName`
set. Result: an admin browsing the shop sees a signed-in account menu instead of "Sign in", and the
first row is **Admin panel** with a role badge (SUPER ADMIN / ADMIN / MANAGER / EDITOR / ORDERS).
Shoppers never see that row — `useSessionState()` exposes `role` from `/api/auth/session` and
`Header.tsx` renders the shortcut only when `role !== "customer"`.

It is a shortcut, not a grant: `/admin` is still guarded by middleware + `admin/(protected)/layout`
+ per-route permissions (verified: a customer hitting `/admin/dashboard` lands on `/admin/login`).
Sign out clears both cookies. Also fixed: admins were previously unable to use `/login` at all
("Admin accounts must sign in through the admin portal"), so there was no storefront session.

### Settings screen crash: partial settings documents (2026-11-27)

Symptom: `/admin/settings` showed "This screen could not load — Cannot read properties of undefined
(reading 'replace')". Cause: the saved document's `whatsapp` group was just `{ enabled: true }` — no
`number`, no `message`. `getSiteSettings()` spread groups shallowly, so the UI got a half-object and
`form.whatsapp.number.replace(...)` (the wa.me test link) threw.

Three fixes, so it cannot come back:
1. `services/settings.ts` merges **every** nested group over its fallback (colors, seo, socials,
   whatsapp, store, payments + bkash/nagad/bank/logos).
2. `SettingsManager` runs `completeSettings()` on the incoming value, so the form is total even if
   the API is wrong. The wa.me href is also null-safe.
3. `PUT /api/admin/settings` now writes one **dotted path per leaf** instead of `$set`-ing whole
   groups — a save can no longer delete siblings it did not mention (previously saving the WhatsApp
   tab could wipe `payments.bank`, `logos`, etc.). Verified: save keeps bkash number, logos and store
   announcement intact.

Data repaired: `whatsapp` = `{ number: "01302393194", enabled: true, message: "Assalamu alaikum, ami
ekta product somporke jante chai." }`.

### Footer payment row recomposed (2026-11-27)

The row grew one badge at a time and ended up ragged: plates sized to each logo (73px / 52px / 46px /
130px), a "CASH ON DELIVERY" caption that wrapped onto two lines, and the last plate sitting under
the floating WhatsApp button on phones.

Now: `PaymentPlate` gives every mark the same 32px height and a minimum width, the caption is a
single "WE ACCEPT" label (hidden below `lg`), Cash / bKash / Nagad sit together, a hairline separates
the card lockup (Visa · Mastercard · bank), and the row is centred on its own line on phones with
`pb-20` so the corner button can never cover it. Desktop keeps one line, right-aligned with
`md:pr-24`. Verified at 1440 / 768 / 390 / 360 px — no overlap with the WhatsApp button, no wrapping.

### Category strip: no orphan card, no empty half-row (2026-11-27)

The homepage "Shop by Category" grid rendered up to 24 tiles **plus** an appended "View all" card, so
on a 6-column desktop grid that lone card sat on a fresh row with five empty slots next to it.

Now (`CategoryStrip` in `components/homepage/Sections.tsx`):
- the section's own `limit` is honoured (Admin → Homepage → Featured Categories; DB value set to 12);
- the tile count is rounded down to a **full desktop row** (6) — or a full tablet row (3) when there
  are too few — so no half-empty last row;
- the trailing "View all" card is gone; the "ALL CATEGORIES (+N)" link in the heading already does
  the job;
- categories **with** a photograph sort first, slugs are de-duplicated, and a tile with no image is a
  warm gradient block instead of a washed-out card with the name printed twice.

Verified screenshots at 1440 / 1024 / 390 px.

### Payments tab rebuilt as a control panel (2026-11-27)

Each method is now its own card with **its logo, its name, an On/Off switch and its own fields**:
bKash (number, account type, note), Nagad (same), Bank transfer (bank/account/branch/routing/note),
Card (Visa · Mastercard, wired to `store.gatewayEnabled`). Every card ends with a one-line status —
"Live at checkout", "Add a number to make it live", or "Hidden from checkout". Brand logos for all of
them are editable in the same tab (upload or URL, "Official" resets).

Storefront behaviour matches the switches: a wallet that is off, or has no number, is **not rendered
at all** (it used to linger as a greyed "not available yet" card). The grid stays 2 × 2 — one live
wallet pairs with the Card/Bank block; two live wallets push that block to a full-width row.
Verified bKash off → only Nagad + Card/Bank show.

Brand marks stay the real vectors in `public/payments/` (bKash বিকাশ wordmark + bird, Nagad নগদ mark,
Visa, Mastercard) — nothing redrawn.

### Checkout grid: bank fills the empty slot (2026-11-27)

Owner's call: Cash · bKash / Nagad · **Bank** fills the 2 × 2, with the card as a slim full-width
footnote underneath (it is the only method still waiting on the gateway). Bank transfer appears the
moment an account number is saved — no switch hunting.

Also fixed a real bug found while testing this: `onSubmit` sent **every** non-COD order to
`/api/payments/sslcommerz/initiate`, so a bank-transfer order was created and then the shopper was
dumped on the SSLCommerz sandbox page. Only `paymentMethod === "card"` hands off to the gateway now;
manual payments go straight to `/order-confirmation`. Verified: bank order → SNG-6783871522
confirmation page, reference field required and accepted.

## Floating WhatsApp button (2026-11-27)

Every storefront page now carries a green WhatsApp button, bottom-right, that opens a chat with the
shop in one tap.

- `components/shared/WhatsAppButton.tsx` — mounts once in `(store)/layout.tsx`, so it covers the
  home page, shop, products, cart, account and policies but never the admin panel (it also checks
  `usePathname()`). 52 px disc on a phone, 56 px on desktop; the label slides out on hover/focus.
- Link is `https://wa.me/<number>?text=<encoded greeting>`: WhatsApp app on a phone, WhatsApp Web on
  desktop. Numbers are normalised — Bengali digits (০-৯) converted, `+`, spaces, dashes and brackets
  stripped — then a leading `0` becomes `88…`, so `01712 345678`, `+8801712345678` and Bengali
  digits all resolve to the same chat.
- The number is **editable in Admin → Settings → WhatsApp** (`SiteSettings.whatsapp = {number,
  enabled, message}`): number, the pre-filled greeting and an on/off switch. Empty number falls back
  to `SiteSettings.phone`. Zod schema extended so the PUT accepts it.
- Verified locally: saved `01612345678` + a custom greeting in admin → storefront href became
  `https://wa.me/8801612345678?text=Assalamu%20alaikum!...`; DB write confirmed through the API.

## Keyless delivery to the owner's Gmail (2026-11-27, later same day)

You said no API keys, no paid provider — the enquiry just has to land in the Gmail.
So the shop alert now goes through **FormSubmit**, a keyless relay:

- `src/lib/email.ts` → `contactInbox()` = `CONTACT_INBOX` || `ADMIN_ALERT_EMAIL` || `marufsalauddin76@gmail.com`;
  a **FormSubmit branch runs before the SMTP branch**, only when the recipient is that inbox.
  It posts `_subject`, `_template=table`, `_captcha=false`, `ReplyTo` and a flattened plain-text
  body to `https://formsubmit.co/ajax/<inbox>` with `Origin`/`Referer` set to the site — without
  those headers FormSubmit answers “open this page through a web server”.
- `services/contact.ts` → `shopInbox()` ignores **placeholder** addresses from seed data
  (`hello@snigdho.com` etc., see `isPlaceholderEmail`) so an enquiry can never be routed to a
  mailbox nobody owns; it falls through to the owner's Gmail.
- Every message now stores `deliveryNote` (`shop emailed · customer failed: …`), shown in the
  admin thread as “Mail delivery — …”, so the inbox tells the truth about what left.
- **One manual step:** FormSubmit mails a one-time *Activate Form* link to that Gmail. Until it is
  clicked the relay answers “This form needs Activation”. Deliberate: the site never claims a mail
  that did not leave.
- Customer acknowledgement + admin replies still need a real provider (`RESEND_API_KEY` / `SMTP_*`)
  — a relay can only deliver to the address that owns the form.

**Form validation, same session:** the customer saw only a toast (“Please check the highlighted
fields”) for a short message. `ContactForm.tsx` now mirrors the API rules (name ≥2, valid email,
subject ≥2, message ≥10) with an inline error under each field — shown while typing and always
after a failed submit; the message rule even counts the remaining characters. No request is made
until the form is valid (verified: 0 POSTs on invalid submit, inline “8 more characters”).

## Contact form actually delivers (2026-11-27)

The form returned `201` and showed a green toast, but the handler only wrote to Mongo —
no email, no admin screen, so enquiries were invisible and nothing arrived anywhere.

**Now**
- `services/contact.ts` owns the flow: store → email the shop (with `reply-to` set to the
  customer) → email the customer an acknowledgement quoting their message.
- `sendEmail()` gained `replyTo` (Resend `reply_to` + SMTP `replyTo`) and honours
  `RESEND_BASE_URL` so the send path can be exercised against a local stub in tests.
- The customer is told the truth: `delivery.customer === "emailed"` shows
  “A copy is on its way to your inbox”, otherwise “Received and saved for the team”.
- **Admin → Messages** (new, under Commerce): inbox with New / Read / Replied / Closed
  tabs, search, unread badge, thread view, one-click reply that emails the customer and
  logs the reply on the thread, close and delete. Opening a message marks it read.
- Dashboard gained a **New messages** stat card.
- Permissions: `messages:read` / `messages:write` (super admin, admin, manager; editors
  read-only).

**Verified** (with `RESEND_BASE_URL` pointed at a local stub, i.e. the production send
path): a contact POST stored the message and sent **two** mails — “New enquiry — Size
exchange” → hello@snigdho.com with `reply_to` sadia@example.com, and the acknowledgement
to sadia@example.com with `reply_to` hello@snigdho.com. An admin reply sent a third mail
(“Re: Size exchange”) and the thread showed both the original and the reply; the row moved
to REPLIED. Without mail configured the reply is refused with a clear message instead of
pretending. e2e 76 · 0.

---

## Couriers — one book, one click (2026-11-27)

The shop had no courier concept at all: parcels left the studio and the only trace was a
free-text admin note, so “which courier took this, what did it cost” lived in the owner's
head. The ask was a single admin section that holds every courier account **and** books a
parcel in one click.

**Now**
- **Admin → Couriers** (Commerce group, `couriers:write` — super admin, admin, manager,
  order manager). Three stat tiles (partners / parcels sent / courier spend), partner cards
  with logo, hotline, per-parcel delivery charge, COD fee, coverage, edit / delete / pause,
  plus a quick-add row of suggestions (Steadfast, Pathao, Sundarban, RedX, own rider) so the
  first partner takes one press.
- **Waiting to go out** — pending / confirmed / processing orders with no courier, each row
  carrying a button per active partner. One press books the parcel and the row disappears.
- **Hand-over ledger** — every parcel that has left, newest first: order, customer, courier,
  clickable tracking, date, courier cost. Month-end settlement needs no other screen.
- **Order screen** gained a `Courier` panel: the same one-click partner buttons, an optional
  tracking-code field (blank ⇒ generated from the order number's last 8 digits), the current
  partner with a “Track parcel” link, and a re-book option if the wrong courier was pressed.
- `POST /api/admin/orders/[id]/courier` resolves the partner, builds `trackingUrl` from the
  partner's `trackingUrlPattern` (`{code}` placeholder), moves the order to `shipped`
  (never backwards from delivered / returned), writes a timeline line
  (“Handed to Steadfast — 03525858”), logs the activity and notifies the customer.
- Nothing is seeded — the owner adds his own partners.

**Follow-up (same day)** — the courier is now visible outside admin too: **/track-order**
shows a “Courier · consignment” strip with a “Track with Steadfast” deep link, the account
order page lists the courier + tracking link, the printable invoice carries
`Courier: Steadfast · 03525858`, and the couriers screen collapses to cards on a phone
(0 px overflow at 390 px — the queue and the ledger each get a tap-friendly card layout).

**Verified** — Playwright against a production build: added “Steadfast” from the quick-add,
pressed its button on a pending order, order flipped to SHIPPED with tracking `03525858` and
the timeline line; the ledger row and the stat tiles updated, and the queue emptied. e2e 77 · 0.

---

## Checkout grid: bank takes the empty slot beside the wallets (2026-11-27)

The owner circled the empty half-row under bKash/Nagad and asked for **bank transfer** to sit
there instead of being pushed to the end of the grid. The old layout also let the card
footnote span the whole row, which is what forced the hole in the first place.

**Now**
- Order is **Cash · bKash · Nagad · Bank · Card** — bank always slots in immediately after the
  wallets, so with both wallets live the grid reads 2 × 2 with no gap.
- The card tile closes the grid and **spans the row only when the total tile count is odd**
  (`1 + wallets + bank + card`), so every combination stays composed:
  both wallets + bank → 5 tiles, card spans; both wallets, no bank → 4 tiles; one wallet +
  bank → 4; one wallet only → 3, card spans. Verified at 1200 px by measuring every tile's
  x/width: no cell is ever left stranded.
- When a wallet is switched off in Admin → Payments, the surviving wallet moves up into the
  first column, so the grid never starts with a half-empty row either.
- Mobile (390 px): one straight column, bank details block opens under the selected tile, 0 px
  horizontal overflow.

---

## Everything with an on/off switch now really switches off (2026-11-27)

The owner's report: *"admin a je on/off ar button ase, oikhane off korle jeno user site theo o gula
hide hoye jay."* Audit found the switches meant different things per screen — some hid an item
instantly, some only acted on the storefront after a cache window, and two were not wired at all.

**Fixed**
- **Checkout grid composition** — bank took the empty slot but the grid still stranded cells. Rule
  is now: the card tile spans the row exactly when it alone would be left in the last row
  (`tiles above it` is even). Verified across all four combinations at 1200 px by measuring every
  tile's x/width: 5 tiles → 2·2 + full-width card · 4 tiles → 2·2 · 3 tiles → 2 + full-width card.
- **Cache tags on every content API.** Hero slides, homepage sections, testimonials, banners had
  `tags: []`, and `getBanners` / `getCollections` / `getMenuData` were not cached readers at all —
  so a switch-off could take up to a minute to leave the storefront. Now each admin write drops the
  tag its reader holds (`content:hero`, `content:sections`, `content:testimonials`,
  `content:categories`, `content:collections`, `content:menu`, `content:nav`).
- **Cash on Delivery** — the tile no longer lingers greyed when switched off (same rule as the
  wallets). The form drops onto the first real method instead of submitting `cod`, the footer row
  stops advertising it, and the checkout subtitle stops promising it.
- **Footer payment row is built from the live switches** — a wallet or the card/bank lockup that is
  off is no longer printed for shoppers.
- **Card footnote copy** follows what exists: it no longer says "use Cash on Delivery" when COD is off.
- **Admin → Pages** publish switch and **Admin → Coupons** switch confirmed working (coupon API
  refuses a switched-off code; an unpublished CMS page stops resolving).

**Verified** (real admin session, real PATCH calls, storefront re-read after each):
hero slide 3→2 with the hidden heading gone · hidden nav item gone from the header · testimonial
gone from the homepage · `Jackets` gone from the header menu and /shop but back on restore ·
`Quiet Neutrals` gone from /collections · homepage banner gone · unpublished product gone from
/shop and its URL · switched-off coupon refused · WhatsApp button hidden · announcement bar hidden.
e2e 77 · 0.

## Bank tile no longer depends on a filled-in account (2026-11-27, last fix)

The owner switched **Bank transfer** on in Admin → Payments and still saw a four-tile grid: the
tile was gated on `accountNumber`, so a switched-on method could silently stay invisible. That is
the same broken promise as the greyed-out wallet.

**Now** the switch alone decides. With COD + bKash + Nagad + Bank on, the grid is
**2 · 2 · card spanning the row** exactly as the owner laid it out, and if the account details are
still blank the panel under the tile says so in one line ("we will send them on WhatsApp") instead
of the tile disappearing. Footer reads the same switch.

**Verified** at 1200 px, three states measured: bank off → 2·2; bank on with an empty account →
2·2 + full-width card; bank on and filled → 2·2 + full-width card. e2e 77 · 0.

## Orders list: hand over + print the invoice without opening the order (2026-11-27)

The owner wanted two things straight off **Admin → Orders**: pick any incoming order and send it to
whichever courier he chooses **in one click**, and get that order's invoice to print / PDF from the
same screen.

**Now**
- Every row carries a **Courier** cell: one button per active partner (`↦ Steadfast`). One click
  books the parcel — the row reloads showing the courier and its tracking code — with a toast
  confirming `SNG-… → Steadfast · 03525858`. If the order already went out, the cell shows the
  courier + tracking and offers **Re-book** with the other partners (wrong-partner fix).
  Delivered / cancelled rows show — instead of a button.
- The partner list rides along with the orders page payload (`/api/admin/orders` → `couriers`), so the
  buttons work on the first paint with no extra request; `DataTable` gained an `onData` hook for it.
- Every row carries an **Invoice** cell: **Print** (opens the sheet in a new tab) and **PDF**
  (same sheet, auto-opens the browser's print dialog with *Save as PDF* preselected, so it can be
  printed and put in a bag).
- No courier saved yet → the cell links straight to **Admin → Couriers** instead of showing nothing.

**Verified** — Playwright against a production build with two live orders: 5 rows rendered with a
`STEADFAST` button each, one click flipped the row to SHIPPED with tracking `90826696` and the
Re-book affordance appeared; `?download=1` invoice contains the order number and the autoprint
hook while the plain invoice URL does not. e2e 77 · 0.

## Admin manual in Bangla, inside the panel (2026-11-27)

The owner asked for the whole workflow written out in full Bangla so he can read it once and then
manage the shop himself — "কুরিয়ার অ্যাড করব কীভাবে, সব কীভাবে ম্যানেজ করব".

**Now**
- **Admin → Guide (বাংলা)** (Settings group, opens in a new tab): ten sections — the admin menu map,
  adding a courier field-by-field, one-click hand-over from the orders list and from the order
  screen, re-booking, the couriers ledger, invoice print/PDF, order statuses, the five-step daily
  routine, changing payment numbers, common mistakes, and a short Q&A. Every field name is quoted
  exactly as it appears on screen so the steps can be followed without guessing.
- Self-contained HTML (`admin-guide-bn.html`, also served at `/guide/index.html`) with a bundled
  Bangla webfont (`public/fonts/NotoSansBengali.ttf`, 225 KB) so it renders properly on any phone
  or laptop — no Google Fonts dependency.
- Also produced as a print-ready PDF: `SNIGDHO-admin-guide-bangla.pdf` (workspace root), with a
  **Print / PDF** button on the guide screen.
- Phone layout checked: 0 px horizontal overflow at 390 px, tables scroll inside their own box.

## Scroll motion: the page moves as you scroll (2026-11-27)

The owner asked for the site to feel premium and alive while scrolling — "site e gele dynamic,
sundor scroll hoy, valo lagar moto animation". (An earlier attempt — cards revealing on every scroll
tick — was rejected as twitchy, so this one is deliberately quiet: long easing, small distances,
one pass each.)

**Now**
- `components/shared/ScrollMotion.tsx` — ONE IntersectionObserver and ONE passive scroll/rAF loop for
  the whole page (not a listener per element), rebuilt on client-side navigation.
- **Reveal**: sections and headings lift 26 px and fade in the first time they enter the viewport;
  their children (`data-reveal-child` — category tiles, product cards) follow 70 ms apart.
- **Parallax**: the hero photo drifts at 0.07, the banner photo at 0.09 with a 1.05 → 1 depth zoom,
  composed in a single transform (an earlier version wrote scale and translate from two loops and the
  last writer won, so the drift silently did nothing).
- **Dynamic headline**: each word of the hero headline rises out of its own overflow-hidden line box,
  60 ms apart, and replays when the carousel advances; the active hero photo breathes (18 s,
  1.04 → 1.075).
- Not one pixel of layout shift: transforms/opacity only, `will-change` set, animation paused on a
  hidden tab.
- **Accessibility**: under `prefers-reduced-motion: reduce` nothing animates and every reveal target
  is forced visible (verified: 0 elements left hidden). With JS off, nothing is hidden either — the
  `motion-ready` class is only added by JS.

**Verified** — production build, 1440 px: word-rise spans present, 0 → 2 sections revealed on the
first scroll and 12 of 14 by the bottom of the page, banner parallax transform non-identity
(`-6.26px`) once in view, reduced-motion context leaves 0 hidden elements, 390 px phone has 0 px
overflow. e2e 77 · 0.

## Request 18 — product card arrival (done)

- `ScrollMotion.tsx`: `stagger()` measures each card's `offsetTop` and gives a **per-row** delay
  (`--reveal-delay` = column × 90 ms, capped at `columns-1`), re-measured 900 ms after mount and on resize.
  Cards are observed by their own class (`.card-anim`), not through their section, so a grid far below the
  section top still arrives.
- `ProductCard.tsx`: `card-anim` on the `<article>`, photo pair wrapped in `.card-photo`, info block `card-info`.
- `globals.css`: card rises 26 px + fades (0.9 s); photo wrapper settles 1.05→1 (1.2 s); hover = card −4 px and
  photo 1.045. **Owner rejected** the extra effects (curtain clip-path, blur, info-block delay, sheen sweep) as
  "nosto / kado nistheke jhump" — keep the arrival plain, the wave comes from the per-row delay only.
  ⚠️ Never put a transform on the product `<img>` from custom CSS — it kills `group-hover:scale-[1.04]`.
- Reduced motion / JS-off: everything visible, no transitions (verified).

## Request 19 — filters must not reload the page (done)

Symptom: ticking any filter pushed a new URL and Next re-rendered the whole route — skeleton flash,
page back to the top, so choosing three sizes threw the visitor to the top three times.

- New `src/components/products/CatalogueBrowser.tsx`: the first page still renders on the server;
  every later filter change is a `fetch("/api/products?…")` that swaps only the grid. The filter state
  lives in that component, and the address bar is updated with `history.replaceState` (no router push,
  so no re-render/skeleton) — reload or share the URL and the same results come back.
- `ProductFilters.tsx` is now controlled (`search` / `onSearchChange`): no `router.push`, no
  `useTransition`. On phones the sheet locks the page with `position: fixed` + a captured scroll offset
  and closes the moment a filter is picked, so the visitor lands where they were.
- `Pagination` gained `onNavigate`/`onPrefetch` (buttons that swap the grid, then bring the grid top
  into view) while plain links stay the fallback.
- `ScrollMotion`: a `MutationObserver` reveals cards that appear after the first paint, so a filtered
  grid is never stuck at `opacity: 0`.
- `/api/products` now accepts `sizes` and `colors`; the API's `{ ok, data }` envelope is unwrapped
  client-side (silently reading `.products` off the envelope once emptied the whole page).

## Request 20 — 3D / cinematic layer, homepage first (done)

Owner showed two reference shorts (luxury 3D handbag site, cinematic clothing site) and asked for
the same feel on the homepage, light enough to stay fast.

- New `src/components/shared/Tilt3D.tsx` — no engine, no dependency (~5 KB gzip):
  - `[data-tilt]` cards lean toward the cursor (`--tx/--ty`) with a `--px/--py` highlight; delegated
    pointer events (one listener per page), cleared on leave.
  - each section holding cards becomes a `.tilt-scene` (perspective 1400px, one vanishing point).
  - `[data-hero-3d]` receives a damped `--mx/--my` that drifts the hero photo, its backing ivory
    plane (opposite direction) and the "The Winter Edit" caption badge at different depths.
  - off entirely on touch-only devices and under `prefers-reduced-motion`.
- Hero: photo panel = parallax wrapper (outer) + `hero-3d-layer` (inner), backing `hero-3d-plane`,
  floating caption card. Mobile hero gained scroll parallax + depth zoom instead of pointer tilt.
- Cards / category tiles / collection cards / banner carry `data-tilt`; product card has a
  `.card-glare` highlight. Transform stays on the card, never on the `<img>` (hover zoom intact).
- Measured: home load 424 ms, LCP 348 ms, 388 KB total (190 KB fonts, 196 KB images), 0 JS bytes for
  the 3D layer; phone: no tilt, no overflow; reduced-motion: no transforms.

## Request 21 — security & production hardening audit (done)

Checkpoint: branch `security/hardening-audit` on top of `55b35e8`.

**Fixed**
1. **Session revocation** — `User.tokenVersion`; a JWT alone is no longer enough. `readSession()` now
   verifies the token *against the DB* (token version, `isActive`, live admin role), so sign-out,
   password change/reset, admin deactivation and role changes kill open sessions instantly.
2. **Logout** clears the cookie *and* revokes; admin sign-out also ends the storefront session.
3. **Password change / reset** revoke every other device and re-issue the current one.
4. **Super-admin protection** — the last active Super Admin can no longer be demoted (delete already
   had this guard).
5. **Error hygiene** — `guard()` never returns `error.message`; only deliberate `ApiError`s are shown,
   everything else becomes a generic 500 with the real error kept in the server log. Registration no
   longer echoes arbitrary messages.
6. **Query hardening** — `/api/products` validates `page/limit/minPrice/maxPrice` (NaN used to reach
   Mongo) and whitelists `sort`; `/api/search` bounds `limit`.
7. **Rate limits** — search 120/min, catalogue 600/min per IP; the limiter map is now bounded
   (10k keys) and sweeps expired windows.
8. **Upload hardening** — magic-byte sniffing (JPEG/PNG/GIF/WEBP/AVIF); the stored extension comes
   from the sniffed type, never the client filename (stored-XSS fix for the local fallback).
9. **Headers** — CSP (self + the CDNs actually used, `frame-ancestors 'self'`, `object-src 'none'`),
   HSTS 1y preload, Permissions-Policy, COOP; `/admin/*` and `/api/*` are `no-store`.
10. **SSLCommerz** — payment initiation now checks order ownership (guests may only pay guest
    orders); IPN/callback parse malformed bodies safely instead of throwing.
11. Body-size guard (256 KB) on JSON APIs; removed 3 unused imports (ESLint now clean).
12. Dependency bumps: nodemailer 10.6, sharp 0.35.6, postcss 8.5.35.

## Request 22 — Longines-style motion & layout polish (done)

Reference: longines.com homepage. Four moves re-cut in the SNIGDHO palette (no redesign):

1. **`mask-reveal`** — each hero slide is uncovered bottom→top (`clip-path` keyframe) instead of a
   plain cross-fade, so a slide change reads as a curtain lifting.
2. **`ken-burns`** — 18 s drift/zoom loop on the active hero photo (desktop + mobile), replacing the
   old one-shot `hero-breath`.
3. **`rule-draw-grow`** — the hairline beside the eyebrow draws itself as each slide's copy appears.
4. **`[data-unmask]`** — category tiles, collection banners and the mid-page banner unmask on scroll
   (clip-path, GPU only, staggered by `--reveal-delay`). Wrapped images are observed through their
   parent because a clipped absolutely-positioned box can be invisible to IntersectionObserver — plus
   a scroll-tick fallback so a picture can never stay clipped.

All four are transform/clip-path/opacity only, and all are disabled under `prefers-reduced-motion`
(verified: 0 clipped elements, no animation).

## Request 23 — the Longines details that were still missing (done)

Owner reported the first pass "did not look added". Four things were genuinely absent and are now in:

1. **TV-static page dissolve** — `PageDissolve` (client, ~1 KB, mounted once in the store layout).
   Every internal link click plays a cream sheet that breaks up into static (`staticDissolve`,
   0.62 s, stepped) exactly like Longines' page transition. Never on first paint, never on
   external/new-tab/hash/download/API links, never under `prefers-reduced-motion`, and never twice
   in a row. (First attempt re-ran its effect per route, so the sheet was never cleaned up — fixed
   by mounting once and clearing leftovers.)
2. **Open-corner caption card** — `.curve-frame` (bracket corners drawn with two pseudo-elements) on
   the banner photo, riding the 3D badge plane. This is the Longines "Read more" card.
3. **Word-by-word headline reveal outside the hero** — banner and collection-lead titles now use the
   same `.word-rise` gesture as the hero, so the editorial headings animate on arrival.
4. **Editorial index + framed photos** — `01` index marker on the lead collection card and a hairline
   inner frame on every category tile (fades in on hover).
