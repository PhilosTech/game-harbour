# <Ecosystem name> - ecosystem overview

<!-- Copy the _template folder to docs/ecosystems/<slug>/ and fill it in. Checklist: docs/platform/adding-ecosystem.md -->

| | |
| --- | --- |
| Name | <Name> |
| Slug | `<slug>` - matches the folder and the entry in `src/ecosystems/registry.ts` |
| Route | `/[locale]/<route>` |
| Status | `coming-soon` / active |
| Code | `src/ecosystems/<slug>/`, pages in `src/app/[locale]/<route>/` |

Portal-wide topics: [platform/architecture.md](../../platform/architecture.md).

---

## Concept

What the game is, its core idea, content principles. Non-goals.

## Roles

Who takes part (host, players, others), what each does, and on which device.

## Game loop

The steps of one session, from creation to the end.

## Current state

What works and what does not.

## Ecosystem architecture

Only what is specific to this game: engine events and state, realtime messages, special screens, integrations. Link to the platform docs for shared topics.

## Routes

Pages under `/[locale]/<route>/...` and API under `/api/<route>/...`.

## Data

Own models in `prisma/schema.prisma`. Whether an ecosystem field is needed: see [adding-ecosystem.md](../../platform/adding-ecosystem.md#when-to-add-an-ecosystem-field-to-the-database).

## Glossary

Terms specific to this game.

## Technical debt

Debt specific to this ecosystem.
