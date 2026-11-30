# Bulk product import (CSV)

Where: **Admin → Products → “Import CSV”** (`/admin/products/import`)
Template download: the same page, or `GET /api/admin/products/import` while signed in as admin.

## Columns

| Column | Required | Notes |
| --- | --- | --- |
| `name` | ✅ | 2–200 chars |
| `slug` | | auto-derived from `name` when blank; lowercase letters, numbers, dashes |
| `sku` | | defaults to the slug, uppercased |
| `category` | ✅ | existing category **slug or exact name** |
| `subcategory` | | existing category slug/name |
| `collections` | | existing collection slugs/names, `|` separated |
| `price` | ✅ | number, BDT |
| `compare_at_price` / `cost_price` | | numbers |
| `description` | ✅ | ≥ 10 chars |
| `short_description` | | ≤ 400 chars |
| `images` | ✅ | 1–8 URLs, `|` separated (Cloudinary URLs or `/local/path`) |
| `sizes` | | `S|M|L|XL` |
| `colors` | | `Name:#HEX`, `|` separated |
| `stock` | | total units — split evenly across size × colour variants |
| `tags` | | `|` separated |
| `weight` | | kg |
| `status` | | `draft` (default) or `published` |
| `is_featured`, `is_new_arrival`, `is_best_seller` | | `yes`/`no` |
| `low_stock_threshold` | | default 5 |
| `meta_title`, `meta_description` | | SEO |

Unknown columns are ignored and reported back.

## Behaviour

- **Validate only** (`?dryRun=1`) checks every row and writes nothing.
- Rows are matched to existing products **by slug** → re-importing updates instead of duplicating.
- Variants are generated per size × colour with SKUs `<slug>-<size>-<colour>`.
- Limits: 500 rows / 2 MB per run. Split larger catalogues.
- Excel: save as **CSV UTF-8** so Bangla text survives.
- Every run is written to Admin → Activity logs (`product.import`).

## Verified 28 Nov 2026 (local production build, real Atlas data)

```
DRY RUN  total 4 · created 2 · updated 1 · failed 1 · ignoredColumns ["mystery"]
  row 2 ok  qa-test-knit-a (create)
  row 3 ok  qa-test-knit-b (create, slug derived from name, category resolved from name "Sweaters")
  row 4 ERR category not found · images required · description too short
  row 5 ok  qa-test-knit-a (update — price 2990 → 3190, stock 12 → 20, no duplicate)
REAL IMPORT total 4 · created 2 · updated 1 · failed 1
DB: total 2 matches · variants 3 · storefront /product/qa-test-knit-a 200, /product/qa-test-knit-b 200
cleanup: QA products + QA category removed, catalogue back to 8 demo products
```
