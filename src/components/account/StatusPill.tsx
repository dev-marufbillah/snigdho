import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

const TONES: Record<string, "neutral" | "success" | "warning" | "danger" | "info" | "dark"> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
  returned: "danger",
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={TONES[status] ?? "neutral"} className={cn("border-current/20", className)}>
      {status}
    </Badge>
  );
}
