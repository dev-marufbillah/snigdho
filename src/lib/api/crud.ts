import "server-only";
import type { Model, FilterQuery } from "mongoose";
import { revalidatePath, revalidateTag } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { fail, guard as routeGuard, ok, parseBody } from "@/lib/api";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission, type Permission } from "@/lib/permissions";
import { logActivity } from "@/lib/auth/activity";
import type { ZodSchema } from "zod";

type Params = { params: Promise<Record<string, string>> };

export interface CrudOptions<T> {
  model: Model<T>;
  /** Model name used in activity logs, e.g. "Product". */
  entity: string;
  readPermission: Permission;
  writePermission: Permission;
  createSchema: ZodSchema;
  updateSchema: ZodSchema;
  /** Paths revalidated after a write. */
  revalidate?: string[];
  /** Tags revalidated after a write. */
  tags?: string[];
  /** Extra filter for list queries (e.g. role: "customer"). */
  baseFilter?: FilterQuery<T>;
  sort?: Record<string, 1 | -1>;
  /** Slug field to auto-check uniqueness. */
  slugField?: string;
}

async function requireWrite(permission: Permission) {
  const admin = await getCurrentAdmin();
  if (!admin) return { error: fail("You need to sign in.", 401) };
  if (!hasPermission(admin.role, permission)) {
    return { error: fail("You do not have permission to perform this action.", 403) };
  }
  return { admin };
}

/**
 * Optional reference fields are submitted as "" by the admin forms (a select with no
 * choice). Mongoose would try to cast "" into an ObjectId and fail, so blank references
 * are converted to null — the schema's own "no parent" value.
 */
function normaliseRefs<T>(payload: Record<string, unknown>, model: Model<T>) {
  const refPaths = Object.entries((model.schema.paths ?? {}) as Record<string, { instance?: string }>)
    .filter(([, path]) => path.instance === "ObjectId")
    .map(([key]) => key.split(".")[0]);
  for (const key of refPaths) {
    if (payload[key] === "") payload[key] = null;
  }
  return payload;
}

function revalidateAll(paths: string[] = [], tags: string[] = []) {
  for (const path of paths) {
    try {
      revalidatePath(path, "page");
    } catch {
      /* ignore outside request scope */
    }
  }
  for (const tag of tags) {
    try {
      revalidateTag(tag);
    } catch {
      /* ignore */
    }
  }
}

export function createCrud<T>(options: CrudOptions<T>) {
  const {
    model, entity, readPermission, writePermission, createSchema, updateSchema,
    revalidate = [], tags = [], baseFilter = {}, sort = { createdAt: -1 }, slugField,
  } = options;

  /* ── LIST ── */
  const list = async (request: Request) => {
    const admin = await getCurrentAdmin();
    if (!admin) return fail("You need to sign in.", 401);
    if (!hasPermission(admin.role, readPermission)) return fail("You do not have permission for this action.", 403);

    await connectDB();
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 20)));
    const q = url.searchParams.get("q")?.trim();

    const filter: FilterQuery<T> = { ...baseFilter } as FilterQuery<T>;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      (filter as Record<string, unknown>).$or = [{ name: rx }, { title: rx }, { email: rx }, { code: rx }, { slug: rx }];
    }
    const total = await model.countDocuments(filter);
    const items = await model
      .find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return ok({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
  };

  /* ── CREATE ── */
  const create = async (request: Request) => {
    const guard = await requireWrite(writePermission);
    if (guard.error) return guard.error;

    const payload = (await parseBody(request, createSchema)) as Record<string, unknown>;
    await connectDB();

    if (slugField && payload[slugField]) {
      const exists = await model.exists({ [slugField]: payload[slugField] } as FilterQuery<T>);
      if (exists) return fail(`That ${slugField} is already in use.`, 409);
    }

    const created = await model.create(normaliseRefs(payload, model));
    await logActivity({
      actor: guard.admin!, action: `${entity.toLowerCase()}.create`, entity,
      entityId: String(created._id),
      details: String(payload.name ?? payload.title ?? payload.code ?? created._id),
    });
    revalidateAll(revalidate, tags);
    return ok({ id: String(created._id) }, { status: 201 });
  };

  /* ── GET ONE ── */
  const getOne = async (_request: Request, context: Params) => {
    const admin = await getCurrentAdmin();
    if (!admin) return fail("You need to sign in.", 401);
    if (!hasPermission(admin.role, readPermission)) return fail("You do not have permission for this action.", 403);
    await connectDB();
    const { id } = await context.params;
    const doc = await model.findById(id).lean();
    if (!doc) return fail("Not found.", 404);
    return ok(doc);
  };

  /* ── UPDATE ── */
  const update = async (request: Request, context: Params) => {
    const guard = await requireWrite(writePermission);
    if (guard.error) return guard.error;
    const payload = (await parseBody(request, updateSchema)) as Record<string, unknown>;
    await connectDB();
    const { id } = await context.params;

    if (slugField && payload[slugField]) {
      const exists = await model.exists({
        [slugField]: payload[slugField],
        _id: { $ne: id },
      } as FilterQuery<T>);
      if (exists) return fail(`That ${slugField} is already in use.`, 409);
    }

    const updated = await model
      .findByIdAndUpdate(id, { $set: normaliseRefs(payload, model) }, { new: true, runValidators: true })
      .lean();
    if (!updated) return fail("Not found.", 404);
    await logActivity({
      actor: guard.admin!, action: `${entity.toLowerCase()}.update`, entity, entityId: id,
      details: String(payload.name ?? payload.title ?? payload.status ?? id),
    });
    revalidateAll(revalidate, tags);
    return ok(updated);
  };

  /* ── DELETE ── */
  const remove = async (_request: Request, context: Params) => {
    const guard = await requireWrite(writePermission);
    if (guard.error) return guard.error;
    await connectDB();
    const { id } = await context.params;
    const deleted = await model.findByIdAndDelete(id).lean();
    if (!deleted) return fail("Not found.", 404);
    await logActivity({ actor: guard.admin!, action: `${entity.toLowerCase()}.delete`, entity, entityId: id });
    revalidateAll(revalidate, tags);
    return ok({ id });
  };

  // Every handler is wrapped so validation/DB errors surface as JSON envelopes
  // rather than Next.js HTML error pages.
  return {
    list: routeGuard(list),
    create: routeGuard(create),
    getOne: routeGuard(getOne),
    update: routeGuard(update),
    remove: routeGuard(remove),
  };
}
