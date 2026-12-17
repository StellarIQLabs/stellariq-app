# Contributing to StellarIQ Give

Thank you for contributing. This document covers the commands, layout, and
workflow you need for this repository. For the organisation's broader
guidelines — code of conduct, issue etiquette and PR standards — see the
[StellarIQLabs org guide](https://github.com/StellarIQLabs/.github/blob/main/CONTRIBUTING.md).

---

## Prerequisites

| Tool    | Version      | Notes                                         |
| ------- | ------------ | --------------------------------------------- |
| Node.js | ≥ 20         |                                               |
| pnpm    | ≥ 9 (9.15.9) | via `corepack enable` or a standalone install |
| Docker  | any          | image builds only; not needed for dev         |

---

## Getting started

```bash
# Clone your fork and add the upstream remote
git clone https://github.com/<your-username>/stellariq-app.git
cd stellariq-app
git remote add upstream https://github.com/StellarIQLabs/stellariq-app.git

# Install all workspace dependencies
pnpm install --frozen-lockfile

# Copy the env templates
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
```

Testnet defaults are pre-filled in both files. You do not need to change
anything to run the app locally.

---

## Development

```bash
# Web app only  →  http://localhost:3000
pnpm dev:web

# API only  →  http://localhost:4000
pnpm dev:api

# Both at once
pnpm dev:all
```

The API exposes a Swagger UI at `http://localhost:4000/docs` and a health
check at `http://localhost:4000/health`.

The UI design system has a Storybook:

```bash
pnpm --filter @stellariq/ui storybook   # http://localhost:6006
```

---

## Checks

Run all four before pushing. CI runs the same commands and will block the PR if
any fail.

```bash
pnpm -r build       # compile every workspace in dependency order
pnpm lint           # ESLint across all workspaces
pnpm typecheck      # tsc --noEmit across all workspaces
pnpm test           # unit and integration tests across all workspaces
```

If you changed a page or any file that a page depends on, also run the
Playwright end-to-end suite. It boots the API and a production web build
automatically:

```bash
# First time only: install the Chromium browser
pnpm exec playwright install --with-deps chromium

pnpm test:e2e
```

Additional helpers:

```bash
pnpm format           # Prettier — write
pnpm format:check     # Prettier — check only (what CI sees)
```

You can also run checks for a single workspace:

```bash
pnpm --filter @stellariq/web test
pnpm --filter @stellariq/api test
pnpm --filter @stellariq/sdk test
```

---

## Repository layout

```
stellariq-app/
├── apps/
│   ├── web/            # Next.js 14 (App Router) — campaigns, receipts, donate form
│   └── api/            # Fastify 5 REST API — reads campaigns and receipts from the contract
├── packages/
│   ├── ui/             # design system: Tailwind preset, Button, Card, Table, charts
│   ├── sdk/            # typed REST client (StellarIQClient) with retries and error mapping
│   ├── types/          # shared TypeScript types (pagination, errors, WebSocket events)
│   └── schemas/        # shared Zod schemas
├── tests/
│   └── e2e/            # Playwright smoke tests (smoke.spec.ts)
├── docs/               # written guides (design.md, …)
└── .github/
    └── workflows/      # CI (ci.yml) and API keep-warm job (keep-warm.yml)
```

### `apps/web`

| Path                     | Contents                                                      |
| ------------------------ | ------------------------------------------------------------- |
| `src/app/`               | Next.js App Router pages and layouts                          |
| `src/components/give/`   | campaign cards, donate form, receipt components, progress bar |
| `src/components/layout/` | AppShell, SiteHeader, SiteFooter, Logo                        |
| `src/components/wallet/` | WalletButton and Stellar Wallets Kit integration              |
| `src/lib/donations.ts`   | transaction builder, contract reads, formatters               |
| `src/lib/wallet.ts`      | wallet helpers (`truncateKey`, `StellarWallet`)               |
| `src/hooks/`             | `useWallet`                                                   |

### `apps/api`

Fastify 5 with Zod validation, per-tier rate limits, optional Redis, and an
optional `x-api-key` guard. See `README.md` for the full route table.

### `packages/ui`

Exports a Tailwind preset (`stellariqPreset`) plus React components. Apps
consume it via `presets: [stellariqPreset]` in their Tailwind config.
Design tokens are the single source of truth in `src/tokens.ts`; see
[`docs/design.md`](docs/design.md) for the full visual language reference.

---

## Branch and commit conventions

```bash
git checkout -b <type>/<short-description>
# examples:
#   feat/receipt-pdf-export
#   fix/api-rate-limit-header
#   docs/contributing
```

Commit messages should follow the format used in this repo:

```
<type>(<scope>): <short description>
```

Common types: `feat`, `fix`, `docs`, `chore`, `test`, `refactor`.

---

## Pull request checklist

- [ ] `pnpm -r build` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes
- [ ] `pnpm test:e2e` passes (required if you changed a page or its dependencies)
- [ ] No new dependencies added unless a maintainer agreed in the issue
- [ ] No keys, seed phrases, `.env` files or real wallet secrets committed
- [ ] Nothing under `.github/` changed
- [ ] PR description includes `Closes #<issue number>`

---

## Security

Never commit private keys, seed phrases, `.env` files or real wallet secrets.
Use testnet accounts and Friendbot for all local and PR testing. If you find a
security issue, follow the org's responsible-disclosure process rather than
opening a public issue.
