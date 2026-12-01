"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";

import { ItemThumbnail } from "@/components/items/item-thumbnail";
import { RequestStatusBadge } from "@/components/requests/request-status-badge";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/loading-state";
import { cn } from "@/lib/utils";
import {
  cancelRequestAction,
  returnRequestAction,
  type RequestActionResult,
} from "@/server/requests/request.actions";
import type { BorrowingItemResponse } from "@/lib/requests/request-types";

export type BorrowingListItem = BorrowingItemResponse & {
  itemImageUrl: string | null;
};

// Added: The Server Component owns the list data.
type BorrowingItemsListProps = {
  requests: BorrowingListItem[];
  loadError: string;
};

type BorrowingAction = "cancel" | "return";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatRequestDate(value: string) {
  // Preserve calendar dates without shifting the borrowing day.
  const date = new Date(value + "T00:00:00Z");
  const formattedDate = dateFormatter.format(date);

  return formattedDate;
}

function isActiveStatus(status: BorrowingItemResponse["requestStatus"]): boolean {
  return status === "PENDING" || status === "APPROVED";
}

export function BorrowingItemsList({
  requests,
  loadError,
}: BorrowingItemsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetRequestId = searchParams.get("requestId") ?? "";

  // Changed: Keep interaction state locally, but render requests from props.
  const [actionError, setActionError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isRefreshing, startRefresh] = useTransition();
  const actionInProgress = useRef(false);
  const lastFocusedRequestId = useRef("");

  const isBusy = isPending || isRefreshing;

  // Scroll to and focus a deep-linked borrowing request once rendered.
  useEffect(() => {
    if (targetRequestId.length === 0) {
      lastFocusedRequestId.current = "";
      return;
    }

    if (loadError.length > 0 || lastFocusedRequestId.current === targetRequestId) {
      return;
    }

    const element = document.getElementById("borrowing-request-" + targetRequestId);
    if (element === null) {
      return;
    }

    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: "center" });
    lastFocusedRequestId.current = targetRequestId;
  }, [requests, targetRequestId, loadError]);

  // Dismiss the highlight when clicking anywhere outside the highlighted row (or pressing Escape).
  useEffect(() => {
    if (targetRequestId.length === 0) {
      return;
    }

    function clearHighlight() {
      const params = new URLSearchParams(window.location.search);
      if (!params.has("requestId")) return;
      params.delete("requestId");
      const query = params.toString();
      const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (target instanceof Element && target.closest('[role="dialog"]')) return;
      const highlighted = document.getElementById("borrowing-request-" + targetRequestId);
      if (highlighted?.contains(target)) return;
      clearHighlight();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        clearHighlight();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [targetRequestId]);

  // Changed: Reload the Server Component instead of calling the list API.
  function refreshRequests(): void {
    if (isBusy || actionInProgress.current) {
      return;
    }

    setActionError("");

    startRefresh(() => {
      router.refresh();
    });
  }

  // Changed: Invoke Server Actions instead of posting to Request API routes.
  function handleAction(
    requestId: string,
    action: BorrowingAction,
  ): void {
    if (isBusy || actionInProgress.current) {
      return;
    }

    actionInProgress.current = true;
    setActionError("");

    startTransition(async () => {
      try {
        let result: RequestActionResult;

        if (action === "cancel") {
          result = await cancelRequestAction(requestId);
        } else {
          result = await returnRequestAction(requestId);
        }

        if (!result.ok) {
          setActionError(result.error);

          // Added: Reload stale records after a state conflict or missing request.
          if (
            result.code === "CONFLICT" ||
            result.code === "NOT_FOUND"
          ) {
            router.refresh();
          }
        }

        // Successful Actions revalidate this page and return updated server data.
      } catch {
        setActionError(
          "Could not confirm the update. Refresh the list to check its status.",
        );
      } finally {
        actionInProgress.current = false;
      }
    });
  }

  const hasLoadError = loadError.length > 0;
  const actionsDisabled = isBusy || hasLoadError;
  const showEmptyState = !hasLoadError && requests.length === 0;
  const targetExists =
    targetRequestId.length > 0 &&
    requests.some((request) => request.requestId === targetRequestId);
  const showMissingTarget =
    !hasLoadError &&
    targetRequestId.length > 0 &&
    !targetExists;

  const activeRequests = requests.filter((request) =>
    isActiveStatus(request.requestStatus),
  );
  const historyRequests = requests.filter(
    (request) => !isActiveStatus(request.requestStatus),
  );

  function renderRow(request: BorrowingListItem) {
    const startDate = formatRequestDate(request.requestStartDate);
    const endDate = formatRequestDate(request.requestEndDate);
    let dateLabel = startDate;

    if (request.requestStartDate !== request.requestEndDate) {
      dateLabel = startDate + " – " + endDate;
    }

    const isTarget = request.requestId === targetRequestId;

    return (
      <li
        key={request.requestId}
        id={"borrowing-request-" + request.requestId}
        className={cn(
          "scroll-mt-6 outline-none",
          isTarget
            ? "-mx-3 rounded-xl bg-muted/40 px-3 py-4 ring-2 ring-primary/60"
            : "py-4 first:pt-2 last:pb-0",
        )}
        tabIndex={-1}
        aria-label={request.itemName + " — " + request.groupName}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <ItemThumbnail src={request.itemImageUrl} />
            <div className="min-w-0 space-y-1">
              <h3 className="break-words font-medium leading-snug">
                {request.itemName}
              </h3>
              <p className="break-words text-sm text-muted-foreground">
                {request.groupName} · {dateLabel}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pl-4">
            <RequestStatusBadge status={request.requestStatus} />
            {request.requestStatus === "PENDING" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={actionsDisabled}
                onClick={() => handleAction(request.requestId, "cancel")}
              >
                Cancel request
              </Button>
            )}
            {request.requestStatus === "APPROVED" && (
              <Button
                type="button"
                size="sm"
                disabled={actionsDisabled}
                onClick={() => handleAction(request.requestId, "return")}
              >
                Return
              </Button>
            )}
          </div>
        </div>
      </li>
    );
  }

  const list = (
    <section className="space-y-6" aria-busy={isBusy}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-semibold tracking-tight">
            <LogIn className="size-7 -scale-x-100 text-muted-foreground" aria-hidden="true" />
            Borrowing Items
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Items you borrow from others</p>
        </div>
        {/* Added: Refresh server data without maintaining another client list. */}
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={refreshRequests}
        >
          {isRefreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </header>

      {isPending && (
        <LoadingState label="Updating borrowing items…" compact />
      )}

      {hasLoadError && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {loadError} Use Refresh to retry.
        </p>
      )}

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </p>
      )}

      {showMissingTarget && (
        <p
          role="status"
          className="rounded-xl border bg-muted/50 px-4 py-3 text-sm text-foreground"
        >
          The selected request was not found in your borrowing requests.
        </p>
      )}

      {showEmptyState && (
        <div className="rounded-2xl border bg-card p-12 text-center">
          <h2 className="text-lg font-medium">No borrowing requests yet</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            You haven’t requested any items yet.
          </p>
        </div>
      )}

      {!hasLoadError && requests.length > 0 && (
        <div className="space-y-5">
          <section
            aria-label="Active borrowing requests"
            className="rounded-2xl border bg-card p-6"
          >
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-semibold tracking-tight">Active</h2>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {activeRequests.length}
              </span>
            </div>
            {activeRequests.length === 0 ? (
              <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
                No active borrowing requests.
              </p>
            ) : (
              <ul className="mt-4 divide-y">{activeRequests.map(renderRow)}</ul>
            )}
          </section>

          <section
            aria-label="Borrowing history"
            className="rounded-2xl border bg-card p-6"
          >
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-semibold tracking-tight">History</h2>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {historyRequests.length}
              </span>
            </div>
            {historyRequests.length === 0 ? (
              <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
                No past requests yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y">
                {historyRequests.map(renderRow)}
              </ul>
            )}
          </section>
        </div>
      )}
    </section>
  );

  return list;
}
