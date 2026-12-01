"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ITEM_CATEGORIES, ITEM_CONDITIONS, type ItemFilters as Filters } from "@/lib/items/item-types";
import { cn } from "@/lib/utils";

const selectClassName = "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus-visible:outline-2 disabled:opacity-50";

export function ItemFilters({ filters, className }: { filters: Filters; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const hasFilters = ["category", "condition", "availability"].some(key => searchParams.has(key));

  function update(key?: keyof Filters, value?: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (key) {
      if (value) params.set(key, value);
      else params.delete(key);
    } else {
      for (const name of ["category", "condition", "availability"]) params.delete(name);
    }
    const query = params.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return (
    <section aria-label="Filter items" aria-busy={pending} className={cn("rounded-xl border bg-card p-4", className)}>
      <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <legend className="sr-only">Filter items</legend>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          <span>Category</span>
          <select className={selectClassName} value={filters.category ?? ""} onChange={event => update("category", event.target.value)}>
            <option value="">All categories</option>
            {ITEM_CATEGORIES.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          <span>Condition</span>
          <select className={selectClassName} value={filters.condition ?? ""} onChange={event => update("condition", event.target.value)}>
            <option value="">All conditions</option>
            {ITEM_CONDITIONS.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          <span>Availability</span>
          <select className={selectClassName} value={filters.availability ?? ""} onChange={event => update("availability", event.target.value)}>
            <option value="">All availability</option>
            <option value="AVAILABLE">Available</option>
            <option value="BORROWED">Borrowed</option>
          </select>
        </label>
        <div className="flex items-end">
          <Button type="button" variant="outline" size="lg" disabled={!hasFilters} onClick={() => update()} className="w-full sm:w-auto">
            Clear filters
          </Button>
        </div>
      </fieldset>
      {pending && <p role="status" className="mt-3 text-xs text-muted-foreground">Updating items…</p>}
    </section>
  );
}
