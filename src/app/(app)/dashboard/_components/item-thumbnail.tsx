"use client";

import { useState } from "react";
import Image from "next/image";
import { Package } from "lucide-react";

type Props = {
  src: string | null;
};

/**
 * Square item thumbnail for the dashboard. Shows the item photo when
 * available and falls back to a package icon when missing or unreadable.
 */
export function ItemThumbnail({ src }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"
      >
        <Package className="size-5" />
      </span>
    );
  }

  return (
    <span className="block size-12 shrink-0 overflow-hidden rounded-xl border bg-muted">
      {/* unoptimized: the image route needs the viewer's session cookie. */}
      <Image
        src={src}
        alt=""
        width={48}
        height={48}
        unoptimized
        className="size-full object-cover"
        onError={() => setFailedSrc(src)}
      />
    </span>
  );
}
