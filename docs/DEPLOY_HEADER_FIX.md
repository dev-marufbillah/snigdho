# Deploy the header fix — one step, 30 seconds

The duplicated `SNIGDHO / FASHION` header is **fixed and tested** in the repo, but it is
not on https://snigdho-eight.vercel.app yet. Why, honestly: the last time I pushed, the
GitHub token was removed from the git remote right afterwards (as agreed), and this
sandbox has no Vercel token either — so I cannot push or deploy this commit myself.

Commits waiting to ship:

| Commit | What |
| --- | --- |
| `47309df` | the fix — header ownership moved into route groups, `StoreHeader.tsx` deleted, new `scripts/check-shell.mjs` guard |
| `0682b9f` | docs update in `docs/REMAINING_WORK.md` |

## Push and deploy

```bash
# after adding the commits to your clone / or apply the two patches below
git push origin main
```

Vercel builds `main` automatically. Nothing else to do — no env vars, no settings.

## If you'd rather I do it

Paste a fine-grained GitHub token for `dev-marufbillah/snigdho` with **Contents: Read and
write** (GitHub → Settings → Developer settings → Personal access tokens → Fine-grained
tokens). I push, then delete it from the remote config again and you revoke it. Takes one
message.

## What to check afterwards (390 px, logged in)

1. Home page shows **one** header only: logo + hamburger + search + bag over the hero,
   no second bar underneath.
2. `/about`, `/shop`, `/categories`, `/cart` each show the solid bar with the
   `FREE DELIVERY OVER ৳3,000` strip — one strip, not two.
3. `curl -s https://snigdho-eight.vercel.app/ | grep -c '<header'` → `1`.

That last command is exactly what the new build-time guard enforces, so if it prints `1`
the regression cannot return silently.
