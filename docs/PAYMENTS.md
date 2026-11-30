# Payments — how it works and what is live

## Live now: SSLCommerz **test mode**

`/api/config/public` reports `"payments": "test"`, and the checkout shows an amber
**“Test mode — no real money moves”** badge next to the bKash/Card/Nagad option.

| Mode | How it is selected | Money |
| --- | --- | --- |
| `off` | no store id/password and no `SSLCOMMERZ_SANDBOX` | — (checkout offers COD only) |
| `test` | `SSLCOMMERZ_SANDBOX=true` (SSLCommerz public `testbox` account) **or** your own sandbox store | sandbox only |
| `live` | `SSLCOMMERZ_LIVE=true` **and** your own store id/password | real |

To go live you only add two values in Vercel — nothing else changes:
`SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, and `SSLCOMMERZ_LIVE=true`.
Remove `SSLCOMMERZ_SANDBOX` (or leave it; live wins).

## Verified 30 Nov 2026

1. **Real sandbox checkout, real gateway** — order `SNG-5662809783` (৳2,020) →
   `/api/payments/sslcommerz/initiate` → `https://sandbox.sslcommerz.com/EasyCheckOut/testcde46…`
   → gateway page rendered “PAY 2,020 BDT” (`shots/payment-gateway-sandbox.png`).
2. **Real sandbox payment completed** — test card `4111 1111 1111 1111` went through the
   gateway's OTP page, came back to the shop and the order landed as
   `paymentStatus: paid`, `status: confirmed`,
   note `Paid via gateway · transaction 261130224607AluEQ9VnRAUaBBE`.
3. **Forgery still rejected** — the tampered-signature, tampered-amount, unknown-order,
   replay and IPN-only paths stay green (23/23).

## Two real bugs found by doing this (and fixed)

- **The signature check was invented, not the documented one.** It hashed
  `storePasswd+amount+currency+tran_id`; SSLCommerz documents md5 over the fields named in
  `verify_key` plus `store_passwd=md5(password)`, key-sorted, `k=v&…`-joined. A genuine
  sandbox callback was therefore rejected as forged — no online payment could ever have
  settled. `expectedVerifySign()` now implements the published algorithm, and
  `scripts/test-payments.mjs` signs with a transcription of the same spec, so the two
  cannot drift together silently.
- **Empty `SSLCOMMERZ_API_BASE` produced a relative URL** (`??` does not fall through on
  `""`), so every initiate failed with `Failed to parse URL`. Now `||`.

Also fixed: an unsigned callback is rejected outright, and the callback's `status` must be
`VALID`/`VALIDATED` before the order is touched.

## Files

- `src/lib/payments/sslcommerz.ts` — mode selection, initiate, `expectedVerifySign`, `verifyPayment`
- `src/app/api/payments/sslcommerz/{initiate,callback,ipn}/route.ts`
- `src/services/payments.ts` — order state transition (amount must equal the stored total)
- `scripts/stub-gateway.mjs`, `scripts/test-payments.mjs` — 23 assertions
