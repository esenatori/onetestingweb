import { cn } from "@/lib/utils";
import type { ExecutionStatus } from "@prisma/client";

const STATUS_CONFIG: Record<
  ExecutionStatus,
  { label: string; className: string }
> = {
  PENDING:   { label: "Pending",   className: "bg-muted text-muted-foreground" },
  QUEUED:    { label: "Queued",    className: "bg-blue-100 text-blue-700" },
  RUNNING:   { label: "Running",   className: "bg-amber-100 text-amber-700" },
  PASSED:    { label: "Passed",    className: "bg-emerald-100 text-emerald-700" },
  FAILED:    { label: "Failed",    className: "bg-red-100 text-red-700" },
  CANCELLED: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
  TIMEOUT:   { label: "Timeout",   className: "bg-orange-100 text-orange-700" },
  ERROR:     { label: "Error",     className: "bg-red-100 text-red-700" },
};

interface Props {
  status: ExecutionStatus;
  size?: "sm" | "md";
}

export function ExecutionStatusBadge({ status, size = "md" }: Props) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        config.className,
      )}
    >
      {status === "RUNNING" && (
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5 animate-pulse" />
      )}
      {config.label}
    </span>
  );
}
