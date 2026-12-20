# Adding a new ecosystem

Checklist for adding a new game to the portal: the order of steps and the boundaries between portal and ecosystem code.

The example below uses a hypothetical ecosystem with slug `night-market` and route `/[locale]/market`.

> The ecosystem registry (`src/ecosystems/registry.ts`) and route helper (`src/lib/routes.ts`) are part of the portal work and may not exist yet. If they are missing, add them first as small typed modules.

---

## Checklist

### Docs

1. Copy `docs/ecosystems/_template/` to `docs/ecosystems/<slug>/` and fill in `overview.md`.
2. Add a row to the ecosystems table in [overview.md](./overview.md#2-ecosystems).

### Code

3. Add an entry to `src/ecosystems/registry.ts`: `slug`, `route`, `nameKey`, `descriptionKey`, `status`, `icon`. While the ecosystem is not ready use `status: "coming-soon"`: the home page shows the card without a link.
4. Create `src/ecosystems/<slug>/` with layers as needed (`components/`, `hooks/`, `server/`, `session-engine/`, `lib/`, `types/`). Do not create empty folders up front.
5. Create the route segment `src/app/[locale]/<route>/` with a landing `page.tsx` (player and host entry points, as the game requires).
6. Add a `routes.<name>.*` namespace to `src/lib/routes.ts`. Build paths only through it.
7. Add a `<name>.*` key namespace to `messages/ru.json` and `messages/en.json` (British English); the registry's `nameKey` and `descriptionKey` point into it.
8. Host pages check authorisation via `auth()` and redirect to the account login page with a `callbackUrl`.
9. The home page card appears from the registry automatically; once ready, set `status: "active"`.

### Verification

10. `npm run lint`, `npx tsc --noEmit`, and a manual pass: portal home -> card -> landing -> host and player entry, on 375px and desktop.

---

## Shared vs ecosystem-owned

| Part | Shared by the portal | Owned by the ecosystem |
| --- | --- | --- |
| Host account | `User`, Auth.js, `/[locale]/account/...` - one account for all ecosystems | What a host can do in the game |
| Player entry | Mobile UI requirements | How players join (room code, link, etc.) |
| File storage | `src/lib/storage.ts`, `MediaAsset`, the S3/R2 bucket | Key prefix and which files to store |
| Realtime | One `realtime/server.ts` process, deployed to Render, client `src/lib/realtime-client.ts` | Its own messages and handlers. With two ecosystems, separate them by Socket.io namespace or message prefix (decided when the second one arrives) |
| Session engine | Principle: event sourcing, pure reducer, host channel separate from the player channel | Its own events, state and reducer in `src/ecosystems/<slug>/session-engine/`. A shared engine is extracted only if the second ecosystem fits the same one |
| API | The `src/app/api/**` boundary, response shape | Its own handlers. Living Chronicles API has no prefix today (`/api/games`, `/api/sessions`); a new ecosystem uses `/api/<route>/...` from the start |
| UI | Header, layout, PWA, `components/shared/` | All game screens |
| i18n | `src/i18n/`, locales `ru`/`en` | The `<name>.*` key namespace |
| Database models | `User`, Auth.js tables, `MediaAsset` | Game models (see below) |

---

## When to add an ecosystem field to the database

While there is only one ecosystem, the schema has no "ecosystem" field (YAGNI). The decision is made when the second one is added:

- **Own data model** (the usual case): the new ecosystem has its own tables in `prisma/schema.prisma`; no field is needed, ownership is defined by the table. Prefix model names with the ecosystem to avoid confusion with Living Chronicles models (`GameTemplate`, `LiveSession`, etc.).
- **Shared tables** (the new ecosystem reuses `GameTemplate` / `LiveSession` / `MediaAsset`): add an `Ecosystem` enum and an `ecosystem` field to those models in one migration (`npm run db:migrate`), defaulting to `LIVING_CHRONICLES` so existing rows get it automatically. Then filter every service query by `ecosystem`.

Enum values match the registry `slug` in Prisma enum form (`LIVING_CHRONICLES` for `living-chronicles`).
