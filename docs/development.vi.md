# Phát triển và kiểm thử

[English](development.md) · **Tiếng Việt** · [← README](../README.md)

## Cấu trúc mã nguồn

| Thư mục | Nội dung |
|---|---|
| `backend/` | FastAPI + SQLAlchemy 2. Endpoint tại `app/api/endpoints/` (`auth`, `users`, `api_keys`, `consents`, `integration`, `dsar`, `dsar_public`, `cookies_admin`, `cookies_public`, `system`); SDK nhúng tại `app/static/sdk/`; thông báo đa ngôn ngữ tại `app/core/i18n.py` |
| `frontend/dpo-portal/` | DPO Portal — React 18, TypeScript, Tailwind, CRA/craco. Bản dịch tại `src/i18n/{vi,en,ko,zh}.json`, hướng dẫn trong ứng dụng tại `src/data/helpContent.ts` |
| `docker-compose.yml` | `db`, `api`, `web` |
| `.github/workflows/ci.yml` | Chạy test backend + frontend và build Docker cho mỗi push / pull request |

## Backend

```bash
cd backend
python3.12 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
pytest                                       # 90 test, coverage ~99 %, SQLite in-memory
uvicorn app.main:app --reload --port 8000    # http://localhost:8000/docs
```

Khi không đặt `DATABASE_URL`, API dùng file SQLite cục bộ; ở chế độ `development` dùng `SECRET_KEY` tạm thời.

## Frontend

```bash
cd frontend/dpo-portal
npm ci --legacy-peer-deps
npm run i18n:check                 # 4 file ngôn ngữ phải khớp khoá
npm run typecheck
CI=true npm test -- --watchAll=false   # 31 test (Jest + Testing Library)
REACT_APP_API_URL=http://localhost:8000 npm start
```

## Phạm vi kiểm thử

Test backend bao phủ: đăng nhập, khoá tài khoản, refresh token, phân quyền admin/dpo/viewer; CRUD mục đích và đồng thuận, lịch sử, rút/cấp lại, hết hạn, xuất CSV; Integration API và scope của key; thiết kế biểu mẫu DSAR, gửi công khai, kiểm tra origin, luồng trạng thái ticket, SLA/quá hạn, tra cứu; cookie (tên miền, nhóm, banner, SDK công khai, GPC, origin, bản ghi, thống kê, xuất); i18n, CORS, header bảo mật, OpenAPI, CLI.

Test frontend kiểm tra độ đầy đủ của bản dịch, API client, các component dùng chung và các trang chính.

## Thêm chuỗi ngôn ngữ

1. Thêm khoá vào cả 4 file trong `src/i18n/` (tiền tố `pgc.`).
2. Chạy `npm run i18n:check`.
3. Thông báo của backend nằm trong `MESSAGES` tại `backend/app/core/i18n.py`; trả lỗi bằng `AppError(status, "<mã>", **params)`.

## Đóng góp

Hoan nghênh pull request. Đóng góp được chấp nhận theo giấy phép của dự án ([PolyForm Noncommercial 1.0.0](../LICENSE)). Báo lỗi bảo mật riêng tới **xinchao@cyeyes.io**.
