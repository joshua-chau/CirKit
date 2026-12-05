# [CirKit](https://github.com/joshua-chau/CirKit)

Your circle's shared kit. Borrow what you need, lend with confidence, and always know where your items are.

**Quick Links:** [Live Cirkit](https://cirkit-99rb.onrender.com) | [Video Demo](https://youtu.be/BlVkIqvrbdQ) | [AI Interaction Log (`ai-session.md`)](./ai-session.md)

## Team

Nantong Li 1008118555 [nantong.li@mail.utoronto.ca](mailto:nantong.li@mail.utoronto.ca)

Xiwei Huang 1007902450 [xiwei.huang@mail.utoronto.ca](mailto:xiwei.huang@mail.utoronto.ca)

Shuhao Fan 1007998204 [sh.fan@mail.utoronto.ca](mailto:sh.fan@mail.utoronto.ca)

Joshua Chau 1008344720 [joshuatt.chau@mail.utoronto.ca](mailto:joshuatt.chau@mail.utoronto.ca)

## 1. Motivation

In our daily lives, we often have many everyday items, such as tools, appliances, and equipment, that we only need occasionally but still require. Purchasing these items can be expensive and lead to unnecessary expenses, especially when many people in this community already have similar items. Borrowing from friends, roommates, and trusted contacts can help, but it's inconvenient because people don’t know who owns a particular item or whether it is available.

This project, CirKit, aims to address this by providing a centralized platform for sharing all kinds of items within a trusted group. Target users include students, friends, and organizations willing to lend and borrow items with people they know. Instead of asking each person individually, users can browse the platform to see what's available within their network and submit a borrowing request directly.

Current approaches, such as group chats or community posts, often lack an organized process for checking item availability, sending borrowing requests, and managing return dates. As a result, these approaches can lead to scheduling conflicts, miscommunication, and tracking issues. Although public marketplaces allow people to exchange goods, they are not designed for temporary borrowing within private communities.

By integrating item listing, private group sharing, and availability tracking into a single web application, CirKit can make borrowing and sharing more convenient, organized, and reliable, encouraging more efficient use of existing resources, reducing unnecessary purchases, and even helping build networks.

## 2. Goal & Objectives

**Goal**: CirKit aims to make sharing everyday items within trusted groups more convenient by helping members discover available items and coordinate borrowing and returns.

**Objectives**:

1. **Support a complete sharing workflow**: Enable group members to discover an item, request dates, obtain approval, borrow it, and return it within one application.
2. **Support borrowing tracking:** Maintain consistent records of item ownership, borrowing dates, and borrowing status.
3. **Enforce appropriate access and permissions**: Restrict group data to its members and ensure that group management, item management, and borrowing actions follow the relevant membership and ownership permissions.
4. **Provide a clear and usable interface**: Help users understand item availability, request status, and required next actions through consistent navigation, clear feedback, and responsive layouts.

## 3. Video Demo

A walkthrough of CirKit's key features, user flow and technical highlights on our Render deployment: [Watch on YouTube](https://youtu.be/BlVkIqvrbdQ)

## 4. Technical Stack and Architecture

CirKit uses the **Next.js full-stack architecture**: the React user interface, server-side rendering, application operations, authentication integration, and HTTP endpoints are implemented in one TypeScript application. PostgreSQL stores the application records, Cloudflare R2 stores uploaded images, and the Gmail API supports group invitation emails. This structure gives the team one application to develop and run while keeping presentation, business rules, and external integrations in separate modules.

| Technology | Role in CirKit |
| :---- | :---- |
| Next.js 16 App Router | Provides page routing, layouts, Server Components, Server Actions, and API Route Handlers. |
| React 19 | Renders the interface and manages interactive forms, image previews, confirmations, and pending/error states. |
| TypeScript 5 | Defines shared data types and enables strict type checking across the frontend and backend. |
| Tailwind CSS 4 | Provides utility classes and theme variables for responsive layouts and consistent styling. |
| shadcn/ui and Base UI | Supply reusable interface components, including buttons, inputs, cards, and form controls. |
| Lucide React | Supplies icons used in the interface. |
| Node.js | Runs server-side application code, PostgreSQL access, image processing, and external service integrations. |
| PostgreSQL | Stores users, sessions, groups, memberships, invitations, items, sharing grants, and borrowing requests. Local development uses PostgreSQL 18. |
| Prisma ORM 7 and the PostgreSQL driver adapter | Provides generated database types, queries, transactions, and schema migrations. The adapter uses the `pg` driver. |
| Better Auth | Handles email/password authentication, sessions, and optional Google and GitHub sign-in. |
| Cloudflare R2 and AWS SDK for JavaScript | Store and retrieve private image objects through R2's S3-compatible API. |
| Sharp | Validates uploaded image contents by checking their format and decoding them. |
| Zod and domain validation functions | Validates authentication, profile, group, item, filter, and request inputs on the server. |
| Gmail API with OAuth 2.0 | Sends group invitations from the configured project sender account. |
| Docker Compose, npm, Turbopack, and ESLint | Support local database setup, application scripts, development builds, and linting. |

![System architecture](docs/images/architecture.png)

### 4.1 User / Browser

The browser opens pages, displays the dashboard, and sends user input to the application.

### 4.2 Route Guard

Next.js runs the route guard before rendering a protected page. If the browser has no session cookie, the guard redirects the user to the sign-in page. The page or Server Action uses Better Auth to verify the session.

### 4.3 Server Component

A Server Component prepares data for a page. The borrowing request feature has two main pages.

- **Lending.** Loads requests for items owned by the signed-in user and passes them as props to `LendingItemsList`.
- **Borrowing.** Loads requests sent by the signed-in user and passes them as props to `BorrowingItemsList`.

### 4.4 Client Component

A Client Component renders the data it receives and handles user interactions.

- **Lending list.** Let the owner approve or decline requests.
- **Borrowing list.** Lets the borrower cancel a pending request or mark a borrowed item as returned.

### 4.5 Route Handler

A Route Handler handles HTTP requests for a URL. CirKit uses Route Handlers for authentication, images, and notifications.

#### 4.5.1 Authentication

When a user signs up, signs in, or signs out, the Better Auth client sends a request to `/api/auth/*`. The same handler receives OAuth callbacks when social sign-in is enabled.

#### 4.5.2 Images

The profile editor sends `POST` or `DELETE` requests to `/api/users/me/image` to save or remove an avatar. Group settings use the same methods on `/api/groups/[groupId]/image`. The browser uses `GET` to display stored avatars, group images, and item photos.

#### 4.5.3 Notifications

The notification bell opens a server-sent events connection to `/api/notifications/stream`. When the stream signals a change, the bell fetches the current list from `/api/notifications`. Marking one notification or all notifications as read sends a `PATCH` request.

### 4.6 Server Action

A Server Action runs on the server when a user submits a form or triggers an operation from the interface.

- **Requests.** Create, approve, decline, or cancel borrowing requests, decline all pending requests for an item, and record returns.
- **Items.** Create, update, or archive items, manage group sharing, and set or remove item photos.
- **Groups.** Manage groups, membership, ownership, and invitations.
- **Profiles.** Update the user's display name or change their password.

### 4.7 Services

The Group, Item, and Request Services contain their respective business rules. They use Prisma directly to query and update the database.

### 4.8 Better Auth Server

Better Auth validates session cookies and identifies the signed-in user. It uses Prisma to access user and session records. Business services use the authenticated user's ID to check permissions such as item ownership or group membership.

### 4.9 Cloudflare R2

R2 stores profile photos, group images, and item photos. For a profile photo, the upload endpoint passes the file to the profile image module, which uploads it to R2 through the shared storage module. The user record stores an application URL that references the uploaded object.

### 4.10 Database

CirKit uses PostgreSQL because its data is strongly relational: users belong to groups, own items, and submit borrowing requests. Foreign keys maintain valid relationships between these records, while unique constraints prevent duplicate group memberships and duplicate sharing grants.

![Database schema](docs/images/database-schema.png)

## 5. Features

### 5.1 Core and Advanced Features

1. **Account Management** & **Authentication**: Users sign up and sign in with an email and password or with Google or GitHub, using Better Auth, with sessions stored in our PostgreSQL database. Every page, Server Action and API route checks the session and the user's group role on the server.

   *Meets: Authentication & Authorization (advanced); External API Integration (Google/GitHub OAuth).*

2. **Private Group Sharing & Invitations**: Users can create private, invite-only groups with `Owner` and `Member` roles, invite friends via automated Gmail emails or copyable invite links, and accept/decline invitations from an in-app inbox.

   *Meets: Role-Based Access Control (advanced); External API Integration (advanced: Gmail API); Next.js Full-Stack & PostgreSQL.*

3. **Personal Item Inventory & Selective Group Sharing**: Owners can create, edit, filter (by category, condition, and availability), and archive lendable items, and selectively grant or revoke visibility per group without erasing past lending history.

   *Meets: PostgreSQL Relational Data; Next.js Full-Stack (Server Components, Server Actions & API Routes); Responsive UI with Tailwind CSS & shadcn/ui.*

4. **End-to-End Borrowing & Lending Lifecycle**: Group members browse shared items and submit date-range borrow requests; owners approve, decline (individually or in bulk), borrowers mark items as returned, and item status is automatically synced (`Available` ↔ `Borrowed`).

   *Meets: PostgreSQL Relational Data & Transactions; Next.js Full-Stack (Server Actions & API Routes); Permission-Based Access Control (advanced).*

5. **Real-Time Notifications**: A live notification bell powered by Server-Sent Events (SSE) alerts users immediately when borrow requests are created, updated, or returned, or when group invitations/memberships change.

   *Meets: Real-Time Functionality (advanced: Server-Sent Events); Next.js API Routes & PostgreSQL.*

6. **Activity Dashboard**: A centralized landing page displays recently added items along with recent borrowing and lending activity.

   *Meets: Frontend Requirements (TypeScript, Next.js, Tailwind CSS, shadcn/ui & Responsive Design); PostgreSQL Data Aggregation.*

7. **Cloud Media Storage & Validation**: Profile avatars, group pictures, and item photos are validated with Sharp, stored in Cloudflare R2, and served through authenticated API routes.

   *Meets: Cloud Storage (Cloudflare R2); Authentication & Authorization (advanced: protected media routes).*

### 5.2 Achieving Project Objectives

Together, these features achieve CirKit's four project objectives:

* **Complete sharing workflow:** Private groups, shared inventories, and the borrowing lifecycle cover discovery, date requests, approvals, and returns in one app.
* **Reliable tracking:** Database transactions prevent overlapping confirmed bookings. For example, when a borrowing request is approved, all other pending requests for the same item are automatically declined, preventing conflicting item allocations. Sync `Available ↔ Borrowed` statuses automatically. And preserve lending history even when items are archived or unshared.
* **Access & permissions:** Server-side session checks, Owner/Member roles, per-group visibility, and protected R2 image routes restrict all data and actions to authorized users.
* **Clear, usable interface:** The dashboard, filters, item photos, and real-time SSE notifications make availability, request status, and next actions easy to see on any device.

## 6. User Guide

This section describes the instructions for using CirKit’s main features.

### 6.1 Sign Up & Profile Setup

1. **Create an account:** click Sign up below the sign-in form, enter your name, email and a password of at least 8 characters, and click **Create account**. You can also click **Continue with Google** or **Continue with GitHub** to sign up with that account. Either way, you land on your dashboard.
2. **Sign in:** enter your email and password, or use the same Google or GitHub button. If you opened a protected link while signed out, such as an invitation, CirKit returns you to it after you sign in.
3. **Open your profile:** click your avatar in the top-right corner, then View profile.
4. **Set a profile picture:** choose an image from your computer (2 MiB maximum), and click **Upload picture**. You can **Replace** or **Remove** it later.
5. **Change your name**: enter the name you want group members to see and click **Save** **name**.
6. **Change your password**: enter your current password, then the new password twice, and click **Change password**. You stay signed in on this device, and your other devices are signed out. This option appears only for accounts created with an email and password.
7. **Sign out:** click your avatar, then **Sign out**.

### 6.2 Creating a group & Inviting Members

1. **Create a group:** on the **Groups** page or the “+” button on the list to the left, enter a name and an optional description, then click **Create group**. You automatically become the owner.
2. **Manage the group (owner only):** open the group and click **Settings**. Here you can:
   1. Upload a group picture: choose an image from your computer and click **Upload picture**.
   2. Edit details: change the group's name and description.
   3. Manage members: **Remove** a member, or click **Make owner** to transfer ownership.
3. **Invite a member**: On the group page, enter the person's email under Invite by email and click **Invite**. Any member can invite. The person receives an email with a join link (check spam folder if first time), and the invitation appears under **Pending invitations**, where you can:
   1. Copy the link to share it yourself;
   2. Resend a fresh link if the email was missed or the invitation expired;
   3. Revoke the invitation so its link stops working.
   4. Invitations expire after 7 days.
4. **Accept an invitation:** sign in with the email address the invitation was sent to, then do either of the following:
   1. Open the link from the email, then click **Accept invitation** or **Decline**;
   2. Go to the Groups page, find the invitation under **Invitations** at the top, and click **Accept** or **Decline**.
5. **Leave a group**: on the group page, click **Leave** and **confirm**. Your pending requests in that group are cancelled, and your items stop being shared with it. An **owner** must **transfer ownership** in **Settings** before leaving.

### 6.3 Adding Items & Choosing Which Group Can See Them

1. Click **Inventory** in the top navigation bar (or **View inventory** on the Dashboard) to open **My Items**.
2. Click **Add item** in the top-right corner.
3. Enter the item's **Name**, **Category**, **Condition**, and **Description**. Optionally attach a photo (JPEG, PNG, or WebP, up to 2 MiB), then click **Add Item**. New items are automatically marked **Available**, and you are taken to the item's detail page.
4. Under **Group sharing** on the item's detail page, click **Share** next to any group that should be able to see and request the item. You can also list an item directly from a group's **Shared items** section.
5. To revoke visibility later, click **Stop sharing** and **Confirm stop sharing** next to that group. Pending requests from that group will be declined, while active loans and history are preserved.
6. From the item's detail page, you can also **Replace photo** or **Remove photo**, or click **Archive item** (when not currently borrowed) to permanently hide it from all groups while keeping its details and history.
7. On **My Items**, switch between **Current** and **Archived**, or filter items by **Category**, **Condition**, and **Availability**.

### 6.4 Requesting to Borrow an Item & Cancel the borrow request & return an Item

1. User opens the **group page** and sees the item sharing list
2. Find a certain item that the user would like to borrow
3. Click **Borrow**, and select the date in the pop-up calendar(minimum 1 day)
4. The owner of that item will approve the request
5. Before the request is approved, the user can go to the borrowing page on the dashboard and cancel the unapproved request if the item is no longer needed.
6. After finishing using the item, the user can go to the borrowing page on the dashboard and click the return button.

### 6.5 Approving & Declining Requests

1. Users open the lending page and see that items are getting requests from others.
2. Click approve, decline or decline all other requests.

![Borrowing request lifecycle](docs/images/request-workflow.png)

### 6.6 Tracking Activity via Dashboard & Real-Time Notifications

1. Click **Dashboard** in the top navigation bar (or the **CirKit** logo) to open the CirKit Dashboard.
2. Use the **My groups** sidebar on the left to jump directly into any group.
3. **My inventory** displays your active and archived item counts and recent items. Click any item to open it, or click **View inventory** to manage all items.
4. **Borrowing** and **Lending** show your 3 most recent borrow and lend requests along with their current status (`Pending`, `Approved`, `Declined`, `Cancelled`, or `Returned`).
5. Click any request row to jump directly to it, or click **View borrowing requests** / **View lending requests** to view the full list.
6. Watch the **bell icon** in the top-right corner for real-time updates. A dot appears automatically when a request is created, updated, or returned, or when group invitations or memberships change.
7. Click the **bell icon** to open recent notifications. Click any notification to mark it as read and jump to the related request or **Groups** page, or click **Mark all as read** to clear all unread alerts.

## 7. Development Guide

This section describes the steps to set up CirKit's development environment, run the application locally, and verify that its key features work.

### 7.1 Prerequisites

Install the following before you begin:

* **Node.js 20.9 or later.** This is the minimum version Next.js 16 requires. We developed and tested CirKit on Node.js 26.
* **Docker Desktop**, which runs the local PostgreSQL 18 database. It must be running before you start the database.

The application runs without the optional services: the Google and GitHub buttons are hidden when their keys are missing, and invitation links can be copied by hand instead of being emailed.

### 7.2 Environment setup and configuration

Clone the repository and install its dependencies.

```bash
git clone https://github.com/joshua-chau/CirKit.git cirkit
cd cirkit
npm install
```

All configuration is read from a `.env` file in the project root. Git ignores this file, so secrets are never committed. Credentials for our API keys (.env file) are sent to TA instead.

Comments in `.env.example` explain how to obtain each one.

| Variable | Required | Purpose |
| :---- | :---- | :---- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. The default already matches the Docker database in step 3. |
| `BETTER_AUTH_SECRET` | Yes | Secret used to sign sessions. Generate one with `npx auth@latest secret`. |
| `BETTER_AUTH_URL` | Yes | The app's base URL, `http://localhost:3000` for local development. |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`, `R2_BUCKET_NAME` | Yes | Cloudflare R2 credentials and bucket (see step 4). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional | "Continue with Google" sign-in. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Optional | "Continue with GitHub" sign-in. |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER` | Optional | Sending invitation emails through the Gmail API. |

### 7.3 Database initialization

CirKit uses PostgreSQL 18, which runs in Docker using the `docker-compose.yml` file in the repository. The database listens on port **5433** rather than PostgreSQL's usual 5432, so it doesn't conflict with a PostgreSQL installation already on your computer. With Docker Desktop running, start it:

```bash
docker compose up -d
docker compose ps
```

Next, apply Prisma migrations:

```bash
npx prisma migrate deploy
npx prisma generate
```

To confirm the database is ready, run `npx prisma migrate status`; it should report "Database schema is up to date!".

### 7.4 Cloud storage configuration

#### 7.4.1 Storage Design & Validation

CirKit uses **Cloudflare R2** to store all uploaded images, including profile pictures, group pictures, and item pictures.

- **Private Access:** The R2 bucket remains private. Images are uploaded and served exclusively through CirKit's API routes after server-side permission checks.

- **Object Keys & Database Storage:** Files are organized under prefixes based on what they belong to (`users/…`, `groups/…`, and `items/…`), and only the object key is stored in the PostgreSQL database.

- **Server-Side Validation:** Before uploading to R2, the server validates every file with `sharp` to ensure it is a valid **JPEG, PNG, or WebP** image no larger than **2 MiB**.

- **Graceful Fallback:** If any required R2 environment variable is missing, image uploads fail with a configuration error while the rest of the application continues to work normally.

#### 7.4.2 Steps to Set Up an R2 Bucket

1. In the **Cloudflare dashboard**, open **R2 Object Storage** and create a new private bucket.

2. Under **Manage R2 API Tokens**, create an API token with **Object Read & Write** permission scoped to that bucket.

3. Add the following values to your `.env` file:
   - `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`: The token's access key ID and secret access key.
   - `R2_ENDPOINT`: The bucket's S3 API endpoint (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`).
   - `R2_BUCKET_NAME`: The name of the bucket.

### 7.5 Local development and testing

Start the development server with `npm run dev`. CirKit has no automated test suite. We verified each feature by running through the workflows below by hand after each API test. Several features involve two users, so use two separate browser sessions: for example, a normal window and an incognito window.

#### 7.5.1 Authentication and access control

1. While signed out, open any protected page (e.g.  [http://localhost:3000/groups](http://localhost:3000/groups)). You are redirected to the login page.
2. Sign up with an email and password. You land on the dashboard.
3. If OAuth is configured, sign out and sign in again with Google or GitHub.
4. On the profile page:
   1. change your display name;
   2. upload a profile picture;
   3. change your password.  After changing your password, other browser sessions for that account are signed out.

#### 7.5.2 Groups and cloud storage

5. Create a group. It appears in the sidebar.
6. On the group's settings page, upload a group picture. Then try uploading a non-image file, or an image over 2 MiB. Both are rejected with an error message.
7. Create an item with a picture under My Items, and list it in the group. The item and its picture appear in the group's shared item list.

#### 7.5.3 Invitations and the second user

8.  In the second browser session, sign up as **user B**.
9.  As **user A**, invite user B's email address from the group page:
   1. If Gmail is configured, B receives an email with a link to join.
   2. Otherwise, copy the link from the pending invitations list.
10.  As **user B**, refresh the Groups page. The invitation appears in the inbox. Accept it; the group now appears in B's sidebar.
11. Copy the URL of one of **A**'s other groups and open it as **B**. The page shows "Group not found" because non-members cannot even see whether a group exists.

#### 7.5.4 Borrowing and real-time notifications

12.  As **user B**, request **A**'s item for a date range. The listing now shows the request as pending.
13.  As **user A**, a notification appears without refreshing the page. Approve the request from **Lending Items**.
14. As **user B**, the approval appears in the Borrowing Items and in the notifications.

## 8. Deployment Information

- **Live Application:** [https://cirkit-99rb.onrender.com/](https://cirkit-99rb.onrender.com/)

- **Health Check Endpoint:** [https://cirkit-99rb.onrender.com/api/health](https://cirkit-99rb.onrender.com/api/health)

> **Note for Reviewers:**
>
> - **Key branches:** The `main` branch targets local development, while the `deploy/render` branch powers the live Render deployment.
>
> - **Cold Start:** The application is hosted on Render's Free tier, which spins down the web service after 15 minutes of inactivity. If the service is asleep, the first page load may take 30–60 seconds to wake up; subsequent requests respond normally.
>
> - **30-Day Availability Window:** Render's Free PostgreSQL database instance expires 30 days after creation (created on **December 4, 2026**, expiring on **January 3, 2027**). Please kindly review the live deployment before **January 3, 2027**; after that date, the application can still be run locally by following the Development Guide above.

### Hosting Platform & Cloud Infrastructure

| Component | Service / Platform | Purpose |
| :--- | :--- | :--- |
| **Full-Stack Web Server** | Render Web Service (Node.js `>=22.12`, Oregon US West, Free tier) | Runs the Next.js 16 (App Router) production server (`next start`) with auto-deploy from GitHub. |
| **Relational Database** | Render Managed PostgreSQL (`cirkit-db`, Oregon US West, Free tier) | Stores application data and Better Auth records over Render's private internal network (`DATABASE_URL`). |
| **Object Storage** | Cloudflare R2 (S3-compatible API) | Stores uploaded group, item, and profile images after server-side `sharp` processing. |
| **Auth & Email Integrations** | Google OAuth 2.0, GitHub OAuth, Gmail REST API | Handles social authentication (via Better Auth) and delivers group invitation emails over HTTPS. |

### Build, Migration, and Runtime Pipeline

- **Build Command:** `npm run render-build` (`npm ci --include=dev && npx prisma generate && npm run build && npx prisma migrate deploy`), which installs dependencies, generates the Prisma 7 client, compiles the Next.js production bundle, and applies pending PostgreSQL migrations automatically on every deploy.

- **Start Command:** `npm run start` (`next start`), binding to Render's injected `PORT`.

- **Health Check:** Render probes `GET /api/health`, a dynamic (`no-store`) route returning `200 OK` (`{"status": "ok"}`).

## 9. AI Assistance & Verification

### 9.1 Meaningful AI Contributions

During CirKit's development, AI provided meaningful help in both technical exploration and code implementation. At the same time, our team is mainly responsible for defining application requirements, designing user workflows, establishing the system architecture, and making key technical decisions.

For AI-assisted implementation, we provide high-level instructions to specify the intended functionality, architectural structure, and integration requirements. After AI translated these specifications into functional code, our team reviewed, adapted, and integrated the generated code into the current repository.

In addition, AI helped identify potential edge cases, compare technical alternatives, and debug implementation issues. For example, in [ai-session.md](ai-session.md), AI compared PostgreSQL and SQLite and analyzed their characteristics and fit for the CirKit borrowing request workflow before the team made a database decision.

### 9.2 Critical Evaluation of AI Output

Our team critically evaluated AI output rather than directly accepting and integrating it into the working branch. For instance, during frontend page development, a state-retention issue occurred on a form page. AI initially suggested that the previous structure change to use Server Actions or navigation caching might cause this problem. However, after our team reviewed earlier implementations, we found that reset logic was missing before the refactor.

The fix is to add the reset and associated local state after successful completion, while preserving the saved item ID when photo uploading fails, allowing users to retry the upload without creating duplicate items in the database.

### 9.3 Verification of Correctness

For AI-generated code and suggestions, we always reviewed our project requirements, existing code, and Git repository. For the form issue, we compared the previous implementation and reviewed the code changes to identify the cause. We also ran another workflow test in the browser to ensure the fix worked and didn't introduce new issues.

## 10. Individual Contributions

This section describes the specific contributions of each team member.

| Member (GitHub) | Key Contributions | Git PRs/Commits History |
| :---- | :---- | :---- |
| Nantong Li (lierick2003-dot) | Implemented the core request management backend, including request processing, workflow logic, and API endpoints. Developed dedicated pages to track borrowed and lent items, manage incoming requests, and link item requests to corresponding lending entries. Refactored item and request workflows to use Next.js Server Actions, improving code maintainability, consistency, and server-side processing. | **PR #5 (Request Backend & APIs):** `193c240`, `53923c1`, `a294a59`<br>**PR #10 (Borrowing & Lending Pages):** `35e285e`, `6db138a`, `4d5d440`<br>**PR #12 (Server Actions & Workflow Refactoring):** `cf49551` |
| Xiwei Huang (sts666) | Designed and implemented the database schema for items and borrowing requests using Prisma. Developed the core item management backend, including item creation, retrieval, editing, archiving, input validation, and API endpoints. Implemented frontend features for item image display and archived item management. Developed filtering functionality for the My Items and Group pages, and implemented group sharing management, allowing item owners to control which groups their items are shared with. | **PR #3, #4 (Database Schema):** `744850f`, `4c8509f`<br>**PR #7 (Item Management Backend):** `d82db1e`<br>**PR #10 (Item Management Frontend):** `b32a4e1`, `7732013`<br>**PR #13 (Item Filtering & Group Sharing):** `d8182f2`, `abe6949`, `62e4e56` |
| Shuhao Fan (shuhao-alan-fan) | Set up the project foundation (Next.js, TypeScript, Tailwind, shadcn/ui, Prisma, and PostgreSQL in Docker). Implemented authentication and authorization with Better Auth, including email/password and Google/GitHub sign-in, route protection and server-side session checks. Built the group system end to end, with Owner/Member roles, membership management, group settings, and a shared item list on the group page with borrow requests. Developed invitations with an in-app inbox and automated Gmail API emails, added profile and group picture uploads, built the profile page, and reviewed and merged teammates' PRs. | **PR #1 (Project Boilerplate):** `04c5b8e`, `ccc3f92`, `ac8af39`, `0f47235`<br>**PR #2 (Better Auth Login & OAuth):** `a01e221`*, `acd2c16`*, `44d4015`, `162cbc0`<br>**PR #6 (Migration Fix):** `29a0567`<br>**PR #9 (Group Page, Invitations & Shared Items):** `02f3a58`, `5e4447a`, `8e899b5`, `19ee5f5`<br>**PR #10 (Group & Profile Pictures, Profile Page):** `73796c8`, `25621cd`<br>**PR #11 (Gmail API Integration):** `b3aa691`<br>**PR #15 (OAuth & App Icons):** `7513444` |
| Joshua Chau (joshua-chau) | Implemented Cloudflare R2 image storage, server-side image validation, and ownership checks. Built the real-time notification system (database schema, SSE API, event triggers, and notification bell UI). Developed the Dashboard, shared app navigation/sidebar layout, cross-user UI auto-refresh, and unified UI polish across core pages. Configured production deployment on Render and Google OAuth production setup (`deploy/render` branch). | **PR #8 (R2 Storage):** `f1341d8`, `162b33e`, `0a43a20`<br>**PR #10, #12 (Dashboard & Layout):** `80329e4`, `66568c4`, `2515a1c`, `74f3cb0`, `2fbf239`, `0fee472`<br>**PR #14 (Notifications & SSE):** `1340837`, `9772014`, `4770763`, `568e4ac`, `39401f3`, `3660eef`, `226c492`<br>**PR #16 (UI Polish & Auto-Refresh):** `8f85938`, `238f809`, `4a09e4d`, `8cf57c9`, `8164b95`, `77dbff1`<br>**`deploy/render` branch (Cloud Deployment):** `ce9e45a`, `8f1de69`, `2a3283e` |

## 11. Lessons Learned and Concluding Remarks

### 11.1 Technical & Architecture Insights

* **Backend & Data Reliability**: UI checks alone are never enough. Checking sessions, group membership, and ownership on the server for every action and media route kept our access control dependable. Multi-step actions taught a similar lesson. Approving a borrow request, archiving an item, or leaving a group touches multiple records at once, so wrapping those updates in database transactions prevents double bookings and leftover pending requests.
* **Integration & Deployment**: Moving from localhost to Render came with surprises. Issues like OAuth and proxy settings, database connection reuse, and needing a public privacy policy page only showed up in production. An in-memory SSE setup kept real-time notifications simple on a single server, while built-in fallbacks for Gmail and OAuth kept the app usable even without external credentials.

### 11.2 Team Collaboration

* **Product Design**: Good alignment saved us hours of rework. Agreeing early on requirements, UI flows, and edge cases (such as what happens to approved borrow requests when an item is unshared or a member leaves) keeps the experience consistent across every page.
* **Code Development**: Clear feature ownership lets us move in parallel. Regular pull request reviews and early coordination on shared pieces, especially the Prisma schema and server APIs, kept merge conflicts and integration bugs low.

### 11.3 Conclusion & Future Works

Building CirKit has been a genuinely rewarding journey. Taking an everyday problem from early sketches all the way to a live, deployed full-stack app pushed us to grow as engineers and teammates. We are proud of the clean, reliable platform we delivered for sharing items within trusted groups. Looking ahead, there is still plenty of room to grow: we would love to scale real-time notifications across multiple servers with Redis, add automated end-to-end tests, and send due-date reminders for borrowed items.
