# Web — Cổng tuyển dụng thực tập

Frontend Next.js App Router của monorepo, tích hợp từ `BASE_NEXT`.
Workspace giữ tên `@ltwnc/web` và dependency `@ltwnc/shared`.

## Chạy development

Chạy từ **gốc monorepo** (`Nhom1_LTWNC_CuoiKy`), dùng Node.js 24:

```powershell
npm install
Copy-Item apps/web/.env.example apps/web/.env.local
npm run dev:web
```

Web: http://localhost:3000. Backend chạy riêng tại http://localhost:4000/api/v1;
xem [hướng dẫn backend](../api/README.md).
`dev:web` tự build package shared trước khi chạy Next.js.
Chỉ cài dependencies ở gốc repo và dùng `package-lock.json` tại gốc.

## Cấu trúc đã tích hợp

- `src/app`: App Router, nhóm auth/dashboard, trang lỗi, loading, robots và sitemap mẫu.
- `src/components`: component UI và thư mục layout.
- `src/features`: form đăng nhập, schema và component dashboard mẫu.
- `src/providers`, `src/store`: theme Context và Redux Toolkit.
- `src/hooks`, `src/lib`, `src/types`: hook, Axios client, permissions và kiểu của base.
- `tests`, `vitest.config.ts`: test hook, permissions, lỗi API và button.

## Kiểm tra

Chạy từ gốc monorepo:

```bash
npm run build:shared
npm run lint -w @ltwnc/web
npm run typecheck -w @ltwnc/web
npm run test -w @ltwnc/web
npm run test:coverage -w @ltwnc/web
npm run build -w @ltwnc/web
```

Các lệnh `lint`, `typecheck`, `test`, `format:check` ở gốc cũng bao gồm web.

## Phạm vi hiện tại

Đây là base frontend, chưa hoàn thành chức năng của đề tài.
Đăng nhập/refresh/logout, cookie `has_session` và proxy hiện vẫn là khung mẫu
của base, chưa tích hợp Auth.js và cơ chế token của backend. Cookie này chỉ
là dấu hiệu điều hướng giao diện, không xác thực người dùng hoặc phân quyền.
Không dùng nó để bảo vệ dữ liệu.

Khi triển khai auth, cần dùng kiểu/schema từ `@ltwnc/shared`, ba vai trò
`CANDIDATE`/`RECRUITER`/`ADMIN`, response `{ data }`, refresh token trong body
và kiểm tra quyền tại server theo [FRONTEND-GUIDE](../../docs/FRONTEND-GUIDE.md).
Các kiểu `USER`, `fullName` và response auth trong base hiện chưa khớp backend.
Sitemap hiện là mẫu tĩnh; các trang tuyển dụng, công ty, SEO và nghiệp vụ
cần triển khai theo yêu cầu đề tài và hướng dẫn trên.
