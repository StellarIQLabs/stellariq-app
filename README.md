# StellarIQ Give - web app, API and SDK

**StellarIQ Give** makes charity donations on Stellar transparent. Donors give
to a campaign from their own wallet, the money goes straight to the charity's
wallet in the same transaction, and every donation leaves a public receipt on
chain that anyone can check.

This repo holds the user-facing product: the Next.js web app, the Fastify API
that reads campaigns and receipts from the donations contract, the TypeScript
SDK, and the shared design system.

## Live demo

| Resource                         | Link                                                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Web app**                      | https://stellariq-web.vercel.app                                                                                               |
| **API docs (Swagger UI)**        | https://stellariq-api-p1hz.onrender.com/docs                                                                                   |
| **API health**                   | https://stellariq-api-p1hz.onrender.com/health                                                                                 |
| **Campaigns API**                | https://stellariq-api-p1hz.onrender.com/v1/campaigns                                                                           |
| **Donations contract (testnet)** | [`CBCHKIDR...F2KX`](https://stellar.expert/explorer/testnet/contract/CBCHKIDRFJ4KO2DGJEP75NJPYN65YVD6QOVVHC5IU7PRTHGHW75OF2KX) |

### Try a donation in 2 minutes

1. Use any Stellar wallet set to **Testnet**: Freighter, xBull, Rabet, Hana, LOBSTR, or **Albedo**, which works in the browser with nothing to install.
2. Open the web app and pick a campaign (the seeded ones are labelled "Demo").
3. Click **Connect a wallet to donate**, pick your wallet, then **Get test XLM for this wallet** (Friendbot).
4. Choose an amount, add a message if you like, click **Donate** and approve in your wallet.
5. You land on your on-chain receipt. The campaign total and donor count update right away.

No wallet? `curl https://stellariq-api-p1hz.onrender.com/v1/campaigns` shows the
live on-chain data, and the contract repo explains how to donate from the CLI.

> The API runs on Render's free tier. A scheduled job keeps it awake, but if it
> has slept the first request can take up to a minute.

## How it fits together

```
donor wallet ──signs──► donations contract (Soroban) ◄──simulated reads── API ◄── web app
                                │
                                └── events ──► stellariq-data indexer ──► Postgres
```

| Repo                                                                        | Role                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [`stellariq-contract`](https://github.com/StellarIQLabs/stellariq-contract) | the donations contract, deploy and verify scripts, security review |
| [`stellariq-data`](https://github.com/StellarIQLabs/stellariq-data)         | indexes donation events into Postgres for history and statistics   |
| `stellariq-app` (this repo)                                                 | web app, API, SDK and design system                                |

The API reads campaigns and receipts straight from the contract, so it is never
a second source of truth for where donations went.

## Repository layout

```
stellariq-app/
├── apps/
│   ├── web/            # Next.js 14 app (App Router)
│   └── api/            # Fastify REST API and WebSocket gateway
├── packages/
│   ├── types/          # shared TypeScript types (pagination, errors, WS events)
│   ├── schemas/        # shared Zod schemas
│   ├── ui/             # design system: Tailwind preset, primitives, charts, Storybook
│   └── sdk/            # typed REST client
├── tests/e2e/          # Playwright suite (boots API and web)
└── .github/workflows/  # CI and the API keep-warm job
```

## Prerequisites

| Tool    | Version                              | Notes                                     |
| ------- | ------------------------------------ | ----------------------------------------- |
| Node.js | >= 20                                |                                           |
| pnpm    | >= 9 (`packageManager: pnpm@9.15.9`) | via corepack or a standalone install      |
| Docker  | optional                             | image builds only                         |
| Redis   | optional                             | rate limit counters; in-memory without it |

## Quickstart

```bash
pnpm install

# Terminal 1 - API (http://localhost:4000, WebSocket at /ws)
pnpm dev:api

# Terminal 2 - web (http://localhost:3000)
pnpm dev:web
```

Copy the env templates first: `apps/web/.env.example` (`NEXT_PUBLIC_*`) and
`apps/api/.env.example`. Testnet defaults are built in.

## Scripts

| Script                                       | What it does                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| `pnpm build`                                 | builds every workspace in dependency order                                 |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | run across all workspaces                                                  |
| `pnpm test:e2e`                              | Playwright suite in `tests/e2e` (boots the API and a production web build) |
| `pnpm format` / `pnpm format:check`          | Prettier                                                                   |
| `pnpm dev:web` / `pnpm dev:api`              | dev servers                                                                |

## Web app (`apps/web`)

| Route             | Page                                                                 |
| ----------------- | -------------------------------------------------------------------- |
| `/`               | giving totals, open campaigns, latest donations                      |
| `/campaigns/[id]` | campaign progress, contract links, donation feed and the donate form |
| `/receipts/[id]`  | public on-chain donation receipt                                     |

Wallets connect through Stellar Wallets Kit (Freighter, Albedo, xBull, Rabet,
Hana, LOBSTR). `src/lib/donations.ts` builds the `donate` transaction, the
wallet signs it, and the app submits it through Soroban RPC and waits for the
receipt id. Private keys never touch the app.

## API (`apps/api`)

Fastify 5 with Zod validation, `{ error, message, statusCode }` error
envelopes, CORS, Helmet, input sanitization, per-tier rate limits
(`Retry-After` and `x-ratelimit-*` headers) and optional `x-api-key` auth
(anonymous callers get the free tier; invalid keys get 401).

| Method and path                                         | Description                                                            |
| ------------------------------------------------------- | ---------------------------------------------------------------------- |
| `GET /health`, `GET /ready`                             | liveness; readiness reads the contract (503 when RPC is down)          |
| `GET /v1/campaigns`, `GET /v1/campaigns/{id}`           | campaigns read live from the contract (`status=active\|ended\|closed`) |
| `GET /v1/campaigns/{id}/donations`, `GET /v1/donations` | latest receipts, per campaign or across all campaigns                  |
| `GET /v1/receipts/{id}`                                 | one donation receipt                                                   |
| `GET /v1/donations/stats`                               | total raised, donations, donors, active campaigns                      |
| `POST /v1/keys`                                         | API key issuance (guarded by `ADMIN_TOKEN`; disabled without it)       |
| `GET /openapi.json`, `GET /docs`                        | OpenAPI 3.0 document and Swagger UI                                    |

WebSocket (`/ws`, JSON `{ action, channel }`): `{ "action": "ping" }` answers
`{ "type": "pong" }`. Live donation channels are tracked in issue #22.

Rate limits per minute: `free` 60, `developer` 600, `pro` 6000, `enterprise` 60000. Counters live in Redis when `REDIS_URL` is set, otherwise in memory.

## Packages

- **`@stellariq/ui`**: Tailwind preset, `Button`, `Card`, sortable `Table`,
  `Stat`, `Badge`, `Spinner`, `EmptyState` and SVG charts, with Storybook
  (`pnpm --filter @stellariq/ui storybook`).
- **`@stellariq/sdk`**: `StellarIQClient` with timeouts, retries on 429 and 5xx
  that honour `Retry-After`, and a typed `StellarIQError`. See
  [`packages/sdk/README.md`](packages/sdk/README.md).
- **`@stellariq/types`** and **`@stellariq/schemas`**: shared types and Zod
  schemas. Moving the donation types here is issue #10.

## Testing

- Web: `pnpm --filter @stellariq/web test` (Vitest).
- API and SDK: `pnpm --filter @stellariq/api test`,
  `pnpm --filter @stellariq/sdk test` (`node:test`): donation routes with a
  fake contract reader, readiness, API keys, rate limits, sanitization, SDK
  retries and error mapping.
- E2E: `pnpm test:e2e` (Playwright) against a real API and a production web build.
- Contract tests live in `stellariq-contract` (`cargo test`).

## Docker

```bash
docker build -f apps/api/Dockerfile -t stellariq-api .
docker build -f apps/web/Dockerfile -t stellariq-web \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_WS_URL=wss://api.example.com/ws .
```

`NEXT_PUBLIC_*` values are baked in at web build time, so pass them as build args.

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and on every PR: lint and
typecheck, unit tests, build, Playwright e2e, then image builds (pushed to GHCR
on `main` only).

## Environment reference

| Variable                                                                                  | Service | Default                                              |
| ----------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` / `NEXT_PUBLIC_WS_URL`                                         | web     | `http://localhost:4000`, `ws://localhost:4000/ws`    |
| `NEXT_PUBLIC_STELLAR_NETWORK` / `NEXT_PUBLIC_HORIZON_URL` / `NEXT_PUBLIC_SOROBAN_RPC_URL` | web     | testnet                                              |
| `NEXT_PUBLIC_DONATIONS_CONTRACT_ID`                                                       | web     | testnet deployment                                   |
| `API_PORT` / `API_HOST` / `LOG_LEVEL`                                                     | api     | `4000` / `0.0.0.0` / `info`                          |
| `DONATIONS_CONTRACT_ID` / `SOROBAN_RPC_URL`                                               | api     | testnet deployment and RPC                           |
| `REDIS_URL`                                                                               | api     | unset: in-memory rate limit counters                 |
| `API_KEY_SALT` / `ADMIN_TOKEN` / `SEED_DEV_KEYS` / `KEY_STORE_PATH`                       | api     | dev salt; issuance disabled; `false`; in-memory keys |

## License

See [LICENSE](LICENSE).

## Design Tokens

Building `@stellariq/ui` writes the design palette and tokens to `packages/ui/dist/tokens.json` from `packages/ui/src/tokens.ts`.
