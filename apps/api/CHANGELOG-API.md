# Thay đổi API đã bàn giao

## 09/12/2026 (nhánh `fix/mvp-phase1-flows`)

Không đổi đường dẫn hay schema request/response. Thay đổi hành vi:

- `POST /ai/evaluate-job-match`, `POST /ai/evaluate-job-match-upload`: so kỹ năng của tin theo mọi tên (vi, en, slug, bỏ phần trong ngoặc), và tính cả kỹ năng ứng viên đã khai trong hồ sơ. Kỹ năng chỉ có trong hồ sơ, chưa có trong CV, được tính là khớp và có thêm một khuyến nghị ghi vào CV.
- `POST /ai/evaluate-cv`: phát hiện kỹ năng danh mục cũng bỏ phần trong ngoặc.
- `GET /me/recommended-jobs`: thứ tự xếp theo độ khớp kỹ năng cộng ưu tiên tin cùng tỉnh với hồ sơ và tin cùng vị trí với các tin đã nộp/đã lưu. Trường `matchScore` trả ra không đổi.
- `POST|PUT /admin/catalogs/:kind`: thêm mã đã tồn tại trả `409 CONFLICT` do kiểm tra trước, không còn lỗi SQL trong log.
- Thông báo đổi trạng thái đơn: tên trạng thái thống nhất với giao diện (vi: Đã nộp, Đang xem xét, Phỏng vấn, Trúng tuyển, Chưa phù hợp, Đã rút; en: Submitted, In review, Interview, Passed, Not selected, Withdrawn).
- Dữ liệu: migration `BackfillRecruiterCompanyId1796800000000` gán `users.company_id` cho nhà tuyển dụng sở hữu công ty mà còn rỗng. Seed showcase gán `company_id` cho HR và sửa ngành Techcombank (`banking-finance`).
