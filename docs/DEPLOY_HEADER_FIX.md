# Deploy the header fix — ✅ DONE, live

**Shipped 30 Nov 2026, commit `341e30f`, deployment `dpl_CKH45SQUeiEdrjZzL3DPEKaTtXeh`**
(READY · PROMOTED · region `sin1` · alias `snigdho-eight.vercel.app`), triggered by a
`git push origin main` and Vercel's automatic production build (87 s).

## Verified on the live site at 390 px

| Route | Site headers | Announcement bars | Horizontal overflow |
| --- | --- | --- | --- |
| `/` | **1** (transparent, over the hero) | 0 | 0 px |
| `/about` | 1 (solid) | 1 | 0 px |
| `/shop` | 1 (solid) | 1 | 0 px |
| `/categories` | 1 (solid) | 1 | 0 px |
| `/cart` | 1 (solid) | 1 | 0 px |

Signed in as `customer@snigdho.com`: `/api/auth/session` → `{"signedIn":true,"name":"Ayesha
Rahman","unread":0}`, the bell appears next to the search icon, and the home page still
renders exactly one header (screenshot `shots/header-signed-in-live-fixed.png` vs the bug
`shots/header-signed-in-live.png`).

Every public route returns 200; warm timings: `/` 176 ms · `/about` 124 ms ·
`/categories` 180 ms · `/collections` 123 ms · `/shop` 780 ms · `/product/*` 586 ms.
`/api/config/public` → `payments: "test"`, `storage: "cloudinary"`, `email: "none"`.

## The guard that keeps it fixed

`scripts/check-shell.mjs` reads the prerendered HTML during `npm test` and fails if any
storefront page carries more than one site header, if `/` ships an announcement bar, or if
`(store)/layout.tsx` ever mounts a header again. `curl -s <site>/ | grep -c '<header'`
prints `1` — the manual equivalent.

## Original note (kept for the record)

The fix was finished and tested locally before it could be pushed; the sandbox had no
GitHub or Vercel credential until the token was supplied, so there was a short window where
the commit existed but was not live. Root cause and the route-group split are documented in
`docs/REMAINING_WORK.md`.
