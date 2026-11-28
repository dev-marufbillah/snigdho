"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { GripVertical, ImagePlus, Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/**
 * Multi-image uploader used across the admin (products, categories, banners,
 * hero slides). Uploads to /api/uploads (Cloudinary or local disk) and supports
 * preview, reorder (set as main), replace-by-URL and removal.
 */
export function ImageUploader({
  images,
  onChange,
  folder = "general",
  max = 8,
  single = false,
}: {
  images: string[];
  onChange: (images: string[]) => void;
  folder?: string;
  max?: number;
  single?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [urlValue, setUrlValue] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const remaining = single ? 1 : max - images.length;
    if (remaining <= 0) {
      toast.error(`Maximum ${max} images.`);
      return;
    }

    setUploading(true);
    const uploaded: string[] = [];
    try {
      for (const file of Array.from(files).slice(0, remaining)) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} is not an image.`);
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is larger than 5 MB.`);
          continue;
        }
        const body = new FormData();
        body.append("file", file);
        body.append("folder", folder);
        const res = await fetch("/api/uploads", { method: "POST", body });
        const json = (await res.json()) as { ok: boolean; data?: { url: string }; error?: string };
        if (!json.ok || !json.data) throw new Error(json.error ?? "Upload failed.");
        uploaded.push(json.data.url);
      }
      if (uploaded.length) {
        onChange(single ? uploaded.slice(0, 1) : [...images, ...uploaded]);
        toast.success(`${uploaded.length} image${uploaded.length === 1 ? "" : "s"} uploaded.`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function addUrl() {
    const url = urlValue.trim();
    if (!url) return;
    if (!/^(https?:\/\/|\/)/.test(url)) {
      toast.error("Enter a full URL (https://…) or a path starting with /.");
      return;
    }
    if (single) onChange([url]);
    else if (images.length < max) onChange([...images, url]);
    setUrlValue("");
  }

  function remove(index: number) {
    onChange(images.filter((_, i) => i !== index));
  }

  function makePrimary(index: number) {
    if (index === 0) return;
    const next = [...images];
    const [picked] = next.splice(index, 1);
    next.unshift(picked!);
    onChange(next);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {images.map((image, index) => (
          <div
            key={`${image}-${index}`}
            className={cn(
              "group relative h-24 w-20 overflow-hidden border bg-beige",
              index === 0 ? "border-ink" : "border-line",
            )}
          >
            <Image src={image} alt={`Image ${index + 1}`} fill sizes="80px" className="object-cover" />
            <div className="absolute inset-0 flex items-center justify-center gap-1 bg-ink/60 opacity-0 transition-opacity group-hover:opacity-100">
              {!single && index !== 0 ? (
                <button
                  type="button"
                  onClick={() => makePrimary(index)}
                  aria-label="Set as main image"
                  title="Set as main image"
                  className="p-1 text-ivory hover:text-white"
                >
                  <Star size={13} />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label="Remove image"
                className="p-1 text-ivory hover:text-red-300"
              >
                <Trash2 size={13} />
              </button>
            </div>
            {index === 0 && !single ? (
              <span className="absolute left-0 top-0 flex items-center gap-0.5 bg-ink/80 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.1em] text-ivory">
                <GripVertical size={8} /> Main
              </span>
            ) : null}
          </div>
        ))}

        {(single ? images.length === 0 : images.length < max) ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex h-24 w-20 flex-col items-center justify-center gap-1 border border-dashed border-line text-muted transition-colors hover:border-brown hover:text-brown disabled:opacity-60"
          >
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={17} strokeWidth={1.4} />}
            <span className="text-[9px] uppercase tracking-[0.1em]">{uploading ? "Uploading" : "Add"}</span>
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={!single}
        className="hidden"
        onChange={(event) => handleFiles(event.target.files)}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 text-[10.5px] uppercase tracking-[0.1em] text-ink-soft hover:border-ink disabled:opacity-60"
        >
          <UploadCloud size={12} /> Upload file
        </button>
        <div className="flex flex-1 items-center gap-1.5">
          <input
            value={urlValue}
            onChange={(event) => setUrlValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addUrl();
              }
            }}
            placeholder="…or paste an image URL"
            aria-label="Image URL"
            className="min-w-32 flex-1 border border-line bg-white px-2.5 py-1.5 text-[11.5px] outline-none focus:border-brown"
          />
          <button
            type="button"
            onClick={addUrl}
            className="border border-line px-2.5 py-1.5 text-[10.5px] uppercase tracking-[0.1em] text-ink-soft hover:border-ink"
          >
            Add
          </button>
        </div>
      </div>
      <p className="mt-2 text-[10px] text-muted">
        JPG, PNG, WEBP or AVIF · max 5 MB each. First image is the main product photo.
      </p>
    </div>
  );
}
