# Tích hợp: OpenAPI, widget DSAR, banner cookie

[English](integration.md) · **Tiếng Việt** · [← README](../README.md)

## Các nhóm API

| Nhóm | Xác thực | Tiền tố |
|---|---|---|
| DPO Portal | `Authorization: Bearer <JWT>` từ `POST /api/v1/auth/login` | `/api/v1/{auth,users,api-keys,consents,dsar,cookies,dashboard}` |
| Tích hợp kênh | `X-API-Key: pgc_…` | `/api/v1/integration/*` |
| Công khai | không | `/api/v1/dsar/public/*`, `/api/v1/cookies/public/*`, `/api/v1/edition` |

Đặc tả đầy đủ tại `/openapi.json` (xem trực quan tại `/docs`). Có thể sinh client cho mọi ngôn ngữ bằng [OpenAPI Generator](https://openapi-generator.tech).

Lỗi trả về dạng `{"detail": "<thông báo đã bản địa hoá>", "code": "<mã cố định>"}`, ví dụ `apikey.missing_scope`, `dsar.invalid_transition`. Ngôn ngữ theo `Accept-Language` hoặc `?lang=vi|en|ko|zh`.

## API key cho từng kênh

Tạo mỗi kênh một key tại **Cài đặt → API keys** (website, ứng dụng di động, tổng đài, quầy giao dịch, CRM…). Key chỉ hiển thị một lần. Các scope:

| Scope | Cho phép |
|---|---|
| `consent:read` | Đọc danh sách mục đích và trạng thái đồng thuận của chủ thể |
| `consent:write` | Ghi nhận và rút đồng thuận |
| `dsar:submit` | Mở ticket DSAR |
| `dsar:read` | Xem trạng thái ticket theo mã (`GET /integration/dsar/requests/{ticket_no}`) |

## Đồng thuận và DSAR qua API

```bash
API=https://privacy.congty.vn/api/v1
KEY=pgc_xxxxxxxxxxxxxxxx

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
  -d '{"subject_ref":"CUS-001","purpose_codes":["marketing"],"reason":"Cài đặt ứng dụng"}'

# Mở ticket DSAR từ tổng đài / quầy / app
curl -X POST "$API/integration/dsar/requests" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"request_type":"DELETE_DATA","subject_name":"Nguyễn Văn A","subject_phone":"0900000000","intake_channel":"call_center"}'
```

## Biểu mẫu DSAR

Thiết kế và xuất bản biểu mẫu tại **Biểu mẫu DSAR**, sau đó lấy đoạn mã ở tab *Xuất bản & nhúng*. Có ba cách nhận yêu cầu:

- **Trang công khai:** `https://privacy.congty.vn/dsar/<slug>`
- **Widget** trên website (origin của website phải nằm trong *Origin được phép nhúng* của biểu mẫu):

  ```html
  <div id="pg-dsar"></div>
  <script async src="https://privacy.congty.vn/sdk/privaguard-dsar.js"
          data-pg-form-key="<form-key>" data-pg-target="#pg-dsar"
          data-pg-api="https://privacy.congty.vn" data-pg-lang="vi" data-pg-track="1"></script>
  ```

- **API:** `POST /api/v1/dsar/public/forms/<form-key>/submit`, hoặc `/integration/dsar/requests` kèm API key.

Chủ thể nhận mã yêu cầu và mã tra cứu để theo dõi tiến độ (`data-pg-track="1"` thêm ô tra cứu vào widget).

## Banner cookie

Thêm tên miền, nhóm cookie và banner tại **Cookie Consent**, sau đó chép đoạn mã ở tab *Nhúng* vào `<head>`:

```html
<script async src="https://privacy.congty.vn/sdk/privaguard-cookie.js"
        data-pg-domain-key="<domain-key>" data-pg-api="https://privacy.congty.vn"></script>

<!-- Chỉ chạy khi người dùng đồng ý nhóm "analytics" -->
<script type="text/plain" data-pg-category="analytics"
        src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
```

Đánh dấu script bên thứ ba bằng `type="text/plain"` và `data-pg-category`; SDK chỉ kích hoạt sau khi có đồng ý. Tín hiệu Google Consent Mode v2 và GPC được xử lý tự động. Ứng dụng di động (iOS, Android, React Native, Flutter) dùng các endpoint REST dưới `/api/v1/cookies/public/` — xem `/docs`.
