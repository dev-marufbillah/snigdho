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
 * Sniff the real file type from its magic bytes.
 *
 * `file.type` is whatever the browser claims, and the local-storage fallback used to keep the
 * client's own extension: an "image/png" that was really HTML (or an SVG carrying a script) would be
 * written to /public/uploads and served from our own origin — stored XSS with a trusted URL. The
 * extension is now derived from the sniffed type only, and anything that is not a raster image is
 * refused.
 */
function sniffImage(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: "image/jpeg", ext: ".jpg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: "image/png", ext: ".png" };
  }
  const head = buffer.subarray(0, 6).toString("ascii");
  if (head === "GIF87a" || head === "GIF89a") return { mime: "image/gif", ext: ".gif" };
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return { mime: "image/webp", ext: ".webp" };
  }
  /* AVIF/HEIF: ISO-BMFF box with an ftyp brand. */
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") return { mime: "image/avif", ext: ".avif" };
  }
  return null;
}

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

  /* The declared type must match the actual bytes. */
  const sniffed = sniffImage(buffer);
  if (!sniffed || !ALLOWED.has(sniffed.mime)) {
    return fail("That file is not a valid image. Please upload a JPG, PNG, WEBP, AVIF or GIF.", 415);
  }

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

  /* Extension comes from the sniffed bytes, never from the uploaded file name. */
  const name = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${sniffed.ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder || "general");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buffer);

  return ok({
    url: `/uploads/${folder || "general"}/${name}`,
    provider: "local",
    warning: "Stored locally. Configure Cloudinary for production uploads.",
  });
});
