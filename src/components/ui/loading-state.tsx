import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

type LoadingStateProps = {
  label?: string;
  centered?: boolean;
  compact?: boolean;
  className?: string;
};

export function LoadingState({
  label = "Loading…",
  centered = false,
  compact = false,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground",
        centered ? "justify-center py-8" : !compact && "py-2",
        className,
      )}
    >
      <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
