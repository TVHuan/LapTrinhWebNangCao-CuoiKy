# InternPath — Frontend tuyển dụng thực tập

Next.js 16 App Router, React 19, TypeScript strict, Auth.js v5, Redux Toolkit, Context, shared Zod schemas. Phạm vi phần Huấn trong `PhanCongFE.md`; UI recruiter/admin/notifications do Tuấn phụ trách.

## Chạy local

Dùng Node.js 24, cài dependency tại gốc monorepo:

```powershell
npm install
# Chỉ copy khi chưa có .env.local, tránh ghi đè cấu hình riêng
Copy-Item apps/web/.env.example apps/web/.env.local
npm run dev:web
```

Đặt `AUTH_SECRET` ngẫu nhiên ít nhất 32 byte, `API_URL=http://localhost:4000/api/v1`, `AUTH_URL=http://localhost:3000`. Không dùng `NEXT_PUBLIC_*` cho token/secret. Web tại [localhost:3000/vi](http://localhost:3000/vi), tiếng Anh `/en`. Backend setup theo [README API](../api/README.md); Swagger [localhost:4000/api/docs](http://localhost:4000/api/docs).

Google tùy chọn: `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`, callback `/api/auth/callback/google`; backend `GOOGLE_CLIENT_ID` phải cùng client. Webhook: `REVALIDATE_SECRET` trùng backend; backend `REVALIDATE_URL=http://localhost:3000/api/revalidate`. Không có secret thì endpoint từ chối, TTL 300 giây vẫn làm mới public data.

## Màn hình và hợp đồng

- `/vi`/`/en`: trang chủ từ API thật; tìm việc ưu tiên, không có số liệu giả.
- `/{locale}/jobs`, `/jobs/[slug]`, `/companies`, `/companies/[slug]`: lọc/phân trang/SEO và bản dịch thật.
- `/login`, `/register`, `/register/candidate`, `/register/recruiter` đều nằm sau locale.
- `/{locale}/candidate`: tổng quan, hồ sơ 4 bước, CV, đơn/timeline, saved/recommended.
- `/{locale}/account`: tên/ngôn ngữ, avatar, mật khẩu và logout-all cho mọi role.
- Route cũ `/login`, `/register`, `/dashboard` chuyển về locale mặc định; không còn cookie `has_session`.

Token chỉ ở server/HttpOnly cookie. `requireUser` kiểm user mới từ backend; Proxy là điều hướng bổ sung và ghi cookie refresh. Xem [Auth/API](../../docs/fe/auth-api.md), [RBAC](../../docs/fe/rbac.md), [State/profile](../../docs/fe/state.md), [Render/SEO](../../docs/fe/render-seo.md), [Release và bằng chứng](../../docs/fe/release.md).

Tuấn dùng `apiData`/`apiPage`/`apiVoid`, `requireUser`, `getMeta`, `roleHome`; không truyền `session.backend` xuống client. Namespace recruiter/admin/notifications/ui tự được loader đọc khi có file vi/en. `NotificationBell` và `/api/notifications/stream` chờ module Tuấn, sau đó gắn component theo hợp đồng mà không truyền token qua props/query.

## Checks

Chạy từ gốc, không chạy build/typegen cùng lúc:

```powershell
npm run build:shared
npm run format:check -w @ltwnc/web
npm run lint -w @ltwnc/web
npm run typecheck -w @ltwnc/web
npm run test:coverage -w @ltwnc/web
# Benchmark React Profiler với 240 bản ghi fixture
npm run test:performance -w @ltwnc/web
npm run build -w @ltwnc/web
```

Khi API/PostgreSQL đang chạy và đã seed danh mục/admin:

```powershell
node apps/web/scripts/smoke-local.mjs
node apps/web/scripts/smoke-pages.mjs
# Cần Cloudinary thật; tạo thêm account/file QA tổng hợp mỗi lần chạy
node apps/web/scripts/smoke-storage-flow.mjs
# Dùng fixture của storage-flow; kiểm invalid/oversize/giới hạn 5 CV rồi khôi phục thư viện QA
node apps/web/scripts/smoke-cv-limits.mjs
# Tạo/tái sử dụng rồi đóng 240 tin thuộc công ty QA riêng; không xóa bản ghi
node apps/web/scripts/smoke-large-list.mjs
```

Scripts thuộc Huấn, chỉ dùng localhost, tạo/tái sử dụng account và tin QA rõ nhãn, không xóa dữ liệu. Credentials QA local: `candidate.qa@example.test` / `QAOnly2026!`; không dùng trên production. Report không chứa token/secret.

## Giới hạn môi trường hiện tại

Cloudinary đã cấu hình: upload/tải CV, avatar, quyền tải và chuỗi ứng tuyển/rút đơn đã được kiểm qua API thật; browser cũng kiểm upload/apply/detail/timeline/withdraw. Bằng chứng ở `docs/fe/evidence/storage-flow.json` và `browser-local.json`. Đã kiểm danh sách 240 tin qua API thật và React Profiler trong jsdom. Google OAuth local đã kiểm consent/callback thật và reload giữ phiên (`google-oauth.json`). Rich Results Code test đạt với ba cảnh báo địa chỉ không bắt buộc (`rich-results.json`). NotificationBell, Lighthouse và deploy còn cần môi trường/module tương ứng. Người dùng hiện yêu cầu chạy và test local trước deploy. Không đánh dấu các mục này đã hoàn tất.

## Chạy API local khi chưa có Cloudinary

Sau `node apps/api/scripts/env.mjs`, compose/migration/seed theo README API, chạy từ gốc:

```powershell
node apps/web/scripts/start-local-api.mjs
```

Helper chỉ cho môi trường development và database localhost. Nó bổ sung placeholder trong process cho biến Cloudinary còn thiếu để chạy các chức năng không liên quan tệp; không ghi placeholder vào env và không thay backend source. Upload/tải CV vẫn không hoạt động cho đến khi có tài khoản Cloudinary thật.
