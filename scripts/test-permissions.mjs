#!/usr/bin/env node
/**
 * Server-side RBAC matrix test.
 * Creates one throwaway admin per role, then asserts each role can only reach
 * the endpoints its permission set allows. Cleans up after itself.
 */
const B = process.env.BASE ?? "http://127.0.0.1:3000";
const SUPER = { email: "admin@snigdho.com", password: "Snigdho@Admin2026" };
const PASS = "MatrixTest@2026";

// Mirror of ROLE_PERMISSIONS in src/lib/permissions/index.ts so the test asserts
// the documented matrix instead of guessing per endpoint.
const ROLE_PERMISSIONS = {
  super_admin: ["dashboard:view","products:read","products:write","categories:read","categories:write","collections:write","orders:read","orders:write","customers:read","customers:write","coupons:write","content:write","homepage:write","navigation:write","pages:write","reviews:write","newsletter:read","shipping:write","settings:write","admins:write","logs:read"],
  admin: ["dashboard:view","products:read","products:write","categories:read","categories:write","collections:write","orders:read","orders:write","customers:read","customers:write","coupons:write","content:write","homepage:write","navigation:write","pages:write","reviews:write","newsletter:read","shipping:write","settings:write","logs:read"],
  manager: ["dashboard:view","products:read","products:write","categories:read","categories:write","collections:write","orders:read","orders:write","customers:read","customers:write","coupons:write","content:write","homepage:write","navigation:write","pages:write","reviews:write","newsletter:read","shipping:write"],
  editor: ["dashboard:view","products:read","products:write","categories:read","categories:write","collections:write","content:write","homepage:write","navigation:write","pages:write","reviews:write","newsletter:read"],
  order_manager: ["dashboard:view","products:read","orders:read","orders:write","customers:read","customers:write","newsletter:read"],
};

function client(ip) {
  const jar = new Map();
  return async (path, init = {}) => {
    const res = await fetch(B + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": ip,
        cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
        ...(init.headers ?? {}),
      },
      redirect: "manual",
    });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      jar.set(pair.slice(0, i), pair.slice(i + 1));
    }
    let body = null;
    try { body = await res.json(); } catch {}
    return { status: res.status, body };
  };
}

let pass = 0;
const fails = [];
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fails.push(name); console.log(`  ✗ ${name} ${extra}`); }
}

const superClient = client("10.77.0.1");
await superClient("/api/auth/admin-login", { method: "POST", body: JSON.stringify(SUPER) });

const roles = ["admin", "manager", "editor", "order_manager"];
const created = [];
for (const role of roles) {
  const email = `rbac.${role}.${Date.now()}@snigdho.com`;
  const res = await superClient("/api/admins", {
    method: "POST",
    body: JSON.stringify({ name: `RBAC ${role}`, email, password: PASS, role, isActive: true }),
  });
  if (res.body?.ok) created.push({ role, email, id: res.body.data.id });
  else console.log(`  ! could not create ${role}: ${JSON.stringify(res.body).slice(0, 120)}`);
}

// Endpoint + the permission it needs, per lib/permissions.
const probes = [
  { name: "GET /api/admin/products", path: "/api/admin/products", method: "GET", permission: "products:read" },
  { name: "GET /api/admin/categories", path: "/api/admin/categories", method: "GET", permission: "categories:read" },
  { name: "GET /api/admin/orders", path: "/api/admin/orders", method: "GET", permission: "orders:read" },
  // Coupons and reviews have no separate :read permission in the role matrix —
  // managing them is gated by the corresponding :write permission.
  { name: "GET /api/admin/coupons", path: "/api/admin/coupons", method: "GET", permission: "coupons:write" },
  { name: "GET /api/admin/customers", path: "/api/admin/customers", method: "GET", permission: "customers:read" },
  { name: "GET /api/admin/reviews", path: "/api/admin/reviews", method: "GET", permission: "reviews:write" },
  { name: "GET /api/admin/activity-logs", path: "/api/admin/activity-logs", method: "GET", permission: "logs:read" },
];

console.log("\nRBAC matrix (server-side enforcement)");
for (const account of created) {
  const c = client(`10.77.1.${roles.indexOf(account.role) + 1}`);
  const perms = ROLE_PERMISSIONS[account.role] ?? [];
  const login = await c("/api/auth/admin-login", { method: "POST", body: JSON.stringify({ email: account.email, password: PASS }) });
  check(`${account.role}: can sign in to admin`, login.status === 200, `${login.status}`);

  for (const probe of probes) {
    const res = await c(probe.path, { method: probe.method });
    const shouldAllow = perms.includes(probe.permission);
    check(
      `${account.role}: ${shouldAllow ? "may" : "cannot"} ${probe.name} (${probe.permission})`,
      shouldAllow ? res.status === 200 : res.status === 403 || res.status === 401,
      `${res.status}`,
    );
  }

  // Write operations: allowed only when the role actually holds the permission.
  // 403/401 = denied by RBAC; 200/201/422 = permission granted (422 = payload validation).
  const writeAttempts = [
    { path: "/api/admin/settings", method: "PUT", body: { siteName: "SNIGDHO FASHION" }, perm: "settings:write" },
    { path: "/api/admin/shipping", method: "PUT", body: { insideDhaka: 70, outsideDhaka: 130, freeShippingThreshold: 3000, estimatedDelivery: "2–4 days", returnWindowDays: 7, districtRates: [] }, perm: "shipping:write" },
    { path: "/api/admins", method: "POST", body: { name: "x1", email: `evil.${Date.now()}@x.com`, password: PASS, role: "super_admin" }, perm: "admins:write" },
  ];
  for (const attempt of writeAttempts) {
    const res = await c(attempt.path, { method: attempt.method, body: JSON.stringify(attempt.body) });
    const denied = res.status === 403 || res.status === 401;
    const shouldAllow = perms.includes(attempt.perm);
    check(
      `${account.role}: ${shouldAllow ? "may" : "cannot"} ${attempt.method} ${attempt.path} (${attempt.perm})`,
      shouldAllow ? !denied : denied,
      `${res.status}`,
    );
  }

  const self = await c("/api/admin/products", { method: "POST", body: JSON.stringify({}) });
  check(`${account.role}: invalid product create rejected cleanly`, self.status >= 400 && self.body?.ok === false, `${self.status}`);
}

/* Super admin must be able to do everything above. */
console.log("\nSuper admin");
for (const probe of probes) {
  const res = await superClient(probe.path, { method: probe.method });
  check(`super_admin: ${probe.name} allowed`, res.status === 200, `${res.status}`);
}

/* Cleanup */
for (const account of created) {
  await superClient(`/api/admins/${account.id}`, { method: "DELETE" });
}

console.log(`\n${"=".repeat(48)}\nPASS ${pass} · FAIL ${fails.length}`);
if (fails.length) { fails.forEach((f) => console.log(" - " + f)); process.exit(1); }
