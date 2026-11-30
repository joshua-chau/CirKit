"use client";

import { startTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// Regular polling interval for mutations that do not emit notifications (e.g. sharing an item).
const POLL_INTERVAL_MS = 5_000;
// Debounce window to coalesce burst notification or tab-visibility events into one refresh.
const EVENT_DEBOUNCE_MS = 1_000;
// Custom browser event dispatched by NotificationBell when an SSE notification arrives.
export const NOTIFICATION_REFRESH_EVENT = "cirkit:notification-changed";

/**
 * Checks whether the user is actively typing, choosing a select option, or
 * viewing an open dialog/popover so background refreshes never interrupt input.
 */
function isUserInteractingWithForm(): boolean {
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    const tag = active.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active.isContentEditable) {
      return true;
    }
  }
  return document.querySelector('[role="dialog"]') !== null;
}

/**
 * Invisible background listener mounted once in the authenticated app layout.
 * Re-fetches active Server Component data without a full page reload via `router.refresh()`:
 * 1. Polls every 5s while the tab is visible and idle.
 * 2. Refreshes ~1s after an SSE notification event arrives.
 * 3. Catches up ~1s after the user returns to a backgrounded tab.
 */
export function AutoRefresh() {
  const router = useRouter();
  // Store router in a ref so the timers/listeners below only attach once on mount.
  const routerRef = useRef(router);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    let debounceTimer: number | null = null;

    function clearDebounce() {
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
        debounceTimer = null;
      }
    }

    // Silently re-runs Server Component queries while preserving scroll and client state.
    function triggerRefresh() {
      if (document.visibilityState !== "visible") return;
      if (isUserInteractingWithForm()) return;

      startTransition(() => {
        routerRef.current.refresh();
      });
    }

    // Waits 1s before refreshing so rapid consecutive events merge into a single request.
    function scheduleQuickRefresh() {
      if (document.visibilityState !== "visible") return;
      clearDebounce();
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null;
        triggerRefresh();
      }, EVENT_DEBOUNCE_MS);
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        scheduleQuickRefresh();
      }
    }

    // 1. Periodic 5s fallback polling for non-notification changes (shared items, edits, etc.).
    const pollTimer = window.setInterval(triggerRefresh, POLL_INTERVAL_MS);
    // 2. Fast ~1s refresh piggybacking on existing SSE notification events.
    window.addEventListener(NOTIFICATION_REFRESH_EVENT, scheduleQuickRefresh);
    // 3. Catch-up refresh when switching back to this browser tab.
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearDebounce();
      window.clearInterval(pollTimer);
      window.removeEventListener(NOTIFICATION_REFRESH_EVENT, scheduleQuickRefresh);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return null;
}
