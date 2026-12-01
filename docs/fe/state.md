# State, hồ sơ và nghiệp vụ ứng viên

## Phân chia state

- Backend là nguồn dữ liệu hồ sơ đã lưu, CV, đơn, saved/recommended jobs. Server Components tải dữ liệu; mutation thành công revalidate đúng khu.
- Redux Toolkit `profileDraft` là nguồn dữ liệu nháp form nhiều bước. `ProfileEditor` đọc selector, hydrate từ localStorage sau hydration, dùng generic `update<K extends Step>` để giữ đúng type từng bước. Không có auth slice chứa token.
- Context giữ locale và namespace dịch; theme provider có sẵn vẫn được giữ. Filter/page nằm trên URL, không đưa vào Redux.
- State component chỉ giữ bước đang mở, pending, feedback và search kỹ năng. `useTransition`/`useActionState` chống submit lặp.

## Nháp và form

Key `internpath:profile:v1:{userId}`, payload có version/userId/steps. Zod kiểm cấu trúc khi đọc, bỏ JSON lỗi/khác tài khoản/khác version. Nháp được ghi khi sửa field và giữ qua chuyển bước/reload; account mới không thấy nháp account cũ. Storage không có token hoặc URL tải CV. Không tự xóa nháp của tài khoản khác.

Mỗi PUT gửi đầy đủ bước qua shared schemas: basic, education ít nhất một dòng, skills mức 1–5 không trùng, projects có thể rỗng. Tháng `YYYY-MM`, ngày sinh `YYYY-MM-DD`, GPA hỗ trợ số thập phân. Saved response thay nguồn server state trước khi xóa draft bước tương ứng, tránh field trở về giá trị cũ. Lỗi field có nhãn và focus vào field đầu tiên. Tiến độ hiển thị từ response đã lưu, không đếm nháp như dữ liệu server. Trong lúc lưu, fieldset và nút chuyển bước bị khóa để không xóa mất phần chỉnh sửa mới khi response đến.

Focus lỗi chỉ chạy sau khi pending kết thúc để trường đã được mở khóa. Địa điểm, giới thiệu và mô tả dự án có lỗi liên kết bằng `aria-describedby`; lỗi phần tử `techStack` được đưa về ô công nghệ tương ứng. Browser local xác nhận công nghệ 51 ký tự bị từ chối, focus đúng ô và lưu dự án rỗng thành công qua API thật; không ghi dự án thử lỗi vào database.

CV: kiểm PDF/đuôi/dung lượng ≤5MB phía Web, backend vẫn kiểm magic bytes và quyền. Server Actions cho request tối đa 6 MB để chứa PDF 5 MB và multipart overhead; khi deploy cần kiểm giới hạn body của hosting. CV/ảnh được kiểm dung lượng ngay trên trình duyệt trước gửi, và kiểm lại ở Server Action. Tối đa 5 CV được kiểm ở API và disable upload UI. Đặt mặc định/xóa mềm; giải thích đơn cũ vẫn giữ CV. Download luôn lấy signed link mới, không lưu URL 60 giây vào state lâu dài.

Ứng tuyển: chọn sẵn CV mặc định, thư tối đa 3.000 ký tự; xác nhận trước nộp, pending chặn gửi trùng. `PROFILE_INCOMPLETE` có CTA tới bước còn thiếu và giữ `returnTo` về đúng tin. Chi tiết việc tải điểm khớp/kỹ năng khớp và trạng thái nhận đơn mới nhất riêng với HTML cache công khai. Duplicate/closed/conflict không hiển thị success. Sau nộp chuyển route chi tiết đơn. Rút đơn có dialog cảnh báo không được nộp lại. Timeline chỉ dùng response candidate, không có internal notes.

`ActionForm` chặn native reset khi action trả lỗi để giữ CV đã chọn, thư giới thiệu và tệp upload cho lần thử lại. Chỉ cho reset khi response xác nhận thành công; trường nhập khóa trong lúc pending và focus chuyển tới thông báo lỗi sau khi mở khóa. Không đưa nội dung thư/tệp vào Redux hoặc storage. Nút xác nhận nộp đơn dùng màu hành động chính; màu nguy hiểm dành cho rút đơn/xóa CV.

## Hai generic hooks có nơi dùng

Tổng quan ứng viên ưu tiên một hành động tiếp theo: hồ sơ chưa đủ thì tới đúng bước còn thiếu; hồ sơ đủ nhưng chưa có CV thì tới upload; đã có CV nhưng chưa ứng tuyển thì tới việc phù hợp. Không bắt buộc hoàn thành dự án để mở các hành động này. Trang CV và đơn ứng tuyển dùng lời giải thích trống theo ngữ cảnh, không gợi ý bộ lọc khi màn hình không có bộ lọc.

- `useDebounce<T>` giảm lọc danh mục kỹ năng khi người dùng gõ; vẫn dùng kiểu generic gốc và test fake timers.
- `usePagination<T>` chia danh mục kỹ năng ở client thành nhóm 8 để không render tất cả checkbox cùng lúc. Danh sách jobs/applications dùng pagination server đúng `meta`, không dùng hook này để suy ra tổng backend.

`ProfileEditor` được dynamic import chỉ ở route hồ sơ. Không thêm memo tùy ý cho danh sách 12 card nhỏ. Test profile tương tác kiểm chuyển bước, remount khôi phục nháp, account isolation, education/skill, field feedback và giá trị sau save. Danh sách 240 tin đã có component test cho trang đầu/trang cuối và React Profiler so sánh có kiểm soát; xem `evidence/list-profiler.json`. Đây là fixture trong test, không phải dữ liệu hardcode trong UI vận hành. Chưa có Lighthouse trước/sau trên trình duyệt hoặc domain production.

## Form xác thực và tài khoản

Tên/email/công ty và lựa chọn ngôn ngữ được giữ khi server trả lỗi. Nhãn truy cập độc lập với thông báo lỗi; lỗi liên kết qua `aria-describedby`, focus sau khi pending kết thúc. Form khóa trong khi gửi để tránh mất dữ liệu do sửa song song. Không ghi mật khẩu vào Redux/localStorage. Tài khoản giữ lựa chọn ngôn ngữ bằng cách chặn native reset ở form profile; avatar/password vẫn có luồng reset riêng.
