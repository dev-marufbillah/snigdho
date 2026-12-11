import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import mongoose from "mongoose";

/**
 * Uniform API envelope: { ok, data?, error?, fieldErrors? }
 */
export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = {
  ok: false;
  error: string;
  code?: string;
  fieldErrors?: Record<string, string>;
};

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiSuccess<T>>({ ok: true, data }, init);
}

export function fail(
  message: string,
  status = 400,
  extra?: { code?: string; fieldErrors?: Record<string, string> },
) {
  return NextResponse.json<ApiFailure>({ ok: false, error: message, ...extra }, { status });
}

export const ERROR_CODES = {
  unauthorized: "UNAUTHORIZED",
  forbidden: "FORBIDDEN",
  notFound: "NOT_FOUND",
  validation: "VALIDATION_ERROR",
  conflict: "CONFLICT",
  rateLimited: "RATE_LIMITED",
  server: "SERVER_ERROR",
} as const;

/** Extract a safe, user-facing message from a thrown error. */
export function toErrorMessage(error: unknown): string {
  if (error instanceof ZodError) return "Please check the highlighted fields.";
  if (error instanceof mongoose.Error.ValidationError) {
    return Object.values(error.errors)[0]?.message ?? "Validation failed.";
  }
  if (error instanceof Error) {
    if (error.message.includes("E11000")) return "That value already exists. Please use a different one.";
    return error.message;
  }
  return "Something went wrong.";
}

export function zodFieldErrors(error: ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

/**
 * Wrap a route handler with consistent error handling and validation.
 * Keeps handlers free of repetitive try/catch noise.
 */
export const withApi = guard;

/** Anything larger than this is not a form we accept — refuse before parsing it. */
const MAX_JSON_BYTES = 256 * 1024;

export async function parseBody<T>(request: Request, schema: ZodSchema<T>): Promise<T> {
  /* Cheap size guard: `content-length` is a hint, an absent one is not fatal. */
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) {
    throw new ApiError("That request was too large.", 413);
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiValidationError(
      new ZodError([{ code: "custom", message: "Request body must be valid JSON.", path: ["body"] }]),
    );
  }
  try {
    return schema.parse(raw);
  } catch (error) {
    if (error instanceof ZodError) throw new ApiValidationError(error);
    throw error;
  }
}

/* ── Very small fixed-window in-memory rate limiter ──
 * Suitable for a single Node instance. For multi-instance deployments swap the
 * `hits` map for Redis/Upstash — the interface stays the same.
 */
const hits = new Map<string, { count: number; resetAt: number }>();
/* Bounded memory: an attacker rotating IPs must not grow this map without limit. */
const RATE_LIMIT_MAX_KEYS = 10_000;

export function rateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfter: number } {
  const now = Date.now();

  /* Opportunistic sweep of expired windows (cheap: at most a few thousand entries). */
  if (hits.size > RATE_LIMIT_MAX_KEYS / 2) {
    for (const [entryKey, value] of hits) {
      if (value.resetAt < now) hits.delete(entryKey);
    }
    /* Still full of live keys: drop the oldest so the map can never grow unbounded. */
    if (hits.size >= RATE_LIMIT_MAX_KEYS) {
      const oldest = [...hits.entries()].sort((a, b) => a[1].resetAt - b[1].resetAt).slice(0, hits.size - RATE_LIMIT_MAX_KEYS + 1);
      for (const [entryKey] of oldest) hits.delete(entryKey);
    }
  }

  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }
  entry.count += 1;
  if (entry.count > limit) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Deliberate, client-safe failure. Route code that wants a specific message thrown from deep inside
 * a service uses this; `guard` shows its message to the caller. Anything else is treated as an
 * internal error and reported generically.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Validation failure raised by `parseBody`, translated to a 422 by `guard`. */
export class ApiValidationError extends Error {
  readonly status = 422;
  readonly fieldErrors: Record<string, string>;

  constructor(error: ZodError) {
    super("Please check the highlighted fields.");
    this.name = "ApiValidationError";
    this.fieldErrors = zodFieldErrors(error);
  }
}

/*
 * `any` is required here: Next.js passes a context object whose shape varies
 * per route (static routes get none, dynamic routes get `{ params }`), so the
 * wrapper must be assignable to every route handler signature Next generates.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRouteHandler = (request: Request, context: any) => Promise<Response>;

/**
 * CSRF defence for cookie-authenticated writes.
 *
 * Session cookies are `sameSite=lax`, so browsers already refuse to attach them
 * to cross-site POSTs. This adds an explicit second layer: any state-changing
 * request that *does* carry an `Origin` header must come from this same origin.
 * Requests without an Origin header (server-to-server, curl, the test suites)
 * are unaffected because they cannot ride a victim's cookie from a browser.
 */
function assertSameOrigin(request: Request): Response | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;

  const origin = request.headers.get("origin");
  if (!origin) return null;

  const host = request.headers.get("host");
  const allowed = new Set<string>();
  if (host) {
    allowed.add(`https://${host}`);
    allowed.add(`http://${host}`);
  }
  if (process.env.NEXT_PUBLIC_APP_URL) {
    allowed.add(process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, ""));
  }

  if (allowed.has(origin.replace(/\/$/, ""))) return null;
  return fail("This request was blocked for security reasons. Please reload the page.", 403, {
    code: ERROR_CODES.forbidden,
  });
}

/**
 * Wrap a route handler so every API returns the same JSON error envelope
 * instead of an HTML error page. Applied to all routes under src/app/api.
 */
export function guard(handler: AnyRouteHandler): AnyRouteHandler {
  return async (request, context) => {
    try {
      const csrfError = assertSameOrigin(request);
      if (csrfError) return csrfError;
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiValidationError) {
        return fail("Please check the highlighted fields.", 422, {
          code: ERROR_CODES.validation,
          fieldErrors: error.fieldErrors,
        });
      }
      if (error instanceof ZodError) {
        return fail("Please check the highlighted fields.", 422, {
          code: ERROR_CODES.validation,
          fieldErrors: zodFieldErrors(error),
        });
      }
      const isDuplicate = error instanceof Error && error.message.includes("E11000");
      if (!isDuplicate) console.error("[api] unhandled handler error:", error);

      /*
       * Never hand internal text back to the client. `error.message` used to be returned verbatim,
       * which leaked Mongo cast errors, collection names and file paths to whoever triggered them.
       * Only messages we authored deliberately (ApiError) are shown; everything else becomes a
       * generic 500. The real error stays in the server log above.
       */
      if (error instanceof ApiError) {
        return fail(error.message, error.status, { code: error.code ?? ERROR_CODES.server });
      }
      return fail(
        isDuplicate ? "That value already exists. Please use a different one." : "Something went wrong on our side. Please try again.",
        isDuplicate ? 409 : 500,
        { code: isDuplicate ? ERROR_CODES.conflict : ERROR_CODES.server },
      );
    }
  };
}
