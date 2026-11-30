"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Ruler, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Unit = "in" | "cm";

/** Body measurements for a regular SNIGDHO fit — chest/waist in the unit shown. */
const TOPS: { size: string; chest: number; waist: number; length: number }[] = [
  { size: "XS", chest: 34, waist: 28, length: 27 },
  { size: "S", chest: 36, waist: 30, length: 28 },
  { size: "M", chest: 38, waist: 32, length: 29 },
  { size: "L", chest: 40, waist: 34, length: 30 },
  { size: "XL", chest: 42, waist: 36, length: 31 },
  { size: "XXL", chest: 44, waist: 38, length: 32 },
];

const BOTTOMS: { size: string; waist: number; hip: number; inseam: number }[] = [
  { size: "XS", waist: 28, hip: 35, inseam: 30 },
  { size: "S", waist: 30, hip: 37, inseam: 30 },
  { size: "M", waist: 32, hip: 39, inseam: 31 },
  { size: "L", waist: 34, hip: 41, inseam: 31 },
  { size: "XL", waist: 36, hip: 43, inseam: 32 },
  { size: "XXL", waist: 38, hip: 45, inseam: 32 },
];

const IN_TO_CM = 2.54;

function toUnit(value: number, unit: Unit): string {
  return unit === "in" ? `${value}"` : `${Math.round(value * IN_TO_CM)}`;
}

/**
 * Size guide drawer + "find my size" helper.
 * Rendered into a portal so it never escapes a parent container on mobile.
 */
export function SizeGuide({ availableSizes = [] }: { availableSizes?: string[] }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"tops" | "bottoms">("tops");
  const [unit, setUnit] = useState<Unit>("in");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [recommendation, setRecommendation] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  function recommend() {
    const cm = Number(height);
    const kg = Number(weight);
    if (!cm || !kg) {
      setRecommendation("Enter both height and weight.");
      return;
    }
    // Rough BMI-style mapping — honest about being a starting point, not a guarantee.
    const bmi = kg / (cm / 100) ** 2;
    let size = "M";
    if (bmi < 18.5) size = cm > 178 ? "S" : "XS";
    else if (bmi < 22) size = cm > 180 ? "M" : "S";
    else if (bmi < 25) size = cm > 183 ? "L" : "M";
    else if (bmi < 29) size = "L";
    else if (bmi < 33) size = "XL";
    else size = "XXL";
    const inStock =
      availableSizes.length === 0
        ? size
        : availableSizes.includes(size)
          ? size
          : (availableSizes.find((s) => TOPS.findIndex((t) => t.size === s) >= TOPS.findIndex((t) => t.size === size)) ??
            availableSizes[availableSizes.length - 1]);
    setRecommendation(
      availableSizes.length && !availableSizes.includes(size)
        ? `Your measurements point to ${size}, which we don't have here — the closest available is ${inStock}.`
        : `Start with ${inStock}. Between sizes? Size up for a relaxed drape.`,
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[11px] text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink"
      >
        <Ruler size={12} strokeWidth={1.5} /> Size guide
      </button>

      {open
        ? createPortal(
            <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center">
              <button
                type="button"
                aria-label="Close size guide"
                onClick={() => setOpen(false)}
                className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Size guide"
                className="relative max-h-[88vh] w-full overflow-y-auto bg-ivory p-5 shadow-xl sm:m-4 sm:max-w-lg sm:p-7"
              >
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-xl text-ink">Size guide</h2>
                    <p className="mt-1 text-[11.5px] text-muted">Body measurements in inches — not garment measurements.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="rounded-full border border-line p-1.5 text-muted hover:border-ink hover:text-ink"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-1 text-[10.5px] uppercase tracking-[0.12em]">
                    {(["tops", "bottoms"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setTab(option)}
                        className={cn(
                          "border px-3 py-1.5",
                          tab === option ? "border-ink bg-ink text-ivory" : "border-line text-muted hover:border-ink",
                        )}
                      >
                        {option === "tops" ? "Tops" : "Bottoms"}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1 text-[10.5px] uppercase tracking-[0.12em]">
                    {(["in", "cm"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setUnit(option)}
                        className={cn(
                          "border px-2.5 py-1.5",
                          unit === option ? "border-ink bg-ink text-ivory" : "border-line text-muted hover:border-ink",
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  {tab === "tops" ? (
                    <table className="w-full text-left text-[12px]">
                      <thead className="text-[10px] uppercase tracking-[0.12em] text-muted">
                        <tr>
                          <th className="py-2 pr-3">Size</th>
                          <th className="py-2 pr-3">Chest</th>
                          <th className="py-2 pr-3">Waist</th>
                          <th className="py-2">Length</th>
                        </tr>
                      </thead>
                      <tbody>
                        {TOPS.map((row) => (
                          <tr key={row.size} className="border-t border-line/70">
                            <td className="py-2 pr-3 font-medium text-ink">{row.size}</td>
                            <td className="py-2 pr-3">{toUnit(row.chest, unit)}</td>
                            <td className="py-2 pr-3">{toUnit(row.waist, unit)}</td>
                            <td className="py-2">{toUnit(row.length, unit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-left text-[12px]">
                      <thead className="text-[10px] uppercase tracking-[0.12em] text-muted">
                        <tr>
                          <th className="py-2 pr-3">Size</th>
                          <th className="py-2 pr-3">Waist</th>
                          <th className="py-2 pr-3">Hip</th>
                          <th className="py-2">Inseam</th>
                        </tr>
                      </thead>
                      <tbody>
                        {BOTTOMS.map((row) => (
                          <tr key={row.size} className="border-t border-line/70">
                            <td className="py-2 pr-3 font-medium text-ink">{row.size}</td>
                            <td className="py-2 pr-3">{toUnit(row.waist, unit)}</td>
                            <td className="py-2 pr-3">{toUnit(row.hip, unit)}</td>
                            <td className="py-2">{toUnit(row.inseam, unit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="mt-6 border-t border-line pt-5">
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink">Find my size</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <input
                      inputMode="numeric"
                      value={height}
                      onChange={(event) => setHeight(event.target.value.replace(/[^\d]/g, ""))}
                      placeholder="Height (cm)"
                      className="w-32 border border-line bg-transparent px-3 py-2 text-[12.5px] outline-none focus:border-ink"
                    />
                    <input
                      inputMode="numeric"
                      value={weight}
                      onChange={(event) => setWeight(event.target.value.replace(/[^\d]/g, ""))}
                      placeholder="Weight (kg)"
                      className="w-32 border border-line bg-transparent px-3 py-2 text-[12.5px] outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      onClick={recommend}
                      className="rounded-full bg-ink px-4 py-2 text-[10.5px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
                    >
                      Suggest
                    </button>
                  </div>
                  {recommendation ? (
                    <p className="mt-3 border-l-2 border-brown pl-3 text-[12px] leading-relaxed text-ink-soft">
                      {recommendation}
                    </p>
                  ) : null}
                  <p className="mt-4 text-[11px] leading-relaxed text-muted">
                    How to measure: chest at the fullest point with arms down, waist at the natural crease, inseam from
                    crotch seam to hem. Still unsure? Message us — we answer within a day.
                  </p>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
