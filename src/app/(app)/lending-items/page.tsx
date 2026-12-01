import type { Metadata } from "next";
import { Suspense } from "react";
import { LogOut } from "lucide-react";

import {
  LendingItemsList,
  type LendingListItem,
} from "@/components/requests/lending-items-list";
import { buttonVariants } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/loading-state";
import prisma from "@/lib/prisma";
import { mapRequestRecordToResponse } from "@/lib/requests/request-response-mapper";
import { getReceivedRequests } from "@/lib/requests/request-service";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Lending Items · CirKit",
};

export default function LendingItemsPage() {
  const page = (
    <Suspense
      fallback={
        <section className="space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="flex items-center gap-2.5 text-3xl font-semibold tracking-tight">
                <LogOut className="size-7 text-muted-foreground" aria-hidden="true" />
                Lending Items
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">Items you lend to others</p>
            </div>
            <button
              type="button"
              disabled
              className={buttonVariants({ variant: "outline" })}
            >
              Refresh
            </button>
          </header>
          <LoadingState label="Loading received requests…" />
        </section>
      }
    >
      <LendingItemsContent />
    </Suspense>
  );

  return page;
}

function itemImageSrc(itemId: string, itemImageKey: string | null): string | null {
  if (!itemImageKey) return null;
  const version = itemImageKey.slice(itemImageKey.lastIndexOf("/") + 1);
  return `/api/items/${encodeURIComponent(itemId)}/image?v=${encodeURIComponent(version)}`;
}

async function LendingItemsContent() {
  const user = await requireUser();

  // Changed: Load received requests directly in the Server Component.
  const requests: LendingListItem[] = [];
  let loadError = "";

  try {
    const records = await getReceivedRequests(user.id);
    const uniqueItemIds = Array.from(new Set(records.map((record) => record.itemId)));
    const imageByItemId = new Map<string, string | null>();

    if (uniqueItemIds.length > 0) {
      const items = await prisma.item.findMany({
        where: { itemId: { in: uniqueItemIds }, ownerId: user.id },
        select: { itemId: true, itemImageKey: true },
      });

      for (const item of items) {
        imageByItemId.set(item.itemId, itemImageSrc(item.itemId, item.itemImageKey));
      }
    }

    for (const record of records) {
      const response = mapRequestRecordToResponse(record);

      const lendingItem: LendingListItem = {
        ...response,
        itemName: record.item.itemName,
        borrowerName: record.borrower.name,
        groupName: record.group.name,
        itemImageUrl: imageByItemId.get(record.itemId) ?? null,
      };

      requests.push(lendingItem);
    }
  } catch (error) {
    console.error("Could not load received requests:", error);
    loadError = "Could not load your received requests.";
  }

  // Changed: Pass server-loaded records to the interactive list.
  const content = (
    <LendingItemsList
      requests={requests}
      loadError={loadError}
    />
  );

  return content;
}
