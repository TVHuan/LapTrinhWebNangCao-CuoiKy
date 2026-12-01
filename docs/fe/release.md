# Bàn giao phần Huấn và kiểm thử local

## Phạm vi đã triển khai

Auth.js Credentials/Google, locale vi/en, API server helpers, RBAC; public home/jobs/companies/detail; candidate overview/profile/CV/saved/recommended/applications/detail; account name/avatar/password/logout-all; metadata/JSON-LD/OG/sitemap/webhook. Không sửa mã backend/shared và không triển khai UI recruiter/admin/notification của Tuấn.

UI dùng nền sáng và xanh ngọc, giới hạn chiều rộng nội dung, search ưu tiên, card gọn, form có label/focus/error, skeleton/empty/error/pending. Mobile menu đóng khi chọn link, filter gập gọn, navigation ứng viên cuộn ngang, CTA job sticky và dialog xác nhận native có focus trap/Escape. Không có thống kê hardcode trên trang vận hành.

## Kiểm tra tự động

Chạy từ gốc monorepo, không chạy build và typegen đồng thời:

```powershell
npm run build:shared
npm run format:check -w @ltwnc/web
npm run lint -w @ltwnc/web
npm run typecheck -w @ltwnc/web
npm run test:coverage -w @ltwnc/web
npm run build -w @ltwnc/web
```

Coverage include auth, API, RBAC, routes/SEO/filter, candidate validation/draft/actions, profile editor, job actions, auth/account forms và Redux draft, ngoài hai generic hooks. Phạm vi đã mở rộng vào component thực; không so trực tiếp tỷ lệ mới với tỷ lệ cũ chỉ đo logic nhỏ hơn. Không dùng test count thay cho nghiệm thu thật. Kết quả checks ở `evidence/checks.json`: frontend 163 test đạt, một phép đo Profiler chạy riêng; backend 287 test/41 suite. Coverage dòng của phạm vi mở rộng: 82,49%.

## Backend + FE local

Theo yêu cầu người dùng, Docker Desktop đã được bật; PostgreSQL cổng 5435 và Mailpit cổng 8025 chạy bằng compose có sẵn. Database mới, đã chạy 11 migration và seed 62 kỹ năng/16 ngành/34 tỉnh, admin demo. Không chạy wipe/reset database.

- Frontend: `http://localhost:3000/vi`
- Backend: `http://localhost:4000/api/v1/health`
- Swagger: `http://localhost:4000/api/docs`
- Mailpit: `http://localhost:8025`
- Account QA: `candidate.qa@example.test`, `candidate.empty.qa@example.test`, `recruiter.qa@example.test`; mật khẩu test local: `QAOnly2026!`.
- Các tin/công ty QA được tạo qua API thật và mô tả rõ là dữ liệu kiểm thử, không phải tin thực tế. Không có fixture hardcode trong màn hình production.

`node apps/web/scripts/smoke-local.mjs` chạy 14 nhóm smoke tests và tái sử dụng account/job QA, không xóa dữ liệu. Script chỉ gọi localhost, đọc admin seed config từ env trong bộ nhớ và không ghi token/secret ra report. Bằng chứng ở `evidence/local-smoke.json`.

Đã kiểm trên browser: điểm khớp kỹ năng từ API thật, progress hồ sơ, đổi tên/ngôn ngữ và header cập nhật, login vào dashboard, profile load từ DB, sửa/lưu/reload giữ giá trị mới, public search/detail thực, save/unsave thay đổi thư viện, candidate mở admin bị từ chối, giao diện tiếng Anh, mobile navigation/filter. Trước khi cấu hình storage đã kiểm lỗi upload không báo success giả; sau khi cấu hình đã kiểm upload và luồng ứng tuyển thành công thật.

## Giới hạn và việc cần phối hợp

1. Cloudinary đã được người dùng cấu hình và hai server đã khởi động lại bằng env thật. `evidence/storage-flow.json` ghi 11 nhóm kiểm tra API thật: upload/default/download PDF đúng bytes, quyền sở hữu, snapshot, note riêng tư, trạng thái, xóa mềm/rút đơn/không nộp lại và avatar. Browser đã upload CV, nộp qua dialog, xem detail/timeline sau recruiter update qua API và rút đơn thành công. Recruiter UI vẫn chờ Tuấn; không coi test API thay cho nghiệm thu UI của Tuấn.
2. Google OAuth local đã nghiệm thu: người dùng đăng nhập/cấp quyền thật, callback trở về khu candidate; reload giữ phiên và mở được hồ sơ private. Bằng chứng `evidence/google-oauth.json` không lưu thông tin định danh/token. Chưa nghiệm thu callback production và Google đặt mật khẩu lần đầu.
3. NotificationBell, recruiter/admin UI thuộc Tuấn chưa có để tích hợp. Namespace và server API contract đã bàn giao; chưa hiển thị Bell giả.
4. Đã có React Profiler so sánh có kiểm soát (`evidence/list-profiler.json`) và kiểm tích hợp 240 tin qua API thật (`evidence/large-api-list.json`), gồm 20 trang, locale fallback và đóng tin/revalidate. Browser xác nhận trang 20 → 19 giữ bộ lọc. Sau kiểm thử đã đóng 240 tin và thu hồi duyệt công ty QA, không xóa bản ghi. Rich Results Code test đã phát hiện một JobPosting hợp lệ, ba cảnh báo địa chỉ không bắt buộc (`evidence/rich-results.json`). Lighthouse trước/sau trong trình duyệt còn chờ; không dùng phép đo jsdom thay cho Lighthouse.
5. Người dùng yêu cầu test local trước, backend chưa deploy; chưa có URL production. Sau khi có backend domain cần đồng bộ `API_URL`, `FRONTEND_URL`, Google callback, revalidate secret/URL và kiểm CI/deploy.

## Khởi động lại

```powershell
# Terminal 1, apps/api (khi Cloudinary đã cấu hình)
docker compose up -d --wait
npm run dev
# Terminal 2, gốc monorepo
npm run dev:web
```

`AUTH_SECRET` và revalidate secret nằm trong env riêng bị Git ignore (hiện người dùng dùng `apps/web/.env`, Next cũng hỗ trợ `.env.local`), không đưa vào `.env.example`. Template env chỉ có placeholder. Không đưa secret vào báo cáo/ảnh/PR.

## Chạy API local khi chưa có Cloudinary

Sau `node apps/api/scripts/env.mjs`, compose/migration/seed theo README API, chạy từ gốc:

```powershell
node apps/web/scripts/start-local-api.mjs
```

Helper chỉ cho môi trường development và database localhost. Nó bổ sung placeholder trong process cho biến Cloudinary còn thiếu để chạy các chức năng không liên quan tệp; không ghi placeholder vào env và không thay backend source. Upload/tải CV vẫn không hoạt động cho đến khi có tài khoản Cloudinary thật.

## Kiểm thử storage thật

`node apps/web/scripts/smoke-cv-limits.mjs` kiểm tiếp trên account QA do storage-flow tạo: tệp giả PDF, rỗng và PDF lớn hơn 5 MiB đều bị từ chối; 5 CV thật được chấp nhận và CV thứ 6 trả `CV_LIMIT_REACHED`. Sau đó chỉ xóa mềm 4 CV vừa tạo, xác nhận thư viện và CV mặc định ban đầu không đổi. Bằng chứng ở `evidence/cv-limits.json`. Các file đều là dữ liệu tổng hợp, không chứa thông tin cá nhân.

`node apps/web/scripts/smoke-storage-flow.mjs` dùng Cloudinary thật, tạo tài khoản ứng viên QA riêng theo thời gian chạy, hai PDF tổng hợp và một avatar 1px. Không upload dữ liệu cá nhân; không ghi token/signed URL vào report. Script nộp vào tin của recruiter QA có sẵn, rút đơn và xóa mềm một CV theo nghiệp vụ; không xóa bản ghi database hoặc asset gắn với đơn. Mỗi lần chạy tạo thêm dữ liệu QA. Các smoke Web đọc `.env`/`.env.local` theo thứ tự ưu tiên development của Next.
