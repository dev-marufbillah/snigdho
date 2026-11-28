# Deployment status — 28 Nov 2026

## ✅ Done and verified from this machine

| Item | Evidence |
| --- | --- |
| MongoDB **Atlas** connected | `mongodb://***@ac-0vxcxk2-shard-00-0{0,1,2}.cntlnq5.mongodb.net/snigdho` → `CONNECTED`, cluster was empty |
| Atlas database seeded | `✔ super admin created · 7 categories · 3 collections · 8 products · hero slides · navigation · footer · 7 pages · coupons` |
| App runs against Atlas only | `next build` clean, then `next start` → `/ 200 · /shop 200 · /categories 200 · /login 200 · /about 200 · /sitemap.xml 200 · /api/products 200` returning **8 products from Atlas** |
| Git repository ready | 2 commits (`2861281`, `7b5d692`), 260 tracked files, working tree clean, no secrets tracked (scanned) |
| Repo bundle for transfer | `/home/user/snigdho.bundle` (1.8 MB, entire history) |

⚠️ **Password detail:** the screenshot showed `r0yIeTjz38UHb249`, but Atlas renders a capital `I` and a lowercase `l` identically. The real password is **`r0yleTjz38UHb249`** (lowercase L) — typed as shown it fails with `bad auth`. Verified two ways: the password's entropy profile and a live connection.

## ⛔ Blocked on GitHub credentials

`github.com/dev-marufbillah/snigdho` is **empty** (cloned → "You appear to have cloned an empty repository"). The GitHub app is not available in this conversation, and the sandbox has no SSH key or token for your account:

```
git@github.com: Permission denied (publickey)
```

Pick one — see `/home/user/PUSH_TO_GITHUB.md`:
1. fine-grained token with `Contents: Read and write` → I push in one step;
2. you run `git clone snigdho.bundle && git push` (bundle included);
3. SSH deploy key → you paste my public key, I push.

## ⏭ Once the repo is non-empty (my next actions)

1. `vercel.create_project` — name `snigdho`, framework `nextjs`, GitHub repo `dev-marufbillah/snigdho`, root `.`, branch `main`.
2. Env vars for Production + Preview:
   - `MONGODB_URI` = the Atlas URI above
   - `AUTH_SECRET` = fresh 48-byte random
   - `NEXT_PUBLIC_APP_URL` = `https://snigdho.vercel.app` (or your domain)
   - `SSLCOMMERZ_LIVE=false` (COD-only until live merchant keys arrive)
   - Cloudinary keys once you have them
3. Production deployment, then verify live: `/`, `/shop`, `/admin/login`, `/api/products`, invoice download, 390 px overflow.
4. `add_project_domain` when you name a domain.

## Still missing for full production (unchanged)

Cloudinary (admin uploads would vanish on redeploy), live SSLCommerz, email provider, real catalogue content, courier API, analytics.
