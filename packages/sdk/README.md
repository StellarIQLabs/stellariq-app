# @stellariq/sdk

Typed client for the StellarIQ Give REST API.

## Install

```bash
pnpm add @stellariq/sdk
```

## Usage

```ts
import { StellarIQClient, StellarIQError } from '@stellariq/sdk';

const client = new StellarIQClient({
  baseUrl: 'https://stellariq-api-p1hz.onrender.com',
  apiKey: process.env.STELLARIQ_API_KEY, // optional; anonymous calls get the free tier
});

await client.health(); // { status, version, uptime }
await client.ready(); // { status, version, checks: { contract: 'ok' } }
await client.listCampaigns({ page: 1, limit: 10 });
await client.getCampaign(1);
await client.listCampaignDonations(1, { limit: 10 });
await client.getReceipt(1);
```

Campaign, receipt and statistics methods are tracked in issue #9. Until then,
the endpoints are documented at
https://stellariq-api-p1hz.onrender.com/docs.

## Errors and retries

```ts
try {
  await client.ready();
} catch (err) {
  if (err instanceof StellarIQError) {
    console.log(err.status, err.code, err.message, err.retryable);
  }
}
```

The client retries 429 and 5xx responses with backoff that honours
`Retry-After` (`maxRetries`, default 2) and aborts hung requests after
`timeoutMs` (default 10 s). Pass `fetchImpl` to plug in your own fetch.

## Auth and tiers

Keys are issued with `POST /v1/keys` (admin token required) and sent as
`x-api-key`. Tiers `free`, `developer`, `pro` and `enterprise` allow 60, 600,
6000 and 60000 requests per minute. Anonymous callers share the free budget by IP.

## Examples

- [list-campaigns.mjs](./examples/list-campaigns.mjs)
- [watch-donations.mjs](./examples/watch-donations.mjs)
