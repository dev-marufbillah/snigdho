const B = process.env.BASE || "http://localhost:3000";
const out = [];
const log = (n, ok, d) => { out.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"} · ${n}${d ? " · " + d : ""}`); };
const jar = () => { const c = {}; return {
  header: () => Object.entries(c).map(([k, v]) => `${k}=${v}`).join("; "),
  absorb: (res) => { for (const sc of res.headers.getSetCookie?.() ?? []) { const [pair] = sc.split(";"); const [k, ...rest] = pair.split("="); c[k] = rest.join("="); } },
  get: (k) => c[k],
}; };

async function api(path, init = {}, j) {
  const headers = { ...(init.headers || {}) };
  if (j) headers.cookie = j.header();
  const res = await fetch(B + path, { ...init, headers, redirect: "manual" });
  if (j) j.absorb(res);
  let body = null; try { body = await res.json(); } catch {}
  return { status: res.status, body };
}

/* POST-only endpoints: attempt the write anonymously instead of a GET (405 is fine too) */
for (const [p, body] of [["/api/admins", { name: "x", email: "x@y.com", role: "super_admin", password: "Passw0rd!1" }], ["/api/account/addresses", { fullName: "x", phone: "01712345678", district: "Dhaka", city: "x", address: "xxxxxxxx" }]]) {
  const r = await api(p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  log(`write endpoint rejects anonymous: ${p}`, r.status === 401, `status ${r.status}`);
}

/* ── Session lifecycle: login → works → logout → old cookie dead ── */
const customer = jar();
const login = await api("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "customer@snigdho.com", password: "Customer@2026" }) }, customer);
log("customer can sign in", login.status === 200, `status ${login.status}`);
const before = await api("/api/account", {}, customer);
log("session works after login", before.status === 200, `status ${before.status}`);
const stolen = customer.get("snigdho_session");
await api("/api/auth/logout", { method: "POST" }, customer);
const replay = await fetch(B + "/api/account", { headers: { cookie: `snigdho_session=${stolen}` } });
log("replaying a cookie after logout is rejected", replay.status === 401, `status ${replay.status}`);

/* ── Broken access control: customer cookie cannot touch admin APIs ── */
const c2 = jar();
await api("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "customer@snigdho.com", password: "Customer@2026" }) }, c2);
{
  const r = await api("/api/admin/orders", {}, c2);
  log("customer cookie rejected by /api/admin/orders", r.status === 401 || r.status === 403, `status ${r.status}`);
  const w = await api("/api/admin/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ store: { name: "pwned" } }) }, c2);
  log("customer cannot write admin settings", w.status === 401 || w.status === 403, `status ${w.status}`);
}
/* ── IDOR: another customer's address (valid ObjectId that is not theirs) ── */
{
  const r = await api("/api/account/addresses/000000000000000000000001", { method: "DELETE" }, c2);
  log("cannot delete someone else's address (IDOR)", r.status === 404 || r.status === 403, `status ${r.status}`);
}
/* ── Admin login through the wrong portal is refused ── */
{
  const r = await api("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "admin@snigdho.com", password: "Snigdho@Admin2026" }) });
  log("admin cannot sign in through the customer portal", r.status === 403, `status ${r.status}`);
}
/* ── Order tampering: totals come from the server, not the body ── */
{
  const r = await api("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
    customer: { name: "Tamper Test", phone: "01712345678" },
    shippingAddress: { district: "Dhaka", city: "Gulshan", address: "House 1, Road 1, Gulshan" },
    items: [{ productId: "000000000000000000000001", size: "", color: "", quantity: 1 }],
    paymentMethod: "cod", total: 1, price: 1,
  }) }, c2);
  log("order refuses unknown product (no client-priced order)", r.status === 400 || r.status === 409, `status ${r.status}`);
}
console.log(`\n${out.filter((o) => o.ok).length}/${out.length} security checks passed`);
process.exit(out.every((o) => o.ok) ? 0 : 1);
