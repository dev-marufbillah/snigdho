import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, guard } from "@/lib/api";
import { env } from "@/lib/env";
import { uploadBuffer, isCloudinaryConfigured } from "@/lib/cloudinary";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

/**
 * POST /api/uploads
 * Multipart image upload used by the admin dashboard. Stores to Cloudinary when
 * configured, otherwise falls back to /public/uploads for local development.
 */
export const POST = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "content:write") && !hasPermission(admin.role, "products:write")) {
    return fail("You do not have permission to upload images.", 403);
  }

  const form = await request.formData();
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "general").replace(/[^a-z0-9-]/gi, "");

  if (!(file instanceof File)) return fail("No file was uploaded.", 400);
  if (!ALLOWED.has(file.type)) return fail("Only JPG, PNG, WEBP, AVIF or GIF images are allowed.", 415);
  if (file.size > MAX_BYTES) return fail("Images must be under 5 MB.", 413);

  const buffer = Buffer.from(await file.arrayBuffer());

  if (isCloudinaryConfigured()) {
    try {
      const result = await uploadBuffer(buffer, `${env.cloudinary.folder}/${folder}`);
      return ok({ url: result.secure_url, publicId: result.public_id, provider: "cloudinary" });
    } catch (error) {
      console.error("[cloudinary-upload]", error);
      return fail("Image upload to Cloudinary failed. Check your credentials.", 502);
    }
  }

  /* Local disk fallback — development only. */
  if (env.isProd) {
    return fail(
      "Image storage is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.",
      503,
    );
  }

  const ext = path.extname(file.name) || ".jpg";
  const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder || "general");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buffer);

  return ok({
    url: `/uploads/${folder || "general"}/${name}`,
    provider: "local",
    warning: "Stored locally. Configure Cloudinary for production uploads.",
  });
});
