import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { CsvImport } from "@/components/admin/CsvImport";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Import products" };

export default async function AdminProductImportPage() {
  await requireAdmin("products:write");
  return <CsvImport />;
}
