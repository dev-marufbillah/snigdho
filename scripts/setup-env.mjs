#!/usr/bin/env node
/**
 * One-command first-run setup.
 *
 *   npm run setup
 *
 * Creates .env.local from .env.example if missing, then fills in the values the
 * app cannot invent (a real AUTH_SECRET) and sensible local defaults. Existing
 * values are never overwritten, so it is safe to re-run.
 */
import { existsSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const LOCAL = ".env.local";
const EXAMPLE = ".env.example";

if (!existsSync(EXAMPLE)) {
  console.error("✖ .env.example not found — run this from the project root.");
  process.exit(1);
}

if (!existsSync(LOCAL)) {
  copyFileSync(EXAMPLE, LOCAL);
  console.log("✔ created .env.local from .env.example");
} else {
  console.log("• .env.local already exists — filling only missing values");
}

const lines = readFileSync(LOCAL, "utf8").split("\n");

/** Read an existing value for KEY (empty string when unset/blank). */
function current(key) {
  const line = lines.find((l) => l.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : "";
}

/** Set KEY=value, replacing the existing line or appending a new one. */
function set(key, value) {
  const index = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (index >= 0) lines[index] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
}

const wanted = [
  ["MONGODB_URI", "mongodb://127.0.0.1:27017/snigdho"],
  ["AUTH_SECRET", randomBytes(48).toString("base64url")],
  ["NEXT_PUBLIC_APP_URL", "http://localhost:3000"],
  ["INITIAL_ADMIN_EMAIL", "admin@snigdho.com"],
  ["INITIAL_ADMIN_PASSWORD", "Snigdho@Admin2026"],
  ["INITIAL_ADMIN_NAME", "Super Admin"],
  ["CLOUDINARY_UPLOAD_FOLDER", "snigdho"],
];

let filled = 0;
for (const [key, value] of wanted) {
  if (!current(key)) {
    set(key, value);
    filled += 1;
    console.log(`✔ ${key} set${key === "AUTH_SECRET" ? " (freshly generated)" : ""}`);
  }
}

writeFileSync(LOCAL, lines.join("\n"));

console.log(
  filled === 0
    ? "\n✔ .env.local already complete — nothing changed\n"
    : `\n✔ .env.local ready (${filled} value${filled === 1 ? "" : "s"} filled in)\n`,
);

console.log("Next steps:");
console.log("  1. Make sure MongoDB is running locally (or set MONGODB_URI to your Atlas URI)");
console.log("  2. npm run seed      # creates the super admin + demo content");
console.log("  3. npm run dev       # http://localhost:3000\n");
console.log("Admin login: admin@snigdho.com / Snigdho@Admin2026  (change before going live)");
