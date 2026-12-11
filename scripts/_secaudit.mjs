const B = process.env.BASE || "http://localhost:3000";
const out = [];
const log = (name, ok, detail) => { out.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"} · ${name}${detail ? " · " + detail : ""}`); };

async function api(path, init = {}) {
  const res = await fetch(B + path, { ...init, redirect: "manual" });
  let body = null; try { body = await res.json(); } catch {}
  return { status: res.status, body, headers: res.headers };
}

/* ── 1. Admin APIs must reject anonymous callers ── */
/* GET must be 401/403; a POST-only collection answering 405 is equally closed (no data leaves). */
for (const p of ["/api/admin/categories", "/api/admin/products", "/api/admin/orders", "/api/admin/settings", "/api/admins", "/api/admin/customers", "/api/admin/admin-users"]) {
  const r = await api(p);
  log(`admin API rejects anonymous: ${p}`, [401, 403, 405].includes(r.status), `status ${r.status}`);
}
/* mutation without cookie */
{
  const r = await api("/api/admin/categories", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "hack", slug: "hack" }) });
  log("admin POST rejects anonymous", r.status === 401 || r.status === 403, `status ${r.status}`);
}
/* ── 2. Forged admin cookie (valid JWT shape, wrong signature) ── */
{
  const forged = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjBlZGI5YjJmY2NjZGI0MzRmNGFlMDE2IiwiZW1haWwiOiJhZG1pbkBzbmlnZGhvLmNvbSIsInJvbGUiOiJzdXBlcl9hZG1pbiIsInNjb3BlIjoiYWRtaW4ifQ.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const r = await api("/api/admin/orders", { headers: { cookie: `snigdho_admin=${forged}` } });
  log("forged admin JWT rejected", r.status === 401 || r.status === 403, `status ${r.status}`);
}
/* ── 3. Customer data requires a session (IDOR surface) ── */
for (const p of ["/api/account", "/api/wishlist", "/api/account/addresses"]) {
  const r = await api(p);
  log(`customer API rejects anonymous: ${p}`, r.status === 401 || r.status === 405, `status ${r.status}`);
}
{
  const r = await api("/api/account/addresses/6b0edb9b2fcccdb43f4ae016", { method: "DELETE" });
  log("address delete by id rejects anonymous (IDOR)", r.status === 401, `status ${r.status}`);
}
/* ── 4. Order lookup cannot enumerate: needs number + phone ── */
{
  const r = await api("/api/track-order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderNumber: "SNG-00000000", phone: "01712345678" }) });
  log("track-order denies unknown pair", r.status === 404, `status ${r.status}`);
}
/* ── 5. Validation & error hygiene ── */
{
  const r = await api("/api/products?minPrice=abc&maxPrice=NaN&page=-5&limit=9999&sort=drop%20db");
  log("products API survives junk numeric params", r.status === 200, `status ${r.status} limit=${r.body?.data?.limit} page=${r.body?.data?.page}`);
}
{
  const r = await api("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: "{not json" });
  const txt = JSON.stringify(r.body ?? {});
  log("bad JSON gives 422 without internals", r.status === 422 && !/at .*\.ts|SyntaxError|stack/i.test(txt), `status ${r.status}`);
}
/* ── 6. Rate limit on login ── */
{
  let limited = 0;
  for (let i = 0; i < 12; i++) {
    const r = await api("/api/auth/login", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.77" }, body: JSON.stringify({ email: "nobody@example.com", password: "wrongpass1" }) });
    if (r.status === 429) limited++;
  }
  log("login brute force is rate limited", limited > 0, `429s: ${limited}`);
}
/* ── 7. CSRF: cross-site origin on a write is blocked ── */
{
  const r = await api("/api/newsletter", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: JSON.stringify({ email: "a@b.com" }) });
  log("cross-origin write blocked (CSRF)", r.status === 403, `status ${r.status}`);
}
/* ── 8. NoSQL operator injection in the login body ── */
{
  const r = await api("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: { $ne: null }, password: { $gt: "" } }) });
  log("NoSQL operator injection rejected", r.status === 422 || r.status === 400, `status ${r.status}`);
}
/* ── 9. Secrets must not be served to the browser bundle ── */
{
  const r = await fetch(B + "/");
  const html = await r.text();
  const leaked = /mongodb(\+srv)?:\/\/|AUTH_SECRET|CLOUDINARY_API_SECRET|SSLCOMMERZ_STORE_PASSWORD|ghp_/.test(html);
  log("no secrets in home HTML", !leaked, leaked ? "LEAK" : "clean");
}
console.log(`\n${out.filter((o) => o.ok).length}/${out.length} security checks passed`);
process.exit(out.every((o) => o.ok) ? 0 : 1);
