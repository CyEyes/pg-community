# Development and testing

**English** · [Tiếng Việt](development.vi.md) · [← README](../README.md)

## Repository layout

| Path | Contents |
|---|---|
| `backend/` | FastAPI + SQLAlchemy 2. Endpoints in `app/api/endpoints/` (`auth`, `users`, `api_keys`, `consents`, `integration`, `dsar`, `dsar_public`, `cookies_admin`, `cookies_public`, `system`); embeddable SDKs in `app/static/sdk/`; messages in `app/core/i18n.py` |
| `frontend/dpo-portal/` | DPO Portal — React 18, TypeScript, Tailwind, CRA/craco. Translations in `src/i18n/{vi,en,ko,zh}.json`, in-app guide in `src/data/helpContent.ts` |
| `docker-compose.yml` | `db`, `api`, `web` |
| `.github/workflows/ci.yml` | Backend + frontend tests and Docker build on every push / pull request |

## Backend

```bash
cd backend
python3.12 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
pytest                                       # 90 tests, ~99 % coverage, in-memory SQLite
uvicorn app.main:app --reload --port 8000    # http://localhost:8000/docs
```

Without `DATABASE_URL` the API uses a local SQLite file, and in `development` mode a temporary `SECRET_KEY`.

## Frontend

```bash
cd frontend/dpo-portal
npm ci --legacy-peer-deps
npm run i18n:check                 # the 4 language files must have the same keys
npm run typecheck
CI=true npm test -- --watchAll=false   # 31 tests (Jest + Testing Library)
REACT_APP_API_URL=http://localhost:8000 npm start
```

## Test coverage

Backend tests cover: sign-in, lockout, refresh tokens, admin/dpo/viewer permissions; purpose and consent CRUD, history, withdraw/re-grant, expiry, CSV export; Integration API and key scopes; DSAR form design, public submission, origin checks, ticket status flow, SLA/overdue, tracking; cookies (domains, categories, banners, public SDK, GPC, origins, records, statistics, export); i18n, CORS, security headers, OpenAPI, CLI.

Frontend tests cover translation completeness, the API client, shared components and the main pages.

## Adding a language string

1. Add the key to all four files in `src/i18n/` (prefix `pgc.`).
2. Run `npm run i18n:check`.
3. Backend messages live in `MESSAGES` in `backend/app/core/i18n.py`; raise them with `AppError(status, "<code>", **params)`.

## Contributing

Pull requests are welcome. Contributions are accepted under the project license ([PolyForm Noncommercial 1.0.0](../LICENSE)). Report security issues privately to **xinchao@cyeyes.io**.
