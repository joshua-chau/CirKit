import type { Metadata } from "next";
import { Suspense } from "react";
import { LogIn } from "lucide-react";

import {
  BorrowingItemsList,
  type BorrowingListItem,
} from "@/components/requests/borrowing-items-list";
import { buttonVariants } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/loading-state";
import prisma from "@/lib/prisma";
import { mapRequestRecordToResponse } from "@/lib/requests/request-response-mapper";
import { getMyRequests } from "@/lib/requests/request-service";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Borrowing Items · CirKit",
};

export default function BorrowingItemsPage() {
  const page = (
    <Suspense
      fallback={
        <section className="space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="flex items-center gap-2.5 text-3xl font-semibold tracking-tight">
                <LogIn className="size-7 -scale-x-100 text-muted-foreground" aria-hidden="true" />
                Borrowing Items
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">Items you borrow from others</p>
            </div>
            <button
              type="button"
              disabled
              className={buttonVariants({ variant: "outline" })}
            >
              Refresh
            </button>
          </header>
          <LoadingState label="Loading borrowing items…" />
        </section>
      }
    >
      <BorrowingItemsContent />
    </Suspense>
  );

  return page;
}

function itemImageSrc(itemId: string, itemImageKey: string | null): string | null {
  if (!itemImageKey) return null;
  const version = itemImageKey.slice(itemImageKey.lastIndexOf("/") + 1);
  return `/api/items/${encodeURIComponent(itemId)}/image?v=${encodeURIComponent(version)}`;
}

async function BorrowingItemsContent() {
  const user = await requireUser();

  // Changed: Read requests on the server instead of fetching an API in useEffect.
  const requests: BorrowingListItem[] = [];
  let loadError = "";

  try {
    const records = await getMyRequests(user.id);
    const uniqueItemIds = Array.from(new Set(records.map((record) => record.itemId)));
    const imageByItemId = new Map<string, string | null>();

    if (uniqueItemIds.length > 0) {
      const items = await prisma.item.findMany({
        where: { itemId: { in: uniqueItemIds } },
        select: {
          itemId: true,
          itemImageKey: true,
          itemArchivedAt: true,
          ownerId: true,
          itemAccesses: {
            where: { group: { members: { some: { userId: user.id } } } },
            select: { itemAccessId: true },
            take: 1,
          },
        },
      });

      for (const item of items) {
        const canView =
          item.ownerId === user.id ||
          (item.itemArchivedAt === null && item.itemAccesses.length > 0);
        imageByItemId.set(
          item.itemId,
          canView ? itemImageSrc(item.itemId, item.itemImageKey) : null,
        );
      }
    }

    for (const record of records) {
      const response = mapRequestRecordToResponse(record);

      const borrowingItem: BorrowingListItem = {
        ...response,
        itemName: record.item.itemName,
        groupName: record.group.name,
        itemImageUrl: imageByItemId.get(record.itemId) ?? null,
      };

      requests.push(borrowingItem);
    }
  } catch (error) {
    console.error("Could not load borrowing items:", error);
    loadError = "Could not load your borrowing items.";
  }

  // Changed: Pass server-loaded data and any loading error to the client list.
  const content = (
    <BorrowingItemsList
      requests={requests}
      loadError={loadError}
    />
  );
  return content;
}
