<p align="center">
  <img src="docs/assets/privaguard-logo.png" alt="PrivaGuard" height="90">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/cyeyes-logo.png" alt="CyEyes" height="80">
</p>

<h1 align="center">PrivaGuard Community</h1>

<p align="center">
  Nền tảng mã nguồn mở quản lý <b>đồng thuận</b>, <b>yêu cầu của chủ thể dữ liệu (DSAR)</b> và <b>cookie consent</b><br>
  theo Nghị định 13/2023/NĐ-CP, Nghị định 356/2025/NĐ-CP và GDPR — phát triển bởi <a href="https://cyeyes.io">CyEyes</a>.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-Apache--2.0-blue"></a>
  <img alt="Python" src="https://img.shields.io/badge/python-3.12-informational">
  <img alt="React" src="https://img.shields.io/badge/react-18-informational">
  <img alt="i18n" src="https://img.shields.io/badge/i18n-vi%20%7C%20en%20%7C%20ko%20%7C%20zh-success">
</p>

> **English summary** — PrivaGuard Community is the open-source edition of the PrivaGuard privacy platform.
> It ships a DPO Portal and a REST/OpenAPI backend for consent management (multi-channel integration API),
> data subject request handling (form designer + ticketing) and cookie consent (banner designer + embed script),
> in Vietnamese, English, Korean and Chinese. Deploy with `docker compose up -d`. Enterprise modules (RoPA, DPIA,
> workflows, AI assistant, SSO…) are available from CyEyes — contact **xinchao@cyeyes.io**.

---

## Mục lục

- [Tính năng](#tính-năng)
- [Community và Enterprise](#community-và-enterprise)
- [Kiến trúc](#kiến-trúc)
- [Triển khai nhanh bằng Docker](#triển-khai-nhanh-bằng-docker)
- [Cấu hình](#cấu-hình)
- [Sử dụng](#sử-dụng)
- [Tích hợp đa kênh qua OpenAPI](#tích-hợp-đa-kênh-qua-openapi)
- [Nhúng biểu mẫu DSAR và banner cookie](#nhúng-biểu-mẫu-dsar-và-banner-cookie)
- [Vận hành](#vận-hành)
- [Phát triển và kiểm thử](#phát-triển-và-kiểm-thử)
- [Bảo mật](#bảo-mật)
- [Giấy phép](#giấy-phép)

## Tính năng

### 1. Quản lý đồng thuận (Consent Management)
- CRUD **mục đích xử lý**: mã, tên/mô tả 4 ngôn ngữ, cơ sở pháp lý, nhóm dữ liệu, thời hạn lưu trữ, dữ liệu nhạy cảm. Sửa nội dung sẽ tăng **phiên bản** mục đích.
- CRUD **bản ghi đồng thuận**: đồng ý / từ chối / rút / hết hạn. Mỗi cặp *(chủ thể, mục đích)* có một bản ghi hiện hành, kèm **lịch sử thay đổi** và `proof_hash` SHA-256.
- **Integration API** (`X-API-Key`) cho website, ứng dụng di động, tổng đài, quầy giao dịch, CRM. Mỗi kênh dùng một key riêng với các scope `consent:read`, `consent:write`, `dsar:submit`, `dsar:read`.
- Lọc, tìm kiếm, thống kê, xuất CSV (chống chèn công thức Excel).

### 2. Quản lý DSAR
- **Thiết kế biểu mẫu**: chọn loại yêu cầu, thêm trường tuỳ chỉnh (văn bản, email, danh sách chọn, ngày…), nhãn 4 ngôn ngữ, SLA (giờ), màu thương hiệu, origin được phép nhúng.
- Xuất bản thành **trang công khai** `/dsar/<slug>`, **widget nhúng** `privaguard-dsar.js` hoặc **API** gửi yêu cầu.
- **Quản lý ticket**: mã `DSAR-YYYYMMDD-XXXXXX`, hạn xử lý theo SLA, ưu tiên, người phụ trách, xác minh danh tính (thủ công), luồng trạng thái *Chờ xử lý → Đang xử lý ⇄ Cần bổ sung → Hoàn thành / Từ chối / Huỷ*.
- Ghi chú nội bộ và **phản hồi cho chủ thể**. Chủ thể tự tra cứu tiến độ bằng mã yêu cầu + mã tra cứu.

### 3. Cookie Consent
- Quản lý tên miền, nhóm cookie (Bắt buộc / Chức năng / Phân tích / Quảng cáo), định nghĩa cookie, tín hiệu Google Consent Mode v2.
- **Thiết kế banner**: bố cục bar/modal/popup/sidebar, vị trí, giao diện, màu, nội dung 4 ngôn ngữ, có phiên bản.
- **Script nhúng** `privaguard-cookie.js` (tự chặn script trước khi có đồng ý), REST cho iOS/Android/React Native/Flutter, AMP.
- Bản ghi đồng ý lưu IP đã cắt ngắn, `proof_hash` và hạn hiệu lực; tôn trọng tín hiệu GPC. Có thống kê và xuất CSV/NDJSON.

### 4. Đa ngôn ngữ
- Giao diện DPO Portal, biểu mẫu DSAR, banner cookie và thông báo lỗi API đều có **Tiếng Việt, English, 한국어, 中文**.
- API chọn ngôn ngữ theo `Accept-Language` hoặc `?lang=`.

### 5. DPO Portal
- Dựa trên giao diện DPO Portal của PrivaGuard (Tailwind, chế độ sáng/tối).
- Các phân hệ Enterprise vẫn hiển thị trên menu nhưng **bị khoá (PRO)** và dẫn tới trang nâng cấp, kèm **banner liên hệ CyEyes — xinchao@cyeyes.io**.
- Có trang **Hướng dẫn sử dụng & Knowledge Base** tích hợp sẵn, tìm kiếm được, 4 ngôn ngữ.
- Vai trò người dùng: Quản trị, DPO, Chỉ xem. Khoá tài khoản sau 5 lần đăng nhập sai. Bắt buộc đổi mật khẩu tạm.

## Community và Enterprise

| Phân hệ | Community | Enterprise |
|---|:---:|:---:|
| Quản lý đồng thuận + Integration API đa kênh | ✅ | ✅ |
| DSAR: thiết kế biểu mẫu, quản lý ticket | ✅ | ✅ |
| Cookie consent: banner, script nhúng, bản ghi | ✅ | ✅ |
| Đa ngôn ngữ vi / en / ko / zh | ✅ | ✅ |
| Xác minh danh tính DSAR (OTP, eKYC), quy tắc phân công, nhắc hạn SLA | — | ✅ |
| Cookie scanner, A/B banner, luật theo quốc gia, webhooks | — | ✅ |
| RoPA, Data mapping, DPIA (NĐ 356), đánh giá tuân thủ | — | ✅ |
| Luồng phê duyệt, Workflow builder, ứng phó sự cố, quản lý nhà cung cấp | — | ✅ |
| AI Assistant, OCR phiếu đồng thuận, Privacy Intelligence | — | ✅ |
| SSO/MFA, nhật ký kiểm toán & báo cáo, hỗ trợ có SLA | — | ✅ |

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
| `frontend/dpo-portal/` | DPO Portal (React 18, TypeScript, Tailwind, CRA/craco), i18n tại `src/i18n/{vi,en,ko,zh}.json` |
| `docker-compose.yml` | 3 dịch vụ: `db`, `api`, `web` |

## Triển khai nhanh bằng Docker

Yêu cầu: Docker 24+ và Docker Compose v2.

```bash
git clone <repo-url> pg-community && cd pg-community

# 1. Tạo .env với SECRET_KEY và POSTGRES_PASSWORD ngẫu nhiên
make env                  # hoặc: cp .env.example .env rồi tự điền

# 2. (Tuỳ chọn) đặt mật khẩu quản trị và địa chỉ công khai
#    ADMIN_EMAIL=dpo@yourcompany.vn
#    ADMIN_PASSWORD=...           (để trống: hệ thống sinh ngẫu nhiên và in ra log)
#    PUBLIC_BASE_URL=https://privacy.yourcompany.vn

# 3. Dựng và chạy
docker compose up -d --build
docker compose ps         # chờ api và web ở trạng thái healthy
```

| Địa chỉ | Mô tả |
|---|---|
| `http://<host>:5560` | DPO Portal |
| `http://<host>:5560/docs` | Tài liệu API tương tác (Swagger UI), `/redoc`, `/openapi.json` |
| `http://<host>:5560/dsar/default` | Trang gửi yêu cầu DSAR công khai (biểu mẫu mặc định) |
| `http://127.0.0.1:5561` | API truy cập trực tiếp (chỉ từ máy chủ) |

**Đăng nhập lần đầu:** dùng `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Nếu để trống mật khẩu, xem mật khẩu được sinh bằng:

```bash
docker compose logs api | grep "Bootstrap admin"
```

Sau đó đổi mật khẩu tại *Cài đặt → Bảo mật*.

> **Production:** đặt portal sau reverse proxy có TLS (Nginx, Traefik, Caddy…), cập nhật `PUBLIC_BASE_URL` và `BACKEND_CORS_ORIGINS` theo domain HTTPS, và giữ `API_BIND=127.0.0.1`.

## Cấu hình

Mọi cấu hình nằm trong `.env` (mẫu: [`.env.example`](.env.example)).

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `SECRET_KEY` | — **bắt buộc** | Khoá ký JWT, ≥ 32 ký tự. Khi `APP_ENV=production`, khoá yếu sẽ khiến API từ chối khởi động |
| `POSTGRES_PASSWORD` | — **bắt buộc** | Mật khẩu PostgreSQL |
| `POSTGRES_DB` / `POSTGRES_USER` | `privaguard` | Tên CSDL / người dùng |
| `ADMIN_EMAIL` | `admin@example.com` | Quản trị viên khởi tạo (chỉ tạo khi CSDL trống) |
| `ADMIN_PASSWORD` | trống | Trống: sinh ngẫu nhiên, in ra log, bắt buộc đổi ở lần đăng nhập đầu |
| `ADMIN_FULL_NAME` | `PrivaGuard Administrator` | Tên hiển thị |
| `WEB_PORT` / `WEB_BIND` | `5560` / `0.0.0.0` | Cổng và địa chỉ của DPO Portal |
| `API_PORT` / `API_BIND` | `5561` / `127.0.0.1` | Cổng truy cập API trực tiếp |
| `PUBLIC_BASE_URL` | `http://localhost:5560` | Địa chỉ công khai, dùng trong đoạn nhúng DSAR/cookie |
| `BACKEND_CORS_ORIGINS` | `http://localhost:5560` | Các origin của DPO Portal, phân tách bằng dấu phẩy |
| `APP_ENV` | `production` | `production` \| `development` |
| `DEFAULT_LOCALE` | `vi` | `vi` \| `en` \| `ko` \| `zh` |
| `DSAR_DEFAULT_SLA_HOURS` | `72` | SLA cho yêu cầu không gắn biểu mẫu |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Thời hạn access token (refresh token: 7 ngày) |
| `LOG_LEVEL` | `INFO` | Mức log |

Các endpoint công khai (`/api/v1/cookies/public/*`, `/api/v1/dsar/public/*`, `/sdk/*`) cho phép mọi origin. Việc giới hạn được thực hiện theo từng tên miền / biểu mẫu qua `allowed_origins`.

## Sử dụng

1. **Mục đích xử lý** — *Quản lý đồng thuận → Mục đích xử lý*: rà soát 3 mục đích mẫu và tạo mục đích của tổ chức.
2. **API key** — *Cài đặt → API keys*: tạo một key cho mỗi kênh. Key chỉ hiển thị một lần.
3. **Biểu mẫu DSAR** — *Biểu mẫu DSAR*: chỉnh biểu mẫu `default` hoặc tạo mới, sau đó dùng tab *Xuất bản & nhúng*.
4. **Cookie** — *Cookie Consent*: thêm tên miền, thiết kế banner, lấy đoạn nhúng.
5. **Người dùng** — *Cài đặt → Người dùng*: tạo tài khoản DPO hoặc Chỉ xem.

Hướng dẫn chi tiết và Knowledge Base có ngay trong portal: menu **Hướng dẫn & KB**.

## Tích hợp đa kênh qua OpenAPI

Đặc tả đầy đủ ở `/openapi.json`; có thể sinh SDK cho mọi ngôn ngữ bằng [OpenAPI Generator](https://openapi-generator.tech).

```bash
API=http://localhost:5560/api/v1
KEY=pgc_xxxxxxxxxxxxxxxx      # tạo trong Cài đặt → API keys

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

**Biểu mẫu DSAR** (lấy đoạn mã ở *Biểu mẫu DSAR → Xuất bản & nhúng*):

```html
<div id="pg-dsar"></div>
<script async src="https://privacy.example.com/sdk/privaguard-dsar.js"
        data-pg-form-key="<form-key>" data-pg-target="#pg-dsar"
        data-pg-api="https://privacy.example.com" data-pg-lang="vi" data-pg-track="1"></script>
```

**Banner cookie** (lấy ở *Cookie Consent → Nhúng*), đặt trong `<head>`:

```html
<script async src="https://privacy.example.com/sdk/privaguard-cookie.js"
        data-pg-domain-key="<domain-key>" data-pg-api="https://privacy.example.com"></script>

<!-- Script chỉ chạy khi người dùng đồng ý nhóm "analytics" -->
<script type="text/plain" data-pg-category="analytics" src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
```

## Vận hành

```bash
docker compose logs -f api web                                   # xem log
docker compose exec db pg_dump -U privaguard privaguard > backup.sql   # sao lưu
docker compose exec -T db psql -U privaguard privaguard < backup.sql   # khôi phục
docker compose exec api python -m app.cli reset-password admin@example.com  # cấp mật khẩu tạm
git pull && docker compose up -d --build                         # nâng cấp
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

Các test backend bao phủ: đăng nhập, khoá tài khoản, refresh token, phân quyền admin/dpo/viewer; CRUD mục đích và đồng thuận, lịch sử, rút/cấp lại, hết hạn, xuất CSV; Integration API và scope của key; thiết kế biểu mẫu DSAR, gửi công khai, kiểm tra origin, luồng trạng thái ticket, SLA/quá hạn, tra cứu; cookie (domain, nhóm, banner, SDK công khai, GPC, origin, bản ghi, thống kê, xuất); i18n, CORS, header bảo mật, OpenAPI, CLI.

CI (GitHub Actions, `.github/workflows/ci.yml`) chạy toàn bộ test backend/frontend và build Docker cho mỗi push hoặc pull request.

## Bảo mật

- Mật khẩu băm bcrypt, JWT HS256 với thuật toán cố định trong mã. Khoá tài khoản sau 5 lần sai. Không có tài khoản hay mật khẩu mặc định.
- API key chỉ lưu bản băm SHA-256, phân quyền theo scope, thu hồi được.
- Nhật ký kiểm toán cho các thao tác ghi. Mã tra cứu DSAR được băm. IP của bản ghi cookie được cắt ngắn.
- Không commit `.env`. Hãy đặt `SECRET_KEY` mạnh và chạy sau HTTPS.

Báo lỗi bảo mật: gửi riêng tới **xinchao@cyeyes.io**, không mở issue công khai.

## Giấy phép

Mã nguồn phát hành theo [Apache License 2.0](LICENSE). Tên và logo **PrivaGuard** và **CyEyes** là nhãn hiệu của CyEyes và không thuộc phạm vi cấp phép (xem [NOTICE](NOTICE)).

---

<p align="center">
  <img src="docs/assets/cyeyes-logo.png" alt="CyEyes" height="40"><br>
  <b>Cần RoPA, DPIA, quy trình phê duyệt, AI Assistant hay hỗ trợ triển khai?</b><br>
  Liên hệ CyEyes: <a href="mailto:xinchao@cyeyes.io">xinchao@cyeyes.io</a> · <a href="https://cyeyes.io">cyeyes.io</a>
</p>
