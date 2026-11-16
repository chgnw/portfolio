# Portfolio + Owner Dashboard

A personal portfolio (Next.js 16 · React 19 · TypeScript · Tailwind 4) with a private dashboard where every text, heading, entry, image, icon and link can be edited. Changes show up in a **live preview** first and reach the public site only when you **publish**.

## Quick start

You need a MySQL 8 or MariaDB 10.4+ database (on your own server or locally) and a user with rights on it.

```bash
cp .env.example .env.local      # then set DATABASE_URL and ADMIN_EMAIL / ADMIN_PASSWORD
npm install
npm run db:seed                 # creates the schema, imports the original content, publishes it, creates your login
npm run dev                     # http://localhost:4000
```

`DATABASE_URL` looks like `mysql://USER:PASSWORD@HOST:3306/DATABASE` (URL-encode special characters in the password). To prepare the database on the server:

```sql
CREATE DATABASE portfolio CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
CREATE USER 'portfolio'@'%' IDENTIFIED BY 'a-long-random-password';
GRANT ALL PRIVILEGES ON portfolio.* TO 'portfolio'@'%';
```

| Command | What it does |
| --- | --- |
| `npm run db:migrate` | Applies pending SQL files from `db/migrations/` |
| `npm run db:seed` | Migrates, seeds the original content (skips if content already exists, `-- --force` resets the content tables), then creates or updates the admin from `.env.local` |
| `npm run admin:set -- <email> <password>` | Creates the single owner account, or resets its password (this also signs out every session) |
| `npm run typecheck` / `npm run lint` / `npm run build` | Checks |

## The dashboard

- **Hidden:** nothing on the site links to it. Open `/dashboard` directly, or press **Ctrl/Cmd + Shift + K** on the portfolio.
- **Login only, no sign-up:** a single account created with the CLI (email + password).
- **Draft → publish:** edits live in a working copy that follows you from page to page. **Save draft** stores it in the database (the public site doesn't change). **Publish** freezes a snapshot that the public site serves.
- **Live preview:** content pages show your *unsaved* draft next to the form (desktop / tablet / mobile).
- Ctrl/Cmd + S saves. The browser warns before you leave with unsaved changes. Deletes and other risky steps ask for confirmation.

Every menu has its own page, and every action its own flow:

| Menu | Pages | What you do there |
| --- | --- | --- |
| Overview | `/dashboard` | Draft status, counts, content checks, recent publishes |
| Profile | `/dashboard/profile` | Name, title, bios, CV |
| Experience, Education, Projects, Skills, Social links | `/<menu>`, `/<menu>/new`, `/<menu>/[id]` | List with reorder, show/hide and delete · create · edit |
| Texts & sections | `/texts`, `/texts/[section]` | Headings, labels, navbar labels, hide sections, reset a text to its default |
| Organizations, Technologies, Employment types | `/<menu>`, `/<menu>/new`, `/<menu>/[id]` | Shared data; deleting is blocked while something uses it |
| Media | `/media`, `/media/upload`, `/media/[id]` | Browse and filter · upload or add by URL · details, where it is used, delete |
| Review & publish | `/publish` | See what changes on the live site, add a note, publish |
| History | `/history`, `/history/[id]` | Every published version · compare with the draft and restore |
| Account | `/account`, `/account/password` | Who is signed in, change password, sign out |

(All paths are under `/dashboard`.) The list menus share one implementation: each is described by a definition in `src/components/dashboard/collections.tsx` and rendered by the generic list / new / edit screens.

## How it stays fast (no loading states)

| Data | Strategy |
| --- | --- |
| Public page `/` | Statically pre-rendered HTML with all content and icons inlined (`force-static`). Rebuilt on demand only when you publish (`updateTag` + `revalidatePath`). |
| Published / draft content, publish history | Next.js data cache (`unstable_cache`) with tags. Busted only on save or publish. |
| Library icons on the public site | Rendered to SVG on the server, so no icon pack is downloaded. The dashboard loads packs lazily. |
| Uploaded media `/media/<id>` | Ids are immutable, so files are served with `Cache-Control: public, max-age=31536000, immutable`. |
| Database | MySQL / MariaDB through a small connection pool. Content reads come from the data cache, so the database is only hit after a save or publish. Each save is one transaction with one statement per table. |

## The sky follows the clock

The public site has no fixed theme. [`src/lib/sky.ts`](src/lib/sky.ts) turns the visitor's local time into CSS variables (sky gradient, sun or moon glow and its position, star brightness, ink colours), blended between keyframes by the exact time, so the page drifts from night through dawn, morning and afternoon to dusk.

- A small inline script paints the right sky before the first frame (the HTML is static), and the page then updates every 30 seconds.
- Text switches between light and dark ink twice a day, at about 07:15 and 18:10, with a 0.9 s fade. Every text colour is checked against the sky behind it (WCAG contrast of 4.6 or more) and upgraded, or the sky veiled, until it passes.
- Add `?sky=14.5` to the URL to pin a time (0 to 24) for demos and testing.
- Components use the semantic colours `foreground`, `muted`, `pole`, `primary`, `line` and the `glass-effect` / `eyebrow` classes, never fixed whites or blacks.

## Database

Schema: [`db/migrations/001_init.sql`](db/migrations/001_init.sql) (MySQL 8 / MariaDB 10.4+, InnoDB, `utf8mb4_bin`), normalized to 3NF with foreign keys.

- `ms_*` = **master data**: reference entities other rows point to.
- `tr_*` = **transaction data**: portfolio entries, mappings and event logs that reference master data.
- Ids are strings named per entity (`szUserId`, `szProjectId`, …), generated as `PREFIX-<time-sortable>` (e.g. `PRJ-01M68K…`).
- Every table has `bIsDeleted, bIsActive, dtmCreatedAt, szCreatedBy, dtmLastUpdatedAt, szUpdatedBy`. Deletes are soft (`bIsDeleted = 1`). `bIsActive` drives "visible on site". Audit columns change only when a value really changes.
- Column prefixes: `sz` string, `b` boolean, `i` integer, `dtm` ISO datetime, `bin` blob. Timestamps are ISO-8601 UTC strings written by the app, so the server's time zone doesn't matter.
- Uploads are stored in `ms_media.binContent` (up to 10 MB each). The server's `max_allowed_packet` must be at least 16M (the MySQL 8 default is 64M, MariaDB's is 16M).

| Master (`ms_`) | Transaction (`tr_`) |
| --- | --- |
| `ms_user`: owner login (bcrypt hash) | `tr_user_session`: hashed session tokens |
| `ms_profile`: name, title, bios, CV | `tr_login_attempt`: rate limiting and audit |
| `ms_section`: fixed page sections (nav label, visibility) | `tr_experience` → organization, employment type |
| `ms_site_text`: one row per (section, text key) | `tr_education` → organization |
| `ms_organization`: companies and schools (logo, website) | `tr_project`, plus `tr_project_image`, `tr_project_technology` (M:N), `tr_project_link`, `tr_project_detail` |
| `ms_employment_type` | `tr_skill` → technology, certificate |
| `ms_technology`: shared by project tech stacks and skills | `tr_social_link`: icon + display name + optional URL |
| `ms_media`: uploaded blob **or** external/static URL | `tr_publish_history`: immutable published snapshots |
| | `tr_schema_migration`: applied migrations |

`tr_publish_history.szSnapshotJson` is a deliberate point-in-time copy (like an invoice line keeping the price at sale time). The editable source of truth is the normalized tables. The snapshot is what keeps draft edits away from production and makes rollback possible.

## Security

- No sign-up. One account, created via the CLI. Passwords are bcrypt (cost 12) and must be ≥ 12 characters with mixed case and a digit.
- Sessions use a random 256-bit token in an `httpOnly`, `SameSite=Strict` cookie (`__Host-` prefixed and `Secure` in production). Only its SHA-256 is stored, so tokens can be revoked (logout, password change). They expire after 7 days.
- `src/proxy.ts` turns away dashboard requests that have no session cookie. Every dashboard page and **every server action** also checks the session against the database.
- Login rate limit: 5 failures per email or 20 per IP within 15 minutes. Timing is the same for unknown emails.
- All saves are validated server-side with zod: field lengths, id formats, references, uniqueness. Links must be `http(s)://`, `mailto:`, `tel:` or `/path`, so `javascript:` URLs are rejected.
- Uploads are checked by their real file bytes (PNG/JPEG/WebP/GIF/AVIF/PDF, ≤ 10 MB). SVG is not allowed, and images are served with `nosniff` and a sandbox CSP.
- `frame-ancestors 'self'` (only the dashboard can frame the preview). The dashboard sends `noindex` and `no-store`. Preview `postMessage` checks origin and source.

## Connecting to the database on your server

1. Create the database and user (see Quick start) and set `DATABASE_URL` wherever the app runs, and in `.env.local` on the machine you run the CLI from.
2. Run `npm run db:seed` once (or `db:migrate` + `admin:set`). Later schema changes go in new files under `db/migrations/` and are applied with `npm run db:migrate`.
3. Build and start the app. The home page is pre-rendered at build time from the published snapshot, so the database must be reachable during the build.

When the app and the database are on different machines:

- Don't leave port 3306 open to the internet. Allow only the app server's IP in the firewall, or connect through a private network or an SSH tunnel (`ssh -L 3306:127.0.0.1:3306 you@server`, then use `127.0.0.1` as the host).
- Set `DATABASE_SSL=true` so the connection is encrypted (`skip-verify` for a self-signed certificate, or `DATABASE_SSL_CA` to verify against your own CA).
- On serverless hosts every instance opens its own pool; keep `DATABASE_POOL_SIZE` small (the default is 5).

## Visitor statistics

The dashboard's **Visitors** page shows visitors and page views for today, the last 7 and 30 days and all time, a per-day chart, and where visitors came from, their device type and (behind Cloudflare) their country.

- The public page sends one anonymous ping per page load to `/api/visit`.
- A visitor is one browser on one day: a salted hash of day + IP + browser. The IP is never stored and the hash changes daily. No cookies.
- Not counted: bots, and your own browser while it is signed in to the dashboard.
- `STATS_TIMEZONE` (default `UTC`) decides where a day starts; `VISIT_SALT` should be any long random text.

## Deploying with Docker

```bash
cp .env.example .env                               # database, admin, tunnel token
docker compose run --rm tools npm run db:seed      # first time only
docker compose --profile tunnel up -d --build      # site + Cloudflare Tunnel
```

- The image is built without database access; on start the container rebuilds the public page from the database (`docker/start.mjs`).
- The site listens on `127.0.0.1:3000` of the server only. The `tunnel` service (Cloudflare Tunnel, needs `TUNNEL_TOKEN`) makes it public without opening a port; point the tunnel's public hostname at `http://web:3000`.
- If MySQL runs on the same server outside Docker, use `host.docker.internal` as the database host.
- After pulling an update that adds tables: `docker compose run --rm tools npm run db:migrate`.

## Project layout

```
db/migrations/            SQL schema
scripts/                  migrate / seed / set-admin CLIs
src/proxy.ts              dashboard route guard
src/lib/db                MySQL client (mysql2 pool)
src/lib/auth              passwords, sessions, rate limiting
src/lib/content           registry (text slots + fallbacks), zod schema, store (DB <-> document), cached queries, view resolver, change summary
src/lib/icons             icon packs (lazy) + server rendering
src/components/portfolio  public site (fixed layout, renders a PortfolioView)
src/components/dashboard  shell (state, save/publish, preview), collection definitions, pickers, screens/ (one per menu)
src/app/dashboard         login, (app)/ one route per menu and action, (preview)/ draft preview, server actions
src/app/media/[mediaId]   media file route
```
