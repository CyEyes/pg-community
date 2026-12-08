# Installation with Docker

**English** · [Tiếng Việt](installation.vi.md) · [← README](../README.md)

PrivaGuard Community runs as three containers: `db` (PostgreSQL 16), `api` (FastAPI) and `web` (nginx serving the DPO Portal and proxying `/api`, `/sdk`, `/dsar`, `/docs`). Only `web` needs to be reachable by users.

- [Requirements](#requirements)
- [Option A: prebuilt images (recommended)](#option-a-prebuilt-images-recommended)
- [Option B: build from source](#option-b-build-from-source)
- [First sign-in](#first-sign-in)
- [Production checklist](#production-checklist)
- [Operations](#operations)
- [Troubleshooting](#troubleshooting)

## Requirements

| | Minimum |
|---|---|
| OS | Any Linux x86_64 host with Docker (macOS/Windows with Docker Desktop for testing) |
| Docker | Engine 24+ with Compose v2 (`docker compose version`) |
| Resources | 1 vCPU, 1 GB RAM, 5 GB disk |
| Network | One TCP port for the portal (default `5560`) |

## Option A: prebuilt images (recommended)

No source code needed — only `docker-compose.yml` and `.env`. Images are published at [`anhnlqce/pg-community`](https://hub.docker.com/r/anhnlqce/pg-community) (tags `api-1.0.0`, `web-1.0.0`, `api-latest`, `web-latest`).

```bash
mkdir pg-community && cd pg-community
BASE=https://raw.githubusercontent.com/CyEyes/pg-community/main
curl -fsSLO $BASE/docker-compose.yml
curl -fsSL  $BASE/.env.example -o .env

# Generate the two required secrets
sed -i "s|^SECRET_KEY=.*|SECRET_KEY=$(openssl rand -hex 32)|" .env
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env

# Review the rest (admin e-mail, public URL, ports…) — see configuration.md
nano .env

docker compose pull
docker compose up -d
docker compose ps        # wait until api and web show "healthy" (~30 s)
```

> On macOS use `sed -i ''` instead of `sed -i`.

## Option B: build from source

```bash
git clone https://github.com/CyEyes/pg-community.git && cd pg-community
make env                    # creates .env with random SECRET_KEY / POSTGRES_PASSWORD
nano .env
docker compose up -d --build
```

`--build` builds `backend/` and `frontend/dpo-portal/` locally and tags them with the names in `API_IMAGE` / `WEB_IMAGE`.

## First sign-in

| URL | |
|---|---|
| `http://<host>:5560` | DPO Portal |
| `http://<host>:5560/docs` | API reference (Swagger UI); also `/redoc`, `/openapi.json` |
| `http://<host>:5560/dsar/default` | Public DSAR form |

Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. If `ADMIN_PASSWORD` was empty, a random password is printed **once** in the API log and must be changed at first sign-in:

```bash
docker compose logs api | grep "Bootstrap admin"
```

The admin account is created only when the database is empty; changing `ADMIN_*` later has no effect (use `reset-password`, below).

## Production checklist

1. **TLS in front of the portal.** Bind the portal to localhost and let a reverse proxy terminate HTTPS:

   ```dotenv
   WEB_BIND=127.0.0.1
   PUBLIC_BASE_URL=https://privacy.example.com
   BACKEND_CORS_ORIGINS=https://privacy.example.com
   ```

   Caddy (automatic certificates):

   ```caddyfile
   privacy.example.com {
       reverse_proxy 127.0.0.1:5560
   }
   ```

   nginx:

   ```nginx
   server {
       listen 443 ssl http2;
       server_name privacy.example.com;
       ssl_certificate     /etc/letsencrypt/live/privacy.example.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/privacy.example.com/privkey.pem;
       client_max_body_size 5m;
       location / {
           proxy_pass http://127.0.0.1:5560;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

2. Keep `APP_ENV=production` (the API refuses to start with a weak `SECRET_KEY`) and `API_BIND=127.0.0.1`.
3. Pin image tags (`api-1.0.0`, not `latest`) and schedule database backups.
4. To expose the portal only on a private network (VPN such as WireGuard/NetBird), set `WEB_BIND` to that interface's IP.
5. `chmod 600 .env` — it holds the database password and signing key.

## Operations

```bash
docker compose logs -f api web                                          # logs
docker compose exec db pg_dump -U privaguard privaguard > backup.sql    # backup
docker compose exec -T db psql -U privaguard privaguard < backup.sql    # restore (into an empty DB)
docker compose exec api python -m app.cli reset-password <email>        # issue a temporary password
docker compose down                                                     # stop (data kept in volume pgdata)
docker compose down -v                                                  # stop and DELETE all data
```

**Upgrade:** back up first, change `API_IMAGE` / `WEB_IMAGE` to the new tags (or `git pull` for Option B), then:

```bash
docker compose pull && docker compose up -d          # Option A
git pull && docker compose up -d --build             # Option B
```

Tables are created automatically on start-up.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `set SECRET_KEY in .env` / `set POSTGRES_PASSWORD in .env` | The value is empty in `.env`. |
| API restarts with `SECRET_KEY is missing or weak` | Use at least 32 random characters (`openssl rand -hex 32`). |
| `port is already allocated` | Change `WEB_PORT` / `API_PORT`. |
| Portal loads but sign-in fails with a network/CORS error | The browser URL is not listed in `BACKEND_CORS_ORIGINS`. |
| Embed snippets point to `localhost` | Set `PUBLIC_BASE_URL` to the address visitors use. |
| Changed `POSTGRES_PASSWORD` and the API cannot connect | The password is fixed when the volume is created. Restore the old value, or change it inside PostgreSQL (`ALTER USER`). |
| Lost the admin password | `docker compose exec api python -m app.cli reset-password <email>` |
| Locked out after failed sign-ins | Wait 15 minutes (`LOGIN_LOCKOUT_MINUTES`) or reset the password. |
