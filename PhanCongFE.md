# Phân công Frontend — Huấn và Tuấn

Ngày lập: 01/12/2026. Phạm vi: toàn bộ frontend `apps/web` của cổng tuyển dụng thực tập, gồm yêu cầu bắt buộc và ba phần nâng cao.

Tài liệu này là kế hoạch triển khai; các đường dẫn và module ghi “tạo mới” chưa phải chức năng đã tồn tại. Checkbox chỉ được đánh dấu sau khi hoàn thành và kiểm tra. Không thay đổi backend trong phạm vi phân công này.

## 1. Chia trách nhiệm tổng thể

| Người    | Phạm vi chính                                                                                        | Trách nhiệm tích hợp                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Huấn** | Nền tảng Next.js/Auth.js/API; khu công khai; toàn bộ khu ứng viên; cài đặt tài khoản dùng chung; SEO | Sở hữu cấu hình và file dùng chung ở cấp ứng dụng; tích hợp cuối; triển khai frontend |
| **Tuấn** | Toàn bộ khu nhà tuyển dụng; toàn bộ khu admin; thông báo dùng chung; bộ component UI                 | Sở hữu giao diện quản trị, bảng/biểu đồ, thư viện UI và luồng SSE phía Web            |

Phần Huấn có nhiều việc nền tảng, auth và SEO; phần Tuấn có nhiều màn quản trị và biểu mẫu nghiệp vụ. Không chia theo kiểu một người viết UI, người kia nối API: **mỗi người làm trọn luồng UI → gọi API → xử lý lỗi → test của module mình**.

Mục tiêu là hạn chế conflict bằng quyền sở hữu file, không cam kết Git sẽ tự tránh được mọi conflict. Điểm giao giữa hai phần phải có hợp đồng rõ và được tích hợp qua PR nhỏ.

## 2. Hiện trạng cần biết trước khi bắt đầu

- Backend có 72 endpoint trong controller và OpenAPI. Base URL dev: `http://localhost:4000/api/v1`.
- Web đã có Next.js 16, Redux Toolkit, theme Context, React Hook Form, Zod, Axios, Vitest/RTL và component mẫu.
- Trang chủ còn là trang khởi tạo; đăng ký là placeholder; dashboard chưa có nghiệp vụ tuyển dụng.
- Auth mẫu chưa khớp backend: role `USER`, trường `fullName`, cách đọc response, refresh/logout thiếu body. Cookie `has_session` chỉ là cờ điều hướng, không phải cơ chế xác thực.
- Có file UI/layout rỗng. Hai người không lấy việc “file đã tồn tại” làm bằng chứng chức năng đã xong.
- Backend trả `{ data }`; phân trang trả `{ data, meta }`; thao tác 204 không có body; SSE không bọc JSON như response thường.
- Dùng type/schema/enum từ `@ltwnc/shared`; không tự viết lại hợp đồng backend.

Tài liệu nguồn: [Yêu cầu đề tài](DeTai-YeuCau.md), [Frontend Guide](docs/FRONTEND-GUIDE.md), [Backend Spec](docs/SPEC-BACKEND.md), [OpenAPI](apps/api/openapi.json).

## 3. Quyền sở hữu thư mục và file

Các đường dẫn trong bảng dưới tính từ `apps/web/`, trừ khi ghi rõ “gốc monorepo”. Owner là người trực tiếp sửa và chịu trách nhiệm; người còn lại gửi yêu cầu thay đổi hoặc góp ý trên PR. Không cùng sửa một file trong hai nhánh đang mở.

### 3.1. Phần Huấn sở hữu

| Đường dẫn                                                                                                                            | Quyền sở hữu / ghi chú                                           |
| ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `package.json`, `.env.example`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.*`                            | Huấn cài dependency và sửa cấu hình cho cả hai                   |
| `package-lock.json` và cấu hình/script ở gốc monorepo                                                                                | Huấn là người duy nhất cập nhật khi cần cho FE                   |
| `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`                                                                      | Root layout, điều hướng gốc, token/theme CSS                     |
| `src/app/error.tsx`, `src/app/loading.tsx`, `src/app/not-found.tsx`, `src/app/unauthorized/**`                                       | Trang trạng thái ở cấp gốc                                       |
| `src/app/[locale]/layout.tsx`, `src/app/[locale]/loading.tsx`, `src/app/[locale]/error.tsx`, `src/app/[locale]/not-found.tsx`        | Khung locale dùng chung; tạo mới                                 |
| `src/app/[locale]/(public)/**`                                                                                                       | Trang chủ, tìm việc, chi tiết tin/công ty; tạo mới               |
| `src/app/[locale]/(auth)/**`                                                                                                         | Login, chọn loại đăng ký, đăng ký ứng viên/recruiter; tạo mới    |
| `src/app/[locale]/(candidate)/**`                                                                                                    | Toàn bộ trang ứng viên; tạo mới                                  |
| `src/app/[locale]/account/**`                                                                                                        | Cài đặt tài khoản dùng cho các role; tạo mới                     |
| `src/app/api/auth/**`, `src/app/api/session/**`                                                                                      | Auth.js và loại bỏ cơ chế session mẫu khi thay thế xong          |
| `src/app/api/revalidate/**`, `src/app/sitemap.ts`, `src/app/robots.ts`                                                               | SEO và webhook cache                                             |
| `src/proxy.ts`, `src/auth.ts`, `src/types/**`                                                                                        | Proxy, auth, kiểu FE/Session/JWT                                 |
| `src/lib/**`, `src/providers/**`, `src/store/**`, `src/hooks/**`, `src/i18n/**`                                                      | Hạ tầng và state dùng chung; tạo thêm module khi cần             |
| `src/features/auth/**`, `src/features/public/**`, `src/features/candidate/**`, `src/features/account/**`                             | Logic và component theo feature của Huấn                         |
| `src/features/dashboard/**`                                                                                                          | Dọn component dashboard mẫu, tránh trùng dashboard thật của Tuấn |
| `src/components/layouts/public/**`, `src/components/layouts/candidate/**`, `src/components/layouts/account/**`                       | Layout component của Huấn                                        |
| `src/components/layouts/header.tsx`, `src/components/layouts/sidebar.tsx`                                                            | File mẫu cũ: Huấn dọn/chuyển sau khi chốt cấu trúc               |
| `src/messages/{vi,en}/{common,auth,public,candidate,account}.json`                                                                   | Mỗi namespace là file riêng; tạo mới                             |
| `public/brand/**`, `public/public-site/**`, `public/candidate/**`                                                                    | Asset do Huấn phụ trách                                          |
| `tests/auth/**`, `tests/public/**`, `tests/candidate/**`, `tests/account/**`, `tests/platform/**`, `tests/unit/**`, `tests/setup.ts` | Test và setup của Huấn                                           |
| `README.md` của Web, `PhanCongFE.md` ở gốc monorepo                                                                                  | Hướng dẫn chung và cập nhật phân công                            |
| `docs/fe/{auth-api,render-seo,state,rbac,release}.md`                                                                                | Tài liệu kỹ thuật do Huấn viết; tạo mới                          |

Huấn cũng sở hữu việc chuyển/xóa các route mẫu cũ `src/app/(auth)/**`, `src/app/(dashboard)/**`. Tuấn không phát triển chức năng mới vào hai thư mục cũ này.

### 3.2. Phần Tuấn sở hữu

| Đường dẫn                                                                                                         | Quyền sở hữu / ghi chú                                                       |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/components/ui/**`                                                                                            | Button, Input, Modal và các primitive dùng chung; gồm nâng cấp accessibility |
| `src/components/backoffice/**`                                                                                    | DataTable, bộ lọc, biểu đồ và component dùng chung recruiter/admin; tạo mới  |
| `src/components/layouts/backoffice/**`                                                                            | Sidebar, header, mobile navigation của khu quản trị; tạo mới                 |
| `src/app/[locale]/(backoffice)/**`                                                                                | Toàn bộ route/layout recruiter và admin; tạo mới                             |
| `src/app/[locale]/notifications/**`                                                                               | Trang thông báo dùng chung các role; tạo mới                                 |
| `src/app/api/notifications/**`                                                                                    | Route Handler proxy SSE; tạo mới                                             |
| `src/features/recruiter/**`, `src/features/admin/**`, `src/features/notifications/**`                             | Component, API module, action, hook và test logic của Tuấn                   |
| `src/messages/{vi,en}/{recruiter,admin,notifications,ui}.json`                                                    | Namespace dịch riêng; tạo mới                                                |
| `public/backoffice/**`, `public/notifications/**`                                                                 | Asset do Tuấn phụ trách                                                      |
| `tests/recruiter/**`, `tests/admin/**`, `tests/notifications/**`, `tests/backoffice-ui/**`, `tests/components/**` | Test của Tuấn; bao gồm test UI mẫu hiện có                                   |
| `docs/fe/{recruiter,admin,notifications,ui}.md`                                                                   | Tài liệu kỹ thuật do Tuấn viết; tạo mới                                      |

**Quy tắc cho file chưa có trong bảng:** file dưới subtree đã có owner thuộc owner đó. File ở cấp dùng chung mới phải xác định owner trước khi tạo. Không thêm barrel `index.ts` ở thư mục chung để cả hai cùng sửa; import trực tiếp từ module sở hữu.

### 3.3. Những file dễ conflict chỉ một người được sửa

| File / nhóm                             | Owner                  | Cách người còn lại yêu cầu thay đổi                              |
| --------------------------------------- | ---------------------- | ---------------------------------------------------------------- |
| Dependency và lockfile chung            | Huấn                   | Ghi package, mục đích, nơi dùng; Huấn cài một lần ở gốc monorepo |
| Root layout, locale layout, global CSS  | Huấn                   | Gửi prop/slot/token cần thêm; không chèn code trực tiếp          |
| Proxy, Auth.js, permission helper       | Huấn                   | Tuấn gọi helper đã chốt; gửi yêu cầu nếu thiếu quyền/route       |
| Store root, Provider, test setup/config | Huấn                   | Gửi reducer/provider/setup cần đăng ký                           |
| Component UI chung                      | Tuấn                   | Huấn yêu cầu prop/variant; Tuấn bổ sung tương thích ngược        |
| Loader namespace dịch                   | Huấn                   | Tuấn thêm file namespace của mình rồi báo Huấn đăng ký           |
| File dịch theo namespace                | Người sở hữu namespace | Không dồn mọi chuỗi vào một `vi.json`/`en.json`                  |
| `apps/api/**`, `packages/shared/**`     | Phần backend/shared    | Ghi nhu cầu thiếu API/schema; không tự đổi hợp đồng trong PR FE  |

Không chạy format toàn repository trong PR tính năng. Chỉ format file mình sửa để tránh tạo diff ở phần người kia.

## 4. Cấu trúc route thống nhất

`[locale]` chỉ nhận `vi` hoặc `en`. Dấu ngoặc trong `(public)`, `(auth)`, `(candidate)`, `(backoffice)` là route group, **không xuất hiện trên URL**.

| URL                                                                          | Owner | Ghi chú                                                     |
| ---------------------------------------------------------------------------- | ----- | ----------------------------------------------------------- |
| `/`                                                                          | Huấn  | Điều hướng về locale mặc định                               |
| `/{locale}`                                                                  | Huấn  | Trang chủ công khai, SSG                                    |
| `/{locale}/jobs`                                                             | Huấn  | Tìm kiếm SSR, filter và page nằm trên URL                   |
| `/{locale}/jobs/[slug]`                                                      | Huấn  | Chi tiết tin ISR và phần cá nhân hóa tách riêng             |
| `/{locale}/companies`                                                        | Huấn  | Danh sách công ty, lọc và phân trang                        |
| `/{locale}/companies/[slug]`                                                 | Huấn  | Chi tiết công ty ISR, tin của công ty                       |
| `/{locale}/login`, `/{locale}/register`                                      | Huấn  | Đăng nhập, chọn loại tài khoản                              |
| `/{locale}/register/candidate`, `/{locale}/register/recruiter`               | Huấn  | Hai form đăng ký                                            |
| `/{locale}/candidate`                                                        | Huấn  | Tổng quan ứng viên                                          |
| `/{locale}/candidate/profile`, `/{locale}/candidate/cvs`                     | Huấn  | Hồ sơ nhiều bước, quản lý CV                                |
| `/{locale}/candidate/applications`, `/{locale}/candidate/applications/[id]`  | Huấn  | Danh sách và chi tiết đơn                                   |
| `/{locale}/candidate/saved-jobs`, `/{locale}/candidate/recommended-jobs`     | Huấn  | Tin đã lưu và gợi ý                                         |
| `/{locale}/recruiter`                                                        | Tuấn  | Dashboard recruiter theo session                            |
| `/{locale}/recruiter/company`                                                | Tuấn  | Sửa công ty và trạng thái duyệt                             |
| `/{locale}/recruiter/jobs`, `/{locale}/recruiter/jobs/new`                   | Tuấn  | Danh sách và tạo tin                                        |
| `/{locale}/recruiter/jobs/[id]/edit`                                         | Tuấn  | Sửa/preview tin                                             |
| `/{locale}/recruiter/jobs/[id]/applications`                                 | Tuấn  | Ứng viên theo một tin                                       |
| `/{locale}/recruiter/applications/[id]`                                      | Tuấn  | Xử lý chi tiết đơn                                          |
| `/{locale}/admin`                                                            | Tuấn  | Dashboard admin                                             |
| `/{locale}/admin/companies`, `/{locale}/admin/jobs`, `/{locale}/admin/users` | Tuấn  | Ba màn quản trị                                             |
| `/{locale}/notifications`                                                    | Tuấn  | Mọi role đã đăng nhập                                       |
| `/{locale}/account`                                                          | Huấn  | Đổi tên, avatar, mật khẩu, ngôn ngữ, đăng xuất mọi thiết bị |

Ví dụ tổ chức: `src/app/[locale]/(backoffice)/recruiter/jobs/page.tsx`. Mỗi khu có `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` phù hợp; không tạo hai page ở các group khác nhau cùng giải quyết một URL.

Khu riêng phải kiểm session/role ở server layout và kiểm lại tại Server Action/Route Handler trước khi gọi backend. Proxy chỉ là lớp điều hướng bổ sung. Nội dung riêng không dùng cache chia sẻ.

## 5. Hợp đồng dùng chung phải chốt ở mốc nền tảng

### 5.1. Auth và API — Huấn cung cấp, Tuấn sử dụng

- `src/auth.ts`: cấu hình Auth.js, xuất `auth`, `handlers`, `signIn`, `signOut` theo phiên bản được cài.
- `src/lib/auth/require-user.ts`: helper server `requireUser(allowedRoles?)` lấy user/token đã được xác thực, xử lý session lỗi và sai role. Không import vào Client Component.
- `src/lib/api/server.ts`: helper `server-only` `apiData<T>()` cho `{ data }`, `apiPage<T>()` cho `{ data, meta }`, `apiVoid()` cho 204. Nhận path, method, body hoặc FormData, locale và token; mặc định không cache. Cache công khai là module riêng do Huấn quản lý.
- `src/lib/api/errors.ts`: lỗi thống nhất có `statusCode`, `code`, `message`, `details`, `requestId`; dùng chung cách gắn lỗi vào form và xử lý 401/403/409/429.
- `src/lib/routes.ts`: hàm dựng link có locale và điểm đến sau login theo role. `returnTo` chỉ nhận URL nội bộ hợp lệ.
- `src/lib/api/meta.ts`: lấy danh mục kỹ năng/ngành/địa điểm theo locale để cả hai dùng.
- Token chỉ dùng trong xử lý server. Không persist access/refresh token vào Redux hoặc localStorage; không trả refresh token qua props/session client.
- Server Action chỉ trả payload serializable đã chọn lọc; không trả nguyên exception, session hoặc token.

Đây là hợp đồng dự kiến để chốt ở PR nền tảng, không phải helper đã tồn tại. Huấn ghi chữ ký hàm, ví dụ gọi JSON/FormData/204 và một ví dụ lỗi vào `docs/fe/auth-api.md`; Tuấn dùng đúng hợp đồng sau khi merge.

**Điểm dễ làm sai:** refresh và logout cần body `{ refreshToken }`; refresh thay cả cặp token, xử lý race theo hướng dẫn backend. Google tạo tài khoản mới là ứng viên; form đăng ký nhà tuyển dụng dùng luồng riêng. Không gán role từ lựa chọn trên giao diện.

### 5.2. UI — Tuấn cung cấp, Huấn sử dụng

- Giữ tương thích props hiện có của Button/Input/Modal trong đợt đầu; không đổi API component đang được Huấn dùng mà chưa bàn giao.
- Bổ sung `StatusBadge`, `Skeleton`, `EmptyState`, `Pagination`, `Select`/combobox, `Textarea`, `ConfirmDialog`, `FileUpload`, `Stepper`, `DataTable` theo nhu cầu hai bên.
- Component UI không import feature của Huấn hoặc Tuấn; nhận dữ liệu/callback qua props. Không tự gọi API hoặc tự quyết định quyền.
- Token màu/khoảng cách nằm trong `globals.css` do Huấn sửa sau khi hai người chốt. Tuấn dùng class/token đã thống nhất.
- Form phải có label, lỗi gắn đúng field, trạng thái đang gửi; dialog có tên truy cập, focus management, Escape và điều khiển bằng bàn phím.
- Bảng dùng phân trang server. Pagination nhận page/limit/totalPages; không tải hết dữ liệu rồi chia mảng cho danh sách nghiệp vụ.

### 5.3. Thông báo — Tuấn cung cấp, Huấn gắn vào layout

- Tuấn xuất `NotificationBell` và trang thông báo trong `src/features/notifications/**`.
- Hợp đồng Bell: nhận locale và giao diện gọn; tự tải dữ liệu đã được server kiểm session. Không yêu cầu header công khai truyền access token từ client.
- Huấn gắn Bell vào header khu ứng viên/công khai có đăng nhập; Tuấn tự gắn vào backoffice. Chỉ Huấn sửa header/layout của Huấn.
- SSE qua `/api/notifications/stream`, xác thực ở server. Sự kiện chỉ cập nhật số chưa đọc; tải lại danh sách khi mở popover hoặc khi cần làm mới.
- Giới hạn một kết nối hoạt động trong phạm vi provider/client đang dùng; cleanup khi unmount/logout, reconnect khi token đổi. Khi SSE lỗi kéo dài có polling dự phòng với backoff.
- `notification-link.ts` trong feature notifications thuộc Tuấn, ánh xạ type/id sang route trong mục 4. Không lấy link tùy ý từ payload.

### 5.4. Đa ngôn ngữ và state

- Huấn chọn và cấu hình giải pháp i18n ở nền tảng; đăng ký sẵn mọi namespace trong bảng sở hữu. Hai người viết cả `vi` và `en` cho feature mình.
- Đổi locale ở nội dung tin/công ty theo `alternates`; không bịa bản dịch không tồn tại. Kết quả tìm kiếm có `locale` khác ngôn ngữ UI thì dùng locale từ response cho link.
- Giữ Redux Toolkit hiện có. Redux dùng cho nháp hồ sơ/state client cần chia sẻ; Context cho theme/locale. Filter/page nằm trên URL, dữ liệu server không cần sao chép hết vào Redux.
- Nháp hồ sơ do Huấn quản lý, có namespace theo user và version dữ liệu, không đưa token vào storage; xử lý dọn/chuyển nháp khi đổi tài khoản.
- Tuấn dùng state cục bộ và query URL cho bảng/form backoffice; nếu cần reducer chung thì gửi Huấn đăng ký store, không sửa trực tiếp root store.

## 6. Task của Huấn

### Cập nhật triển khai và nghiệm thu local

Mã phần Huấn đã được triển khai trong `apps/web`, với trạng thái chi tiết và giới hạn ở [release](docs/fe/release.md). Không sửa mã backend/shared. Theo yêu cầu người dùng, đã chạy backend + frontend local, tạo database mới qua migration/seed có sẵn và kiểm các API thật; chưa deploy.

| Task    | Trạng thái bằng chứng                                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------------- |
| H01     | Helper, shared roles/schema, locale/provider, namespace, hợp đồng API; có test transport/RBAC và build                     |
| H02     | Credentials chạy trên browser + API thật; refresh/logout qua API; Google consent/callback thật và reload giữ phiên đã kiểm |
| H03     | Public layout/home từ dữ liệu API, desktop/mobile; Bell chờ T08                                                            |
| H04–H05 | Search/detail/company/pagination; HTTP smoke canonical 308, hreflang/JSON-LD và locale 404                                 |
| H06     | Redux draft 4 bước, storage theo tài khoản, shared validation; browser save/reload và test tương tác                       |
| H07     | Saved/recommended/overview qua API thật; CV upload/default/download/delete và quyền tải đã kiểm với Cloudinary thật        |
| H08     | Apply/withdraw/timeline qua API + browser với CV thật; recruiter UI vẫn chờ T05                                            |
| H09     | Account actions/session update có test; avatar API thật đạt; Google/mật khẩu còn cần nghiệm thu                            |
| H10     | Metadata/JSON-LD/sitemap/webhook/OG; HTTP smoke + 240 tin API thật/Profiler; Rich Results đạt (code); Lighthouse còn chờ   |
| H11     | Unit/component/async coverage đã mở rộng; kiểm tích hợp đầy đủ với Tuấn còn chờ module tương ứng                           |
| H12     | README/env mẫu và 5 tài liệu kỹ thuật; deploy được để lại sau phiên kiểm thử local theo yêu cầu người dùng                 |

Bổ sung quyền sở hữu: `apps/web/scripts/**` và `docs/fe/evidence/**` thuộc Huấn, phục vụ kiểm thử/tài liệu. Checkbox đã đánh dấu phản ánh tiêu chí được kiểm local bằng API/browser hoặc test phù hợp; các dòng gộp còn phụ thuộc bên ngoài vẫn để trống dù đã viết mã. Ma trận chi tiết ở `docs/fe/evidence/acceptance-audit.json`. Đặc biệt không đánh dấu upload/Google/deploy/Bell khi chưa có bằng chứng thật.

Quy ước độ lớn: S = nhỏ, M = vừa, L = lớn; chỉ để chia nhỏ PR, không phải số ngày cam kết.

### H01 — Nền tảng, route và hợp đồng tích hợp [L]

- [x] Chuẩn hóa shared types/schema, role và response; tách helper server/client, xử lý lỗi và FormData/204.
- [x] Cài dependencies cần thiết một lần tại gốc monorepo; cập nhật lockfile và env mẫu, không ghi secret.
- [x] Tạo route locale/group, loader i18n, root provider, helper link và ma trận RBAC.
- [x] Đăng ký namespace của cả hai; dựng landing placeholder không chứa dữ liệu nghiệp vụ giả.
- [ ] Ghi hợp đồng helper vào `docs/fe/auth-api.md`, bàn giao cho Tuấn bằng PR nhỏ.

**Nghiệm thu:** có ví dụ public GET, protected GET, POST form, upload và 204; gọi sai role bị chặn server; không import module chứa token vào client.

### H02 — Auth.js và đăng nhập/đăng ký [L]

- [x] Credentials và Google; login, đăng ký ứng viên/recruiter; giữ điểm đến hợp lệ sau login.
- [x] Kiểu Session/JWT có role; refresh sớm theo tài liệu; xử lý hết phiên/tài khoản khóa/429.
- [x] Logout đúng body, logout-all, thay cookie mẫu; loại bỏ auth slice mẫu hoặc chuyển thành state UI không giữ token.
- [x] Hướng dẫn cấu hình Google/env và cung cấp tài khoản demo để Tuấn test từng role.

**API:** toàn bộ `/auth/register/*`, `/auth/login`, `/auth/oauth/google`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`, `/auth/me`.

**Nghiệm thu:** reload không mất phiên hợp lệ; không vào được khu role khác bằng nhập URL; Google mới tạo candidate; từ chối login giữ thông báo hợp lý, không lưu cookie giả thành công.

### H03 — Layout công khai và trang chủ [M]

- [x] Header/footer, menu mobile, đổi locale, CTA cho hai đối tượng.
- [x] Trang chủ SSG: tìm việc, kỹ năng, việc mới, công ty từ dữ liệu thật; không dựng số thống kê không có nguồn.
- [ ] Hợp tác Tuấn để dùng UI primitives; tích hợp Bell khi T08 hoàn thành.

**Nghiệm thu:** mobile dùng được; nội dung SSG không bị kéo sang render riêng theo session bởi auth/Bell ở root; trạng thái loading/empty/error rõ.

### H04 — Tìm việc và chi tiết việc [L]

- [x] SSR tìm kiếm; filter từ khóa/kỹ năng/địa điểm/hình thức/có lương, sort, phân trang và URL đồng bộ.
- [x] Trang chi tiết ISR; nội dung HTML an toàn từ backend, công ty, lương, kỹ năng, hạn nộp; sticky CTA trên mobile.
- [x] Cá nhân hóa `isSaved`, `hasApplied`, điểm khớp tách khỏi cache public; dùng nút theo role và điều kiện tin.
- [x] Kết nối lưu tin và luồng ứng tuyển H08; login xong quay lại đúng tin.

**API:** `GET /jobs`, `GET /jobs/:slug`, danh mục meta, API lưu tin và nộp đơn.

**Nghiệm thu:** filter kỹ năng thể hiện đúng nghĩa khớp ít nhất một; reset page khi đổi filter; hết hạn không nộp được; không chia sẻ dữ liệu cá nhân qua cache.

### H05 — Danh sách và trang công ty công khai [M]

- [x] Tìm/lọc công ty theo API; card công ty; detail có giới thiệu, logo, website và tin đang tuyển.
- [x] Pagination tin công ty, URL đúng locale, canonical/alternates, 404 khi không có bản ngôn ngữ.

**API:** `GET /companies`, `GET /companies/:slug`, `GET /companies/:slug/jobs`.

### H06 — Hồ sơ ứng viên nhiều bước [L]

- [x] Form BASIC/EDUCATION/SKILLS/PROJECTS với shared schema, repeatable fields và progress.
- [x] Lưu nháp qua bước/reload bằng Redux và storage phù hợp; phân biệt nháp local với đã lưu server.
- [x] Mỗi PUT gửi đủ bước; học vấn ít nhất một, kỹ năng có mức 1–5, dự án tùy chọn; xử lý tháng/ngày đúng format.
- [x] Điều hướng đến bước thiếu từ lỗi `PROFILE_INCOMPLETE` và quay về luồng ứng tuyển.

**API:** `GET /me/profile`, bốn `PUT /me/profile/*`, danh mục meta.

**Nghiệm thu:** đủ ba bước bắt buộc được ứng tuyển, không ép hoàn thành dự án; nháp không lẫn giữa tài khoản; lỗi server gắn đúng bước/field.

### H07 — CV, tin đã lưu, việc phù hợp và tổng quan ứng viên [M]

- [x] Upload PDF ≤ 5 MB, tối đa 5 CV, đặt mặc định/xóa/tải; feedback upload và lỗi Cloudinary.
- [x] Tin đã lưu có bỏ lưu, pagination, phân biệt còn tuyển/ngừng tuyển.
- [x] Gợi ý việc hiển thị điểm và kỹ năng khớp; hồ sơ chưa có kỹ năng có CTA bổ sung.
- [x] Dashboard ứng viên ưu tiên việc cần làm và đơn gần đây; chỉ tính thống kê theo dữ liệu API có thật, không lấy độ dài trang đầu làm tổng số đơn mọi trạng thái.

**API:** `/me/cvs`, `/me/cvs/:id/default`, `/me/cvs/:id`, `/files/cvs/:id`, `/me/saved-jobs`, `/me/recommended-jobs`, `/me/profile`, `/me/applications`.

**Nghiệm thu:** link CV được lấy mới khi bấm tải, không lưu link 60 giây lâu dài; UI giải thích xóa mềm không xóa CV trong đơn đã nộp.

### H08 — Ứng tuyển và theo dõi đơn [L]

- [x] Form chọn CV mặc định, thư giới thiệu, xác nhận và chống double submit.
- [x] Danh sách đơn lọc trạng thái/phân trang; chi tiết timeline và lời nhắn.
- [x] Rút đơn có xác nhận không được nộp lại cùng tin; xử lý duplicate/closed/profile incomplete/conflict.
- [x] Giữ đường dẫn chi tiết đơn theo mục 4 để Tuấn dùng trong notification.

**API:** `POST /jobs/:jobId/applications`, `GET /me/applications`, `GET /me/applications/:id`, `POST /me/applications/:id/withdraw`.

### H09 — Cài đặt tài khoản dùng chung [M]

- [ ] Đổi tên, avatar, preferredLocale, mật khẩu và đăng xuất mọi thiết bị.
- [ ] Đổi mật khẩu cập nhật cặp token/session; xử lý tài khoản Google đặt mật khẩu lần đầu.
- [ ] Cập nhật tên/avatar mới trong các layout; mọi role dùng chung route account.

**API:** `GET/PATCH /auth/me`, `POST /auth/me/avatar`, `PATCH /auth/me/password`, `POST /auth/logout-all`.

### H10 — SEO, render và cache [L]

- [x] Metadata, canonical, redirect slug chuẩn 308, hreflang/x-default theo bản dịch có thật.
- [x] JSON-LD JobPosting với helper shared, kiểm Rich Results Test; Open Graph image.
- [x] Sitemap động từ API, robots, noindex cho nội dung hết hạn và khu riêng.
- [x] Cache tag, webhook revalidate có secret và validate payload; có thời hạn cache phù hợp khi webhook lỗi.
- [ ] Bảng chiến lược render từng loại trang, lý do chọn và bằng chứng build/Lighthouse.

**API:** `/seo/sitemap`, `/seo/static-params`, dữ liệu public; Next nhận `POST /api/revalidate` từ backend.

### H11 — Test phần Huấn và nghiệm thu tích hợp [L]

- [x] Test auth/API error, async có mock API, profile draft/validate, upload, nộp/rút đơn, filter/SEO helper.
- [x] Giữ hai hook generic và viết lý do sử dụng; không viết test chỉ để tăng số lượng.
- [x] Mở rộng coverage tới logic feature thật, không chỉ helper base.
- [ ] Cùng Tuấn kiểm luồng xuyên suốt ở mục 11, ghi bằng chứng trong tài liệu của mình.

### H12 — Release frontend và tài liệu [M]

- [x] README cách chạy Web, env mẫu, hướng dẫn cấu hình Auth.js/Google/revalidate/SSE.
- [ ] Triển khai frontend, cấu hình domain/backend URL, phối hợp người phụ trách backend cho CORS và webhook.
- [ ] Tổng hợp báo cáo kỹ thuật từ tài liệu hai người, link deploy, ảnh Lighthouse trước/sau và ma trận quyền.

## 7. Task của Tuấn

### T01 — Bộ UI chung [L]

- [ ] Hoàn thiện Button/Input/Modal/Badge/Spinner; cung cấp component ở mục 5.2.
- [ ] Chốt giao diện prop và ví dụ sử dụng; chia PR nhỏ để Huấn dùng sớm.
- [ ] Accessibility: focus, label, keyboard, trạng thái lỗi/loading/disabled, độ tương phản.
- [ ] Bộ component bảng/form responsive cho backoffice; không gắn logic tuyển dụng vào primitive.

**Nghiệm thu:** Huấn dùng được UI primitives mà không cần sửa file của Tuấn; props cũ không bị phá ở đợt nền tảng.

### T02 — Layout recruiter/admin [M]

- [ ] Sidebar/header/mobile drawer, breadcrumb, menu theo role, nút account và logout qua hợp đồng H02.
- [ ] Layout và error/loading/not-found riêng, kiểm quyền server bằng helper Huấn cung cấp.
- [ ] Dashboard skeleton, filter URL và Pagination/DataTable server.

**Nghiệm thu:** candidate không mở được trang backoffice; recruiter không mở được admin; mọi menu có route thật hoặc chỉ xuất hiện khi route đã sẵn sàng.

### T03 — Công ty nhà tuyển dụng [M]

- [ ] Form Việt/Anh, logo, website, quy mô, ngành, địa điểm, địa chỉ.
- [ ] Banner PENDING/APPROVED/REJECTED, hiện lý do, sửa và gửi lại sau từ chối.
- [ ] Gửi PUT đủ dữ liệu, tránh mất bản tiếng Anh do bỏ field; confirm khi chủ động bỏ bản dịch.
- [ ] Công ty chưa duyệt không tạo nháp trên server; nếu cho soạn trước thì chỉ là nháp local và ghi rõ.

**API:** `GET/PUT /recruiter/company`, `POST /recruiter/company/logo`, danh mục meta.

### T04 — Quản lý tin tuyển dụng [L]

- [ ] Danh sách lọc/tìm/phân trang, tab nháp/đang đăng/đóng; badge bị ẩn tách riêng.
- [ ] Form tạo/sửa có nội dung Việt/Anh, Markdown preview an toàn, hình thức, lương, kỹ năng bắt buộc/ưu tiên, số lượng và hạn nhận đơn.
- [ ] Lưu nháp/đăng/đóng/mở lại/xóa nháp đúng state machine; mở lại phải có hạn mới tương lai.
- [ ] Checklist điều kiện đăng, thông báo lỗi field; giữ đủ bản dịch khi PATCH chứa translations.
- [ ] Tin bị ẩn hiện lý do; không cung cấp nút tự bỏ ẩn cho recruiter.

**API:** toàn bộ tám endpoint `/recruiter/jobs*` và meta. Preview nháp lấy dữ liệu recruiter, không gọi detail public cho tin chưa công khai.

### T05 — Ứng viên theo tin và xử lý đơn [L]

- [ ] Danh sách ứng viên theo từng tin, lọc trạng thái, pagination server; không giả lập API danh sách tất cả đơn công ty.
- [ ] Chi tiết hồ sơ snapshot, CV, thư giới thiệu, timeline.
- [ ] Render hành động từ `allowedTransitions`; xác nhận đổi trạng thái, xử lý 409 bằng tải lại dữ liệu.
- [ ] Tách “Lời nhắn ứng viên thấy” và “Ghi chú nội bộ”; ghi chú chỉ thêm/đọc, không có sửa/xóa.
- [ ] Tải CV qua server và link ký mới; không cache CV URL; không khóa xử lý đơn cũ khi tin đóng/công ty mất duyệt.

**API:** `GET /recruiter/jobs/:id/applications`, `GET /recruiter/applications/:id`, `PATCH /recruiter/applications/:id/status`, `GET/POST /recruiter/applications/:id/notes`, `GET /files/cvs/:id`.

**Nghiệm thu:** xem được > 200 đơn bằng phân trang; profile hiển thị bản lúc nộp, không lấy hồ sơ mới nhất; candidate không nhìn thấy ghi chú nội bộ.

### T06 — Dashboard nhà tuyển dụng [M]

- [ ] Thẻ tổng đơn theo trạng thái, bảng theo từng tin và biểu đồ đúng dữ liệu API.
- [ ] CTA xử lý đơn và hoàn thiện công ty; không vẽ biểu đồ theo ngày khi backend chưa có dữ liệu đó cho recruiter.
- [ ] Dynamic import biểu đồ/editor khi hợp lý, loading không làm layout nhảy mạnh.

**API:** `GET /recruiter/stats`, `/recruiter/company`, `/recruiter/jobs` khi cần.

### T07 — Toàn bộ khu admin [L, tách thành 4 PR]

- [ ] **T07a — Dashboard:** tin/đơn theo trạng thái, pending companies, đơn theo ngày, top công ty, bộ chọn khoảng ngày theo API. Ghi nhãn phân biệt số toàn thời gian với số trong khoảng ngày.
- [ ] **T07b — Công ty:** danh sách và panel thông tin từ response admin; tìm/lọc/phân trang; duyệt/từ chối/thu hồi duyệt, bắt buộc lý do khi từ chối.
- [ ] **T07c — Tin:** tìm/lọc status/hidden, ẩn kèm lý do/bỏ ẩn, hiển thị hai trục trạng thái. Không hứa xem đầy đủ nội dung tin riêng tư khi API chưa cung cấp.
- [ ] **T07d — Tài khoản:** lọc role/status/tìm tên email, khóa/mở khóa, ngăn khóa bản thân; không thêm CRUD user/đổi role/tải CV ngoài hợp đồng backend.

**API:** mười endpoint admin được liệt kê trong OpenAPI: companies (list/approve/reject), jobs (list/hide/unhide), users (list/lock/unlock), stats.

**Nghiệm thu:** hành động nhạy cảm có xác nhận, hiển thị lỗi server và lý do; khóa recruiter không được mô tả là đã ẩn toàn bộ tin vì backend không làm vậy.

### T08 — Thông báo và SSE dùng chung [L]

- [ ] Bell, popover, badge số chưa đọc, trang danh sách với lọc unread/phân trang.
- [ ] Đọc một/đọc tất cả, điều hướng theo type/id/role, thông báo rỗng/lỗi.
- [ ] Route Handler SSE gọi backend bằng token server; reconnect/cleanup/fallback theo mục 5.3.
- [ ] Namespace Việt/Anh; backend đã trả title/body theo locale thì dùng dữ liệu đó.
- [ ] Bàn giao Bell cho Huấn gắn vào layout; thông báo trạng thái dẫn đúng route candidate/recruiter.

**API:** năm endpoint `/me/notifications*`. Không làm mất phân quyền bằng nhận token qua query string.

### T09 — Test phần Tuấn, hiệu năng và mobile [L]

- [ ] Test UI có tương tác, form công ty/tin, status transitions, internal notes, confirm admin, Bell/SSE lifecycle và async có mock API.
- [ ] Test recruiter sai company, candidate mở admin và conflict 409 ở tầng Web với mock; tích hợp thật kiểm cùng Huấn.
- [ ] Mobile/table pagination, loading/error/empty states, bàn phím và focus dialog.
- [ ] Chụp Lighthouse/Profiler trước-sau cho danh sách ứng viên hoặc dashboard, ghi lý do memo/dynamic import nếu sử dụng.

### T10 — Tài liệu phần Tuấn và bàn giao [M]

- [ ] Viết các file `docs/fe/{recruiter,admin,notifications,ui}.md`: luồng màn hình, API, quyền, pattern, test và ảnh minh họa.
- [ ] Gửi Huấn danh sách env/dependency/route/namespace cần cấu hình trước mỗi mốc tích hợp.
- [ ] Phối hợp backend cập nhật link email trạng thái sang chi tiết đơn sau khi route FE đã chốt; đây là việc bàn giao, không tự sửa backend trong PR FE.

## 8. Làm song song theo bốn mốc

Không đặt hạn ngày khi chưa có deadline. Mỗi mốc kết thúc bằng các PR nhỏ đã merge và một phiên kiểm tra chung.

| Mốc                              | Huấn làm                                             | Tuấn làm cùng lúc                                                 | Điều kiện kết thúc                                                                                          |
| -------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **M0 — Chốt nền tảng**           | H01; phần auth contract của H02; cấu hình i18n/token | T01; skeleton T02 trong subtree của Tuấn; đọc schema form T03/T04 | Helper/props/route/namespace được ghi rõ, PR nền tảng và UI tối thiểu merge, build/lint/typecheck chạy được |
| **M1 — Hai khu độc lập**         | Hoàn tất H02; H03–H05; khung H06                     | T02–T04 và T06, nối API thật sau H02                              | Public và recruiter dùng được với demo accounts; không còn cookie giả cho luồng thật                        |
| **M2 — Nghiệp vụ xuyên suốt**    | H06–H09                                              | T05, T07, T08                                                     | Candidate nộp → recruiter xử lý → candidate thấy kết quả; admin duyệt/ẩn/khóa hoạt động                     |
| **M3 — Hoàn thiện và phát hành** | H10–H12; tích hợp Bell vào phần mình                 | T09–T10; sửa lỗi phần mình                                        | Đủ mandatory + nâng cao, CI/checks đạt, responsive/SEO/coverage có bằng chứng, deploy dùng được             |

**Bắt đầu ngay mà không giẫm file:** Huấn tạo nhánh nền tảng và chỉ sửa phần mình; Tuấn tạo nhánh UI, chỉ sửa `components/ui/**`, `tests/components/**`, `docs/fe/ui.md`. Khi cần dependency, Tuấn báo Huấn. Tuấn có thể làm module backoffice với fixture trong test/story minh họa, nhưng chức năng chính khi bàn giao phải gọi dữ liệu thật; không merge trang vận hành bằng dữ liệu hardcode.

Các phụ thuộc bắt buộc:

- T03–T08 nối API protected sau khi H01/H02 có helper/session hoạt động. Trong lúc chờ, Tuấn viết form/component/test thuần.
- H03–H09 dùng component mới sau khi T01 bàn giao; không tự sửa UI chung để đỡ chờ.
- H04/H08 và T05 dùng chung quy tắc trạng thái từ shared, không import feature của nhau.
- Huấn tích hợp Bell sau T08; T08 không sửa root/provider của Huấn.
- H10 có thể thiết kế sớm nhưng nghiệm thu sau khi H04/H05 có dữ liệu thật.

## 9. Quy trình Git để hạn chế conflict

### 9.1. Nhánh và workspace

- `main` là nhánh mặc định và nguồn tích hợp, phải luôn build được.
- Mỗi người dùng clone riêng hoặc worktree riêng; **không dùng chung một working directory rồi cùng đổi branch**.
- Mỗi task hoặc một phần task lớn là một nhánh/PR: `feat/web-huan-foundation`, `feat/web-huan-candidate-profile`, `feat/web-tuan-ui`, `feat/web-tuan-recruiter-jobs`, `feat/web-tuan-admin-companies`.
- Không để cả hai cùng push vào một nhánh `dev`. Giữ `dev` cũ nếu cần; kế hoạch này tích hợp feature PR vào `main`. Nếu dùng `dev` để staging thì Huấn đồng bộ từ `main`, không phát triển tính năng trực tiếp ở đó.
- Không force push `main` hoặc nhánh của người khác. Không reset/checkout đè file chưa commit để xử lý conflict.

Ví dụ bắt đầu task, chạy tại gốc monorepo:

```powershell
git switch main
git pull --ff-only origin main
git switch -c feat/web-huan-candidate-profile
```

Tuấn làm tương tự với tên nhánh của mình. Trước khi switch/pull, bảo đảm thay đổi hiện tại đã commit hoặc lưu riêng an toàn.

### 9.2. PR và tích hợp

1. Commit theo tính năng, ví dụ `feat(web): add candidate profile wizard` hoặc `feat(web): add recruiter application review`.
2. PR ghi task ID, phạm vi file, API sử dụng, ảnh desktop/mobile, checks đã chạy và phụ thuộc PR khác.
3. Người kia review nghiệp vụ và điểm giao. Review không có nghĩa tự sửa file ngoài quyền sở hữu.
4. Chỉ merge khi PR phụ thuộc đã vào `main`; cập nhật nhánh từ `origin/main` và kiểm tra lại phần bị ảnh hưởng.
5. Huấn điều phối merge lần lượt các PR chạm nền tảng. Tuấn merge phần mình theo thứ tự đã chốt, tránh hai PR dùng hai phiên bản helper.
6. Nếu buộc sửa chéo owner, tách một PR chuẩn bị do owner làm và merge trước; cập nhật bảng phân công nếu chuyển hẳn quyền sở hữu.

**Nếu conflict xảy ra:** giữ bản sao/commit nhánh hiện tại, đọc cả hai thay đổi, để owner file xử lý cùng người bị ảnh hưởng. Không dùng `ours/theirs` cho toàn bộ file khi chưa hiểu phần bị bỏ. Sau giải quyết chạy lại checks liên quan và luồng tích hợp.

## 10. Quy ước UI/UX chung

- Public ưu tiên tìm việc: search nổi bật, card rõ vị trí/công ty/lương/địa điểm/kỹ năng/hạn nộp; không biến trang công khai thành dashboard.
- Candidate ưu tiên hoàn thành hồ sơ và theo dõi kết quả; recruiter ưu tiên tin và đơn cần xử lý; admin ưu tiên hàng chờ kiểm duyệt.
- Mọi màn có loading, empty, error, success và pending state. Không chỉ có giao diện khi API thành công.
- Filter/page đồng bộ URL, đổi filter về trang 1; dữ liệu phân trang đúng `meta`, limit không vượt 50.
- Mobile: menu và filter drawer, bảng có phương án card/cuộn hợp lý, thao tác chính không bị khuất. Trạng thái có nhãn chữ, không chỉ có màu.
- Form lỗi cạnh field, focus hợp lý; hành động phá hủy/thay đổi quan trọng có confirm và giải thích hậu quả.
- Ghi chú công khai/nội bộ phải tách nhãn; rút đơn giải thích không nộp lại được; tin đóng chỉ khóa nộp mới, không khóa xử lý đơn cũ.
- Không thêm nút cho chức năng API chưa có: reset mật khẩu email, lịch phỏng vấn, chat, xóa user, đổi role, sửa/xóa ghi chú nội bộ. Ghi thành đề xuất mở rộng riêng nếu cần.

## 11. Tiêu chí nghiệm thu toàn project

### 11.1. Các luồng hai người kiểm cùng nhau

| Luồng                                                                            | Người dẫn | Người đối chiếu                          |
| -------------------------------------------------------------------------------- | --------- | ---------------------------------------- |
| Recruiter đăng ký → admin duyệt → tạo và đăng tin → public thấy tin              | Tuấn      | Huấn kiểm auth/public/SEO                |
| Candidate tạo hồ sơ → upload CV → ứng tuyển → recruiter xem đúng snapshot/CV     | Huấn      | Tuấn kiểm danh sách và chi tiết đơn      |
| Recruiter đổi trạng thái → candidate xem timeline, Bell đổi số, nhận thông báo   | Tuấn      | Huấn kiểm session và UI candidate        |
| Candidate rút đơn → recruiter thấy kết quả → không nộp lại cùng tin              | Huấn      | Tuấn kiểm trạng thái recruiter           |
| Admin ẩn tin/thu hồi duyệt → public, sitemap và nút ứng tuyển cập nhật           | Tuấn      | Huấn kiểm cache/revalidate/noindex/404   |
| Admin khóa user → request protected thất bại, phiên và SSE được xử lý đúng       | Tuấn      | Huấn kiểm Auth.js và chuyển login        |
| Token hết hạn trong lúc upload/đổi trạng thái → không báo thành công giả         | Huấn      | Tuấn kiểm form backoffice                |
| Tin chỉ có vi → search en dẫn đúng vi; chuyển locale không tạo URL không tồn tại | Huấn      | Tuấn kiểm form dịch và link notification |

### 11.2. Bao phủ yêu cầu môn học

| Yêu cầu                                                    | Người chịu trách nhiệm chính                             | Bằng chứng cần có                                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Strict TS, generic, utility type, type guard, shared types | Huấn; Tuấn áp dụng trong module mình                     | Code và giải thích trong báo cáo                                                        |
| Cấu trúc feature, ≥ 2 generic hooks                        | Huấn                                                     | Hook có nơi dùng thực tế và test                                                        |
| React pattern                                              | Tuấn                                                     | Modal Compound Component hoàn chỉnh, lý do chọn                                         |
| Redux + Context, draft nhiều bước                          | Huấn                                                     | Draft hoạt động qua bước/reload, phân biệt state server/client                          |
| Dynamic import, memo có lý do, danh sách ≥ 200 dòng        | Tuấn phụ trách backoffice; Huấn phụ trách public         | Pagination/virtualization phù hợp, Lighthouse/Profiler trước-sau                        |
| ≥ 15 test, unit/component/async mock API                   | Cả hai, Huấn tổng hợp                                    | Mục tiêu khoảng ≥ 20 test có ý nghĩa mỗi người, không tính số lượng thay cho chất lượng |
| Coverage ≥ 50% logic chính                                 | Huấn cấu hình; mỗi người chịu phần mình                  | Include auth/API/profile/recruiter/admin/notification logic, không chỉ thư mục base     |
| Auth, RBAC nhiều lớp                                       | Huấn nền tảng; Tuấn backoffice                           | Proxy + server checks + xử lý lỗi backend; kiểm truy cập bằng URL trực tiếp             |
| SEO và render riêng từng trang                             | Huấn                                                     | Bảng render, metadata, JSON-LD, sitemap, OG, canonical/hreflang                         |
| CV PDF ≤ 5 MB, quyền tải                                   | Huấn upload; Tuấn tải từ đơn                             | Kiểm client + lỗi server; admin không có nút tải CV                                     |
| Ba nâng cao: gợi ý, thông báo, Việt/Anh                    | Huấn gợi ý/i18n nền; Tuấn thông báo; cả hai dịch feature | Luồng thật chạy với dữ liệu backend                                                     |
| Responsive, env mẫu, commit, deploy                        | Cả hai; Huấn điều phối                                   | Ảnh mobile, README/env không secret, lịch sử commit và URL deploy                       |

### 11.3. Checks trước merge

Chạy ở gốc monorepo; cài dependencies chỉ tại đây. Mỗi người chạy test module khi phát triển, bộ checks FE đầy đủ chạy trước merge/release:

```powershell
npm run build:shared
npm run format:check -w @ltwnc/web
npm run lint -w @ltwnc/web
npm run typecheck -w @ltwnc/web
npm run test:coverage -w @ltwnc/web
npm run build -w @ltwnc/web
```

Build/typecheck không thay cho kiểm thử nghiệp vụ. Test mock không thay cho phiên tích hợp với backend thật. Không chạy build/typegen đồng thời trên cùng thư mục `.next`.

### 11.4. Definition of Done cho từng task

- [ ] Hoàn thành UI desktop/mobile, cả loading/empty/error/pending.
- [ ] Gọi API thật đúng response/schema/role; không dùng dữ liệu hardcode cho chức năng chính.
- [ ] Kiểm quyền ở server với chức năng private; không lộ token/dữ liệu riêng qua cache hoặc props.
- [ ] Có chuỗi Việt/Anh và link locale đúng.
- [ ] Có test phù hợp, checks đạt, ghi kết quả trong PR.
- [ ] Chỉ sửa file thuộc phạm vi; file chung có owner xử lý.
- [ ] Tài liệu module và ảnh minh họa được cập nhật; PR đã review và merge.

## 12. Điểm cần phối hợp với backend, không tự đưa vào phạm vi FE

- Nếu cần admin đọc toàn bộ nội dung tin nháp/bị ẩn để kiểm duyệt: hiện response danh sách admin chưa có đầy đủ nội dung, cần đề xuất endpoint/response bổ sung.
- Nếu cần danh sách tất cả ứng viên của công ty có tìm kiếm: hiện API theo từng tin; thiết kế ban đầu dùng luồng theo tin.
- Nếu cần lịch phỏng vấn ngày/giờ/link meeting: hiện chỉ có trạng thái INTERVIEW và lời nhắn; không mô tả như đã có lịch hẹn.
- Link email trạng thái hiện về trang chủ locale; gửi route chi tiết đơn đã chốt cho người phụ trách backend cập nhật.
- Triển khai cần thống nhất `FRONTEND_URL`, Google callback, `REVALIDATE_URL`/secret và khả năng giữ kết nối SSE của môi trường hosting; secret chỉ đặt trong env.

**Cách sử dụng tài liệu:** chọn task chưa làm, tạo nhánh theo người/task, ghi phụ thuộc trong PR và cập nhật checkbox sau nghiệm thu. Khi phạm vi thay đổi, cập nhật owner và hợp đồng trước khi hai người cùng bắt tay sửa.
