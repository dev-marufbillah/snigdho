#!/usr/bin/env node
/**
 * Deployment readiness check.
 *
 *   node scripts/check-deploy.mjs             # reads .env.local
 *   node scripts/check-deploy.mjs .env.prod   # reads any env file
 *
 * It never prints secret values — only whether each variable is present, and what
 * breaks on the live site if it is missing. Exit code 1 when something required
 * for production is absent.
 */
import { readFileSync, existsSync } from "node:fs";

const file = process.argv[2] ?? ".env.local";

function parse(text) {
  const out = {};
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i === -1) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = existsSync(file) ? parse(readFileSync(file, "utf8")) : {};
const has = (key) => Boolean(env[key] && env[key].length > 0);

const REQUIRED = [
  ["MONGODB_URI", "Every page and API route reads from Mongo. Without it the site 500s.", "mongodb+srv://user:pass@cluster.mongodb.net/snigdho"],
  ["AUTH_SECRET", "Session cookies cannot be signed; login breaks.", "node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\""],
  ["NEXT_PUBLIC_APP_URL", "Canonical URLs, sitemap, and the CSRF origin check use this.", "https://your-domain.com (no trailing slash)"],
];

const RECOMMENDED = [
  ["CLOUDINARY_CLOUD_NAME", "Without it, admin uploads land on local disk and vanish on the next deploy.", "Cloudinary → Dashboard"],
  ["CLOUDINARY_API_KEY", "Same as above.", "Cloudinary → Dashboard"],
  ["CLOUDINARY_API_SECRET", "Same as above.", "Cloudinary → Dashboard"],
  ["INITIAL_ADMIN_EMAIL", "Only used by `npm run seed` — needed for the first admin account.", "you@example.com"],
  ["INITIAL_ADMIN_PASSWORD", "Only used by `npm run seed`.", "a long random password"],
];

const OPTIONAL = [
  ["SSLCOMMERZ_STORE_ID", "Leave blank → checkout offers Cash on Delivery only.", "SSLCommerz merchant panel"],
  ["SSLCOMMERZ_STORE_PASSWORD", "Leave blank → online payment hidden.", "SSLCommerz merchant panel"],
  ["SSLCOMMERZ_LIVE", "Set to `true` only with live (not sandbox) credentials.", "true | false"],
];

function row([key, why, where]) {
  const ok = has(key);
  const state = ok ? "✅ set" : "❌ missing";
  return { key, state, why, where, ok };
}

console.log(`\nReading ${existsSync(file) ? file : "(file not found — checking process env)"}\n`);

if (!existsSync(file)) {
  for (const key of [...REQUIRED, ...RECOMMENDED, ...OPTIONAL].map((r) => r[0])) {
    if (process.env[key]) env[key] = process.env[key];
  }
}

let failed = 0;
const sections = [
  ["Required for production", REQUIRED, true],
  ["Strongly recommended", RECOMMENDED, false],
  ["Optional — online payments", OPTIONAL, false],
];

for (const [title, list, blocking] of sections) {
  console.log(title);
  console.log("-".repeat(title.length));
  for (const entry of list) {
    const r = row(entry);
    if (blocking && !r.ok) failed++;
    console.log(`${r.state.padEnd(11)} ${r.key}`);
    if (!r.ok) {
      console.log(`            why: ${r.why}`);
      console.log(`            get: ${r.where}`);
    }
  }
  console.log("");
}

console.log(
  failed === 0
    ? "✅ All required variables are present — ready to build for production.\n"
    : `❌ ${failed} required variable(s) missing. Fill them in before deploying.\n`,
);

if (file === ".env.local" && has("MONGODB_URI") && /127\.0\.0\.1|localhost/.test(env.MONGODB_URI)) {
  console.log("⚠️  MONGODB_URI points at localhost — Vercel cannot reach it. Use a MongoDB Atlas URI.\n");
}

process.exit(failed === 0 ? 0 : 1);
