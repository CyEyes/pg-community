<p align="center">
  <img src="docs/assets/privaguard-logo.png" alt="PrivaGuard" height="90">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/cyeyes-logo.png" alt="CyEyes" height="80">
</p>

<h1 align="center">PrivaGuard Community</h1>

<p align="center">
  <b>Consent, Data Subject Request (DSAR) &amp; Cookie Consent management</b> — by <a href="https://cyeyes.io">CyEyes</a><br>
  <i>Quản lý đồng thuận, yêu cầu của chủ thể dữ liệu (DSAR) và cookie consent</i><br>
  Decree 13/2023/NĐ-CP · Decree 356/2025/NĐ-CP · GDPR
</p>

<p align="center">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-orange"></a>
  <img alt="Python" src="https://img.shields.io/badge/python-3.12-informational">
  <img alt="React" src="https://img.shields.io/badge/react-18-informational">
  <a href="https://hub.docker.com/r/anhnlqce/pg-community"><img alt="Docker Hub" src="https://img.shields.io/badge/docker-anhnlqce%2Fpg--community-2496ED?logo=docker&logoColor=white"></a>
  <img alt="i18n" src="https://img.shields.io/badge/i18n-vi%20%7C%20en%20%7C%20ko%20%7C%20zh-success">
</p>

<p align="center">
  <b>Language / Ngôn ngữ:</b> <a href="#english">English</a> · <a href="#tiếng-việt">Tiếng Việt</a>
</p>

> [!IMPORTANT]
> **Noncommercial use only / Chỉ dùng cho mục đích phi thương mại.**
> The source code is public under the [PolyForm Noncommercial License 1.0.0](LICENSE). You may use, study, modify and
> share it for noncommercial purposes. Any commercial use requires a commercial license from CyEyes — **xinchao@cyeyes.io**.
>
> Mã nguồn được công khai theo [PolyForm Noncommercial License 1.0.0](LICENSE). Bạn được sử dụng, nghiên cứu, chỉnh sửa và
> chia sẻ cho mục đích phi thương mại. Mọi hình thức kinh doanh đều cần giấy phép thương mại từ CyEyes — **xinchao@cyeyes.io**.
> Xem chi tiết tại [License / Giấy phép](#license--giấy-phép).

<p align="center">
  <img src="docs/assets/screenshot-dashboard.png" alt="PrivaGuard Community — DPO Portal dashboard / Bảng điều khiển DPO Portal" width="900">
  <br><sub>DPO Portal — dashboard (Tiếng Việt). Enterprise modules are shown locked 🔒 / Các phân hệ Enterprise hiển thị dạng khoá 🔒</sub>
</p>

---

<a id="english"></a>

# English

## Contents

- [Features](#features)
- [Community vs Enterprise](#community-vs-enterprise)
- [Architecture](#architecture)
- [Quick start with Docker](#quick-start-with-docker)
- [Configuration](#configuration)
- [Getting started](#getting-started)
- [Multi-channel integration via OpenAPI](#multi-channel-integration-via-openapi)
- [Embedding the DSAR form and cookie banner](#embedding-the-dsar-form-and-cookie-banner)
- [Operations](#operations)
- [Development and testing](#development-and-testing)
- [Security](#security)
- [License / Giấy phép](#license--giấy-phép)

## Features

### 1. Consent management
- CRUD for **processing purposes**: code, name/description in 4 languages, legal basis, data categories, retention period, sensitive-data flag. Editing content bumps the purpose **version**.
- CRUD for **consent records**: granted / denied / withdrawn / expired. One current record per *(subject, purpose)* pair, with full **change history** and a SHA-256 `proof_hash`.
- **Integration API** (`X-API-Key`) for websites, mobile apps, call centers, branch counters and CRMs. One key per channel, scoped with `consent:read`, `consent:write`, `dsar:submit`, `dsar:read`.
- Filtering, search, statistics and CSV export (protected against spreadsheet formula injection).

### 2. DSAR management
- **Form designer**: choose request types, add custom fields (text, email, select, date…), labels in 4 languages, SLA (hours), brand colour, allowed embedding origins.
- Publish as a **hosted page** `/dsar/<slug>`, an **embeddable widget** `privaguard-dsar.js`, or submit through the **API**.
- **Ticket management**: IDs `DSAR-YYYYMMDD-XXXXXX`, SLA-based due dates, priority, assignee, manual identity verification, status flow *Pending → In progress ⇄ Awaiting info → Completed / Rejected / Cancelled*.
- Internal notes and **replies to the data subject**. Subjects track progress with their request ID + tracking code.

### 3. Cookie consent
- Domains, cookie categories (Necessary / Functional / Analytics / Marketing), cookie definitions, Google Consent Mode v2 signals.
- **Banner designer**: bar / modal / popup / sidebar layouts, position, theme, colours, texts in 4 languages, versioned.
- **Embed script** `privaguard-cookie.js` (blocks scripts until consent is given), REST endpoints for iOS / Android / React Native / Flutter, AMP.
- Consent records store a truncated IP, `proof_hash` and expiry; honours GPC. Statistics and CSV/NDJSON export.

### 4. Multi-language
- DPO Portal, DSAR forms, cookie banner and API error messages in **Tiếng Việt, English, 한국어, 中文**.
- The API selects the language from `Accept-Language` or `?lang=`.

### 5. DPO Portal
- Based on the PrivaGuard DPO Portal UI (Tailwind, light/dark mode).
- Enterprise modules remain visible in the menu but are **locked (PRO)** and lead to an upgrade page with a **CyEyes contact banner — xinchao@cyeyes.io**.
- Built-in, searchable **User guide & Knowledge Base** in 4 languages.
- Roles: Admin, DPO, Viewer. Account lockout after 5 failed logins. Temporary passwords must be changed on first login.

## Community vs Enterprise

| Module | Community | Enterprise |
|---|:---:|:---:|
| Consent management + multi-channel Integration API | ✅ | ✅ |
| DSAR: form designer, ticket management | ✅ | ✅ |
| Cookie consent: banner, embed script, records | ✅ | ✅ |
| Languages vi / en / ko / zh | ✅ | ✅ |
| Commercial use (resale, SaaS, paid services) | — | ✅ |
| DSAR identity verification (OTP, eKYC), assignment rules, SLA reminders | — | ✅ |
| Cookie scanner, A/B banners, per-country rules, webhooks | — | ✅ |
| RoPA, data mapping, DPIA (Decree 356), compliance assessments | — | ✅ |
| Approval flows, workflow builder, incident response, vendor management | — | ✅ |
| AI Assistant, consent-form OCR, Privacy Intelligence | — | ✅ |
| SSO/MFA, audit reporting, SLA-backed support | — | ✅ |

**Upgrade:** contact CyEyes at **[xinchao@cyeyes.io](mailto:xinchao@cyeyes.io)**.

## Architecture

```
          DPO browser / Website / Mobile app / Call center
                               │
                     ┌─────────▼─────────┐
   :5560 (WEB_PORT)  │  web  (nginx)     │  DPO Portal (React SPA)
                     │  /api /sdk /dsar  │──┐ reverse proxy
                     │  /docs            │  │
                     └───────────────────┘  │
                     ┌───────────────────┐  │
   127.0.0.1:5561    │  api  (FastAPI)   │◄─┘  auth · consent · integration
   (API_PORT)        │                   │     dsar · cookie · i18n · OpenAPI
                     └─────────┬─────────┘
                     ┌─────────▼─────────┐
                     │  db (PostgreSQL)  │  internal Docker network only
                     └───────────────────┘
```

| Path | Contents |
|---|---|
| `backend/` | FastAPI + SQLAlchemy 2. Modules `auth`, `consents`, `integration`, `dsar`, `dsar_public`, `cookies_admin`, `cookies_public`. SDKs live in `app/static/sdk/` |
| `frontend/dpo-portal/` | DPO Portal (React 18, TypeScript, Tailwind, CRA/craco); translations in `src/i18n/{vi,en,ko,zh}.json` |
| `docker-compose.yml` | 3 services: `db`, `api`, `web` |

## Quick start with Docker

Requirements: Docker 24+ and Docker Compose v2.

```bash
git clone https://github.com/CyEyes/pg-community.git && cd pg-community

# 1. Create .env with a random SECRET_KEY and POSTGRES_PASSWORD
make env                  # or: cp .env.example .env and fill it in

# 2. (Optional) set the admin account and public address
#    ADMIN_EMAIL=dpo@yourcompany.com
#    ADMIN_PASSWORD=...           (empty: a random one is generated and printed to the log)
#    PUBLIC_BASE_URL=https://privacy.yourcompany.com

# 3. Run with the prebuilt images from Docker Hub
docker compose pull && docker compose up -d
#    …or build from source instead:  docker compose up -d --build
docker compose ps         # wait until api and web are healthy
```

| URL | Description |
|---|---|
| `http://<host>:5560` | DPO Portal |
| `http://<host>:5560/docs` | Interactive API docs (Swagger UI), also `/redoc`, `/openapi.json` |
| `http://<host>:5560/dsar/default` | Public DSAR submission page (default form) |
| `http://127.0.0.1:5561` | Direct API access (from the host only) |

**First login:** use `ADMIN_EMAIL` / `ADMIN_PASSWORD`. If the password was left empty, find the generated one with:

```bash
docker compose logs api | grep "Bootstrap admin"
```

Then change it under *Settings → Security*.

> **Production:** put the portal behind a TLS reverse proxy (Nginx, Traefik, Caddy…), set `PUBLIC_BASE_URL` and `BACKEND_CORS_ORIGINS` to your HTTPS domain, and keep `API_BIND=127.0.0.1`. To expose the portal on a single interface only (e.g. a VPN such as NetBird/WireGuard), set `WEB_BIND` to that interface's IP.

## Configuration

All settings live in `.env` (template: [`.env.example`](.env.example)).

| Variable | Default | Meaning |
|---|---|---|
| `SECRET_KEY` | — **required** | JWT signing key, ≥ 32 characters. With `APP_ENV=production` a weak key stops the API from starting |
| `POSTGRES_PASSWORD` | — **required** | PostgreSQL password |
| `POSTGRES_DB` / `POSTGRES_USER` | `privaguard` | Database name / user |
| `ADMIN_EMAIL` | `admin@example.com` | Bootstrap administrator (created only when the database is empty) |
| `ADMIN_PASSWORD` | empty | Empty: generated, printed to the log, must be changed at first login |
| `ADMIN_FULL_NAME` | `PrivaGuard Administrator` | Display name |
| `WEB_PORT` / `WEB_BIND` | `5560` / `0.0.0.0` | DPO Portal port and bind address |
| `API_PORT` / `API_BIND` | `5561` / `127.0.0.1` | Direct API port and bind address |
| `PUBLIC_BASE_URL` | `http://localhost:5560` | Public address used in DSAR/cookie embed snippets |
| `BACKEND_CORS_ORIGINS` | `http://localhost:5560` | DPO Portal origins, comma-separated |
| `APP_ENV` | `production` | `production` \| `development` |
| `DEFAULT_LOCALE` | `vi` | `vi` \| `en` \| `ko` \| `zh` |
| `DSAR_DEFAULT_SLA_HOURS` | `72` | SLA for requests not attached to a form |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Access token lifetime (refresh token: 7 days) |
| `LOG_LEVEL` | `INFO` | Log level |
| `API_IMAGE` / `WEB_IMAGE` | `anhnlqce/pg-community:api-1.0.0` / `…:web-1.0.0` | Docker images to run ([Docker Hub](https://hub.docker.com/r/anhnlqce/pg-community)) |

Public endpoints (`/api/v1/cookies/public/*`, `/api/v1/dsar/public/*`, `/sdk/*`) accept any origin; restrictions are enforced per domain / per form through `allowed_origins`.

## Getting started

1. **Purposes** — *Consent management → Purposes*: review the 3 sample purposes and create your own.
2. **API keys** — *Settings → API keys*: create one key per channel. The key is shown only once.
3. **DSAR forms** — *DSAR forms*: edit the `default` form or create a new one, then open the *Publish & embed* tab.
4. **Cookies** — *Cookie Consent*: add a domain, design the banner, copy the embed snippet.
5. **Users** — *Settings → Users*: create DPO or Viewer accounts.

A detailed guide and Knowledge Base are built into the portal: menu **Guide & KB**.

## Multi-channel integration via OpenAPI

The full specification is at `/openapi.json`; generate a client for any language with [OpenAPI Generator](https://openapi-generator.tech).

```bash
API=http://localhost:5560/api/v1
KEY=pgc_xxxxxxxxxxxxxxxx      # created in Settings → API keys

# Localised purposes to show the data subject
curl "$API/integration/purposes?lang=en" -H "X-API-Key: $KEY"

# Record the subject's choices (channel defaults to the key's channel)
curl -X POST "$API/integration/consents" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"subject_ref":"CUS-001","subject_email":"a@example.com",
       "choices":{"marketing":true,"analytics":false},"policy_version":"2026.1"}'

# Current state per purpose code
curl "$API/integration/consents/CUS-001" -H "X-API-Key: $KEY"

# Withdraw consent (omit purpose_codes to withdraw everything)
curl -X POST "$API/integration/consents/withdraw" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"subject_ref":"CUS-001","purpose_codes":["marketing"],"reason":"App settings"}'

# Open a DSAR ticket from a call center / counter / app
curl -X POST "$API/integration/dsar/requests" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"request_type":"DELETE_DATA","subject_name":"Jane Doe","subject_phone":"0900000000","intake_channel":"call_center"}'
```

| API group | Authentication | Prefix |
|---|---|---|
| DPO Portal | `Authorization: Bearer <JWT>` from `POST /api/v1/auth/login` | `/api/v1/{auth,users,api-keys,consents,dsar,cookies,dashboard}` |
| Channel integration | `X-API-Key: pgc_…` | `/api/v1/integration/*` |
| Public | none | `/api/v1/dsar/public/*`, `/api/v1/cookies/public/*`, `/api/v1/edition` |

Errors look like `{"detail": "<localised message>", "code": "<code>"}`, e.g. `apikey.missing_scope` or `dsar.invalid_transition`.

## Embedding the DSAR form and cookie banner

**DSAR form** (snippet from *DSAR forms → Publish & embed*):

```html
<div id="pg-dsar"></div>
<script async src="https://privacy.example.com/sdk/privaguard-dsar.js"
        data-pg-form-key="<form-key>" data-pg-target="#pg-dsar"
        data-pg-api="https://privacy.example.com" data-pg-lang="en" data-pg-track="1"></script>
```

**Cookie banner** (snippet from *Cookie Consent → Embed*), placed in `<head>`:

```html
<script async src="https://privacy.example.com/sdk/privaguard-cookie.js"
        data-pg-domain-key="<domain-key>" data-pg-api="https://privacy.example.com"></script>

<!-- Runs only after the user accepts the "analytics" category -->
<script type="text/plain" data-pg-category="analytics" src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
```

## Operations

```bash
docker compose logs -f api web                                         # logs
docker compose exec db pg_dump -U privaguard privaguard > backup.sql   # backup
docker compose exec -T db psql -U privaguard privaguard < backup.sql   # restore
docker compose exec api python -m app.cli reset-password admin@example.com  # issue a temporary password
git pull && docker compose up -d --build                               # upgrade
```

Database tables are created automatically when the API starts.

## Development and testing

```bash
# Backend — 90 tests (pytest), ~99% coverage
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
pytest                       # in-memory SQLite, no PostgreSQL needed
uvicorn app.main:app --reload --port 8000

# Frontend — 31 tests (Jest + Testing Library)
cd frontend/dpo-portal
npm ci --legacy-peer-deps
npm run i18n:check           # all 4 language files must have the same keys
npm run typecheck
CI=true npm test -- --watchAll=false
REACT_APP_API_URL=http://localhost:8000 npm start
```

Backend tests cover: login, lockout, refresh tokens, admin/dpo/viewer permissions; purpose and consent CRUD, history, withdraw/re-grant, expiry, CSV export; Integration API and key scopes; DSAR form design, public submission, origin checks, ticket status flow, SLA/overdue, tracking; cookies (domains, categories, banners, public SDK, GPC, origins, records, stats, export); i18n, CORS, security headers, OpenAPI, CLI.

CI (GitHub Actions, `.github/workflows/ci.yml`) runs all backend/frontend tests and the Docker build on every push and pull request.

## Security

- bcrypt password hashing; JWT HS256 with the algorithm pinned in code. Lockout after 5 failed logins. No default accounts or passwords.
- API keys stored only as SHA-256 hashes, scoped and revocable.
- Audit log for write operations. DSAR tracking codes are hashed. Cookie-record IPs are truncated.
- Never commit `.env`. Use a strong `SECRET_KEY` and serve over HTTPS.

Report security issues privately to **xinchao@cyeyes.io** — please do not open a public issue.

---

<a id="tiếng-việt"></a>

# Tiếng Việt

## Mục lục

- [Tính năng](#tính-năng)
- [Community và Enterprise](#community-và-enterprise)
- [Kiến trúc](#kiến-trúc)
- [Triển khai nhanh bằng Docker](#triển-khai-nhanh-bằng-docker)
- [Cấu hình](#cấu-hình)
- [Bắt đầu sử dụng](#bắt-đầu-sử-dụng)
- [Tích hợp đa kênh qua OpenAPI](#tích-hợp-đa-kênh-qua-openapi)
- [Nhúng biểu mẫu DSAR và banner cookie](#nhúng-biểu-mẫu-dsar-và-banner-cookie)
- [Vận hành](#vận-hành)
- [Phát triển và kiểm thử](#phát-triển-và-kiểm-thử)
- [Bảo mật](#bảo-mật)
- [License / Giấy phép](#license--giấy-phép)

## Tính năng

### 1. Quản lý đồng thuận
- CRUD **mục đích xử lý**: mã, tên/mô tả 4 ngôn ngữ, cơ sở pháp lý, nhóm dữ liệu, thời hạn lưu trữ, dữ liệu nhạy cảm. Sửa nội dung sẽ tăng **phiên bản** của mục đích.
- CRUD **bản ghi đồng thuận**: đồng ý / từ chối / rút / hết hạn. Mỗi cặp *(chủ thể, mục đích)* có một bản ghi hiện hành, kèm **lịch sử thay đổi** và `proof_hash` SHA-256.
- **Integration API** (`X-API-Key`) cho website, ứng dụng di động, tổng đài, quầy giao dịch, CRM. Mỗi kênh dùng một key riêng với các scope `consent:read`, `consent:write`, `dsar:submit`, `dsar:read`.
- Lọc, tìm kiếm, thống kê, xuất CSV (chống chèn công thức Excel).

### 2. Quản lý DSAR
- **Thiết kế biểu mẫu**: chọn loại yêu cầu, thêm trường tuỳ chỉnh (văn bản, email, danh sách chọn, ngày…), nhãn 4 ngôn ngữ, SLA (giờ), màu thương hiệu, các origin được phép nhúng.
- Xuất bản thành **trang công khai** `/dsar/<slug>`, **widget nhúng** `privaguard-dsar.js`, hoặc gửi yêu cầu qua **API**.
- **Quản lý ticket**: mã `DSAR-YYYYMMDD-XXXXXX`, hạn xử lý theo SLA, mức ưu tiên, người phụ trách, xác minh danh tính thủ công, luồng trạng thái *Chờ xử lý → Đang xử lý ⇄ Cần bổ sung → Hoàn thành / Từ chối / Huỷ*.
- Ghi chú nội bộ và **phản hồi cho chủ thể**. Chủ thể tự tra cứu tiến độ bằng mã yêu cầu và mã tra cứu.

### 3. Cookie Consent
- Quản lý tên miền, nhóm cookie (Bắt buộc / Chức năng / Phân tích / Quảng cáo), định nghĩa cookie, tín hiệu Google Consent Mode v2.
- **Thiết kế banner**: bố cục bar / modal / popup / sidebar, vị trí, giao diện, màu, nội dung 4 ngôn ngữ, có phiên bản.
- **Script nhúng** `privaguard-cookie.js` (chặn script cho đến khi có đồng ý), REST cho iOS / Android / React Native / Flutter, AMP.
- Bản ghi đồng ý lưu IP đã cắt ngắn, `proof_hash` và hạn hiệu lực; tôn trọng tín hiệu GPC. Có thống kê và xuất CSV/NDJSON.

### 4. Đa ngôn ngữ
- DPO Portal, biểu mẫu DSAR, banner cookie và thông báo lỗi API đều có **Tiếng Việt, English, 한국어, 中文**.
- API chọn ngôn ngữ theo `Accept-Language` hoặc `?lang=`.

### 5. DPO Portal
- Dựa trên giao diện DPO Portal của PrivaGuard (Tailwind, chế độ sáng/tối).
- Các phân hệ Enterprise vẫn hiển thị trên menu nhưng **bị khoá (PRO)** và dẫn tới trang nâng cấp, kèm **banner liên hệ CyEyes — xinchao@cyeyes.io**.
- Có sẵn trang **Hướng dẫn sử dụng & Knowledge Base**, tìm kiếm được, 4 ngôn ngữ.
- Vai trò: Quản trị, DPO, Chỉ xem. Khoá tài khoản sau 5 lần đăng nhập sai. Bắt buộc đổi mật khẩu tạm ở lần đăng nhập đầu.

## Community và Enterprise

| Phân hệ | Community | Enterprise |
|---|:---:|:---:|
| Quản lý đồng thuận + Integration API đa kênh | ✅ | ✅ |
| DSAR: thiết kế biểu mẫu, quản lý ticket | ✅ | ✅ |
| Cookie consent: banner, script nhúng, bản ghi | ✅ | ✅ |
| Ngôn ngữ vi / en / ko / zh | ✅ | ✅ |
| Sử dụng thương mại (bán lại, SaaS, dịch vụ có thu phí) | — | ✅ |
| Xác minh danh tính DSAR (OTP, eKYC), quy tắc phân công, nhắc hạn SLA | — | ✅ |
| Cookie scanner, A/B banner, luật theo quốc gia, webhooks | — | ✅ |
| RoPA, Data mapping, DPIA (NĐ 356), đánh giá tuân thủ | — | ✅ |
| Luồng phê duyệt, Workflow builder, ứng phó sự cố, quản lý nhà cung cấp | — | ✅ |
| AI Assistant, OCR phiếu đồng thuận, Privacy Intelligence | — | ✅ |
| SSO/MFA, báo cáo kiểm toán, hỗ trợ có SLA | — | ✅ |

**Nâng cấp:** liên hệ CyEyes qua **[xinchao@cyeyes.io](mailto:xinchao@cyeyes.io)**.

## Kiến trúc

```
            Trình duyệt DPO / Website / App / Tổng đài
                               │
                     ┌─────────▼─────────┐
   :5560 (WEB_PORT)  │  web  (nginx)     │  DPO Portal (React SPA)
                     │  /api /sdk /dsar  │──┐ reverse proxy
                     │  /docs            │  │
                     └───────────────────┘  │
                     ┌───────────────────┐  │
   127.0.0.1:5561    │  api  (FastAPI)   │◄─┘  auth · consent · integration
   (API_PORT)        │                   │     dsar · cookie · i18n · OpenAPI
                     └─────────┬─────────┘
                     ┌─────────▼─────────┐
                     │  db (PostgreSQL)  │  chỉ trong mạng nội bộ Docker
                     └───────────────────┘
```

| Thư mục | Nội dung |
|---|---|
| `backend/` | FastAPI + SQLAlchemy 2. Các module `auth`, `consents`, `integration`, `dsar`, `dsar_public`, `cookies_admin`, `cookies_public`. SDK nằm ở `app/static/sdk/` |
| `frontend/dpo-portal/` | DPO Portal (React 18, TypeScript, Tailwind, CRA/craco); bản dịch tại `src/i18n/{vi,en,ko,zh}.json` |
| `docker-compose.yml` | 3 dịch vụ: `db`, `api`, `web` |

## Triển khai nhanh bằng Docker

Yêu cầu: Docker 24+ và Docker Compose v2.

```bash
git clone https://github.com/CyEyes/pg-community.git && cd pg-community

# 1. Tạo .env với SECRET_KEY và POSTGRES_PASSWORD ngẫu nhiên
make env                  # hoặc: cp .env.example .env rồi tự điền

# 2. (Tuỳ chọn) đặt tài khoản quản trị và địa chỉ công khai
#    ADMIN_EMAIL=dpo@congty.vn
#    ADMIN_PASSWORD=...           (để trống: hệ thống sinh ngẫu nhiên và in ra log)
#    PUBLIC_BASE_URL=https://privacy.congty.vn

# 3. Chạy bằng image dựng sẵn trên Docker Hub
docker compose pull && docker compose up -d
#    …hoặc tự build từ mã nguồn:  docker compose up -d --build
docker compose ps         # chờ api và web ở trạng thái healthy
```

| Địa chỉ | Mô tả |
|---|---|
| `http://<host>:5560` | DPO Portal |
| `http://<host>:5560/docs` | Tài liệu API tương tác (Swagger UI), kèm `/redoc`, `/openapi.json` |
| `http://<host>:5560/dsar/default` | Trang gửi yêu cầu DSAR công khai (biểu mẫu mặc định) |
| `http://127.0.0.1:5561` | Truy cập API trực tiếp (chỉ từ máy chủ) |

**Đăng nhập lần đầu:** dùng `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Nếu để trống mật khẩu, xem mật khẩu được sinh bằng:

```bash
docker compose logs api | grep "Bootstrap admin"
```

Sau đó đổi mật khẩu tại *Cài đặt → Bảo mật*.

> **Production:** đặt portal sau reverse proxy có TLS (Nginx, Traefik, Caddy…), đặt `PUBLIC_BASE_URL` và `BACKEND_CORS_ORIGINS` theo domain HTTPS, và giữ `API_BIND=127.0.0.1`. Muốn portal chỉ lắng nghe trên một interface (ví dụ VPN NetBird/WireGuard), đặt `WEB_BIND` bằng IP của interface đó.

## Cấu hình

Mọi cấu hình nằm trong `.env` (mẫu: [`.env.example`](.env.example)).

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `SECRET_KEY` | — **bắt buộc** | Khoá ký JWT, ≥ 32 ký tự. Khi `APP_ENV=production`, khoá yếu khiến API không khởi động |
| `POSTGRES_PASSWORD` | — **bắt buộc** | Mật khẩu PostgreSQL |
| `POSTGRES_DB` / `POSTGRES_USER` | `privaguard` | Tên CSDL / người dùng |
| `ADMIN_EMAIL` | `admin@example.com` | Quản trị viên khởi tạo (chỉ tạo khi CSDL trống) |
| `ADMIN_PASSWORD` | trống | Trống: sinh ngẫu nhiên, in ra log, bắt buộc đổi ở lần đăng nhập đầu |
| `ADMIN_FULL_NAME` | `PrivaGuard Administrator` | Tên hiển thị |
| `WEB_PORT` / `WEB_BIND` | `5560` / `0.0.0.0` | Cổng và địa chỉ lắng nghe của DPO Portal |
| `API_PORT` / `API_BIND` | `5561` / `127.0.0.1` | Cổng và địa chỉ truy cập API trực tiếp |
| `PUBLIC_BASE_URL` | `http://localhost:5560` | Địa chỉ công khai, dùng trong đoạn nhúng DSAR/cookie |
| `BACKEND_CORS_ORIGINS` | `http://localhost:5560` | Các origin của DPO Portal, phân tách bằng dấu phẩy |
| `APP_ENV` | `production` | `production` \| `development` |
| `DEFAULT_LOCALE` | `vi` | `vi` \| `en` \| `ko` \| `zh` |
| `DSAR_DEFAULT_SLA_HOURS` | `72` | SLA cho yêu cầu không gắn biểu mẫu |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Thời hạn access token (refresh token: 7 ngày) |
| `LOG_LEVEL` | `INFO` | Mức log |
| `API_IMAGE` / `WEB_IMAGE` | `anhnlqce/pg-community:api-1.0.0` / `…:web-1.0.0` | Image Docker được dùng ([Docker Hub](https://hub.docker.com/r/anhnlqce/pg-community)) |

Các endpoint công khai (`/api/v1/cookies/public/*`, `/api/v1/dsar/public/*`, `/sdk/*`) chấp nhận mọi origin; việc giới hạn được thực hiện theo từng tên miền / biểu mẫu qua `allowed_origins`.

## Bắt đầu sử dụng

1. **Mục đích xử lý** — *Quản lý đồng thuận → Mục đích xử lý*: rà soát 3 mục đích mẫu và tạo mục đích của tổ chức.
2. **API key** — *Cài đặt → API keys*: tạo một key cho mỗi kênh. Key chỉ hiển thị một lần.
3. **Biểu mẫu DSAR** — *Biểu mẫu DSAR*: chỉnh biểu mẫu `default` hoặc tạo mới, sau đó mở tab *Xuất bản & nhúng*.
4. **Cookie** — *Cookie Consent*: thêm tên miền, thiết kế banner, lấy đoạn nhúng.
5. **Người dùng** — *Cài đặt → Người dùng*: tạo tài khoản DPO hoặc Chỉ xem.

Hướng dẫn chi tiết và Knowledge Base có sẵn trong portal: menu **Hướng dẫn & KB**.

## Tích hợp đa kênh qua OpenAPI

Đặc tả đầy đủ ở `/openapi.json`; có thể sinh client cho mọi ngôn ngữ bằng [OpenAPI Generator](https://openapi-generator.tech).

```bash
API=http://localhost:5560/api/v1
KEY=pgc_xxxxxxxxxxxxxxxx      # tạo tại Cài đặt → API keys

# Danh sách mục đích đã bản địa hoá để hiển thị cho chủ thể
curl "$API/integration/purposes?lang=vi" -H "X-API-Key: $KEY"

# Ghi nhận lựa chọn của chủ thể (kênh mặc định = kênh của key)
curl -X POST "$API/integration/consents" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"subject_ref":"CUS-001","subject_email":"a@example.com",
       "choices":{"marketing":true,"analytics":false},"policy_version":"2026.1"}'

# Trạng thái hiện tại theo từng mã mục đích
curl "$API/integration/consents/CUS-001" -H "X-API-Key: $KEY"

# Rút đồng thuận (bỏ purpose_codes để rút tất cả)
curl -X POST "$API/integration/consents/withdraw" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"subject_ref":"CUS-001","purpose_codes":["marketing"],"reason":"App settings"}'

# Mở ticket DSAR từ tổng đài / quầy / app
curl -X POST "$API/integration/dsar/requests" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"request_type":"DELETE_DATA","subject_name":"Nguyễn Văn A","subject_phone":"0900000000","intake_channel":"call_center"}'
```

| Nhóm API | Xác thực | Tiền tố |
|---|---|---|
| DPO Portal | `Authorization: Bearer <JWT>` từ `POST /api/v1/auth/login` | `/api/v1/{auth,users,api-keys,consents,dsar,cookies,dashboard}` |
| Tích hợp kênh | `X-API-Key: pgc_…` | `/api/v1/integration/*` |
| Công khai | không | `/api/v1/dsar/public/*`, `/api/v1/cookies/public/*`, `/api/v1/edition` |

Lỗi trả về dạng `{"detail": "<thông báo đã bản địa hoá>", "code": "<mã>"}`, ví dụ `apikey.missing_scope` hoặc `dsar.invalid_transition`.

## Nhúng biểu mẫu DSAR và banner cookie

**Biểu mẫu DSAR** (lấy đoạn mã tại *Biểu mẫu DSAR → Xuất bản & nhúng*):

```html
<div id="pg-dsar"></div>
<script async src="https://privacy.example.com/sdk/privaguard-dsar.js"
        data-pg-form-key="<form-key>" data-pg-target="#pg-dsar"
        data-pg-api="https://privacy.example.com" data-pg-lang="vi" data-pg-track="1"></script>
```

**Banner cookie** (lấy tại *Cookie Consent → Nhúng*), đặt trong `<head>`:

```html
<script async src="https://privacy.example.com/sdk/privaguard-cookie.js"
        data-pg-domain-key="<domain-key>" data-pg-api="https://privacy.example.com"></script>

<!-- Chỉ chạy khi người dùng đồng ý nhóm "analytics" -->
<script type="text/plain" data-pg-category="analytics" src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
```

## Vận hành

```bash
docker compose logs -f api web                                         # xem log
docker compose exec db pg_dump -U privaguard privaguard > backup.sql   # sao lưu
docker compose exec -T db psql -U privaguard privaguard < backup.sql   # khôi phục
docker compose exec api python -m app.cli reset-password admin@example.com  # cấp mật khẩu tạm
git pull && docker compose up -d --build                               # nâng cấp
```

Bảng dữ liệu được tạo tự động khi API khởi động.

## Phát triển và kiểm thử

```bash
# Backend — 90 test (pytest), coverage ~99%
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
pytest                       # SQLite in-memory, không cần PostgreSQL
uvicorn app.main:app --reload --port 8000

# Frontend — 31 test (Jest + Testing Library)
cd frontend/dpo-portal
npm ci --legacy-peer-deps
npm run i18n:check           # 4 file ngôn ngữ phải đủ và khớp khoá
npm run typecheck
CI=true npm test -- --watchAll=false
REACT_APP_API_URL=http://localhost:8000 npm start
```

Test backend bao phủ: đăng nhập, khoá tài khoản, refresh token, phân quyền admin/dpo/viewer; CRUD mục đích và đồng thuận, lịch sử, rút/cấp lại, hết hạn, xuất CSV; Integration API và scope của key; thiết kế biểu mẫu DSAR, gửi công khai, kiểm tra origin, luồng trạng thái ticket, SLA/quá hạn, tra cứu; cookie (tên miền, nhóm, banner, SDK công khai, GPC, origin, bản ghi, thống kê, xuất); i18n, CORS, header bảo mật, OpenAPI, CLI.

CI (GitHub Actions, `.github/workflows/ci.yml`) chạy toàn bộ test backend/frontend và build Docker cho mỗi push hoặc pull request.

## Bảo mật

- Mật khẩu băm bcrypt; JWT HS256 với thuật toán cố định trong mã. Khoá tài khoản sau 5 lần sai. Không có tài khoản hay mật khẩu mặc định.
- API key chỉ lưu bản băm SHA-256, phân quyền theo scope, thu hồi được.
- Nhật ký kiểm toán cho các thao tác ghi. Mã tra cứu DSAR được băm. IP trong bản ghi cookie được cắt ngắn.
- Không commit `.env`. Đặt `SECRET_KEY` mạnh và chạy sau HTTPS.

Báo lỗi bảo mật: gửi riêng tới **xinchao@cyeyes.io**, vui lòng không mở issue công khai.

---

## License / Giấy phép

**English.** PrivaGuard Community is **source-available** under the
[PolyForm Noncommercial License 1.0.0](LICENSE) (SPDX: `PolyForm-Noncommercial-1.0.0`). It is free to use, but not for business.

| ✅ Allowed (noncommercial) | ❌ Not allowed without a commercial license |
|---|---|
| Personal use, study, research, testing, hobby projects | Selling or reselling the software or a modified version |
| Use by charities, schools and universities, public research, public health/safety organizations and government bodies | Offering it as a hosted / SaaS service to customers |
| Modifying the code and sharing it for noncommercial purposes, keeping the `LICENSE` and the `Required Notice` line in [NOTICE](NOTICE) | Bundling it into a commercial product, or providing paid deployment, integration or consulting services built on it |
| | Any other use for commercial advantage or monetary compensation |

For commercial use, contact CyEyes at **[xinchao@cyeyes.io](mailto:xinchao@cyeyes.io)**.
The **PrivaGuard** and **CyEyes** names and logos are trademarks of CyEyes and are not licensed (see [NOTICE](NOTICE)).
Third-party dependencies keep their own licenses.

**Tiếng Việt.** PrivaGuard Community **công khai mã nguồn** theo
[PolyForm Noncommercial License 1.0.0](LICENSE) (SPDX: `PolyForm-Noncommercial-1.0.0`). Được dùng miễn phí, nhưng không được kinh doanh.

| ✅ Được phép (phi thương mại) | ❌ Không được phép nếu chưa có giấy phép thương mại |
|---|---|
| Sử dụng cá nhân, học tập, nghiên cứu, thử nghiệm, dự án cá nhân | Bán hoặc bán lại phần mềm hay phiên bản đã chỉnh sửa |
| Tổ chức từ thiện, trường học và đại học, viện nghiên cứu công, tổ chức y tế/an toàn công cộng, cơ quan nhà nước | Cung cấp dưới dạng dịch vụ hosting / SaaS cho khách hàng |
| Chỉnh sửa mã nguồn và chia sẻ cho mục đích phi thương mại, giữ nguyên `LICENSE` và dòng `Required Notice` trong [NOTICE](NOTICE) | Đóng gói vào sản phẩm thương mại, hoặc cung cấp dịch vụ triển khai, tích hợp, tư vấn có thu phí dựa trên phần mềm |
| | Mọi hình thức sử dụng khác nhằm lợi ích thương mại hoặc thu tiền |

Để sử dụng cho mục đích thương mại, liên hệ CyEyes qua **[xinchao@cyeyes.io](mailto:xinchao@cyeyes.io)**.
Tên và logo **PrivaGuard**, **CyEyes** là nhãn hiệu của CyEyes và không thuộc phạm vi cấp phép (xem [NOTICE](NOTICE)).
Các thư viện bên thứ ba giữ nguyên giấy phép riêng của chúng.

---

<p align="center">
  <img src="docs/assets/cyeyes-logo.png" alt="CyEyes" height="40"><br>
  <b>Need RoPA, DPIA, approval workflows, an AI Assistant, commercial licensing or deployment support?</b><br>
  <b>Cần RoPA, DPIA, quy trình phê duyệt, AI Assistant, giấy phép thương mại hay hỗ trợ triển khai?</b><br>
  <a href="mailto:xinchao@cyeyes.io">xinchao@cyeyes.io</a> · <a href="https://cyeyes.io">cyeyes.io</a>
</p>
