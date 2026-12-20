# API Keys

StellarIQ Give authenticates API callers using `siq_`-prefixed API keys passed in the `x-api-key` header.

## Issuance & Storage

Admin operators issue keys via `POST /v1/keys` with the `x-admin-token` header:

- Raw keys are random 256-bit tokens (`siq_<base64url>`).
- The raw key is returned **only once** at creation time and is never persisted.
- The store persists `{ id, prefix, keyHash, name, tier, createdAt, revokedAt }`, where `prefix` is the first 12 characters of the raw key and `keyHash` is `HMAC-SHA256(rawKey, API_KEY_SALT)`.

## Verification & `API_KEY_SALT`

Incoming `x-api-key` headers are hashed with `API_KEY_SALT` and looked up by `keyHash`. Revoked keys (`revokedAt !== null`) are rejected.

> **Important:** Changing `API_KEY_SALT` invalidates every previously issued key immediately because hashes will no longer match. Keep `API_KEY_SALT` secret and stable across deployments.

## Tiers & Rate Limits

| Tier | Requests / minute |
| --- | --- |
| `free` | 60 |
| `developer` | 600 |
| `pro` | 6,000 |
| `enterprise` | 60,000 |

## Example

```bash
# Issue a key
curl -X POST https://stellariq-api-p1hz.onrender.com/v1/keys \
  -H "x-admin-token: $ADMIN_TOKEN" \
  -H "content-type: application/json" \
  -d '{"name":"backend-worker","tier":"pro"}'

# Use the key
curl https://stellariq-api-p1hz.onrender.com/v1/donations/stats \
  -H "x-api-key: siq_..."
```
