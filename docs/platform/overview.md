# Game Harbour - platform overview

What the portal is, which game ecosystems it hosts, and the shared roles. Technical details are in [architecture.md](./architecture.md).

---

## 1. What it is

**Game Harbour** is a PWA portal that brings together **game ecosystems** of different formats and mechanics. A human host is part of Living Chronicles, not a requirement for every game. The portal home page briefly explains the site and lists the ecosystems. Choosing one takes a visitor to that ecosystem's landing page, where they join as a player or sign in as a host.

An ecosystem is a self-contained game with its own rules, screens, content and documentation. Shared by all ecosystems: the host account, the portal header and styling, file storage, the realtime server and infrastructure (see [adding-ecosystem.md](./adding-ecosystem.md)).

Routes: `/[locale]` is the portal home, `/[locale]/chronicles` is the Living Chronicles landing, `/[locale]/account/...` is the shared host account. The header shows the brand (link to the portal home) and, inside an ecosystem, the ecosystem name as a second crumb.

Brand and language:

- Name: **Game Harbour**, British spelling _harbour_. Do not use _Harbor_ or _GameHubber_ (the latter survives only in Docker container and local database names).
- Locales: `ru` (default) and `en` (British English, strings in `messages/en.json`).

Out of scope for now: player accounts, native app-store apps (PWA only), voice and video.

---

## 2. Ecosystems

| Ecosystem | Slug | Status | Docs |
| --- | --- | --- | --- |
| **Living Chronicles** | `living-chronicles` | Active, in development | [ecosystems/living-chronicles/README.md](../ecosystems/living-chronicles/README.md) |

A new ecosystem is added with the [adding-ecosystem.md](./adding-ecosystem.md) checklist: its own folder in `docs/ecosystems/`, an entry in the ecosystem registry in code, and its own route segment.

---

## 3. Roles and devices

Portal-wide roles. What each role does in a particular game is described in that ecosystem's docs.

| Role | Access | Device |
| --- | --- | --- |
| **Host** | Account (username + password, no email), one per portal | Laptop or tablet, phone possible |
| **Player** | No registration: joins a specific game (in Living Chronicles - room code + name) | Mostly a phone |

Player UI requirements in every ecosystem: 375px baseline, touch targets of at least 44px, `env(safe-area-inset-*)` on full-height layouts, nothing that works only on hover.

---

## 4. Glossary

| Term | Meaning |
| --- | --- |
| **Game Harbour** | The games portal |
| **Ecosystem** | A self-contained game on the portal: its own route, code, content and docs. The first one is Living Chronicles |
| **Ecosystem registry** | Typed list of ecosystems in code; the home page cards are built from it |
| **Host** | A person with a portal account who runs games |
| **Player** | A participant without an account |
