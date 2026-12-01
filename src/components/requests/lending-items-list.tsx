"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogOut } from "lucide-react";

import { ItemThumbnail } from "@/components/items/item-thumbnail";
import { RequestStatusBadge } from "@/components/requests/request-status-badge";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/loading-state";
import { loginUrlFor } from "@/lib/routes";
import { cn } from "@/lib/utils";
import {
  approveRequestAction,
  declineAllPendingRequestsAction,
  declineRequestAction,
  type DeclineAllRequestsActionResult,
  type RequestActionResult,
} from "@/server/requests/request.actions";
import type { LendingItemResponse } from "@/lib/requests/request-types";

export type LendingListItem = LendingItemResponse & {
  itemImageUrl: string | null;
};

// Added: The Server Component owns the received request list.
type LendingItemsListProps = {
  requests: LendingListItem[];
  loadError: string;
};

type OwnerAction = "approve" | "decline" | "decline-all";

const calendarDateFormatter = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const timestampFormatter = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Toronto",
  timeZoneName: "short",
});

/** Formats a calendar date without shifting it to another day. */
function formatRequestDate(value: string): string {
  const date = new Date(value + "T00:00:00Z");
  const formattedDate = calendarDateFormatter.format(date);

  return formattedDate;
}

/** Displays an actual event timestamp in Toronto's local time. */
function formatRequestTimestamp(value: string): string {
  const date = new Date(value);
  const formattedTimestamp = timestampFormatter.format(date);

  return formattedTimestamp;
}

function isActiveStatus(status: LendingItemResponse["requestStatus"]): boolean {
  return status === "PENDING" || status === "APPROVED";
}

/** Changed: Preserve the selected request when an Action session has expired. */
function redirectToLogin(requestId: string): void {
  let destination = "/lending-items";

  if (requestId.length > 0) {
    const encodedRequestId = encodeURIComponent(requestId);
    destination += "?requestId=" + encodedRequestId;
  }

  const loginUrl = loginUrlFor(destination);

  window.location.assign(loginUrl);
}

export function LendingItemsList({
  requests,
  loadError,
}: LendingItemsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetRequestId = searchParams.get("requestId") ?? "";

  // Changed: Keep only interaction state in the Client Component.
  const [isPending, startTransition] = useTransition();
  const [isRefreshing, startRefresh] = useTransition();
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Prevent two actions from starting before React updates the buttons.
  const actionInProgress = useRef(false);

  // Avoid moving focus again after every list refresh.
  const lastFocusedRequestId = useRef("");

  const isBusy = isPending || isRefreshing;

  // Changed: Locate the target after server-provided records are rendered.
  useEffect(() => {
    if (targetRequestId.length === 0) {
      lastFocusedRequestId.current = "";
      return;
    }

    if (loadError.length > 0) {
      return;
    }

    if (lastFocusedRequestId.current === targetRequestId) {
      return;
    }

    // The element is found only after its server-provided record is rendered.
    const elementId = "received-request-" + targetRequestId;
    const element = document.getElementById(elementId);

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
      const highlighted = document.getElementById("received-request-" + targetRequestId);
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

  // Changed: Refresh the server-rendered list.
  function refreshRequests(): void {
    if (isBusy || actionInProgress.current) {
      return;
    }

    setActionError("");
    setSuccessMessage("");

    startRefresh(() => {
      router.refresh();
    });
  }

  // Changed: Submit owner operations through Server Actions.
  function handleAction(
    request: LendingListItem,
    action: OwnerAction,
  ): void {
    if (isBusy || actionInProgress.current) {
      return;
    }

    if (action === "approve") {
      const message =
        'Approve this request for "' + request.itemName +
        '"? The item will immediately be marked as borrowed. ' +
        "All other pending requests for this item, across all groups, " +
        "will be declined.";

      const confirmed = window.confirm(message);

      if (!confirmed) {
        return;
      }
    }

    if (action === "decline-all") {
      const message =
        'Decline every pending request for "' + request.itemName +
        '" across all groups?';

      const confirmed = window.confirm(message);

      if (!confirmed) {
        return;
      }
    }

    actionInProgress.current = true;
    setActionError("");
    setSuccessMessage("");

    startTransition(async () => {
      try {
        let result: RequestActionResult | DeclineAllRequestsActionResult;

        if (action === "approve") {
          result = await approveRequestAction(request.requestId);
        } else if (action === "decline") {
          result = await declineRequestAction(request.requestId);
        } else {
          result = await declineAllPendingRequestsAction(request.itemId);
        }

        if (!result.ok) {
          if (result.code === "UNAUTHENTICATED") {
            // Preserve the existing requestId when returning through login.
            redirectToLogin(targetRequestId);
            return;
          }

          setActionError(result.error);

          if (
            result.code === "CONFLICT" ||
            result.code === "NOT_FOUND"
          ) {
            router.refresh();
          }

          return;
        }

        if ("declinedCount" in result) {
          const message =
            "Pending requests declined for this item: " +
            result.declinedCount + ".";

          setSuccessMessage(message);
        } else if (action === "approve") {
          setSuccessMessage(
            "Request approved. The item is borrowed, and its other " +
            "pending requests have been declined.",
          );
        } else {
          setSuccessMessage("Request declined.");
        }

        // Successful Actions return refreshed server data through revalidation.
      } catch {
        setActionError(
          "Could not confirm the update. Refresh the list to check its status.",
        );
      } finally {
        actionInProgress.current = false;
      }
    });
  }

  // Changed: Use transition state instead of separate API loading flags.
  const hasLoadError = loadError.length > 0;
  const actionsDisabled = isBusy || hasLoadError;

  const showEmptyState =
    !hasLoadError && requests.length === 0;

  const targetExists = requests.some((request) => {
    const matchesTarget = request.requestId === targetRequestId;

    return matchesTarget;
  });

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

  function renderRow(request: LendingListItem) {
    const startDate = formatRequestDate(request.requestStartDate);
    const endDate = formatRequestDate(request.requestEndDate);
    const dateLabel =
      request.requestStartDate !== request.requestEndDate
        ? startDate + " – " + endDate
        : startDate;
    const createdAt = formatRequestTimestamp(request.requestCreatedAt);
    const updatedAt = formatRequestTimestamp(request.requestUpdatedAt);
    const completedAt =
      request.requestCompletedAt !== null
        ? formatRequestTimestamp(request.requestCompletedAt)
        : "";
    const isTarget = request.requestId === targetRequestId;

    return (
      <li
        key={request.requestId}
        id={"received-request-" + request.requestId}
        className={cn(
          "scroll-mt-6 outline-none",
          isTarget
            ? "-mx-3 rounded-xl bg-muted/40 px-3 py-4 ring-2 ring-primary/60"
            : "py-4 first:pt-2 last:pb-0",
        )}
        tabIndex={-1}
        aria-label={request.itemName + " — " + request.borrowerName}
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <ItemThumbnail src={request.itemImageUrl} />
              <div className="min-w-0 space-y-1">
                <h3 className="break-words font-medium leading-snug">
                  {request.itemName}
                </h3>
                <p className="break-words text-sm text-muted-foreground">
                  Requested by {request.borrowerName} · {request.groupName} ·{" "}
                  {dateLabel}
                </p>
                <p className="text-xs text-muted-foreground">
                  Submitted {createdAt}
                  {updatedAt !== createdAt ? ` · Updated ${updatedAt}` : ""}
                  {completedAt ? ` · Returned ${completedAt}` : ""}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center sm:pl-4">
              <RequestStatusBadge status={request.requestStatus} />
            </div>
          </div>

          {request.requestStatus === "PENDING" && (
            <div className="flex flex-wrap items-center gap-2 sm:pl-16">
              <Button
                type="button"
                size="sm"
                disabled={actionsDisabled}
                onClick={() => handleAction(request, "approve")}
              >
                Approve
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={actionsDisabled}
                onClick={() => handleAction(request, "decline")}
              >
                Decline
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={actionsDisabled}
                onClick={() => handleAction(request, "decline-all")}
              >
                Decline all pending for this item
              </Button>
            </div>
          )}
        </div>
      </li>
    );
  }

  const list = (
    <section className="space-y-6" aria-busy={isBusy}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-semibold tracking-tight">
            <LogOut className="size-7 text-muted-foreground" aria-hidden="true" />
            Lending Items
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Items you lend to others</p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={refreshRequests}
        >
          {isRefreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </header>

      {/* Changed: Show progress during an Action or server refresh. */}
      {isPending && (
        <LoadingState label="Updating received requests…" compact />
      )}

      {loadError && (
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

      {successMessage && (
        <p
          role="status"
          className="rounded-xl border bg-muted/50 px-4 py-3 text-sm text-foreground"
        >
          {successMessage}
        </p>
      )}

      {showMissingTarget && (
        <p
          role="status"
          className="rounded-xl border bg-muted/50 px-4 py-3 text-sm text-foreground"
        >
          The selected request was not found in your received requests.
        </p>
      )}

      {showEmptyState && (
        <div className="rounded-2xl border bg-card p-12 text-center">
          <h2 className="text-lg font-medium">No lending requests yet</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            You haven’t received any requests for your items yet.
          </p>
        </div>
      )}

      {!hasLoadError && requests.length > 0 && (
        <div className="space-y-5">
          <section
            aria-label="Active lending requests"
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
                No active lending requests.
              </p>
            ) : (
              <ul className="mt-4 divide-y">{activeRequests.map(renderRow)}</ul>
            )}
          </section>

          <section
            aria-label="Lending history"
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
