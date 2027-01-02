# Game Harbour - platform architecture

Stack, layers, shared data, local setup, deployment and technical debt. Anything specific to one game lives in that ecosystem's docs.

---

## 1. Stack

Only what is actually in `package.json`.

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, Route Handlers), React 19, TypeScript strict |
| Styles | Tailwind CSS 4 |
| i18n | next-intl 4 (`localePrefix: "always"`, `ru` default + `en`) |
| Database | PostgreSQL + Prisma 6 |
| Auth | Auth.js (next-auth v5 beta), Credentials (username + password, bcryptjs) |
| Validation | Zod 4 |
| File storage | S3 API via `@aws-sdk/client-s3`: MinIO locally, Cloudflare R2 in production |
| Realtime | Socket.io 4 - a separate Node process, `realtime/server.ts` (run with `tsx`) |
| 3D dice | `@3d-dice/dice-box-threejs` (used by Living Chronicles) |
| PWA | Serwist (`@serwist/next`, `src/app/sw.ts`) + `public/manifest.json` |
| Local environment | Docker Compose: PostgreSQL 16 + MinIO |
| Linter | ESLint 9 (`eslint-config-next`) |

There is no test runner yet (see [Technical debt](#7-technical-debt)).

---

## 2. Layers

Coding rules are in `CLAUDE.md` at the repo root (SOLID, DRY, YAGNI, KISS, layer map).

| Layer | Path | Responsibility |
| --- | --- | --- |
| UI | `src/components/**`, `src/app/**/page.tsx` | Rendering, events, local UI state |
| Hooks | `src/hooks/**` | Wire UI to data; no Prisma |
| Services | `src/server/**` | Business rules, permission checks, Prisma queries |
| Engine | `src/session-engine/**` | Pure game functions: no React, fetch or Prisma |
| API | `src/app/api/**` | HTTP boundary: parse input -> service -> JSON |
| Infra | `src/lib/**` | `db.ts`, `storage.ts`, `auth.ts`, realtime client |

An ecosystem's code lives in `src/ecosystems/<slug>/` with the same layers inside, while portal-wide code stays in `src/`. The ecosystem registry `src/ecosystems/registry.ts` lists every ecosystem (slug, i18n keys, route, status, icon, cover); the portal home cards and the header crumb are built from it. Most Living Chronicles code still sits in the shared folders; its landing components are already in `src/ecosystems/living-chronicles/`.

`components/shared/` holds shared components (header `app-locale-bar.tsx` with the ecosystem crumb, locale switcher, PWA and others). The buttons on the right of the header come from the `@headerActions` slot in `src/app/[locale]/`: the superadmin link on the portal home, the host's name, account and sign-out in Master Bridge, nothing elsewhere. Static site pictures live in `public/images/`; game pictures go to storage.

Forbidden: Prisma and business rules in components; React, fetch and Prisma in the engine.

---

## 3. Realtime and event sourcing

- **Realtime** - a single Socket.io server, `realtime/server.ts`, running as a process separate from Next.js. It writes events to the database through the same services as the API. Client: `src/lib/realtime-client.ts`.
- **Event sourcing** - every action in a live game is stored as an event in a log (`SessionEvent`), and the room state is built from the event list by a pure reducer. On reconnect, the client receives the rebuilt state.
- **Channels** - a shared room channel plus a separate host channel; host-only data never goes to the shared channel. The server validates each event before writing it to the database and broadcasting it.

How realtime and API are split between ecosystems: [adding-ecosystem.md](./adding-ecosystem.md#shared-vs-ecosystem-owned).

---

## 4. Routes

- All pages live under `src/app/[locale]/`; the locale prefix is mandatory (`/ru/...`, `/en/...`).
- Middleware is next-intl only; each host page checks authorisation itself via `auth()`.
- Every in-app URL is built through the route helper `src/lib/routes.ts`; never hardcode paths.
- `/[locale]` is the portal home (ecosystem cards from the registry, components in `src/components/portal/`).
- `/[locale]/account/login`, `/register`, `/reset-password` - the shared host account. Without email, a forgotten password goes through a request: the host writes what they remember (username, secret word, last game), the superadmin compares it with the facts and approves. `/reset-password/<token>` is the secret page of that request; the new password form opens there for 24 hours and works once.
- `/[locale]/admin` - the superadmin area: overview, hosts, public games (view, return to the author, delete) and reset requests. Sign-in is the `superadmin` login with `ADMIN_PASSWORD`, separate from Auth.js and not stored in the database. Every admin page calls `requireAdminPage`, every admin API route runs through `runAdminAction` (`src/server/admin/access.ts`). Private games are shown only as a count; the title of a host's last game appears in a reset request.
- `/[locale]/chronicles` - Living Chronicles landing (player join form, host entry); `/[locale]/chronicles/play/...` - player area; `/[locale]/chronicles/bridge/...` - Master Bridge. The filter, sorting and page of its two game lists are in the address (`myFilter`, `mySort`, `myReverse`, `myPage`, the same with `community`; `src/lib/game-list.ts`).
- Legacy paths (`/[locale]/play`, `/[locale]/bridge`, ...) redirect to the new ones in `next.config.ts`.
- API (`/api/*`) and realtime have no locale prefix and, for now, no ecosystem prefix.

---

## 5. Shared data

Schema: `prisma/schema.prisma`; migrations: `prisma/migrations/`. The seed is empty: no demo users or games.

Platform models:

| Model | Purpose |
| --- | --- |
| `User` | Host: `username`, `passwordHash`, encrypted `recoveryWord`, role `HOST`/`ADMIN` |
| `PasswordResetRequest` | Reset requests and links; only the hash of a link is stored |
| `AdminAction` | Log of superadmin actions |
| `RateLimitHit` | Attempts per client (hashed IP) for admin sign-in and reset requests, kept for a day |
| `Account`, `Session`, `VerificationToken` | Auth.js tables |
| `MediaAsset` | Files uploaded by hosts |

Game models belong to their ecosystem. The schema has no "ecosystem" field yet; it will be added when a second ecosystem needs it (YAGNI, see [adding-ecosystem.md](./adding-ecosystem.md#when-to-add-an-ecosystem-field-to-the-database)).

Content is bilingual: `*Ru` / `*En` field pairs.

Storage: keys are built in `src/lib/image-keys.ts` (`users/<host display name>_<host id>/<game slug>_<game id>/scenes/<scene id>/...`; older files stay under `games/`), a new key for every upload; the public URL is `S3_PUBLIC_URL`. `src/server/game-images.ts` copies files for a cloned game and deletes files a save has released, unless another game or a played session still uses them. A weekly job (`vercel.json`, `/api/cron/clean-images`) removes files older than 7 days that nothing refers to. A bucket must therefore serve one database only.

---

## 6. Local setup and deployment

### 6.1 First run

```bash
cp .env.example .env
npm run docker:up     # PostgreSQL (port 5433) + MinIO (19000, console 19001)
npm install
npm run db:migrate    # prisma migrate dev: applies migrations
npm run dev           # Next.js :3000 + Socket.io :3001 + prisma generate --watch
```

- App: http://localhost:3000/ru (or `/en`)
- Hosts register themselves at `/ru/account/register` (no email). Disable registration with `ALLOW_HOST_REGISTRATION=false`.
- Superadmin: set `ADMIN_PASSWORD` (16+ characters), then open `/ru/admin`. A new value signs every admin session out. Without it the area is off.
- `AUTH_SECRET` also encrypts the secret words: after changing it, hosts must enter theirs again.
- MinIO console: http://localhost:19001 (credentials in `docker-compose.yml`).
- UI only, without live rooms: `npm run dev:next`.
- Reset the local database and re-apply migrations: `npm run db:reset`.

Change the database schema only through migrations (`npm run db:migrate`). `db:push` is for quick local experiments, not for shared changes.

### 6.2 When to restart `npm run dev`

| Change | Action |
| --- | --- |
| Components, styles, API, `messages/*.json` | Nothing, hot reload |
| `realtime/`, `src/server/`, `src/session-engine/` | The realtime process restarts itself (`tsx watch`); refresh the tab |
| `prisma/schema.prisma` | `npm run db:migrate`, then restart `npm run dev` once |
| `.env`, `middleware.ts`, `next.config.ts`, after `db:reset` | Restart `npm run dev` |

### 6.3 Production

| Service | Platform |
| --- | --- |
| Next.js (pages, API, Auth.js, Prisma) | Vercel |
| PostgreSQL | Neon |
| Files | Cloudflare R2 |
| Realtime (Socket.io) | Render (`render.yaml`) - Vercel is not suited to long-lived WebSockets |

Vercel variables: `DATABASE_URL` (Neon, pooled address, `?sslmode=require`; `scripts/migrate-on-production.mjs` switches to the direct address for migrations), `AUTH_SECRET`, `ADMIN_PASSWORD`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_REALTIME_URL` (Render service URL), `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_PUBLIC_URL`, `CRON_SECRET` (weekly image clean-up). For R2 the region is forced to `auto` in code. Full annotated list: `.env.example`.

Render: `DATABASE_URL` (same Neon database), `NEXT_PUBLIC_APP_URL` (Vercel domain); `REALTIME_PORT` is set in `render.yaml`.

Production migrations:

```bash
npx prisma migrate deploy
```

`postinstall` already runs `prisma generate`.

---

## 7. Technical debt

- **Hardcoded `BASE_URL`** in `src/app/layout.tsx` metadata.
- **No tests**: there is no test runner.
- **Ecosystem code not fully separated**: apart from the landing, Living Chronicles code sits in the shared `src/` folders; moving it to `src/ecosystems/living-chronicles/` is a separate task.
- **Legacy realtime events**: `scene_broadcast` remains in the reducer for old sessions but hosts can no longer send it. `roll_requested` / `roll_result` and `player:roll` were removed in favour of `check_requested` / `check_rolled` / `check_verdict` and `player:check_roll`; leftover rows of the old types are ignored on replay. `SceneType.NOTE` remains in the schema for compatibility only.
