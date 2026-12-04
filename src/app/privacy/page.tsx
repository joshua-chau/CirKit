import type { Metadata } from "next";
import Link from "next/link";
import { Boxes } from "lucide-react";

import { LOGIN_PATH } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Privacy Policy · CirKit",
  description: "How CirKit collects, uses, and protects your account and sharing data.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-muted/35 px-6 py-12 [font-family:var(--font-geist-sans)]">
      <div className="mx-auto max-w-2xl rounded-xl border bg-background p-8 shadow-xs">
        <div className="mb-8 flex items-center justify-between gap-4 border-b pb-5">
          <Link
            href={LOGIN_PATH}
            className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Boxes className="size-5" aria-hidden="true" />
            </span>
            CirKit
          </Link>
          <Link
            href={LOGIN_PATH}
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Sign in →
          </Link>
        </div>

        <article className="space-y-6 text-sm leading-relaxed text-foreground">
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Privacy Policy</h1>
            <p className="text-muted-foreground">Last updated: December 4, 2026</p>
          </header>

          <p>
            CirKit is a group item-sharing application that helps friends and communities lend and
            borrow everyday items. This policy explains what information CirKit collects and how it
            is used.
          </p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">1. Information We Collect</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>
                <strong className="text-foreground">Account details:</strong> Your name, email
                address, and profile picture (provided directly or via Google / GitHub sign-in).
              </li>
              <li>
                <strong className="text-foreground">Sharing activity:</strong> Groups you create or
                join, items you list, borrow requests, notifications, and group invitations.
              </li>
              <li>
                <strong className="text-foreground">Uploaded images:</strong> Profile, group, and
                item photos you upload, stored in private object storage and served only to
                authorized CirKit users.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">2. How We Use Your Information</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>Authenticate your account and maintain your signed-in session.</li>
              <li>Display your shared items, group memberships, and borrow requests to group members.</li>
              <li>Send group invitation emails when a group owner invites an email address.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">3. Data Sharing &amp; Storage</h2>
            <p className="text-muted-foreground">
              We do not sell your personal information or use it for advertising. Your profile,
              items, and request activity are visible only to members of the groups you choose to
              share with. Authentication sessions use HTTP-only cookies, and uploaded images are
              access-controlled by group membership.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">4. Managing Your Data</h2>
            <p className="text-muted-foreground">
              You can update your profile name, remove uploaded photos, archive items, or leave
              groups directly inside CirKit. To request complete account deletion or ask questions
              about your data, contact the CirKit project maintainers.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
