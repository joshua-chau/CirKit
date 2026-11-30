import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ItemRefreshButton } from "@/components/items/item-refresh-button";
import { getMyItems } from "@/lib/items/item-service";
import type { ItemSummary, ItemFilters as Filters } from "@/lib/items/item-types";
import { ItemFilters } from "@/components/items/item-filters";
import { ItemValidationError, validateItemFilters } from "@/lib/items/item-validation";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { mapItemToView } from "@/server/items/item-view";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Changed: Read the inventory on the server and keep the list selection in the URL.
export default function MyItemsPage({ searchParams }: Props) {
  const page = (
    <Suspense fallback={<p role="status">Loading your items…</p>}>
      <MyItemsContent searchParams={searchParams} />
    </Suspense>
  );

  return page;
}

async function MyItemsContent({ searchParams }: Props) {
  const user = await requireUser();
  const params = await searchParams;
  const archived = params.archived === "true";
  const items: ItemSummary[] = [];
  let filters: Filters = {};
  let loadError = "";
  try {
    filters = validateItemFilters(params);
    const records = await getMyItems(user.id, archived, filters);
    for (const record of records) {
      const item = mapItemToView(record);
      items.push({ ...item, activeRequestCount: record.activeRequestCount });
    }
  } catch (error) {
    if (error instanceof ItemValidationError) {
      loadError = error.message;
    } else {
      console.error("Could not load owned items:", error);
      loadError = "Could not load your items. Try again.";
    }
  }

  const active: ItemSummary[] = [];
  const inactive: ItemSummary[] = [];
  for (const item of items) {
    if (item.itemStatus === "BORROWED" || item.activeRequestCount > 0) {
      active.push(item);
    } else {
      inactive.push(item);
    }
  }
  let sections = [
    { title: "Active items", description: "Items with pending requests or currently lent out.", items: active },
    { title: "Inactive items", description: "Available items with no pending or approved requests.", items: inactive },
  ];
  let emptyTitle = "No items yet";
  let emptyDescription = "Items you add will appear here.";
  let currentPage: "page" | undefined = "page";
  let archivedPage: "page" | undefined;
  if (archived) {
    sections = [{ title: "Archived items", description: "Details and request history are retained.", items: items }];
    emptyTitle = "No archived items";
    emptyDescription = "Items you archive will appear here.";
    currentPage = undefined;
    archivedPage = "page";
  }
  const filterParams = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) filterParams.set(key, value);
  }
  const hasFilters = filterParams.size > 0;
  const currentHref = hasFilters ? `/myitems?${filterParams}` : "/myitems";
  filterParams.set("archived", "true");
  const archivedHref = `/myitems?${filterParams}`;
  if (hasFilters) {
    emptyTitle = "No matching items";
    emptyDescription = "Try different filters or clear them to see all items in this list.";
  }
  const addClass = buttonVariants({ variant: "default" });
  const showEmpty = !loadError && items.length === 0;

  const page = (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My Items</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your items and their current availability.</p>
        </div>
        <div className="flex items-center gap-2">
          <ItemRefreshButton />
          <Link href="/myitems/new" className={addClass}>
            <Plus className="size-4" aria-hidden="true" />
            Add item
          </Link>
        </div>
      </header>
      <div className="space-y-3">
        <nav aria-label="Item lists" className="inline-flex rounded-lg border bg-muted/60 p-1">
          <Link
            href={currentHref}
            aria-current={currentPage}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium transition-colors",
              !archived
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Current
          </Link>
          <Link
            href={archivedHref}
            aria-current={archivedPage}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium transition-colors",
              archived
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Archived
          </Link>
        </nav>
        <ItemFilters filters={filters} />
      </div>
      {loadError && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {loadError}
        </p>
      )}
      {showEmpty && (
        <div className="rounded-2xl border bg-card p-12 text-center">
          <h2 className="text-lg font-medium">{emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{emptyDescription}</p>
        </div>
      )}
      {!loadError && items.length > 0 && (
        <div className="space-y-5">
          {sections.map((section) => (
            <section key={section.title} aria-label={section.title} className="rounded-2xl border bg-card p-6">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {section.items.length}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{section.description}</p>
              {section.items.length === 0 ? (
                <p className="mt-5 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
                  No items in this section.
                </p>
              ) : (
                <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((item) => {
                    const itemPath = "/myitems/" + encodeURIComponent(item.itemId);
                    let status = "Available";
                    let statusClass = "bg-secondary text-secondary-foreground";
                    if (item.itemStatus === "BORROWED") {
                      status = "Borrowed";
                      statusClass = "border border-foreground/15 bg-foreground/5 text-foreground";
                    }
                    if (item.itemArchivedAt !== null) {
                      status = "Archived";
                      statusClass = "bg-muted text-muted-foreground";
                    }
                    return (
                      <li key={item.itemId} className="min-w-0">
                        <Link
                          href={itemPath}
                          className="group flex h-full flex-col overflow-hidden rounded-xl border bg-background transition-colors hover:border-foreground/20"
                        >
                          <div className="flex h-44 w-full items-center justify-center border-b bg-muted/35 p-4">
                            {item.itemImageUrl ? (
                              <Image
                                src={item.itemImageUrl}
                                alt=""
                                width={480}
                                height={320}
                                unoptimized
                                className="size-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                              />
                            ) : (
                              <Package className="size-8 text-muted-foreground/50" aria-hidden="true" />
                            )}
                          </div>
                          <div className="flex flex-1 flex-col gap-3 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="min-w-0 truncate text-base font-semibold tracking-tight group-hover:underline">
                                {item.itemName}
                              </h3>
                              <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", statusClass)}>
                                {status}
                              </span>
                            </div>
                            <dl className="grid grid-cols-2 gap-3 border-t pt-3">
                              <div className="min-w-0">
                                <dt className="text-xs text-muted-foreground">Category</dt>
                                <dd className="mt-0.5 truncate text-sm font-medium">{item.itemCategory}</dd>
                              </div>
                              <div className="min-w-0">
                                <dt className="text-xs text-muted-foreground">Condition</dt>
                                <dd className="mt-0.5 truncate text-sm font-medium">{item.itemCondition}</dd>
                              </div>
                            </dl>
                            {item.activeRequestCount > 0 && (
                              <p className="mt-auto text-xs text-muted-foreground">
                                {item.activeRequestCount} active {item.activeRequestCount === 1 ? "request" : "requests"}
                              </p>
                            )}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );

  return page;
}
