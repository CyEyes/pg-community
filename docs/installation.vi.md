# Cài đặt bằng Docker

[English](installation.md) · **Tiếng Việt** · [← README](../README.md)

PrivaGuard Community chạy 3 container: `db` (PostgreSQL 16), `api` (FastAPI) và `web` (nginx phục vụ DPO Portal, đồng thời chuyển tiếp `/api`, `/sdk`, `/dsar`, `/docs`). Người dùng chỉ cần truy cập được `web`.

- [Yêu cầu](#yêu-cầu)
- [Cách A: dùng image dựng sẵn (khuyên dùng)](#cách-a-dùng-image-dựng-sẵn-khuyên-dùng)
- [Cách B: build từ mã nguồn](#cách-b-build-từ-mã-nguồn)
- [Đăng nhập lần đầu](#đăng-nhập-lần-đầu)
- [Checklist production](#checklist-production)
- [Vận hành](#vận-hành)
- [Xử lý sự cố](#xử-lý-sự-cố)

## Yêu cầu

| | Tối thiểu |
|---|---|
| Hệ điều hành | Máy Linux x86_64 có Docker (macOS/Windows dùng Docker Desktop để thử nghiệm) |
| Docker | Engine 24+ kèm Compose v2 (`docker compose version`) |
| Tài nguyên | 1 vCPU, 1 GB RAM, 5 GB ổ đĩa |
| Mạng | Một cổng TCP cho portal (mặc định `5560`) |

## Cách A: dùng image dựng sẵn (khuyên dùng)

Không cần mã nguồn, chỉ cần `docker-compose.yml` và `.env`. Image được phát hành tại [`anhnlqce/pg-community`](https://hub.docker.com/r/anhnlqce/pg-community) (tag `api-1.0.0`, `web-1.0.0`, `api-latest`, `web-latest`).

```bash
mkdir pg-community && cd pg-community
BASE=https://raw.githubusercontent.com/CyEyes/pg-community/main
curl -fsSLO $BASE/docker-compose.yml
curl -fsSL  $BASE/.env.example -o .env

# Sinh 2 giá trị bí mật bắt buộc
sed -i "s|^SECRET_KEY=.*|SECRET_KEY=$(openssl rand -hex 32)|" .env
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env

# Xem lại các giá trị khác (email quản trị, địa chỉ công khai, cổng…) — xem configuration.vi.md
nano .env

docker compose pull
docker compose up -d
docker compose ps        # chờ api và web ở trạng thái "healthy" (~30 giây)
```

> Trên macOS dùng `sed -i ''` thay cho `sed -i`.

## Cách B: build từ mã nguồn

```bash
git clone https://github.com/CyEyes/pg-community.git && cd pg-community
make env                    # tạo .env với SECRET_KEY / POSTGRES_PASSWORD ngẫu nhiên
nano .env
docker compose up -d --build
```

`--build` sẽ build `backend/` và `frontend/dpo-portal/` ngay trên máy, gắn tên theo `API_IMAGE` / `WEB_IMAGE`.

## Đăng nhập lần đầu

| Địa chỉ | |
|---|---|
| `http://<host>:5560` | DPO Portal |
| `http://<host>:5560/docs` | Tài liệu API (Swagger UI); kèm `/redoc`, `/openapi.json` |
| `http://<host>:5560/dsar/default` | Biểu mẫu DSAR công khai |

Đăng nhập bằng `ADMIN_EMAIL` và `ADMIN_PASSWORD`. Nếu để trống `ADMIN_PASSWORD`, hệ thống sinh mật khẩu ngẫu nhiên, in **một lần** ra log của API và bắt buộc đổi ở lần đăng nhập đầu:

```bash
docker compose logs api | grep "Bootstrap admin"
```

Tài khoản quản trị chỉ được tạo khi CSDL còn trống; đổi `ADMIN_*` về sau không có tác dụng (dùng `reset-password` bên dưới).

## Checklist production

1. **Đặt TLS phía trước portal.** Cho portal chỉ lắng nghe trên localhost và để reverse proxy xử lý HTTPS:

   ```dotenv
   WEB_BIND=127.0.0.1
   PUBLIC_BASE_URL=https://privacy.congty.vn
   BACKEND_CORS_ORIGINS=https://privacy.congty.vn
   ```

   Caddy (tự cấp chứng chỉ):

   ```caddyfile
   privacy.congty.vn {
       reverse_proxy 127.0.0.1:5560
   }
   ```

   nginx:

   ```nginx
   server {
       listen 443 ssl http2;
       server_name privacy.congty.vn;
       ssl_certificate     /etc/letsencrypt/live/privacy.congty.vn/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/privacy.congty.vn/privkey.pem;
       client_max_body_size 5m;
       location / {
           proxy_pass http://127.0.0.1:5560;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

2. Giữ `APP_ENV=production` (API từ chối khởi động nếu `SECRET_KEY` yếu) và `API_BIND=127.0.0.1`.
3. Cố định tag image (`api-1.0.0`, không dùng `latest`) và lên lịch sao lưu CSDL.
4. Muốn portal chỉ truy cập được trong mạng riêng (VPN như WireGuard/NetBird), đặt `WEB_BIND` bằng IP của interface đó.
5. `chmod 600 .env` — file chứa mật khẩu CSDL và khoá ký.

## Vận hành

```bash
docker compose logs -f api web                                          # xem log
docker compose exec db pg_dump -U privaguard privaguard > backup.sql    # sao lưu
docker compose exec -T db psql -U privaguard privaguard < backup.sql    # khôi phục (vào CSDL trống)
docker compose exec api python -m app.cli reset-password <email>        # cấp mật khẩu tạm
docker compose down                                                     # dừng (dữ liệu giữ trong volume pgdata)
docker compose down -v                                                  # dừng và XOÁ toàn bộ dữ liệu
```

**Nâng cấp:** sao lưu trước, đổi `API_IMAGE` / `WEB_IMAGE` sang tag mới (hoặc `git pull` với cách B), rồi chạy:

```bash
docker compose pull && docker compose up -d          # Cách A
git pull && docker compose up -d --build             # Cách B
```

Bảng dữ liệu được tạo tự động khi khởi động.

## Xử lý sự cố

| Hiện tượng | Nguyên nhân / cách xử lý |
|---|---|
| `set SECRET_KEY in .env` / `set POSTGRES_PASSWORD in .env` | Giá trị đang để trống trong `.env`. |
| API khởi động lại liên tục, log `SECRET_KEY is missing or weak` | Dùng chuỗi ngẫu nhiên ≥ 32 ký tự (`openssl rand -hex 32`). |
| `port is already allocated` | Đổi `WEB_PORT` / `API_PORT`. |
| Portal hiện ra nhưng đăng nhập báo lỗi mạng/CORS | Địa chỉ trên trình duyệt chưa có trong `BACKEND_CORS_ORIGINS`. |
| Đoạn mã nhúng trỏ về `localhost` | Đặt `PUBLIC_BASE_URL` bằng địa chỉ người dùng truy cập. |
| Đổi `POSTGRES_PASSWORD` xong API không kết nối được | Mật khẩu được cố định khi tạo volume. Khôi phục giá trị cũ hoặc đổi trong PostgreSQL (`ALTER USER`). |
| Quên mật khẩu quản trị | `docker compose exec api python -m app.cli reset-password <email>` |
| Bị khoá sau nhiều lần đăng nhập sai | Chờ 15 phút (`LOGIN_LOCKOUT_MINUTES`) hoặc reset mật khẩu. |
