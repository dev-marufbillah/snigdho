"use client";

import { DataTable, type Column } from "@/components/admin/DataTable";
import { formatDateTime } from "@/lib/utils";

interface LogRow {
  _id: string;
  actor: string;
  actorEmail: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  createdAt: string;
}

export function ActivityLogTable() {
  const columns: Column<LogRow>[] = [
    {
      header: "Action",
      cell: (row) => (
        <div>
          <span className="font-mono text-[11.5px]">{row.action}</span>
          <p className="text-[10.5px] text-muted">{row.entity}{row.details ? ` · ${row.details}` : ""}</p>
        </div>
      ),
    },
    {
      header: "Actor",
      cell: (row) => (
        <div>
          <p className="text-[12px]">{row.actor}</p>
          <p className="text-[10.5px] text-muted">{row.actorEmail}</p>
        </div>
      ),
    },
    { header: "When", cell: (row) => <span className="text-[11px] text-muted">{formatDateTime(row.createdAt)}</span> },
  ];

  return (
    <DataTable<LogRow>
      endpoint="/api/admin/activity-logs"
      columns={columns}
      searchPlaceholder="Search actions…"
      emptyMessage="No activity recorded yet."
    />
  );
}
