# Thay đổi API đã bàn giao

## 09/12/2026 (đợt 8, nhánh `mhoan_12`)

Không đổi hành vi, chỉ sửa tài liệu cho khớp code:

- `POST /jobs/:jobId/applications`: mô tả Swagger bỏ bước kiểm hồ sơ (400 `PROFILE_INCOMPLETE`). Từ commit `de1f1da`, nộp đơn chỉ cần CV hợp lệ, không bắt buộc hồ sơ đủ 3 bước; mã `PROFILE_INCOMPLETE` vẫn giữ trong bảng mã lỗi.

## 09/12/2026 (đợt 7, nhánh `mhoan_12`)

Không đổi đường dẫn hay schema. Thay đổi hành vi:

- `GET /admin/companies?q=`: tìm thêm theo email chủ công ty (không phân biệt hoa thường), ngoài tên công ty.
- AI dùng Claude: model mặc định là `claude-opus-5-5` (bản cũ `claude-3-5-sonnet-latest` đã ngừng). Yêu cầu gửi Anthropic bỏ `temperature` (model hiện hành trả 400), thêm `output_config.effort = low` và `max_tokens = 8000`. Dòng cấu hình đã lưu trong DB giữ model cũ cho tới khi admin đổi ở trang Cài đặt AI.

## 09/12/2026 (đợt 6, nhánh `mhoan_12`)

Thêm mới, không phá vỡ API cũ:

- `POST /recruiter/jobs`, `PATCH /recruiter/jobs/:id`: thêm trường tuỳ chọn `positionId` (uuid trong `/meta/positions`, hoặc `null`). Id không tồn tại trả `400 INVALID_REFERENCE`.
- `GET /recruiter/jobs/:id` và kết quả tạo/sửa tin: thêm `positionId: string | null`.

## 09/12/2026 (đợt 2, nhánh `mhoan_12`)

Thêm mới, không phá vỡ API cũ:

- `PATCH /recruiter/applications/:id/status`: thêm trường tuỳ chọn `interview { at, mode: ONSITE|ONLINE, location }`, chỉ dùng khi `to = INTERVIEW`. Lịch sử đơn (`history[].interview`) trả lịch phỏng vấn hoặc `null`; email mời phỏng vấn ghi giờ, hình thức, địa điểm.
- `GET /recruiter/applications?page&limit&status&jobId&keyword&lang`: mọi đơn của công ty, mỗi dòng có thêm `job { id, title }`.
- `POST /auth/forgot-password { email }` (luôn 204) và `POST /auth/reset-password { token, newPassword }` (204; token sai/hết hạn trả `400 AUTH_RESET_TOKEN_INVALID`). Link có hiệu lực 30 phút, đặt lại xong thu hồi mọi phiên.
- Email kèm thông báo: NEW_APPLICATION, COMPANY_APPROVED, COMPANY_REJECTED, JOB_HIDDEN gửi thêm email sau khi giao dịch commit.
- Migration: `AddInterviewSchedule1796810000000`, `CreatePasswordResetTokens1796820000000`.

## 09/12/2026 (nhánh `fix/mvp-phase1-flows`)

Không đổi đường dẫn hay schema request/response. Thay đổi hành vi:

- `POST /ai/evaluate-job-match`, `POST /ai/evaluate-job-match-upload`: so kỹ năng của tin theo mọi tên (vi, en, slug, bỏ phần trong ngoặc), và tính cả kỹ năng ứng viên đã khai trong hồ sơ. Kỹ năng chỉ có trong hồ sơ, chưa có trong CV, được tính là khớp và có thêm một khuyến nghị ghi vào CV.
- `POST /ai/evaluate-cv`: phát hiện kỹ năng danh mục cũng bỏ phần trong ngoặc.
- `GET /me/recommended-jobs`: thứ tự xếp theo độ khớp kỹ năng cộng ưu tiên tin cùng tỉnh với hồ sơ và tin cùng vị trí với các tin đã nộp/đã lưu. Trường `matchScore` trả ra không đổi.
- `POST|PUT /admin/catalogs/:kind`: thêm mã đã tồn tại trả `409 CONFLICT` do kiểm tra trước, không còn lỗi SQL trong log.
- Thông báo đổi trạng thái đơn: tên trạng thái thống nhất với giao diện (vi: Đã nộp, Đang xem xét, Phỏng vấn, Trúng tuyển, Chưa phù hợp, Đã rút; en: Submitted, In review, Interview, Passed, Not selected, Withdrawn).
- Dữ liệu: migration `BackfillRecruiterCompanyId1796800000000` gán `users.company_id` cho nhà tuyển dụng sở hữu công ty mà còn rỗng. Seed showcase gán `company_id` cho HR và sửa ngành Techcombank (`banking-finance`).
