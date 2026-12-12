<p align="center">
  <img src="docs/assets/privaguard-logo.png" alt="PrivaGuard" height="90">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/cyeyes-logo.png" alt="CyEyes" height="80">
</p>

<h1 align="center">PrivaGuard Community</h1>

<p align="center">
  <b>Consent, Data Subject Request (DSAR) &amp; Cookie Consent management</b> — by <a href="https://cyeyes.io">CyEyes</a><br>
  <i>Quản lý đồng thuận, yêu cầu của chủ thể dữ liệu (DSAR) và cookie consent</i><br>
  PDP Law 91/2025/QH15 · Decree 356/2025/NĐ-CP (replaces Decree 13/2023, in force 01/01/2026) · Decree 330/2026/NĐ-CP (penalties, from 19/08/2026) · GDPR<br>
  <i>Luật BVDLCN 91/2025/QH15 · NĐ 356/2025/NĐ-CP (thay thế NĐ 13/2023, hiệu lực 01/01/2026) · NĐ 330/2026/NĐ-CP (xử phạt, từ 19/08/2026) · GDPR</i>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-orange"></a>
  <a href="https://hub.docker.com/r/anhnlqce/pg-community"><img alt="Docker Hub" src="https://img.shields.io/badge/docker-anhnlqce%2Fpg--community-2496ED?logo=docker&logoColor=white"></a>
  <img alt="Python" src="https://img.shields.io/badge/python-3.12-informational">
  <img alt="React" src="https://img.shields.io/badge/react-18-informational">
  <img alt="i18n" src="https://img.shields.io/badge/i18n-vi%20%7C%20en%20%7C%20ko%20%7C%20zh-success">
</p>

<p align="center">
  <b>Language / Ngôn ngữ:</b> <a href="#english">English</a> · <a href="#tiếng-việt">Tiếng Việt</a>
</p>

> [!IMPORTANT]
> **Noncommercial use only / Chỉ dùng cho mục đích phi thương mại** — [PolyForm Noncommercial 1.0.0](LICENSE).
> Commercial use requires a license from CyEyes / Sử dụng thương mại cần giấy phép từ CyEyes: **xinchao@cyeyes.io**.

<p align="center">
  <img src="docs/assets/screenshot-dashboard.png" alt="PrivaGuard Community — DPO Portal dashboard" width="900">
</p>

---

<a id="english"></a>

# English

PrivaGuard Community is the free edition of the PrivaGuard privacy platform: a **DPO Portal** plus a **REST/OpenAPI backend**, in Vietnamese, English, Korean and Chinese.

## Features

- **Consent management** — processing purposes (versioned, 4 languages) and consent records with full history and SHA-256 proof. A per-channel **Integration API** (`X-API-Key`) connects websites, mobile apps, call centers, counters and CRMs.
- **DSAR management** — form designer (custom fields, SLA, branding), published as a hosted page, an embeddable widget or an API. Ticketing with SLA deadlines, assignee, status flow, internal notes, replies and self-service tracking.
- **Cookie consent** — banner designer (4 layouts, versioned), auto-blocking embed script, Google Consent Mode v2, GPC, mobile REST, consent records and statistics.
- **Multi-language** — portal, forms, banner and API errors in vi / en / ko / zh.
- **Built-in user guide & knowledge base**, roles (Admin / DPO / Viewer), audit log.

Enterprise modules are visible in the portal but locked 🔒:

| | Community | Enterprise |
|---|:---:|:---:|
| Consent + Integration API, DSAR forms & tickets, cookie banner & script, 4 languages | ✅ | ✅ |
| Commercial use (resale, SaaS, paid services) | — | ✅ |
| DSAR identity verification (OTP, eKYC), assignment rules, SLA reminders | — | ✅ |
| Cookie scanner, A/B banners, per-country rules, webhooks | — | ✅ |
| RoPA, data mapping, DPIA, compliance assessments, approval workflows | — | ✅ |
| Incident & vendor management, AI Assistant, SSO/MFA, SLA-backed support | — | ✅ |

## Install with Docker

Requires Docker 24+ with Compose v2. No source code needed:

```bash
mkdir pg-community && cd pg-community
curl -fsSLO https://raw.githubusercontent.com/CyEyes/pg-community/main/docker-compose.yml
curl -fsSL  https://raw.githubusercontent.com/CyEyes/pg-community/main/.env.example -o .env
sed -i "s|^SECRET_KEY=.*|SECRET_KEY=$(openssl rand -hex 32)|" .env
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env
docker compose up -d
docker compose logs api | grep "Bootstrap admin"     # first sign-in password
```

Open **`http://<host>:5560`** (API docs at `/docs`). For production (HTTPS, public URL, backups, upgrades) follow the **[installation guide](docs/installation.md)**.

## Documentation

| | |
|---|---|
| [Installation](docs/installation.md) | Prebuilt images or source build, first sign-in, production checklist with TLS, backup / upgrade, troubleshooting |
| [Configuration](docs/configuration.md) | Every `.env` variable |
| [Integration](docs/integration.md) | OpenAPI, channel API keys, DSAR widget, cookie banner snippet |
| [Development](docs/development.md) | Project layout, running locally, tests (90 backend · 31 frontend), contributing |
| In the portal | **Guide & KB** menu — step-by-step user guide in 4 languages |

## Security

bcrypt passwords, account lockout, no default credentials; API keys stored as hashes with scopes; audit log; truncated IPs in cookie records. Report vulnerabilities privately to **xinchao@cyeyes.io**.

---

<a id="tiếng-việt"></a>

# Tiếng Việt

PrivaGuard Community là phiên bản miễn phí của nền tảng bảo vệ dữ liệu cá nhân PrivaGuard, gồm **DPO Portal** và **backend REST/OpenAPI**, hỗ trợ Tiếng Việt, English, 한국어, 中文.

## Tính năng

- **Quản lý đồng thuận** — mục đích xử lý (có phiên bản, 4 ngôn ngữ) và bản ghi đồng thuận kèm lịch sử, bằng chứng SHA-256. **Integration API** theo từng kênh (`X-API-Key`) kết nối website, app, tổng đài, quầy giao dịch, CRM.
- **Quản lý DSAR** — thiết kế biểu mẫu (trường tuỳ chỉnh, SLA, thương hiệu), xuất bản thành trang công khai, widget nhúng hoặc API. Quản lý ticket với hạn SLA, người phụ trách, luồng trạng thái, ghi chú nội bộ, phản hồi và tự tra cứu.
- **Cookie consent** — thiết kế banner (4 bố cục, có phiên bản), script nhúng tự chặn, Google Consent Mode v2, GPC, REST cho mobile, bản ghi và thống kê.
- **Đa ngôn ngữ** — portal, biểu mẫu, banner và lỗi API bằng vi / en / ko / zh.
- **Hướng dẫn sử dụng & Knowledge Base** tích hợp sẵn, phân quyền (Quản trị / DPO / Chỉ xem), nhật ký kiểm toán.

Các phân hệ Enterprise hiển thị trong portal nhưng bị khoá 🔒:

| | Community | Enterprise |
|---|:---:|:---:|
| Đồng thuận + Integration API, biểu mẫu & ticket DSAR, banner & script cookie, 4 ngôn ngữ | ✅ | ✅ |
| Sử dụng thương mại (bán lại, SaaS, dịch vụ thu phí) | — | ✅ |
| Xác minh danh tính DSAR (OTP, eKYC), quy tắc phân công, nhắc hạn SLA | — | ✅ |
| Cookie scanner, A/B banner, luật theo quốc gia, webhooks | — | ✅ |
| RoPA, Data mapping, DPIA, đánh giá tuân thủ, luồng phê duyệt | — | ✅ |
| Sự cố & nhà cung cấp, AI Assistant, SSO/MFA, hỗ trợ có SLA | — | ✅ |

## Cài đặt bằng Docker

Cần Docker 24+ kèm Compose v2. Không cần mã nguồn:

```bash
mkdir pg-community && cd pg-community
curl -fsSLO https://raw.githubusercontent.com/CyEyes/pg-community/main/docker-compose.yml
curl -fsSL  https://raw.githubusercontent.com/CyEyes/pg-community/main/.env.example -o .env
sed -i "s|^SECRET_KEY=.*|SECRET_KEY=$(openssl rand -hex 32)|" .env
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env
docker compose up -d
docker compose logs api | grep "Bootstrap admin"     # mật khẩu đăng nhập lần đầu
```

Mở **`http://<host>:5560`** (tài liệu API tại `/docs`). Triển khai production (HTTPS, địa chỉ công khai, sao lưu, nâng cấp) xem **[hướng dẫn cài đặt](docs/installation.vi.md)**.

## Tài liệu

| | |
|---|---|
| [Cài đặt](docs/installation.vi.md) | Image dựng sẵn hoặc build từ mã nguồn, đăng nhập lần đầu, checklist production với TLS, sao lưu / nâng cấp, xử lý sự cố |
| [Cấu hình](docs/configuration.vi.md) | Toàn bộ biến trong `.env` |
| [Tích hợp](docs/integration.vi.md) | OpenAPI, API key theo kênh, widget DSAR, đoạn nhúng banner cookie |
| [Phát triển](docs/development.vi.md) | Cấu trúc mã nguồn, chạy local, kiểm thử (90 backend · 31 frontend), đóng góp |
| Trong portal | Menu **Hướng dẫn & KB** — hướng dẫn từng bước bằng 4 ngôn ngữ |

## Bảo mật

Mật khẩu băm bcrypt, khoá tài khoản, không có tài khoản mặc định; API key lưu dạng băm, phân quyền theo scope; nhật ký kiểm toán; IP trong bản ghi cookie được cắt ngắn. Báo lỗ hổng riêng tới **xinchao@cyeyes.io**.

---

## License / Giấy phép

**PolyForm Noncommercial License 1.0.0** ([LICENSE](LICENSE), SPDX `PolyForm-Noncommercial-1.0.0`) — free to use, not for business / dùng miễn phí, không được kinh doanh.

| ✅ Allowed / Được phép | ❌ Requires a commercial license / Cần giấy phép thương mại |
|---|---|
| Personal use, study, research, testing / Cá nhân, học tập, nghiên cứu, thử nghiệm | Selling or reselling / Bán hoặc bán lại |
| Charities, education, public research, government / Tổ chức từ thiện, giáo dục, nghiên cứu công, cơ quan nhà nước | Hosting as SaaS for customers / Cung cấp dạng SaaS |
| Modify and share noncommercially, keeping [LICENSE](LICENSE) and [NOTICE](NOTICE) / Chỉnh sửa, chia sẻ phi thương mại, giữ nguyên LICENSE và NOTICE | Bundling into products or paid services / Đóng gói vào sản phẩm hoặc dịch vụ thu phí |

The **PrivaGuard** and **CyEyes** names and logos are trademarks of CyEyes and are not licensed. Third-party dependencies keep their own licenses.
Tên và logo **PrivaGuard**, **CyEyes** là nhãn hiệu của CyEyes, không thuộc phạm vi cấp phép. Thư viện bên thứ ba giữ giấy phép riêng.

<p align="center">
  <br>
  <img src="docs/assets/cyeyes-logo.png" alt="CyEyes" height="40"><br>
  <b>Enterprise, commercial licensing, deployment support / Bản Enterprise, giấy phép thương mại, hỗ trợ triển khai</b><br>
  <a href="mailto:xinchao@cyeyes.io">xinchao@cyeyes.io</a> · <a href="https://cyeyes.io">cyeyes.io</a>
</p>
