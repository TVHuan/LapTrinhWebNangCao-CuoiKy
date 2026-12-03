# Render, SEO và cache

## Chiến lược render

| Trang                        | Render                                 | Dữ liệu                                                              |
| ---------------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| `/`                          | Static redirect                        | Về `/vi`                                                             |
| `/{locale}`                  | SSG + revalidate 300 giây              | Việc mới, công ty, meta từ API công khai                             |
| `/{locale}/jobs`             | SSR                                    | Filter/sort/page trên URL; 12 kết quả mỗi trang                      |
| `/{locale}/jobs/[slug]`      | ISR theo yêu cầu, 300 giây             | `generateStaticParams` trả mảng rỗng; slug mới được tạo khi truy cập |
| `/{locale}/companies`        | SSR                                    | Từ khóa/ngành/địa điểm/page trên URL                                 |
| `/{locale}/companies/[slug]` | SSR, detail data cache 300 giây        | Danh sách tin của công ty phân trang riêng                           |
| Candidate/account            | Dynamic, noindex, no-store             | Kiểm user/role ở server                                              |
| Auth                         | Noindex; form server actions           | Không cache phiên                                                    |
| Sitemap                      | Dynamic route, API data cache 300 giây | Chỉ các bản dịch backend trả về                                      |

Không bật `cacheComponents` cho toàn app: dùng render/caching tiêu chuẩn của Next 16 để giữ trang private đơn giản. Chi tiết việc tách cá nhân hóa qua `getJobContext` Server Action từ Client Component, không gọi `auth()` trong phần public cache. Header public cũng tải user riêng phía client. Không cache `isSaved`, `hasApplied`, CV hoặc token vào HTML chung.

## SEO

- Canonical và hreflang dựa trên `canonicalSlug`/`alternates` thật. Slug cũ redirect 308 ở Proxy trước khi loading boundary stream HTTP 200; Proxy đọc thêm public canonical từ API cho detail GET, chấp nhận một lượt gọi để bảo đảm status redirect đúng; page vẫn kiểm lại canonical; locale không có bản dịch nhận 404.
- Link kết quả search theo `job.locale` và `company.locale`, kể cả nội dung vi được trả trong giao diện en.
- Proxy trả rewrite 404 trước khi stream cho detail không tồn tại/không có bản dịch; kèm `X-Robots-Tag: noindex, follow`. Lỗi API 503/network không được chuyển thành 404. HTTP smoke đã xác nhận status thực, không chỉ giao diện lỗi.
- Chi tiết có nút chuyển ngôn ngữ theo slug thật. Nút đổi locale chung trở về trang chủ locale mới để không tạo URL dịch không tồn tại.
- JSON-LD dùng `buildJobPostingJsonLd` và `serializeJsonLd` từ shared; không nhúng JobPosting cho tin hết hạn/đã đóng. HTML mô tả chỉ lấy từ trường `*Html` backend đã làm sạch.
- Open Graph image ở `app/opengraph-image.tsx`; brand icon ở `app/icon.svg`.
- `/sitemap.xml` lấy `/seo/sitemap`, sinh URL và alternates cho job/company. API lỗi thì sitemap không được thay bằng danh sách rỗng giả thành công.
- `/robots.txt` chặn api/auth/khu riêng. Metadata private có `noindex`; robots không phải cơ chế bảo mật.

## Webhook

`POST /api/revalidate`, header `x-revalidate-secret`, body `{ "tags": [...] }`. Secret so sánh bằng `timingSafeEqual`; payload tối đa 16 KB, 1–100 tag được whitelist. Gọi `revalidateTag(tag, { expire: 0 })` theo tài liệu Next được cài để không phục vụ stale khi admin ẩn tin. Entity tag cũng mở rộng sang list tag vì cached detail gắn list tag; cách này rộng hơn nhưng nhất quán cho mọi bản dịch/tên công ty. TTL 300 giây làm dự phòng khi webhook lỗi.

## Bằng chứng và phần còn lại

Build production đã kiểm tra trong môi trường local. API smoke kiểm sitemap và job detail. Đã quan sát desktop/mobile 390px bằng browser; kiểm DOM không tràn ngang. Đã có React Profiler và kiểm phân trang với fixture 240 tin, xem phần dưới. Rich Results Code test đã đạt (xem phần cuối); Lighthouse trước/sau và xác minh URL production chưa thực hiện; không ghi điểm Lighthouse ước lượng. Cần domain công khai và dữ liệu có CV thật để nghiệm thu release đầy đủ.

## Danh sách lớn: phép đo có kiểm soát

Chạy `npm run test:performance -w @ltwnc/web`. Harness dùng **cùng JobCard production và 240 bản ghi fixture**, so sánh render toàn bộ với render trang 12 card + pagination. Đo 5 lượt luân phiên sau warmup, lưu raw samples và trung vị trong `evidence/list-profiler.json`. Component test kiểm tổng 240, giữ filter lặp trên URL và truy cập được 12 bản ghi cuối.

Comparator render toàn bộ chỉ tồn tại trong test, không phải phiên bản cũ từng đưa lên production. Thời gian React Profiler đo ở Vitest/jsdom, không đại diện thời gian tải mạng, Chrome/Lighthouse hoặc Core Web Vitals. Vì trang thực chỉ render 12 card, chưa có bằng chứng cần memo hóa từng JobCard hay tải thêm thư viện virtualization cho public list.

Kiểm tích hợp bổ sung bằng `node apps/web/scripts/smoke-large-list.mjs`: tạo/tái sử dụng 240 tin thuộc công ty QA riêng qua API thật, duyệt đủ 20 trang và 240 ID khác nhau, kiểm HTML trang cuối có đúng 12 card và liên kết locale vi từ tìm kiếm en. Browser cũng kiểm trang 20 → 19 giữ query. Script kiểm thiếu bản dịch trả HTTP 404 và tin mới đóng có noindex/không JobPosting sau revalidate, rồi đóng toàn bộ tin QA và thu hồi duyệt công ty, không xóa dữ liệu. Bằng chứng: `evidence/large-api-list.json`. Thêm `--inspect` để dừng chờ kiểm browser trước cleanup, nhấn Enter để tiếp tục.

## Google Rich Results

Đã lấy JSON-LD từ trang job QA thật và đưa vào HTML tối thiểu ở `evidence/jobposting-input.html`, chạy Code mode trên công cụ Google. Kết quả: một JobPosting hợp lệ, không có lỗi nghiêm trọng; ba cảnh báo không bắt buộc cho streetAddress/addressLocality/postalCode do dữ liệu backend chưa có. Không tự bịa địa chỉ để xóa cảnh báo. `evidence/rich-results.json` ghi kết quả, hash input và URL kết quả (có thể hết hạn). Đây là kiểm tra cấu trúc mã, không thay cho kiểm URL production, chính sách nội dung hiển thị hoặc bảo đảm xuất hiện rich result.
