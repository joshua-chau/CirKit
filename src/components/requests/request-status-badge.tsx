import type { RequestResponse } from "@/lib/requests/request-types";
import { cn } from "@/lib/utils";

type RequestStatus = RequestResponse["requestStatus"];

const statusLabels: Record<RequestStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Borrowing",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

const statusStyles: Record<RequestStatus, string> = {
  PENDING: "border-border bg-secondary text-secondary-foreground",
  APPROVED: "border-foreground/15 bg-foreground/5 text-foreground",
  DECLINED: "border-transparent bg-muted text-muted-foreground",
  CANCELLED: "border-transparent bg-muted text-muted-foreground",
  COMPLETED: "border-transparent bg-muted text-muted-foreground",
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const label = statusLabels[status];
  const badge = (
    <span
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-xs font-medium",
        statusStyles[status],
      )}
    >
      {label}
    </span>
  );

  return badge;
}
