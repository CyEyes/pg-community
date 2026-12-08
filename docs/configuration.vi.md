# Cấu hình

[English](configuration.md) · **Tiếng Việt** · [← README](../README.md)

Mọi cấu hình được đọc từ file `.env` đặt cạnh `docker-compose.yml` (mẫu: [`.env.example`](../.env.example)). Áp dụng thay đổi bằng `docker compose up -d`.

## Bắt buộc

| Biến | Mô tả |
|---|---|
| `SECRET_KEY` | Khoá ký JWT, tối thiểu 32 ký tự ngẫu nhiên (`openssl rand -hex 32`). Đổi khoá sẽ đăng xuất mọi người dùng. |
| `POSTGRES_PASSWORD` | Mật khẩu CSDL. Được cố định khi volume `pgdata` được tạo lần đầu. |

## Quản trị viên (chỉ lần khởi động đầu)

| Biến | Mặc định | Mô tả |
|---|---|---|
| `ADMIN_EMAIL` | `admin@example.com` | Quản trị viên khởi tạo, chỉ tạo khi CSDL trống |
| `ADMIN_PASSWORD` | trống | Trống: sinh mật khẩu ngẫu nhiên, in ra log API, bắt buộc đổi ở lần đăng nhập đầu |
| `ADMIN_FULL_NAME` | `PrivaGuard Administrator` | Tên hiển thị |

## Mạng

| Biến | Mặc định | Mô tả |
|---|---|---|
| `WEB_PORT` / `WEB_BIND` | `5560` / `0.0.0.0` | Cổng portal và địa chỉ lắng nghe trên máy chủ. Dùng `127.0.0.1` khi đặt sau reverse proxy, hoặc IP của interface VPN |
| `API_PORT` / `API_BIND` | `5561` / `127.0.0.1` | Truy cập API trực tiếp cho script trên máy chủ. Portal không cần cổng này |
| `PUBLIC_BASE_URL` | `http://localhost:5560` | Địa chỉ người dùng truy cập; được chèn vào đoạn mã nhúng DSAR và cookie |
| `BACKEND_CORS_ORIGINS` | `http://localhost:5560` | Các origin trình duyệt được gọi API DPO (địa chỉ portal), phân tách bằng dấu phẩy |

Endpoint công khai (`/api/v1/cookies/public/*`, `/api/v1/dsar/public/*`, `/sdk/*`) chấp nhận mọi origin; mỗi tên miền cookie và biểu mẫu DSAR tự giới hạn nơi nhúng bằng `allowed_origins` riêng.

## Ứng dụng

| Biến | Mặc định | Mô tả |
|---|---|---|
| `APP_ENV` | `production` | `production` từ chối khởi động nếu `SECRET_KEY` yếu; `development` dùng khoá tạm |
| `DEFAULT_LOCALE` | `vi` | `vi`, `en`, `ko` hoặc `zh` — ngôn ngữ mặc định của thông báo API |
| `DSAR_DEFAULT_SLA_HOURS` | `72` | Hạn xử lý cho yêu cầu không gắn biểu mẫu (mỗi biểu mẫu có SLA riêng) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Thời hạn phiên đăng nhập portal (refresh token: 7 ngày) |
| `LOG_LEVEL` | `INFO` | `DEBUG`, `INFO`, `WARNING`, `ERROR` |

## CSDL và image

| Biến | Mặc định | Mô tả |
|---|---|---|
| `POSTGRES_DB` / `POSTGRES_USER` | `privaguard` | Tên CSDL và người dùng |
| `API_IMAGE` | `anhnlqce/pg-community:api-1.0.0` | Image backend |
| `WEB_IMAGE` | `anhnlqce/pg-community:web-1.0.0` | Image portal |

## Mặc định bảo mật có sẵn

Khoá tài khoản 15 phút sau 5 lần đăng nhập sai; mật khẩu tối thiểu 10 ký tự; API key lưu dạng băm SHA-256; IP trong bản ghi cookie được cắt ngắn. Xem [Bảo mật](../README.md#bảo-mật).
