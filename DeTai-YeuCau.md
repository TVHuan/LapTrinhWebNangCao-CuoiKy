# 1. Đề tài project 
## Đề 5. Cổng tuyển dụng thực tập cho sinh viên
Doanh nghiệp đăng tin tuyển thực tập; sinh viên tạo hồ sơ, nộp CV và theo dõi trạng thái ứng tuyển. Trang tin tuyển dụng cần được Google tìm thấy nên đề này nhấn mạnh SEO và chiến lược render.
Chức năng bắt buộc
•	Ứng viên: tìm việc theo từ khóa, kỹ năng, địa điểm, hình thức (onsite/remote), có lương hay không; lưu tin; tạo hồ sơ nhiều bước (thông tin, học vấn, kỹ năng, dự án); tải CV PDF; ứng tuyển; theo dõi trạng thái.
•	Nhà tuyển dụng: trang công ty, đăng/sửa/đóng tin tuyển, xem danh sách ứng viên theo tin, chuyển trạng thái hồ sơ (Đã nộp → Đang xem xét → Mời phỏng vấn → Đạt / Không đạt), ghi chú nội bộ.
•	Admin: duyệt tài khoản doanh nghiệp, ẩn tin vi phạm, thống kê số tin và lượt ứng tuyển.
Yêu cầu kỹ thuật riêng
•	Next.js App Router với bảng chiến lược render cho từng trang trong báo cáo: trang chủ SSG, trang tin tuyển và trang công ty ISR, trang kết quả tìm kiếm SSR, dashboard nhà tuyển dụng render theo phiên.
•	Dùng route group tách khu công khai và khu quản trị, layout lồng nhau, loading.tsx/error.tsx/not-found.tsx cho từng khu.
•	SEO nâng cao: JSON-LD JobPosting hợp lệ (kiểm tra bằng Rich Results Test), canonical, sitemap động chỉ gồm tin còn hạn, opengraph-image.tsx; tin hết hạn trả 404 hoặc noindex.
•	Auth.js với Credentials + 1 OAuth provider; khai báo thêm kiểu role cho Session/JWT; Middleware chặn theo vai trò và Server Action kiểm tra lại quyền.
•	Upload CV: chỉ nhận PDF ≤ 5 MB, kiểm tra ở server; chỉ ứng viên đó và nhà tuyển dụng của tin được tải CV.
•	Form hồ sơ nhiều bước lưu nháp giữa các bước (Zustand persist hoặc Redux), validate từng bước.
Nâng cao (cộng điểm): gợi ý việc làm theo mức khớp kỹ năng; thông báo khi trạng thái hồ sơ thay đổi; đa ngôn ngữ Việt/Anh với hreflang.

# 2. Yêu cầu kỹ thuật chung (bắt buộc với mọi đề tài)
Mọi đề tài, kể cả đề tài tự chọn, phải đáp ứng đủ 8 nhóm yêu cầu dưới đây. Yêu cầu riêng của từng đề tài ở mục 3 là phần cộng thêm.

## 2.1. Chọn kiến trúc

Chọn một trong ba kiến trúc sau:

| Kiến trúc | Frontend | Backend | Xác thực |
|---|---|---|---|
| A. Next.js full-stack | Next.js App Router | Route Handler + Server Action | Auth.js (NextAuth v5) |
| B. SPA + NestJS | React + Vite (React Router) | NestJS REST API | JWT, Guard của NestJS |
| C. Next.js + NestJS | Next.js App Router | NestJS REST API | Auth.js hoặc JWT từ NestJS |

Cơ sở dữ liệu tự chọn (PostgreSQL, MySQL, MongoDB, SQLite, v.v.) cùng ORM tương ứng (Prisma, TypeORM, Mongoose, v.v.). Không dùng dữ liệu giả cứng trong code cho chức năng chính.

## 2.2. Tám nhóm yêu cầu

| # | Nhóm yêu cầu | Tiêu chí tối thiểu |
|---|---|---|
| 1 | TypeScript | Bật `strict: true`; không dùng `any` trừ khi có chú thích lý do. Tự viết ít nhất 1 generic; sử dụng utility type (`Partial`, `Pick`, `Omit`, `Record`, v.v.) và type guard. Dùng chung kiểu dữ liệu giữa các tầng. |
| 2 | Kiến trúc & pattern React | Tổ chức cấu trúc thư mục theo feature; có ít nhất 2 custom hook với kiểu generic; áp dụng ít nhất 1 pattern trong HOC / Render Props / Compound Component và giải thích lý do chọn. |
| 3 | Quản lý state | Dùng Redux Toolkit (`createSlice`, `createAsyncThunk` hoặc RTK Query) hoặc Zustand cho state toàn cục; dùng Context cho state ít thay đổi (theme, ngôn ngữ, v.v.). Báo cáo giải thích lý do chọn giải pháp. |
| 4 | Hiệu năng | Có code-splitting (`React.lazy`/dynamic import) và dùng `memo`/`useMemo`/`useCallback` khi có lý do; danh sách dài (≥ 200 dòng) phải dùng virtualization hoặc phân trang; có ảnh chụp Profiler hoặc Lighthouse trước và sau tối ưu. |
| 5 | Kiểm thử | Dùng Jest/Vitest + React Testing Library; có ≥ 15 test case, gồm unit test hàm/reducer, test component có tương tác người dùng và test bất đồng bộ có mock API. Coverage ≥ 50% ở thư mục logic chính. |
| 6 | Xác thực & phân quyền | Có đăng ký/đăng nhập; ít nhất 2 vai trò với ma trận phân quyền (RBAC); bảo vệ nhiều lớp: chặn ở route (Middleware/Guard) và kiểm tra lại ở tầng xử lý dữ liệu. |
| 7 | Backend & API | Kiểm tra đầu vào ở server (DTO + ValidationPipe hoặc Zod); trả đúng mã lỗi HTTP (400, 401, 403, 404) và dùng định dạng lỗi thống nhất. Với NestJS: chia Module – Controller – Service, dùng DI, có ít nhất 1 Interceptor và 1 Exception Filter. |
| 8 | Render & SEO | Nếu dùng Next.js: chọn đúng CSR/SSR/SSG/ISR cho từng loại trang và ghi lý do trong báo cáo; có `loading.tsx`/`error.tsx`, Metadata API, sitemap và robots. Nếu dùng kiến trúc B: có lazy route, trang lỗi/404 và title động cho từng trang. |

## 2.3. Yêu cầu bổ sung

- Dùng Git, commit theo từng tính năng; khuyến khích dùng nhánh và pull request.
- Có file `.env.example`; không commit secret.
- Giao diện sử dụng được trên màn hình điện thoại.


