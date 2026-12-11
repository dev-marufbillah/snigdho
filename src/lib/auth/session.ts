import "server-only";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { connectDB } from "@/lib/db/connect";
import { User, type AdminRole, type IUser } from "@/models";

export const ADMIN_ROLES: AdminRole[] = [
  "super_admin",
  "admin",
  "manager",
  "editor",
  "order_manager",
];

export const CUSTOMER_COOKIE = "snigdho_session";
export const ADMIN_COOKIE = "snigdho_admin";

const CUSTOMER_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const ADMIN_MAX_AGE = 60 * 60 * 8; // 8 hours

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: AdminRole | "customer";
  scope: "customer" | "admin";
  /**
   * Admin sign-in also writes the storefront cookie so a staff member browsing the shop sees
   * their own account menu (with the "Admin panel" shortcut) instead of looking like a guest.
   * `viewerName` is the customer-facing label; for staff it is the real name, for shoppers
   * `name` already is.
   */
  viewerName?: string;
  /** Mirrors `User.tokenVersion`; a mismatch means the session was revoked. */
  ver?: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSession(payload: SessionPayload, maxAge: number): string {
  return jwt.sign(payload, env.authSecret, { expiresIn: maxAge, algorithm: "HS256" });
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, env.authSecret, { algorithms: ["HS256"] });
    if (typeof decoded === "string") return null;
    const p = decoded as unknown as SessionPayload;
    if (!p?.sub || !p?.scope) return null;
    return p;
  } catch {
    return null;
  }
}

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.isProd,
  path: "/",
};

export async function createSession(user: {
  _id: string;
  email: string;
  name: string;
  role: SessionPayload["role"];
  tokenVersion?: number;
}): Promise<void> {
  const isAdmin = user.role !== "customer";
  const maxAge = isAdmin ? ADMIN_MAX_AGE : CUSTOMER_MAX_AGE;
  const token = signSession(
    {
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      scope: isAdmin ? "admin" : "customer",
      viewerName: user.name,
      ver: user.tokenVersion ?? 0,
    },
    maxAge,
  );
  const store = await cookies();
  store.set(isAdmin ? ADMIN_COOKIE : CUSTOMER_COOKIE, token, { ...cookieBase, maxAge });
  /*
   * A staff sign-in also gets a storefront session, capped at the admin lifetime so it can never
   * outlive the admin cookie. Without it the shop header still showed "Sign in" to an admin who
   * had just logged in, and there was no way to reach the dashboard from the storefront.
   */
  if (isAdmin) {
    const viewerToken = signSession(
      {
        sub: String(user._id),
        email: user.email,
        name: user.name,
        role: "customer",
        scope: "customer",
        viewerName: user.name,
        ver: user.tokenVersion ?? 0,
      },
      ADMIN_MAX_AGE,
    );
    store.set(CUSTOMER_COOKIE, viewerToken, { ...cookieBase, maxAge: ADMIN_MAX_AGE });
  }
}

export async function destroySession(scope: "customer" | "admin"): Promise<void> {
  const store = await cookies();
  store.delete(scope === "admin" ? ADMIN_COOKIE : CUSTOMER_COOKIE);
}

/**
 * Verify one cookie and confirm it is still valid *against the database*.
 *
 * The signature alone is not enough: it only proves the token was issued by us. A stolen or
 * signed-out cookie would otherwise keep working for its full lifetime (30 days for shoppers),
 * because a JWT cannot be unsigned. Checking `tokenVersion` — and, for admins, the live role and
 * `isActive` flag — makes every revocation instant and also catches a role that was downgraded
 * while a session was open.
 */
async function readSession(scope: "customer" | "admin"): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(scope === "admin" ? ADMIN_COOKIE : CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload || payload.scope !== scope) return null;

  /* One indexed read (~1 ms) per authenticated request; the storefront shell does none. */
  await connectDB();
  const user = await User.findById(payload.sub)
    .select("tokenVersion isActive role")
    .lean<{ tokenVersion?: number; isActive?: boolean; role: SessionPayload["role"] }>();

  if (!user || user.isActive === false) return null;
  if ((user.tokenVersion ?? 0) !== (payload.ver ?? 0)) return null;

  /* Staff sessions must stop the moment the account is no longer staff, or the role changed. */
  if (scope === "admin") {
    if (user.role === "customer") return null;
    if (payload.role !== user.role) {
      return { ...payload, role: user.role };
    }
  }
  return payload;
}

export async function getCustomerSession(): Promise<SessionPayload | null> {
  return readSession("customer");
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  return readSession("admin");
}

/**
 * Revoke every session a user has (all devices). Called on sign-out, password change/reset and
 * when an admin is deactivated — the old cookies can never be used again.
 */
export async function revokeUserSessions(userId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}

/** Load the full user document for the current customer session. */
export async function getCurrentUser(): Promise<IUser | null> {
  const session = await getCustomerSession();
  if (!session) return null;
  await connectDB();
  const user = await User.findById(session.sub).lean<IUser>();
  if (!user || !user.isActive) return null;
  return user;
}

/** Load the authenticated admin user; always hits the DB so deactivation is instant. */
export async function getCurrentAdmin(): Promise<IUser | null> {
  const session = await getAdminSession();
  if (!session) return null;
  await connectDB();
  const user = await User.findById(session.sub).lean<IUser>();
  if (!user || !user.isActive || user.role === "customer") return null;
  return user;
}
