# Portfolio + Owner Dashboard

A personal portfolio (Next.js 16 · React 19 · TypeScript · Tailwind 4) with a private dashboard for keeping the content up to date: profile and CV, skills, projects, experience, education and contact links. The page layout is fixed (Home → Skills → Projects → About → Contacts, one scrolling page); headings and labels live in code (`src/lib/content/registry.ts`). Changes show up in a **live preview** first and reach the public site only when you **publish**.

## Quick start

You need a MySQL 8 or MariaDB 10.4+ database (on your own server or locally) and a user with rights on it.

```bash
cp .env.example .env.local      # then set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
npm install
npm run db:seed                 # creates the schema, imports the original content, publishes it, creates the first login
npm run dev                     # http://localhost:4000
```

The first login is **`administrator` / `admin123`**. Sign in at `/dashboard`, add your own e-mail under **Account → Add login**, sign in with it, then remove `administrator` (the Overview page warns until you do).

To prepare the database on the server:

```sql
CREATE DATABASE portfolio CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
CREATE USER 'portfolio'@'%' IDENTIFIED BY 'a-long-random-password';
GRANT ALL PRIVILEGES ON portfolio.* TO 'portfolio'@'%';
```

| Command | What it does |
| --- | --- |
| `npm run db:migrate` | Applies pending SQL files from `db/migrations/` |
| `npm run db:seed` | Migrates, seeds the original content (skips if content already exists, `-- --force` resets the content tables), and creates `administrator` / `admin123` when there is no login yet |
| `npm run admin:set -- <username-or-email> <password>` | Emergency access: creates a login, or resets its password (and signs it out everywhere) |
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
| Profile | `/dashboard/profile` | Name, title, header bio, About Me text, CV upload |
| Experience, Education, Projects, Skills, Social links | `/<menu>`, `/<menu>/new`, `/<menu>/[id]` | List with reorder, show/hide and delete · create · edit |
| Organizations, Technologies | `/<menu>`, `/<menu>/new`, `/<menu>/[id]` | Shared data; deleting is blocked while something uses it |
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

## Design

One warm, quiet theme shared by the public site and the dashboard. The tokens live in [`src/app/globals.css`](src/app/globals.css).

- Broken-white paper (`paper`), sand wells (`sand`), warm near-black ink (`ink`, `ink-soft`, `muted`) and one signal orange (`signal`) used only for what is live: publishing, focus, drop targets. No pure white, no gradients.
- Bricolage Grotesque for display type (the `display` class), Hanken Grotesk for everything else.
- The site is one scrolling page: Home, Skills, Projects, About, Contacts, with a floating dock to move between them. Contacts lists the owner's links only; there is no contact form.
- Motion is one entrance (the headline words rise in sequence, then the featured screenshot) plus small hover and sheet transitions. Everything has a still fallback under `prefers-reduced-motion`.
- In the dashboard, lists, screenshots and project detail sections are reordered by drag and drop (a handle on each row; arrow keys move a focused handle one place).

## Database

Schema: [`db/migrations/001_init.sql`](db/migrations/001_init.sql) (MySQL 8 / MariaDB 10.4+, InnoDB, `utf8mb4_bin`), 12 tables (plus the migration log) with foreign keys.

- `ms_*` = **master data**: entities other rows point to, edited in the dashboard.
- `tr_*` = **transaction data**: portfolio entries and append-style records.
- Ids are strings named per entity (`szUserId`, `szProjectId`, …), generated as `PREFIX-<time-sortable>` (e.g. `PRJ-01M68K…`).
- Audit columns only where they mean something. Content the owner edits has `dtmCreatedAt, szCreatedBy, dtmLastUpdatedAt, szUpdatedBy` (changed only when a value really changes), plus `bIsActive` ("visible on site") and `bIsDeleted` (soft delete) where those apply. Write-once rows (publishes, media, sessions) carry no "updated" columns; deleting media only sets its `bIsDeleted`.
- Every column is `NOT NULL` with no `DEFAULT`; each INSERT names every column. "No value yet" is `''` for text, `0` for numbers and the current time for `dtm` columns (e.g. `dtmLastLoginAt` starts at the creation time). Optional media references (logo, icon, certificate, CV) are `''` when unset, so they have no foreign key: the app validates them and won't delete media that is in use.
- Column prefixes: `sz` string, `b` boolean, `i` integer, `js` JSON array, `dtm` ISO datetime, `bin` blob. Timestamps are ISO-8601 UTC strings written by the app, so the server's time zone doesn't matter.
- Uploads are stored in `ms_media.binContent` (up to 10 MB each). The server's `max_allowed_packet` must be at least 16M (the MySQL 8 default is 64M, MariaDB's is 16M).

| Master (`ms_`) | Transaction (`tr_`) |
| --- | --- |
| `ms_user`: owner login (bcrypt hash) | `tr_user_session`: hashed session tokens (token hash, user, expiry) |
| `ms_profile`: name, title, bios, CV | `tr_experience` → organization; employment type is a text column |
| `ms_organization`: companies and schools (logo, website) | `tr_education` → organization |
| `ms_technology`: project tech tags; a skill when `bIsSkill` is set, `iSkillOrder` is its position (+ certificate) | `tr_project`: card, screenshot and tech-tag id lists (JSON), GitHub / live URLs |
| `ms_media`: uploaded blob **or** external/static URL | `tr_project_detail`: card-back sections |
| | `tr_social_link`: icon + display name + optional URL |
| | `tr_publish_history`: immutable published snapshots |
| | `tr_schema_migration`: applied migrations |

`tr_publish_history.szSnapshotJson` is a deliberate point-in-time copy (like an invoice line keeping the price at sale time). The editable source of truth is the normalized tables. The snapshot is what keeps draft edits away from production and makes rollback possible.

## Security

- No sign-up. Logins (a username or an e-mail, each with its own password) are added and removed on the Account page. Passwords are bcrypt (cost 12); new ones must be ≥ 12 characters with mixed case and a digit. The seeded `administrator` / `admin123` is the only exception, so remove it once your own login works.
- Sessions use a random 256-bit token in an `httpOnly`, `SameSite=Strict` cookie (`__Host-` prefixed and `Secure` in production). Only its SHA-256 is stored, so tokens can be revoked (logout and password change delete the row). They expire after 7 days, and expired rows are purged on the next login.
- `src/proxy.ts` turns away dashboard requests that have no session cookie. Every dashboard page and **every server action** also checks the session against the database.
- Login rate limit: 5 failures per username or 20 per IP within 15 minutes, counted in server memory (`src/lib/auth/rate-limit.ts`; resets on restart, assumes one app process). Timing is the same for unknown usernames.
- All saves are validated server-side with zod: field lengths, id formats, references, uniqueness. Links must be `http(s)://`, `mailto:`, `tel:` or `/path`, so `javascript:` URLs are rejected.
- Uploads are checked by their real file bytes (PNG/JPEG/WebP/GIF/AVIF/PDF, ≤ 10 MB). SVG is not allowed, and images are served with `nosniff` and a sandbox CSP.
- `frame-ancestors 'self'` (only the dashboard can frame the preview). The dashboard sends `noindex` and `no-store`. Preview `postMessage` checks origin and source.

## Connecting to the database on your server

1. Create the database and user (see Quick start) and set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` wherever the app runs, and in `.env.local` on the machine you run the CLI from.
2. Run `npm run db:seed` once. Later schema changes go in new files under `db/migrations/` and are applied with `npm run db:migrate`.
3. Build and start the app. The home page is pre-rendered at build time from the published snapshot, so the database must be reachable during the build.

When the app and the database are on different machines:

- Don't leave port 3306 open to the internet. Allow only the app server's IP in the firewall, or connect through a private network or an SSH tunnel (`ssh -L 3306:127.0.0.1:3306 you@server`, then use `127.0.0.1` as the host).

## Deploying with Docker

```bash
cp .env.example .env                               # database, tunnel token
docker compose run --rm tools npm run db:seed      # first time only
docker compose --profile tunnel up -d --build      # site + Cloudflare Tunnel
```

- The image is built without database access; on start the container rebuilds the public page from the database (`docker/start.mjs`).
- The site listens on `127.0.0.1:3000` of the server only. The `tunnel` service (Cloudflare Tunnel, needs `TUNNEL_TOKEN`) makes it public without opening a port; point the tunnel's public hostname at `http://web:3000`.
- MySQL on the same server: set `DB_HOST` to the server's IP (or `host.docker.internal`) and `DB_PORT` to the port MySQL publishes, e.g. 3306.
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
