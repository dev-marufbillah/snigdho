# Database guide — SNIGDHO FASHION

MongoDB 6+ via Mongoose 8. All schemas, interfaces and indexes live in
`src/models/index.ts`; connection pooling is in `src/lib/db/connect.ts` (a global
cached connection so hot reloads and serverless invocations reuse one pool).

---

## 1. Choosing a database

### Option A — MongoDB Atlas (recommended for production)

1. Create a free/shared cluster at <https://cloud.mongodb.com>.
2. **Database Access** → add a user with *Read and write to any database*.
3. **Network Access** → allow `0.0.0.0/0` (Vercel serverless IPs are dynamic) or restrict to your ranges.
4. **Connect → Drivers** → copy the `mongodb+srv://…` string into `MONGODB_URI`, appending the database name:

```
mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/snigdho?retryWrites=true&w=majority&appName=snigdho
```

URL-encode special characters in the password (`@` → `%40`, `#` → `%23`).

### Option B — local mongod (development)

```bash
mkdir -p .mongodb/data
mongod --dbpath ./.mongodb/data --port 27017 --wiredTigerCacheSizeGB 0.25
# MONGODB_URI=mongodb://127.0.0.1:27017/snigdho
```

The `--wiredTigerCacheSizeGB` flag keeps memory use low on small machines.

---

## 2. Collections

21 collections, all with `timestamps: true` and `versionKey: false`.
(`orders`/`orderStatuses` share one model; `wishlists` live on `users.wishlist`.)

| Collection | Model | Key fields | Relationships |
| --- | --- | --- | --- |
| `users` | `User` | name, email (unique, lowercase), passwordHash (`select:false`), role, isActive, wishlist[], lastLoginAt, resetTokenHash (`select:false`) | wishlist → `products` |
| `addresses` | `Address` | user, label, fullName, phone, district, city, area, address, isDefault | user → `users` |
| `categories` | `Category` | name, slug (unique), description, image, parent (self-ref for subcategories), order, isActive, showInNav, meta fields | parent → `categories` |
| `collections` | `Collection` | name, slug (unique), description, image, isFeatured, order, isActive, meta fields | — |
| `products` | `Product` | name, slug (unique), sku (unique), description, shortDescription, price, compareAtPrice, cost, images[], colors[], sizes[], variants[] (size+color+sku+stock+price), category, subcategory, collections[], tags[], stock (denormalised sum), isActive, isFeatured, isNewArrival, isBestSeller, ratingAverage, ratingCount, soldCount, SEO fields | category/subcategory → `categories`, collections → `collections` |
| `orders` | `Order` | orderNumber (unique), trackingCode, user (null for guests), customer{name,email,phone}, items[] (product snapshot), shippingAddress, subtotal, discount, shippingCharge, total, couponCode, paymentMethod, paymentStatus, status, statusHistory[], adminNotes, stockRestored, deliveredAt, cancelledAt | user → `users`, items.product → `products` |
| `coupons` | `Coupon` | code (unique, uppercase), type (`percentage`/`fixed`), value, minOrder, maxDiscount, usageLimit, usedCount, perUserLimit, categories[], products[], startsAt, expiresAt, isActive | categories/products refs |
| `reviews` | `Review` | product, user, name, rating (1–5), title, comment, isApproved, isVerifiedPurchase | product → `products`, user → `users` |
| `carts` | `Cart` | user/guestToken, items[], updatedAt | server-side cart mirror |
| `wishlists` | — | stored on `users.wishlist` (plus client mirror) | — |
| `heroslides` | `HeroSlide` | eyebrow, title, subtitle, image, primaryCta{label,href}, secondaryCta, order, isActive | — |
| `banners` | `Banner` | title, subtitle, image, href, placement, order, isActive | — |
| `homepagesections` | `HomepageSection` | key, title, subtitle, order, isVisible, settings | — |
| `navitems` | `NavItem` | label, href, order, isActive, children[] (dropdown) | self parent → `navitems` |
| `footers` | `Footer` | column groups (title + links[]), copyright, socials | — |
| `pages` | `Page` | title, slug (unique), content, excerpt, isPublished, showInFooter, meta fields | — |
| `sitesettings` | `SiteSettings` | singleton: siteName, contact, currency/country/timezone, colors, SEO defaults, socials, store behaviour flags | — |
| `shippingsettings` | `ShippingSettings` | singleton: insideDhaka, outsideDhaka, freeShippingThreshold, districtRates[], estimatedDelivery, returnWindowDays | — |
| `newslettersubscribers` | `NewsletterSubscriber` | email (unique), name, isActive, source, unsubscribedAt | — |
| `activitylogs` | `ActivityLog` | actor, action, entity, entityId, details, ip, createdAt | actor → `users` |
| `testimonials` | `Testimonial` | name, location, quote, rating, image, order, isActive | — |

### Indexes

Beyond the unique indexes above: `products` is indexed on
`{ slug }`, `{ category: 1, isActive: 1 }`, `{ collections: 1 }`,
`{ isActive: 1, createdAt: -1 }`, `{ price: 1 }`, and a text index on
`{ name, description, tags }` for search. `orders` is indexed on
`{ orderNumber }`, `{ trackingCode }`, `{ user: 1, createdAt: -1 }`,
`{ status: 1, createdAt: -1 }`. `reviews` on `{ product: 1, isApproved: 1 }`.
Every admin list endpoint sorts on an indexed field.

---

## 3. Data rules worth knowing

* **Money** is stored as whole BDT numbers (no floats, no paisa).
* **Stock** exists twice by design: per-variant (`variants[].stock`) is the source of truth, and the product-level `stock` is a denormalised sum recomputed on every product save so catalogue filters stay fast. Orders decrement the variant with a conditional `$inc` guarded by `stock >= quantity`, which is what prevents overselling.
* **Order items snapshot** name, sku, price, size, colour and image at purchase time, so later product edits never rewrite history.
* **`stockRestored`** on the order guarantees restocking happens at most once, even if an admin cancels twice or a status is re-applied.
* **Singleton settings** (`sitesettings`, `shippingsettings`) are created on first read by their service, so the storefront never crashes on an empty database.
* **Guests** have `order.user = null`; signed-in customers get `user` populated and the order appears in their account.
* **Product variant SKU** is `${productSku}-${size}-${color}` sanitised to uppercase; unique per product.

---

## 4. Seeding

```bash
npx tsx scripts/seed.ts     # or: npm run seed
```

The seed is idempotent (`findOneAndUpdate` with `upsert`) and creates:

* the super admin from `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`
* 7 categories (with subcategories), 3 collections, 8 products with variants
* 3 hero slides, homepage sections, banners, testimonials
* navigation, footer, 6 CMS pages (about, contact, faq + 3 policies)
* coupons `WINTER15` (15 %, min ৳2,000) and `FLAT300` (৳300 off, min ৳3,000)
* shipping settings: ৳70 inside Dhaka, ৳130 outside, free over ৳3,000
* site settings and a demo customer (`customer@snigdho.com` / `Customer@2026`)

Re-running it updates content without creating duplicates or wiping orders.

---

## 5. Backup & restore

```bash
# dump
mongodump --uri="$MONGODB_URI" --out=./backup/$(date +%F)

# restore
mongorestore --uri="$MONGODB_URI" --drop ./backup/2026-11-27
```

For Atlas, enable **Cloud Backup** on the cluster (continuous snapshots) rather than relying on manual dumps, and take a manual snapshot before running the seed against production content.

---

## 6. Inspecting data

```bash
# with mongosh
mongosh "$MONGODB_URI"
> use snigdho
> db.products.find({ isActive: true }).count()
> db.orders.find({}, { orderNumber: 1, status: 1, total: 1 }).sort({ createdAt: -1 }).limit(5)
> db.users.find({ role: { $ne: "customer" } }, { email: 1, role: 1 })

# or through the app (admin session required)
curl -b cookies.txt "http://localhost:3000/api/admin/orders?limit=5"
```
