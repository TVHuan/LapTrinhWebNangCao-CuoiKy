# Auth và hợp đồng API frontend

Phạm vi Huấn; không thay đổi controller/schema backend. Dùng `AuthUser`, `AuthResponse`, `UserRole` và schema từ `@ltwnc/shared`.

## Phiên đăng nhập

`src/auth.ts` dùng Auth.js v5 JWT strategy: Credentials gọi `/auth/login`; Google gửi `account.id_token` tới `/auth/oauth/google` để backend kiểm chữ ký. Backend token nằm trong cookie JWT được Auth.js mã hóa, HttpOnly; Redux/localStorage không chứa token.

`auth()` chỉ dùng server. Trường `session.backend` chỉ dành cho server và tuyệt đối không được truyền toàn bộ session vào Client Component. Route `/api/auth/session` loại bỏ `backend`; POST update session từ trình duyệt bị chặn, nên client không thể chèn cặp token giả. Đổi mật khẩu dùng `updateSession` ở Server Action.

JWT refresh khi access token còn dưới 60 giây. Một promise cho mỗi refresh token gộp request đồng thời; kết quả giữ ngắn 5 giây, backend còn có grace period. `proxy.ts` dùng wrapper `auth` để ghi cookie đã xoay vào response. Server layout/action luôn gọi lại `requireUser`; backend vẫn là nguồn xác thực cuối. Refresh thất bại chuyển login; 429/khóa tài khoản có thông báo riêng.

Sau `signIn` không gọi `auth()` trong cùng request để đọc cookie vừa ghi. Chuyển qua `/{locale}/auth/continue`, đọc phiên ở request mới rồi chuyển theo role. `returnTo` chỉ cho URL nội bộ vi/en, chặn host ngoài, ký tự điều khiển, backslash và encoded slash.

Logout gửi `{ refreshToken }` kèm access token rồi xóa cookie Auth.js. Khi backend mất kết nối, cookie local vẫn được xóa; việc thu hồi backend chưa được đảm bảo trong trường hợp này. Logout-all phải thu hồi thành công trước khi chuyển login.

## Helper cho Tuấn

```tsx
import { requireUser } from '@/lib/auth/require-user';
import { apiData, apiPage, apiVoid } from '@/lib/api/server';

const { user, token } = await requireUser(['RECRUITER'], 'vi');
const company = await apiData('/recruiter/company', { token, locale: 'vi' });
const jobs = await apiPage('/recruiter/jobs?page=1&limit=12', { token });
await apiVoid('/auth/logout-all', { token, method: 'POST' });
```

- `apiData<T>()` đọc `{ data }`; `apiPage<T>()` giữ `{ data, meta }`; `apiVoid()` nhận 204 không parse JSON.
- `ApiOptions`: `method`, JSON `body` hoặc `FormData`, `token`, `locale`; mặc định `no-store`, timeout 15 giây.
- Khi upload, truyền `FormData` có field `file`; không tự đặt `Content-Type` multipart.
- `ApiRequestError` giữ `statusCode`, `code`, `message`, `details`, `requestId`. Đọc `details[].field` để gắn lỗi form. Không gửi nguyên token/request header vào UI/log.
- Cache công khai phải opt-in bằng `revalidate`/`tags`. Có token thì helper luôn bỏ cache dù caller truyền revalidate.
- `getMeta(locale)` tải skills/industries/locations. `roleHome`, `href`, `safeReturnTo` ở `lib/routes.ts`.
- `getMessages(locale)` đăng ký common/auth/public/candidate/account/recruiter/admin/notifications/ui. Namespace Tuấn chưa tồn tại được trả `{}`; thêm file vi/en của Tuấn thì loader tự đọc. `useLocale()` cung cấp `locale`, từ điển chung `t`, và `messages` theo namespace.

## Cấu hình và kiểm thử

Copy `apps/web/.env.example` thành `.env.local`, đặt `AUTH_SECRET` ngẫu nhiên tối thiểu 32 byte và `API_URL`. Google tùy chọn: đặt ID/secret, callback `http://localhost:3000/api/auth/callback/google`; backend `GOOGLE_CLIENT_ID` phải cùng client.

Test: `tests/auth/*`, `tests/platform/api-server.test.ts`, `tests/candidate/actions.test.ts`, `tests/account/actions.test.ts`. Kiểm thử mock bao gồm refresh sớm/đồng thời/thất bại, ranh giới session, 401/403/409/429, JSON/multipart/204, RBAC và đổi mật khẩu cập nhật token. Luồng login/profile/save/unsave được kiểm thêm trên browser với Nest và PostgreSQL thật; xem `release.md`.
