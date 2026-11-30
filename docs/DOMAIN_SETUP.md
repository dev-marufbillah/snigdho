# snigdhofashion.com — DNS setup (ready, waiting on registration)

## Status right now

| Step | State |
| --- | --- |
| Domain added to the Vercel project | ✅ `snigdhofashion.com` (apex) + `www.snigdhofashion.com` (308 redirect → apex) |
| Vercel ownership verification | ✅ `verified: true` (no TXT challenge needed) |
| DNS records pointing at Vercel | ❌ none yet |
| Domain registered | ❌ **not registered** — `dig NS snigdhofashion.com` returns NXDOMAIN (status 3). No registrar, no nameservers. |

I cannot buy a domain (no payment access). Once it is registered, pointing it here is a
two-minute copy-paste job.

## 1. Buy the domain

Any registrar works — Cloudflare Registrar (cheapest renewal, sells at cost),
Porkbun, Namecheap, or a local Bangladeshi reseller. `.com` is roughly ৳1,400–1,600/year.

> Buying through **Cloudflare Registrar** is the least friction: you can also manage
> DNS there, and the records below paste straight in.

## 2. Add these DNS records at the registrar

| Type | Name | Value | TTL |
| --- | --- | --- | --- |
| `A` | `@` (apex / root) | `216.198.79.1` | Auto |
| `A` | `@` (apex / root) | `64.29.17.1` | Auto |
| `CNAME` | `www` | `ab8996cc11657104.vercel-dns-017.com` | Auto |

Those are Vercel's rank-1 values for this project. Acceptable alternatives if your
registrar is fussy about multiple A records:

- Apex alone: `A @ → 76.76.21.21`
- `www` alone: `CNAME www → cname.vercel-dns.com`

**Do not** proxy through a CDN (no orange cloud) until Vercel issues the certificate.

## 3. Tell me it's done

I then:

1. Wait for propagation (usually 2–15 min, worst case a few hours) and confirm
   `get_domain_config` reports `misconfigured: false`.
2. Vercel issues the SSL certificate automatically — `https://snigdhofashion.com` goes live.
3. Update `NEXT_PUBLIC_APP_URL` on Vercel from `https://snigdho-eight.vercel.app` to
   `https://snigdhofashion.com` and redeploy — this is what sitemap, canonical tags,
   invoice/receipt links and the CSRF origin check use.
4. Verify: `curl -sI https://snigdhofashion.com` → 200 + valid cert,
   `curl -sI https://www.snigdhofashion.com` → 308 → apex,
   `curl -s https://snigdhofashion.com/ | grep -c '<header'` → 1.
5. After that, `snigdho-eight.vercel.app` keeps working as a fallback alias, so nothing
   breaks for anyone holding an old link.

## What is already prepared on the site side

- `metadataBase` and canonical URLs read `NEXT_PUBLIC_APP_URL`, so step 3 is the only
  change needed — no code edits.
- The 4 policy pages, footer, invoices and transactional email templates all take the
  store name and URL from site settings / that env var, so they follow automatically.
