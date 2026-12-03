# Ma trận quyền Web

| Khu                                     | Guest | Candidate  | Recruiter  | Admin      |
| --------------------------------------- | ----- | ---------- | ---------- | ---------- |
| Public jobs/companies                   | Có    | Có         | Có         | Có         |
| Candidate profile/CV/saved/applications | Login | Có         | Từ chối    | Từ chối    |
| Account                                 | Login | Có         | Có         | Có         |
| Recruiter                               | Login | Từ chối    | Owner Tuấn | Từ chối    |
| Admin                                   | Login | Từ chối    | Từ chối    | Owner Tuấn |
| Notifications                           | Login | Owner Tuấn | Owner Tuấn | Owner Tuấn |

Proxy kiểm JWT và role để điều hướng sớm; không coi cookie có tên session là đủ. Server layout, page và mọi mutation kiểm bằng `requireUser`, gọi `/auth/me` để phát hiện user bị khóa/role lỗi trước khi xử lý. Backend tiếp tục kiểm ownership ở endpoint; Web không nhận companyId/userId từ form làm quyền truy cập.

`session.backend` chỉ ở server; endpoint session public lọc token. CV link chỉ lấy qua API có bearer sau kiểm user. Các trang private không có shared cache, không vào sitemap và có noindex. Candidate không có API ghi chú nội bộ. Admin không được cung cấp nút tải CV.

Helper permissions mẫu đã đổi `USER` sang roles backend `CANDIDATE/RECRUITER/ADMIN`. Đã bỏ permission tạo/xóa user mẫu không có API tương ứng; chỉ giữ đọc/khóa user và quyền theo khu. Backoffice phải kiểm backend permissions/ownership phù hợp khi Tuấn triển khai.

Kiểm thực tế: candidate vào URL `/vi/admin` bị chuyển `/unauthorized`; API `/admin/users` và `/recruiter/jobs` trả 403. Test mock kiểm session hết hạn, backend 401/403, current user khác stale role và API outage không bị giả thành logout thành công. UI recruiter/admin chưa được thực hiện trong phạm vi Huấn.
