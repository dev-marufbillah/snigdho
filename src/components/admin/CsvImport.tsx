"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Download, FileUp, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

interface RowResult {
  row: number;
  ok: boolean;
  name?: string;
  slug?: string;
  sku?: string;
  updated?: boolean;
  errors?: string[];
}

interface Report {
  dryRun: boolean;
  total: number;
  created: number;
  updated: number;
  failed: number;
  ignoredColumns: string[];
  results: RowResult[];
}

export function CsvImport() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<"check" | "import" | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  async function run(dryRun: boolean) {
    if (!file) {
      toast.error("Choose a CSV file first.");
      return;
    }
    setBusy(dryRun ? "check" : "import");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/admin/products/import${dryRun ? "?dryRun=1" : ""}`, {
        method: "POST",
        body,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Import failed.");
        return;
      }
      setReport(json.data as Report);
      if (dryRun) {
        toast.success(
          json.data.failed === 0
            ? `${json.data.total} rows are ready to import.`
            : `${json.data.total - json.data.failed} rows ready, ${json.data.failed} need fixing.`,
        );
      } else {
        toast.success(`${json.data.created} created · ${json.data.updated} updated`);
        router.refresh();
      }
    } catch {
      toast.error("Network error — try again.");
    } finally {
      setBusy(null);
    }
  }

  const ready = report ? report.total - report.failed : 0;

  return (
    <div>
      <AdminPageHeader
        title="Import products"
        description="Upload a CSV to create or update products in bulk. Rows are matched to existing products by slug."
        action={
          <Link
            href="/admin/products"
            className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ink hover:bg-sand"
          >
            <ArrowLeft size={13} /> Products
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <Panel title="1 · Get the template" description="The sample row shows exactly what each column expects.">
          <div className="space-y-4 text-[12.5px] text-muted">
            {/* A file download, not client navigation — must stay a plain anchor. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/api/admin/products/import"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
            >
              <Download size={13} /> Download template (CSV)
            </a>
            <ul className="space-y-1.5 leading-relaxed">
              <li>
                <strong className="text-ink">Required:</strong> name, category, price, images, description
              </li>
              <li>
                <strong className="text-ink">Multiple values:</strong> separate with <code className="text-ink">|</code> — e.g.
                <code className="ml-1 text-ink">S|M|L</code>
              </li>
              <li>
                <strong className="text-ink">Colours:</strong> <code className="text-ink">Name:#HEX</code>, separated with
                <code className="ml-1 text-ink">|</code>
              </li>
              <li>
                <strong className="text-ink">category / collections:</strong> paste the slug (or the exact name) — they must
                already exist.
              </li>
              <li>
                <strong className="text-ink">stock:</strong> total units; it is split evenly across size × colour variants.
              </li>
              <li>
                <strong className="text-ink">status:</strong> <code className="text-ink">draft</code> or{" "}
                <code className="text-ink">published</code>.
              </li>
              <li>
                <strong className="text-ink">Re-importing the same slug updates</strong> that product instead of duplicating it.
              </li>
              <li>Excel: save as “CSV UTF-8” so Bangla text stays readable.</li>
            </ul>
          </div>
        </Panel>

        <Panel title="2 · Upload" description="Up to 500 rows / 2 MB per run.">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className={cn(
                "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-sand/40 px-6 py-9 text-center transition hover:border-ink/40 hover:bg-sand",
              )}
            >
              <FileUp size={20} className="text-muted" />
              <span className="text-[12.5px] text-ink">{file ? file.name : "Choose a .csv file"}</span>
              <span className="text-[11px] text-muted">
                {file ? `${(file.size / 1024).toFixed(1)} KB` : "Click to browse"}
              </span>
            </button>
            <input
              ref={input}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setReport(null);
              }}
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!file || busy !== null}
                onClick={() => run(true)}
                className="inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ink disabled:opacity-40"
              >
                {busy === "check" ? <Loader2 size={13} className="animate-spin" /> : null} Validate only
              </button>
              <button
                type="button"
                disabled={!file || busy !== null}
                onClick={() => run(false)}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark disabled:opacity-40"
              >
                {busy === "import" ? <Loader2 size={13} className="animate-spin" /> : null} Import products
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              Always “Validate only” first — nothing is written until you press Import.
            </p>
          </div>
        </Panel>
      </div>

      {report ? (
        <div className="mt-5">
          <Panel
            title={report.dryRun ? "Validation report" : "Import report"}
            description={`${report.total} rows · ${ready} ready · ${report.failed} failed`}
          >
            <div className="mb-4 grid grid-cols-3 gap-3">
              {[
                { label: "New", value: report.created },
                { label: "Updated", value: report.updated },
                { label: "Failed", value: report.failed },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-sand/50 px-3 py-2.5">
                  <div className="text-[10px] uppercase tracking-[0.14em] text-muted">{item.label}</div>
                  <div className="font-serif text-[1.35rem] text-ink">{item.value}</div>
                </div>
              ))}
            </div>

            {report.ignoredColumns.length > 0 ? (
              <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
                Ignored unknown columns: {report.ignoredColumns.join(", ")}
              </p>
            ) : null}

            <div className="max-h-[26rem] overflow-y-auto rounded-lg border border-line">
              <table className="w-full text-left text-[12px]">
                <thead className="sticky top-0 bg-sand text-[10px] uppercase tracking-[0.12em] text-muted">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {report.results.map((row) => (
                    <tr key={row.row} className="border-t border-line/70 align-top">
                      <td className="px-3 py-2 text-muted">{row.row}</td>
                      <td className="px-3 py-2 text-ink">
                        {row.ok ? row.name : <span className="text-muted">—</span>}
                        {row.ok && row.slug ? (
                          <div className="text-[10.5px] text-muted">/{row.slug}</div>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">
                        {row.ok ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 size={12} /> {row.updated ? "update" : "create"}
                          </span>
                        ) : (
                          <div className="space-y-0.5 text-red-700">
                            {row.errors?.map((error) => (
                              <div key={error} className="flex items-start gap-1">
                                <XCircle size={12} className="mt-0.5 shrink-0" /> {error}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
