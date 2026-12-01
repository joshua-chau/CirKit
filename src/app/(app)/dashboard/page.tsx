import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, LogIn, LogOut } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/loading-state";
import type { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireUser } from "@/server/auth/session";
import { ItemThumbnail } from "./_components/item-thumbnail";

const activityLabels = {
  PENDING: "Pending",
  APPROVED: "Approved",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  COMPLETED: "Returned",
};

const updatedTime = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      <Suspense fallback={<LoadingState label="Loading dashboard…" />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  const activeInventory = { ownerId: user.id, itemArchivedAt: null };
  const [items, activeCount, archivedCount, borrowing, lending] = await Promise.all([
    prisma.item.findMany({
      where: activeInventory,
      orderBy: [{ itemCreatedAt: "desc" }, { itemId: "desc" }],
      take: 6,
      select: { itemId: true, itemName: true, itemImageKey: true },
    }),
    prisma.item.count({ where: activeInventory }),
    prisma.item.count({ where: { ownerId: user.id, itemArchivedAt: { not: null } } }),
    getRecentRequests({ borrowerId: user.id }, user.id),
    getRecentRequests({ item: { ownerId: user.id } }, user.id),
  ]);

  return (
    <div className="space-y-5">
      <section aria-labelledby="my-inventory" className="rounded-2xl border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="my-inventory" className="text-xl font-semibold tracking-tight">My inventory</h2>
            <p className="mt-1 text-sm text-muted-foreground">{activeCount} active · {archivedCount} archived</p>
          </div>
          <Link href="/myitems" className={buttonVariants({ variant: "outline" })}>
            View inventory <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {items.length === 0 ? (
          <p className="mt-5 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">No active items in your inventory yet.</p>
        ) : (
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {items.map((item) => (
              <li key={item.itemId} className="min-w-0">
                <Link
                  href={`/myitems/${encodeURIComponent(item.itemId)}`}
                  className="group block rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-foreground/25 hover:bg-muted/40 hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <ItemThumbnail src={itemImageSrc(item.itemId, item.itemImageKey)} />
                  <p className="mt-2 truncate text-sm font-medium group-hover:underline" title={item.itemName}>
                    {item.itemName}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <RequestSection direction="borrowing" requests={borrowing} viewerId={user.id} />
      <RequestSection direction="lending" requests={lending} viewerId={user.id} />
    </div>
  );
}

function getRecentRequests(where: Prisma.RequestWhereInput, viewerId: string) {
  return prisma.request.findMany({
    where,
    orderBy: [{ requestUpdatedAt: "desc" }, { requestId: "desc" }],
    take: 3,
    select: {
      requestId: true,
      requestStatus: true,
      requestUpdatedAt: true,
      borrower: { select: { name: true } },
      item: {
        select: {
          itemId: true,
          itemName: true,
          itemImageKey: true,
          itemArchivedAt: true,
          ownerId: true,
          itemAccesses: {
            where: { group: { members: { some: { userId: viewerId } } } },
            select: { itemAccessId: true },
            take: 1,
          },
          owner: { select: { name: true } },
        },
      },
    },
  });
}

function RequestSection({
  direction,
  requests,
  viewerId,
}: {
  direction: "borrowing" | "lending";
  requests: Awaited<ReturnType<typeof getRecentRequests>>;
  viewerId: string;
}) {
  const borrowing = direction === "borrowing";

  return (
    <section aria-labelledby={direction} className="rounded-2xl border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id={direction} className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            {borrowing ? (
              <LogIn className="size-5 -scale-x-100 text-muted-foreground" aria-hidden="true" />
            ) : (
              <LogOut className="size-5 text-muted-foreground" aria-hidden="true" />
            )}
            {borrowing ? "Borrowing" : "Lending"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {borrowing ? "Items you borrow from others" : "Items you lend to others"}
          </p>
        </div>
        <Link
          href={borrowing ? "/borrowing-items" : "/lending-items"}
          className={buttonVariants({ variant: "outline" })}
        >
          View {direction} requests <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      {requests.length === 0 ? (
        <p className="mt-5 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
          {borrowing ? "You haven’t sent any borrowing requests yet." : "No one has requested your items yet."}
        </p>
      ) : (
        <ul className="mt-4 divide-y">
          {requests.map((request) => (
            <li key={request.requestId}>
              <Link
                href={`${borrowing ? "/borrowing-items" : "/lending-items"}?requestId=${encodeURIComponent(request.requestId)}`}
                className="group -mx-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-3 py-3 transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <ItemThumbnail src={requestItemImageSrc(request.item, viewerId)} />
                <div className="min-w-32 flex-1 wrap-break-word">
                  <p className="font-medium group-hover:underline">{request.item.itemName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {borrowing ? `Owner: ${request.item.owner.name}` : `Borrower: ${request.borrower.name}`}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                    {activityLabels[request.requestStatus]}
                  </span>
                  <time dateTime={request.requestUpdatedAt.toISOString()} className="text-xs text-muted-foreground">
                    {updatedTime.format(request.requestUpdatedAt)}
                  </time>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function itemImageSrc(itemId: string, itemImageKey: string | null): string | null {
  if (!itemImageKey) return null;
  const version = itemImageKey.slice(itemImageKey.lastIndexOf("/") + 1);
  return `/api/items/${encodeURIComponent(itemId)}/image?v=${encodeURIComponent(version)}`;
}

function requestItemImageSrc(
  item: Awaited<ReturnType<typeof getRecentRequests>>[number]["item"],
  viewerId: string,
): string | null {
  const canView =
    item.ownerId === viewerId ||
    (item.itemArchivedAt === null && item.itemAccesses.length > 0);
  return canView ? itemImageSrc(item.itemId, item.itemImageKey) : null;
}
