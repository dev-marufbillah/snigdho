/**
 * Structural guard for the storefront shell.
 *
 * The header used to be chosen inside `(store)/layout.tsx` with a client
 * `usePathname()` branch, which is invisible at build time and can bake both bars
 * (transparent + solid) into a prerendered page — the home page shipped a duplicated
 * `SNIGDHO / FASHION` stack over the hero on production while looking fine locally.
 *
 * These assertions are cheap and run inside the e2e job:
 *   1. the store layout must not render a header (route groups own that decision);
 *   2. the home page prerendered HTML must contain exactly one <header>;
 *   3. no prerendered storefront page may contain two site headers.
 *
 * Usage: node scripts/check-shell.mjs [baseUrl]   (baseUrl defaults to the build output)
 */
import { readFileSync, existsSync } from "node:fs";

const out = ".next/server/app";
let failures = 0;
const fail = (msg) => {
  console.error("✗ " + msg);
  failures += 1;
};
const pass = (msg) => console.log("✓ " + msg);

// 1. The store layout must not mount a header.
const layout = readFileSync("src/app/(store)/layout.tsx", "utf8");
const layoutCode = layout.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
if (/HeaderWithSearch|StoreHeader|<header/.test(layoutCode)) {
  fail("(store)/layout.tsx mounts a header — the shell would decide per-route again");
} else {
  pass("(store)/layout.tsx renders no header");
}

// The route-conditional wrapper must stay deleted.
if (existsSync("src/components/navigation/StoreHeader.tsx")) {
  fail("StoreHeader.tsx is back — the pathname-conditional header caused the double bar");
} else {
  pass("path-conditional header component is gone");
}

// 2 & 3. Prerendered pages must have exactly one site header.
const ANN = "bg-brown-dark py-2.5";
const pages = [
  ["index", "/"],
  ["about", "/about"],
  ["categories", "/categories"],
  ["contact", "/contact"],
  ["faq", "/faq"],
  ["collections", "/collections"],
  ["cart", "/cart"],
  ["track-order", "/track-order"],
];
for (const [file, route] of pages) {
  const path = `${out}/${file}.html`;
  if (!existsSync(path)) {
    fail(`${route}: prerendered HTML missing (${path}) — did the route move?`);
    continue;
  }
  const html = readFileSync(path, "utf8");
  const headers = (html.match(/<header/g) ?? []).length;
  const siteHeaders = (html.match(/fixed inset-x-0 top-0 z-50 transition-all/g) ?? []).length;
  const bars = (html.match(new RegExp(ANN, "g")) ?? []).length;

  if (siteHeaders !== 1) fail(`${route}: ${siteHeaders} site headers in prerendered HTML (expected 1)`);
  if (route === "/") {
    if (bars !== 0) fail(`/: ${bars} solid announcement bars — the home page must stay transparent`);
    if (!html.includes("data-home-header")) fail("/: home header wrapper missing");
    if (headers !== 1) fail(`/: ${headers} <header> elements in prerendered HTML (expected 1)`);
    else pass(`/: one transparent header, no announcement bar`);
  } else if (bars !== 1) {
    fail(`${route}: ${bars} announcement bars (expected 1) — duplicated or missing bar`);
  }
}

if (failures) {
  console.error(`\n${failures} shell check(s) failed.`);
  process.exit(1);
}
console.log("\nShell check passed.");
