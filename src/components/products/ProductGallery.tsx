"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const list = images.length ? images : [""];

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {list.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto md:w-20 md:flex-col md:overflow-visible">
          {list.map((image, i) => (
            <button
              key={`${image}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              aria-current={active === i}
              className={cn(
                "relative h-24 w-20 shrink-0 overflow-hidden border bg-beige transition-colors",
                active === i ? "border-ink" : "border-transparent hover:border-line",
              )}
            >
              {image ? (
                <Image src={image} alt="" fill sizes="80px" className="object-cover" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      <div className="relative aspect-[4/5] flex-1 overflow-hidden bg-beige">
        {list[active] ? (
          <Image
            key={list[active]}
            src={list[active]!}
            alt={name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="animate-fade-in object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">No image</div>
        )}
      </div>
    </div>
  );
}
