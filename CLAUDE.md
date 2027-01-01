# Game Harbour

Read `docs/README.md` before large changes. Platform docs are in `docs/platform/`; each game ecosystem has its own folder in `docs/ecosystems/<slug>/`. Private design docs (mechanics, stage plans) may exist locally in `docs/internal/` (gitignored, separate private repo): read them if present, never link to them from public files.

## Product

- Brand: **Game Harbour** (British English, never "Harbor").
- A portal for several game ecosystems. The first is **Living Chronicles** (slug `living-chronicles`): a narrative tabletop game with a human host and players on phones.
- **Master Bridge** (host area): auth required; game library, game editor, running sessions. Host uses a laptop or tablet, sometimes a phone.
- **Player** area: mobile-first, no auth, join by room code.
- Routes: `/[locale]` portal home, `/[locale]/chronicles/...` Living Chronicles (landing, `play/...`, `bridge/...`), `/[locale]/account/...` host account. Build every path via the route helper `src/lib/routes.ts`; never hardcode paths.
- Ecosystems are listed in `src/ecosystems/registry.ts`; the portal home cards and the header crumb come from it.
- Ecosystem-owned code goes in `src/ecosystems/<slug>/`, its pages in `src/app/[locale]/<route>/`. Accounts, layout, header, storage, route helper and i18n are shared. New Living Chronicles code goes in `src/ecosystems/living-chronicles/`. Adding an ecosystem: `docs/platform/adding-ecosystem.md`.
- i18n: `next-intl`, locales `ru` (default) and `en` (British English); never hardcode user-facing strings.
- Game content: grounded realism, no supernatural.

## Stack

- Next.js App Router + Route Handlers, TypeScript strict (no `any`), Tailwind.
- PostgreSQL + Prisma (game templates, sessions, hosts).
- S3-compatible storage (MinIO in dev, R2 in prod) via `src/lib/storage.ts`; never commit game content images. Static site pictures (hero, ecosystem covers, icons) live in `public/`.
- Auth.js for hosts only (username + password, no email).
- Realtime: Socket.io (`realtime/server.ts`, Render in prod); events typed by `RoomEventPayload`.

## Architecture

Follow SOLID, DRY, YAGNI, KISS. Code must be easy to review file by file.

| Layer | Path | Responsibility |
|-------|------|----------------|
| UI | `src/components/**`, `src/app/**/page.tsx` | Render, events, local UI state only |
| Hooks | `src/hooks/**` | Wire UI to data; no Prisma |
| Server services | `src/server/**` | Business rules, orchestration, auth checks, Prisma |
| Domain engine | `src/session-engine/**` | Pure functions: dice, room reducers, validators |
| API | `src/app/api/**` | Parse input, call service, return DTO |
| Infra | `src/lib/**` | db, storage, auth config, routes |
| Ecosystem | `src/ecosystems/<slug>/**` | Code owned by one ecosystem, same layers inside |

```
page.tsx / components  ->  hooks  ->  server/*  ->  prisma
                              \->  session-engine/* (pure, no I/O)
```

- Forbidden in components: Prisma / `db.` calls, business rules, dice math, permission checks.
- Forbidden in `session-engine/`: React, hooks, fetch, Prisma.
- Server returns typed DTOs, not raw Prisma models. Shared types in `src/types/`, shared UI in `src/components/shared/`.
- Extract duplication on the third repeat. No abstractions for a single use case.
- Components aim for under 150 lines; split `*-view.tsx` + `use-*.ts` before they grow into god components. Pages stay thin.

## Living Chronicles specifics

- Game content lives in PostgreSQL (`GameTemplate`, `GameScene`, tasks, illustrations), never hardcoded in React. Bilingual fields: `*Ru` / `*En`.
- Host-only data (`hostOnlyNotes`, `masterNotes`, host private notes, check numbers) never reaches player API responses or player socket payloads. Host-only event types are listed in `HOST_ONLY_EVENT_TYPES`; player state goes through `sanitizeStateForPlayers` in `realtime/server.ts`.
- Validate realtime events on the server before DB insert and broadcast.
- Player UI: touch targets 44px+, `env(safe-area-inset-*)` on full-height layouts.

## Workflow

- Minimal diff, one concern per PR. New feature order: types -> engine/service -> API -> hook -> UI.
- Before committing: `npm run lint` and `npx tsc --noEmit`.
- No frontend-only workarounds that skip the DB when persistence is required.
