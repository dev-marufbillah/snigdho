# Admin guide — SNIGDHO FASHION

Sign in at **`/admin/login`** with the super admin credentials created by the seed
script. The dashboard lives at `/admin/dashboard`; visiting `/admin` redirects
there, and any admin URL while signed out redirects to the login page.

---

## 1. Roles and permissions

Every action is checked on the server; the sidebar simply hides what you cannot use.

| Permission | super_admin | admin | manager | editor | order_manager |
| --- | :-: | :-: | :-: | :-: | :-: |
| dashboard:view | ✓ | ✓ | ✓ | ✓ | ✓ |
| products:read / write | ✓ | ✓ | ✓ | ✓ | read |
| categories:read / write | ✓ | ✓ | ✓ | ✓ | — |
| collections:write | ✓ | ✓ | ✓ | ✓ | — |
| orders:read / write | ✓ | ✓ | ✓ | — | ✓ |
| customers:read / write | ✓ | ✓ | ✓ | — | ✓ |
| coupons:write | ✓ | ✓ | ✓ | — | — |
| content:write | ✓ | ✓ | ✓ | ✓ | — |
| homepage:write | ✓ | ✓ | ✓ | ✓ | — |
| navigation:write | ✓ | ✓ | ✓ | ✓ | — |
| pages:write | ✓ | ✓ | ✓ | ✓ | — |
| content:write (banners · testimonials) | ✓ | ✓ | ✓ | ✓ | — |
| reviews:write | ✓ | ✓ | ✓ | ✓ | — |
| newsletter:read | ✓ | ✓ | ✓ | ✓ | ✓ |
| shipping:write | ✓ | ✓ | ✓ | — | — |
| settings:write | ✓ | ✓ | ✓ | — | — |
| admins:write | ✓ | — | — | — | — |
| logs:read | ✓ | ✓ | — | — | — |

Only a **super_admin** can create admins or change roles. You cannot change your own
role or deactivate yourself, and the last active super admin cannot be deleted.

---

## 2. Daily workflow

### Orders

1. **Orders** lists every order with search (order number, name, phone, email), status filter and pagination.
2. Open an order to see items, customer, address, totals and the status timeline.
3. Move it along **pending → confirmed → processing → shipped → delivered**. Each change appends to the timeline and is recorded in activity logs.
4. Use **internal notes** for courier/tracking comments — customers never see these.
5. **Print invoice** opens a print-ready A4 sheet (browser print / save as PDF).
6. **Cancel** or **Return** puts the stock back into inventory exactly once.
7. Payment status (unpaid / paid / refunded) is separate from fulfilment status.

### Products

* **New product**: name, slug (auto from name), SKU, category/subcategory, collections, price, compare-at price, description, images (drag or paste a URL), colours, sizes, and a variant row per size/colour with its own stock. Product stock is the sum of variant stock and updates automatically.
* Toggle **active / featured / new arrival / best seller**, add tags, and fill the SEO tab.
* **Duplicate** clones a product as a draft (slug and SKU suffixed, stock zeroed) — handy for colourways.
* Filtering the product list by `?stock=low` shows anything at or below the low-stock threshold from settings.

### Categories & collections

Categories support a parent (subcategories) plus ordering, nav visibility and SEO.
Collections are curated groups shown at `/collections/[slug]` and on the homepage.

### Homepage builder

* **Hero slides** — eyebrow, serif heading, subtitle, image, primary/secondary buttons, order, visibility. The first viewport shows only the hero; nothing else is injected there.
* **Sections** — toggle visibility and reorder featured categories, new arrivals, best sellers, collections, banner, offer strip and newsletter. Order here is the order customers see.

### Content

* **Navigation** — top-level items with optional dropdown children, ordering and visibility.
* **Footer** — column titles with links, copyright and social handles.
* **Pages** — the CMS behind `/p/[slug]`, `/about`, `/contact`, `/faq` and the policy pages. Unpublished pages fall back to their built-in default copy.
* **Banners** — promotional images with placement and order.
* **Reviews** — approve, reject or delete; approving recalculates the product's average rating and count.
* **Testimonials** — customer quotes for the homepage testimonials section: name, location, quote, 1–5 stars, display order and visibility.

### Commerce settings

* **Coupons** — percentage or fixed amount, minimum order, maximum discount, total and per-customer usage limits, category/product scoping and a start/expiry window.
* **Shipping** — inside/outside Dhaka charges, free-shipping threshold, per-district overrides, delivery estimate text and return window. Checkout quotes read these values, so changing them takes effect immediately.
* **Store settings** — site name, contact details, currency, timezone, brand colours, default SEO/OG, social links, COD toggle, guest checkout, low-stock threshold, order prefix and the announcement bar.
* **Customers** — search customers, view order counts and lifetime value, activate or deactivate accounts.
* **Newsletter** — subscriber list with deactivate/delete and CSV-friendly export of the visible rows.
* **Admin users** — create admins, assign roles, activate/deactivate, remove.
* **Activity logs** — every create/update/delete with the actor, entity and timestamp.

---

## 3. Media

Upload images through any image field. With Cloudinary configured, files are stored
in the configured folder and served from Cloudinary's CDN; without it, development
falls back to local disk (`public/uploads`) which does **not** persist on Vercel.
Recommended: 1600×2000 for hero and editorial images, 1000×1250 for products, under 500 KB each (WebP/JPEG).

---

## 4. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| Redirected to `/admin/login` in a loop | Session cookie missing/expired or `AUTH_SECRET` changed — sign in again |
| "You do not have permission" | Your role lacks that permission; ask a super admin |
| Storefront does not show a change | Confirm the record is active/visible and published, then hard-refresh (pages are dynamic but the browser may cache) |
| Cannot add to cart / "out of stock" | Variant stock is zero — edit the variant stock in the product form |
| Checkout shows an unexpected delivery charge | Review Shipping settings, including district overrides and the free-shipping threshold |
| Upload button errors | Cloudinary credentials missing in production, or file over 5 MB / wrong format |
