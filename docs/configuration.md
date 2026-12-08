# Configuration

**English** · [Tiếng Việt](configuration.vi.md) · [← README](../README.md)

All settings are read from `.env` next to `docker-compose.yml` (template: [`.env.example`](../.env.example)). Apply changes with `docker compose up -d`.

## Required

| Variable | Description |
|---|---|
| `SECRET_KEY` | JWT signing key, at least 32 random characters (`openssl rand -hex 32`). Changing it signs everyone out. |
| `POSTGRES_PASSWORD` | Database password. Fixed when the `pgdata` volume is first created. |

## Administrator (first start only)

| Variable | Default | Description |
|---|---|---|
| `ADMIN_EMAIL` | `admin@example.com` | Bootstrap administrator, created when the database is empty |
| `ADMIN_PASSWORD` | empty | Empty: a random password is printed in the API log and must be changed at first sign-in |
| `ADMIN_FULL_NAME` | `PrivaGuard Administrator` | Display name |

## Network

| Variable | Default | Description |
|---|---|---|
| `WEB_PORT` / `WEB_BIND` | `5560` / `0.0.0.0` | Portal port and the host address it listens on. Use `127.0.0.1` behind a reverse proxy, or a VPN interface IP |
| `API_PORT` / `API_BIND` | `5561` / `127.0.0.1` | Direct API access, for scripts on the host. The portal does not need it |
| `PUBLIC_BASE_URL` | `http://localhost:5560` | Address visitors use; inserted into DSAR and cookie embed snippets |
| `BACKEND_CORS_ORIGINS` | `http://localhost:5560` | Comma-separated browser origins allowed to call the DPO API (the portal URL) |

Public endpoints (`/api/v1/cookies/public/*`, `/api/v1/dsar/public/*`, `/sdk/*`) accept any origin; each cookie domain and DSAR form restricts embedding with its own `allowed_origins`.

## Application

| Variable | Default | Description |
|---|---|---|
| `APP_ENV` | `production` | `production` refuses to start with a weak `SECRET_KEY`; `development` uses a temporary key instead |
| `DEFAULT_LOCALE` | `vi` | `vi`, `en`, `ko` or `zh` — default language of API messages |
| `DSAR_DEFAULT_SLA_HOURS` | `72` | Deadline for requests not attached to a form (forms set their own SLA) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Portal session token lifetime (refresh token: 7 days) |
| `LOG_LEVEL` | `INFO` | `DEBUG`, `INFO`, `WARNING`, `ERROR` |

## Database and images

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_DB` / `POSTGRES_USER` | `privaguard` | Database name and user |
| `API_IMAGE` | `anhnlqce/pg-community:api-1.0.0` | Backend image |
| `WEB_IMAGE` | `anhnlqce/pg-community:web-1.0.0` | Portal image |

## Built-in security defaults

Account lockout after 5 failed sign-ins for 15 minutes; minimum password length 10; API keys stored as SHA-256 hashes; cookie-consent IPs truncated. See [Security](../README.md#security).
