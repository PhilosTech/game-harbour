# Game Harbour

Game Harbour is a PWA portal that brings together games of different formats and mechanics to play with friends. Each game on the portal is an **ecosystem** with its own rules, screens and content, while accounts, layout, storage and realtime infrastructure are shared.

Live site: https://game-harbour-virid.vercel.app

![Game Harbour home page: a night harbour with a lighthouse and ships, and the game cards below](docs/images/home.webp)

## Games

| Game | Status | What it is |
| --- | --- | --- |
| [Living Chronicles](docs/ecosystems/living-chronicles/README.md) | Active, in development | A narrative tabletop game run by a human host from the **Master Bridge** console, with players joining from their phones by room code |

More games with different rules are planned.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, PostgreSQL + Prisma, Auth.js, Socket.io, S3-compatible storage (MinIO locally, Cloudflare R2 in production). Details: [docs/platform/architecture.md](docs/platform/architecture.md).

The English UI uses **British English** (harbour, not harbor).

## Quick start

Requires Node.js and Docker.

```bash
cp .env.example .env
npm run docker:up     # PostgreSQL + MinIO
npm install
npm run db:migrate    # apply Prisma migrations
npm run dev           # Next.js :3000 + Socket.io :3001
```

- Portal home: http://localhost:3000/en (or `/ru`); Living Chronicles: `/en/chronicles`, Master Bridge: `/en/chronicles/bridge`.
- The seed is empty: register a host at `/en/account/register` (no email needed).
- Reset the local database: `npm run db:reset`.

Checks before a commit:

```bash
npm run lint
npx tsc --noEmit
npm test
```

## Documentation

Start with [docs/README.md](docs/README.md).

| Doc | Purpose |
| --- | --- |
| [docs/platform/overview.md](docs/platform/overview.md) | What Game Harbour is, ecosystems, roles |
| [docs/platform/architecture.md](docs/platform/architecture.md) | Stack, layers, realtime, data, local setup, deployment |
| [docs/platform/adding-ecosystem.md](docs/platform/adding-ecosystem.md) | Checklist for adding a new ecosystem |
| [docs/ecosystems/living-chronicles/README.md](docs/ecosystems/living-chronicles/README.md) | Living Chronicles from a host's and player's point of view |
| [CLAUDE.md](CLAUDE.md) | Coding rules for Claude Code |
