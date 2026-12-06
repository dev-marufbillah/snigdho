import "server-only";

/**
 * Central environment access. Fails fast with a helpful message instead of
 * leaking `undefined` into runtime code paths.
 */
function required(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable "${key}". Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}

function optional(key: string, fallback = ""): string {
  return process.env[key]?.trim() || fallback;
}

/** Required env var with a human-readable label for error messages. */
export function requiredEnv(key: string, label = key): string {
  const value = process.env[key];
  if (!value || value.trim() === "") {
    throw new Error(`${label} is not configured (missing "${key}").`);
  }
  return value.trim();
}

/** Optional env var, trimmed; empty string when unset. */
export function optionalEnv(key: string, fallback = ""): string {
  return optional(key, fallback);
}

/**
 * Development-only fallbacks.
 *
 * Running `npm run dev` on a fresh clone should not require editing files before
 * the app boots, so local defaults apply *only* when NODE_ENV is not production.
 * Every fallback is announced in the console, and production still hard-fails —
 * a missing secret on a real deployment must never be silently substituted.
 */
const DEV_MONGODB_URI = "mongodb://127.0.0.1:27017/snigdho";
const DEV_AUTH_SECRET = "snigdho-dev-only-secret-change-me";

let warnedDevMongo = false;
let warnedDevSecret = false;

function devFallback(key: string, value: string, getWarned: () => boolean, setWarned: () => void): string {
  if (process.env.NODE_ENV === "production") {
    return required(key); // throws with the actionable message
  }
  const configured = optional(key);
  if (configured) return configured;
  if (!getWarned()) {
    console.warn(
      `\n[snigdho] "${key}" is not set — using a development default.\n` +
        `          This is fine for local work but MUST be configured in production.\n` +
        `          Create .env.local (npm run setup) or copy .env.example.\n`,
    );
    setWarned();
  }
  return value;
}

export const env = {
  get mongodbUri() {
    return devFallback("MONGODB_URI", DEV_MONGODB_URI, () => warnedDevMongo, () => (warnedDevMongo = true));
  },
  get authSecret() {
    return devFallback("AUTH_SECRET", DEV_AUTH_SECRET, () => warnedDevSecret, () => (warnedDevSecret = true));
  },
  /** True when the app is running on development fallbacks (surfaced in logs). */
  get usingDevDefaults() {
    return process.env.NODE_ENV !== "production" && (!optional("MONGODB_URI") || !optional("AUTH_SECRET"));
  },
  get appUrl() {
    return optional("NEXT_PUBLIC_APP_URL", "http://localhost:3000").replace(/\/$/, "");
  },
  get isProd() {
    return process.env.NODE_ENV === "production";
  },
  cloudinary: {
    get cloudName() {
      return optional("CLOUDINARY_CLOUD_NAME");
    },
    get apiKey() {
      return optional("CLOUDINARY_API_KEY");
    },
    get apiSecret() {
      return optional("CLOUDINARY_API_SECRET");
    },
    get folder() {
      return optional("CLOUDINARY_UPLOAD_FOLDER", "snigdho");
    },
    get enabled() {
      return Boolean(
        optional("CLOUDINARY_CLOUD_NAME") &&
          optional("CLOUDINARY_API_KEY") &&
          optional("CLOUDINARY_API_SECRET"),
      );
    },
  },
  email: {
    get enabled() {
      return Boolean(optional("RESEND_API_KEY") || optional("SMTP_HOST") || optional("CONTACT_INBOX") || optional("ADMIN_ALERT_EMAIL"));
    },
    /** Where operational mail (low stock, new order) goes. */
    get adminTo() {
      return optional("ADMIN_ALERT_EMAIL") || optional("INITIAL_ADMIN_EMAIL", "admin@snigdho.com").toLowerCase();
    },
    /** Where contact-form enquiries go. Defaults to the owner's Gmail. */
    get contactInbox() {
      return optional("CONTACT_INBOX") || optional("ADMIN_ALERT_EMAIL") || "marufsalauddin76@gmail.com";
    },
  },
  payments: {
    /**
     * Mirrors src/lib/payments/sslcommerz.ts paymentMode() without importing it,
     * so env can be read from anywhere (including scripts) without the server-only
     * payment module.
     */
    get sslcommerzEnabled() {
      const wantsLive = optional("SSLCOMMERZ_LIVE") === "true";
      const hasOwnStore = Boolean(optional("SSLCOMMERZ_STORE_ID") && optional("SSLCOMMERZ_STORE_PASSWORD"));
      return (wantsLive && hasOwnStore) || hasOwnStore || optional("SSLCOMMERZ_SANDBOX") === "true";
    },
    get sandbox() {
      return optional("SSLCOMMERZ_LIVE") !== "true";
    },
  },
  initialAdmin: {
    get email() {
      return optional("INITIAL_ADMIN_EMAIL", "admin@snigdho.com").toLowerCase();
    },
    get password() {
      return optional("INITIAL_ADMIN_PASSWORD");
    },
    get name() {
      return optional("INITIAL_ADMIN_NAME", "Super Admin");
    },
  },
};
