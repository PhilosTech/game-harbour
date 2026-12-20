# Game Harbour documentation

Game Harbour is a portal that hosts several game ecosystems. The docs are split the same way: **platform** (shared by the whole portal) and **ecosystems** (one folder per game).

## Map

```
docs/
  README.md                       - this file
  platform/                       - shared by the whole portal
    overview.md                   - what the portal is, ecosystems, roles, glossary
    architecture.md               - stack, layers, realtime, shared data, setup, deployment, tech debt
    adding-ecosystem.md           - checklist for adding a new ecosystem
  ecosystems/
    _template/overview.md         - starting point for a new ecosystem
    living-chronicles/README.md   - Living Chronicles: what the game is and how a session goes
```

Internal design documents (game mechanics, plans) are kept privately by the author and are not part of this repository.

## Reading order

1. [platform/overview.md](./platform/overview.md) - what Game Harbour is and which ecosystems exist.
2. [platform/architecture.md](./platform/architecture.md) - how the code is organised and how to run it.
3. The ecosystem you are interested in, e.g. [ecosystems/living-chronicles/README.md](./ecosystems/living-chronicles/README.md).

## Where to add docs

| Topic | Location |
| --- | --- |
| Anything shared by the portal (accounts, home page, header, storage, deployment) | `platform/` |
| A new ecosystem | `ecosystems/<slug>/`, following the [checklist](./platform/adding-ecosystem.md) and starting from a copy of `ecosystems/_template/` |
| Rules, screens and data of a specific game | `ecosystems/<slug>/` |

Rule: each fact lives in one place; elsewhere, link to it.
