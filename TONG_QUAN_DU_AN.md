# DocShare — Tổng quan dự án và các phân hệ chức năng

*Cập nhật: 30/11/2026. Mô tả theo mã nguồn và ghi chú bàn giao hiện tại; chức năng đã triển khai trong source không đồng nghĩa đã được triển khai hoặc kiểm thử với dịch vụ production.*

## 1. Giới thiệu dự án

**DocShare** là ứng dụng web chia sẻ tài liệu và hỗ trợ học tập. Người dùng có thể đăng tải, tìm kiếm, lưu tài liệu, tổ chức bộ sưu tập, học tập trong nhóm riêng tư và sử dụng AI để hỏi đáp về nội dung tài liệu.

Dự án kết hợp ba nhóm nghiệp vụ chính:

- **Quản lý và chia sẻ tài liệu:** quản lý tệp, danh mục, tìm kiếm, kiểm duyệt và quyền truy cập.
- **Tổ chức học tập và tương tác:** bộ sưu tập, theo dõi, thông báo, nhóm học tập, thảo luận và nhắn tin riêng với người dùng/admin.
- **Hỗ trợ bằng AI:** chat, lịch sử hội thoại, tìm kiếm web và hỏi đáp nhiều tài liệu có trích dẫn.

Mục tiêu là giúp người học tìm đúng tài liệu, quản lý tài nguyên cá nhân, trao đổi trong nhóm và tra cứu nội dung có nguồn để kiểm tra lại.

## 2. Đối tượng sử dụng và phân quyền

| Đối tượng | Khả năng chính |
|---|---|
| Khách chưa đăng nhập | Xem danh sách, thông tin tài liệu công khai, hồ sơ công khai, bộ sưu tập công khai qua liên kết và các trang hướng dẫn |
| Người dùng đăng nhập | Quản lý hồ sơ, đăng tải tài liệu, lưu/tải tài liệu theo quyền và hạn mức, bình luận, đánh giá, sử dụng AI, quản lý bộ sưu tập và tham gia nhóm |
| Người dùng VIP | Sử dụng quyền lợi gói VIP theo cấu hình hệ thống; VIP là gói tài khoản, không phải quyền quản trị |
| Quản trị viên hệ thống | Quản lý người dùng, danh mục, kiểm duyệt tài liệu, xử lý báo cáo và xem thống kê |
| Chủ nhóm — OWNER | Quản lý nhóm, thành viên, phân quyền, chuyển chủ sở hữu và xóa nhóm |
| Quản lý nhóm — MANAGER | Hỗ trợ quản lý hoạt động nhóm theo quyền được cấp; không có toàn bộ quyền của chủ nhóm |
| Thành viên nhóm — MEMBER | Đọc tài liệu được chia sẻ, tham gia thảo luận và thao tác trong phạm vi quyền thành viên |

**Lưu ý về quyền:** quyền quản trị hệ thống không tự cấp quyền vào nhóm riêng tư hoặc sửa bộ sưu tập cá nhân của người khác. Từng API kiểm tra quyền phù hợp với đối tượng đang được truy cập.

## 3. Kiến trúc và công nghệ

Ứng dụng gồm frontend, backend API và cơ sở dữ liệu PostgreSQL. Backend kết nối các dịch vụ lưu trữ, AI, email và thanh toán khi được cấu hình.

| Thành phần | Công nghệ / vai trò |
|---|---|
| Frontend | React, Vite, React Router, Tailwind CSS |
| Giao tiếp API | Axios, xác thực bằng JWT |
| Backend | Node.js, Express |
| Cơ sở dữ liệu | PostgreSQL, Prisma ORM và migration |
| Lưu trữ tệp | Cloudinary; backend có cơ chế phục vụ tệp với kiểm tra quyền |
| Xử lý ảnh bìa | Sharp, chuẩn hóa ảnh trước khi lưu và phục vụ |
| Đọc văn bản tài liệu | pdf-parse, Mammoth; bộ đọc riêng cho TXT |
| AI | Gemini; Groq là phương án dự phòng trong luồng chat hiện có |
| Tìm kiếm web | Tavily kết hợp Gemini để tổng hợp nội dung |
| Email | Nodemailer qua SMTP |
| Đăng nhập Google | OAuth thông qua Passport; tùy chọn theo cấu hình |
| Thanh toán | SePay, webhook xác nhận giao dịch |
| Kiểm thử | Node test runner, Playwright, PostgreSQL tạm và ESLint |

Luồng xử lý cơ bản: **Trình duyệt → API backend → kiểm tra xác thực/quyền/hạn mức → PostgreSQL hoặc dịch vụ liên quan → trả dữ liệu cho giao diện.**

## 4. Phân hệ tài khoản và hồ sơ

### Chức năng đã có

- Đăng ký tài khoản, xác minh email bằng OTP và gửi lại mã xác minh.
- Đăng nhập bằng tài khoản/mật khẩu hoặc Google khi cấu hình OAuth hợp lệ.
- Quên mật khẩu, nhận liên kết đặt lại mật khẩu qua email.
- Hỗ trợ tài khoản Google đã xác minh thiết lập mật khẩu riêng qua luồng quên mật khẩu.
- Xem và cập nhật thông tin hồ sơ được API hỗ trợ, thay ảnh đại diện.
- Đổi mật khẩu.
- Xem hồ sơ công khai của người dùng khác.
- Xem thông tin gói tài khoản và mức sử dụng khi cơ chế quota được bật.

### Quy tắc chính

- Các chức năng cá nhân yêu cầu đăng nhập.
- Có giới hạn tần suất đối với các thao tác xác thực và gửi email.
- Gửi email được xác nhận khi SMTP chấp nhận; điều này không bảo đảm thư đã nằm trong Inbox.

## 5. Phân hệ tài liệu

### 5.1. Khám phá và tìm kiếm

- Trang chủ giới thiệu tài liệu và danh mục từ API thật.
- Danh sách tài liệu có tìm kiếm, lọc, sắp xếp và phân trang.
- Gợi ý tìm kiếm theo tiêu đề hoặc mô tả.
- Hiển thị dạng lưới hoặc danh sách.
- Trang chi tiết hiển thị thông tin tài liệu và các thao tác được phép.

### 5.2. Đăng tải và quản lý

- Tải lên tệp và nhập thông tin mô tả, danh mục.
- Chọn quyền hiển thị công khai hoặc riêng tư.
- Xem danh sách tài liệu của mình.
- Chỉnh sửa thông tin hoặc cập nhật tài liệu theo quyền.
- Thêm, thay hoặc xóa ảnh bìa riêng.
- Chuyển tài liệu vào thùng rác, khôi phục hoặc xóa vĩnh viễn theo quyền.

### 5.3. Sử dụng và tương tác

- Xem trước hoặc tải xuống qua API có kiểm tra quyền.
- Lưu/bỏ lưu tài liệu vào danh sách cá nhân.
- Xem và quản lý lịch sử tải xuống.
- Bình luận, xóa bình luận theo quyền.
- Đánh giá tài liệu.
- Báo cáo tài liệu vi phạm.
- Mở AI Chat từ trang chi tiết tài liệu.

### 5.4. Quyền truy cập và kiểm duyệt

- Tài liệu công khai cần đáp ứng trạng thái duyệt và điều kiện hiển thị của hệ thống.
- Tài liệu riêng tư không xuất hiện trong danh sách tìm kiếm công khai.
- Tài liệu riêng có thể được chủ tài liệu cấp quyền thông qua nhóm học tập.
- Chi tiết, tệp, ảnh bìa, tài liệu đã lưu và AI đều có kiểm tra quyền tương ứng.
- Xem trước/tải xuống có thể chịu hạn mức; giao diện không tự mở xem trước khi vừa vào trang chi tiết.

## 6. Phân hệ bộ sưu tập — Phần 1 mở rộng

Bộ sưu tập dùng để tổ chức nhiều tài liệu theo môn học, chủ đề hoặc nhu cầu cá nhân.

### Chức năng đã có

- Tạo, sửa tên/mô tả và xóa bộ sưu tập.
- Đặt bộ sưu tập riêng tư hoặc công khai qua liên kết.
- Thêm tài liệu từ tài liệu của mình hoặc tài liệu đã lưu.
- Thêm tài liệu vào bộ ngay tại trang chi tiết tài liệu.
- Bỏ tài liệu khỏi bộ và thay đổi thứ tự tài liệu.
- Tìm tài liệu trong bộ theo tên/mô tả.
- Sao chép liên kết bộ công khai.
- Theo dõi/bỏ theo dõi bộ công khai của người khác.
- Tab **Của tôi** và **Đang theo dõi**.

### Quy tắc chính

- Chỉ chủ bộ được chỉnh sửa bộ cá nhân.
- Công khai bộ không tự cấp quyền đọc các tài liệu bên trong.
- Xóa bộ hoặc gỡ tài liệu khỏi bộ không xóa tài liệu gốc.
- Bộ chuyển riêng tư sẽ không lộ tên/nội dung cho người đang theo dõi nhưng không có quyền.
- Danh sách bộ và nội dung bộ hiện chưa phân trang; chưa có trang khám phá tất cả bộ công khai.

## 7. Phân hệ theo dõi và thông báo

### Theo dõi người dùng

- Theo dõi/bỏ theo dõi người dùng khác.
- Xem danh sách và số lượng người theo dõi/đang theo dõi trên hồ sơ.
- Theo dõi lại hoặc bỏ theo dõi từ danh sách.
- Không cho tự theo dõi chính mình.

### Theo dõi bộ sưu tập và nhận thông báo

- Theo dõi bộ độc lập với theo dõi tác giả.
- Khi bộ đang theo dõi được thêm tài liệu, người theo dõi đủ quyền đọc có thể nhận thông báo.
- Chuông hiển thị số thông báo chưa đọc và danh sách thông báo.
- Đánh dấu tất cả đã đọc.
- Kiểm tra lại quyền khi đọc thông báo; nội dung không còn được phép xem sẽ bị ẩn tên và liên kết.

Thông báo hiện ở trong ứng dụng, cập nhật bằng polling mỗi 30 giây, khi focus cửa sổ hoặc mở chuông. Chưa có WebSocket, thông báo đẩy hệ điều hành hay email cho hoạt động bộ sưu tập.

## 8. Phân hệ nhóm học tập — Phần 2 mở rộng

Nhóm học tập là không gian riêng tư để nhiều tài khoản chia sẻ tài liệu và trao đổi.

### 8.1. Quản lý nhóm và thành viên

- Tạo, sửa thông tin và xóa nhóm.
- Mời bằng email của tài khoản đã đăng ký, đang hoạt động và đã xác minh.
- Nhận, chấp nhận, từ chối hoặc hủy lời mời; lời mời có hiệu lực 7 ngày.
- Phân quyền OWNER, MANAGER và MEMBER.
- Đổi vai trò, đưa thành viên ra khỏi nhóm và rời nhóm.
- Chuyển chủ sở hữu; chủ nhóm phải chuyển quyền trước khi rời.

### 8.2. Tài liệu và bộ sưu tập nhóm

- Chia sẻ tài liệu công khai đã duyệt hoặc tài liệu riêng đã duyệt do mình sở hữu.
- Chỉ chủ tài liệu có thể cấp quyền đọc tài liệu riêng cho nhóm.
- Tạo bộ sưu tập trong nhóm, thêm các tài liệu đang được chia sẻ trong chính nhóm đó.
- Bộ sưu tập nhóm độc lập với bộ cá nhân và không có liên kết công khai.
- Gỡ chia sẻ hoặc xóa nhóm không xóa tài liệu gốc.

### 8.3. Thảo luận và thông báo

- Đăng bài thảo luận trong nhóm.
- Xem thảo luận theo trang, 20 bài/trang.
- Tác giả hoặc người có quyền quản lý được xóa bài theo quy định.
- Nhận thông báo hoạt động qua chuông hiện có.

### 8.4. Thu hồi quyền

- Rời nhóm hoặc bị đưa ra khỏi nhóm sẽ mất quyền đọc chỉ được cấp qua nhóm đó.
- Quyền đọc tệp, xem tài liệu đã lưu và sử dụng chat liên quan đều được kiểm tra lại.
- Nếu vẫn được cấp quyền qua nhóm khác hoặc là chủ tài liệu, quyền hợp lệ đó vẫn có hiệu lực.
- Đổi tài liệu sang riêng tư không tự hủy quyền đã chủ động cấp cho nhóm; cần gỡ chia sẻ để thu hồi.

Lời mời hiện nằm trong ứng dụng, không gửi email. Thảo luận chưa cập nhật thời gian thực; các danh sách nhóm/thành viên/tài liệu/bộ nhóm chưa phân trang.

## 9. Phân hệ AI

### 9.1. AI Chat và hỏi đáp một tài liệu

- Chat với trợ lý AI trên trang riêng.
- Mở hội thoại gắn với một tài liệu từ trang chi tiết.
- Sử dụng nội dung trích xuất và thông tin tài liệu trong luồng hỏi đáp.
- Lưu hội thoại theo tài khoản, mở lại sau khi tải lại trang.
- Tìm theo tên, đổi tên, xóa hội thoại và tải tin nhắn cũ.
- Kiểm tra quyền tài liệu khi đọc hoặc gửi tiếp hội thoại liên quan.
- Có timeout, xử lý lỗi, chống ghi trùng yêu cầu trong luồng hội thoại đã lưu.

Chat thông thường và chat một tài liệu không tương đương cơ chế trích dẫn của hỏi đáp bộ sưu tập bên dưới.

### 9.2. Web Search

- Nhập từ khóa và tìm nguồn web bằng Tavily.
- Gemini tổng hợp câu trả lời từ kết quả tìm kiếm.
- Hiển thị nguồn và trích dẫn để mở kiểm tra.
- Hỗ trợ trạng thái tải, hủy yêu cầu, lỗi và trường hợp không có kết quả.
- Có xác thực, hạn mức, timeout và cache theo cơ chế riêng của Web Search.

### 9.3. Hỏi đáp nhiều tài liệu trong bộ sưu tập — Phần 3, bản đầu

- Chỉ chủ bộ cá nhân có thể sử dụng mục **Hỏi AI về bộ sưu tập**.
- Chọn từ 1 đến 8 tài liệu và nhập câu hỏi tối đa 4.000 ký tự.
- Đọc PDF có văn bản, DOCX và TXT; chia nội dung thành các đoạn có phần chồng lặp.
- Tìm đoạn liên quan theo từ khóa đã chuẩn hóa tiếng Việt; gửi các đoạn được chọn cho Gemini.
- Trả câu trả lời cùng đoạn trích, tên tài liệu và liên kết nguồn.
- PDF có số trang trích xuất được; DOCX/TXT dùng số đoạn, không tạo số trang giả.
- Kiểm tra lại quyền, thành viên trong bộ và phiên bản nội dung trước khi gọi AI và trả kết quả.
- Báo riêng tệp không đọc được; không dùng mô tả tài liệu để giả làm nội dung nguồn.
- Trả lời thành công dùng quota AI hiện có; lỗi hoặc không có nguồn phù hợp được hoàn lượt đã giữ chỗ.

**Giới hạn của bản đầu:**

- Tối đa 10 MB/tệp, 200 trang PDF và 200.000 ký tự/tệp.
- Chưa OCR cho PDF quét; chưa hỗ trợ hỏi đáp PPT/XLS trong luồng này.
- Retrieval theo từ khóa, chưa dùng embeddings hoặc cơ sở dữ liệu vector; câu hỏi quá chung hoặc chỉ dùng từ đồng nghĩa có thể không tìm được đoạn phù hợp.
- Mỗi câu hỏi độc lập, chưa lưu kết quả vào lịch sử chat; tải lại trang sẽ mất kết quả.
- Chưa mở trực tiếp tính năng này cho bộ sưu tập nhóm.
- Trích dẫn hợp lệ cho phép kiểm tra nguồn nhưng không bảo đảm mọi nhận định AI đều chính xác.

## 10. Phân hệ VIP, thanh toán và hạn mức

### VIP và thanh toán SePay

- Xem các gói VIP và mức giá từ API.
- Tạo đơn, hiển thị QR/thông tin chuyển khoản.
- Kiểm tra trạng thái thanh toán.
- Nhận webhook SePay và cập nhật VIP khi giao dịch hợp lệ.
- Chống xử lý giao dịch trùng để tránh cộng VIP nhiều lần.
- Xem lịch sử thanh toán.
- Đơn có thời hạn 30 phút; giao dịch đến muộn được giữ receipt để đối soát, không tự cấp VIP hoặc hoàn tiền.

MoMo và VNPay hiện chưa được bật để sử dụng.

### Hạn mức sử dụng

- Có cơ chế hạn mức tải xuống.
- Có cơ chế quota AI theo ngày và dung lượng tài liệu theo gói Free/VIP.
- Quota tài khoản là tính năng bật theo cấu hình; không mặc định khẳng định mọi môi trường đang bật giới hạn.
- Ngày quota AI đặt lại theo giờ Việt Nam.
- Có giữ chỗ để xử lý yêu cầu đồng thời và hoàn lượt khi thất bại theo luồng tương ứng.
- Tài liệu trong thùng rác vẫn tính dung lượng; tài liệu cũ chưa có kích thước cần được đối soát trước khi bật giới hạn dung lượng.

Web Search có cơ chế hạn mức riêng; không gộp tất cả tính năng AI vào một chính sách quota duy nhất.

## 11. Phân hệ quản trị

- Dashboard thống kê dựa trên dữ liệu API.
- Xem danh sách người dùng, khóa/mở hoạt động, thay đổi vai trò và xóa theo quyền.
- Hỗ trợ đặt lại mật khẩu người dùng theo quyền quản trị.
- Quản lý danh mục tài liệu.
- Xem danh sách chờ duyệt, duyệt hoặc từ chối tài liệu.
- Xem dữ liệu kiểm duyệt bằng AI mà backend cung cấp.
- Xem báo cáo vi phạm và xử lý báo cáo.
- Quản lý tài liệu theo quyền quản trị của hệ thống.

Các chức năng quản trị cần được backend kiểm tra quyền; ẩn/hiện menu frontend không thay thế kiểm tra quyền API.

## 12. Giao diện, hướng dẫn và hỗ trợ

- Header, sidebar, menu tài khoản và điều hướng dùng chung.
- Bố cục thích ứng desktop, tablet và mobile.
- Trạng thái đang tải, lỗi, rỗng và thử lại trên các luồng chính.
- Dialog hỗ trợ bàn phím, đóng bằng Escape và quản lý focus ở các component đã triển khai.
- Trang hướng dẫn/FAQ, hỗ trợ, điều khoản, quyền riêng tư và bản quyền.
- Trang hỗ trợ giúp soạn và sao chép nội dung yêu cầu, có liên kết Chat với admin để mở hộp thư; không tự gửi tin nhắn, ticket hoặc email hỗ trợ.
- Nội dung chính sách đang dành cho bản thử nghiệm, cần hoàn thiện khi vận hành chính thức.

## 13. Các màn hình chính

| Nhóm | Đường dẫn tiêu biểu |
|---|---|
| Khám phá | `/`, `/documents`, `/documents/:id` |
| Tài khoản | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Hồ sơ | `/profile`, `/users/:userId` |
| Tài liệu cá nhân | `/upload`, `/my-documents`, `/saved-documents`, `/trash`, `/download-history` |
| Bộ sưu tập | `/collections`, `/collections/:id` |
| Nhóm học tập | `/groups`, `/groups/:id` |
| Tin nhắn riêng | `/messages`, `/messages?user=<id>`, `/messages?admin=1` |
| AI | `/ai-chat`, `/web-search`; hỏi đáp bộ ngay tại `/collections/:id` |
| VIP/thanh toán | `/vip`, `/payment/result` |
| Quản trị | `/admin` |
| Hướng dẫn/chính sách | `/help`, `/support`, `/terms`, `/privacy`, `/copyright` |

## 14. Các nhóm dữ liệu chính

| Nhóm nghiệp vụ | Model tiêu biểu |
|---|---|
| Tài khoản | `User` |
| Tài liệu | `Document`, `Category` |
| Tương tác | `Comment`, `Rating`, `Report`, `SavedDocument`, `DownloadHistory` |
| Theo dõi/thông báo | `Follow`, `Notification`, `CollectionFollow` |
| Thanh toán/hạn mức | `Payment`, `SepayReceipt`, `UsageReservation` |
| Hội thoại AI | `Conversation`, `ChatMessage` |
| Tin nhắn người dùng/admin | `DirectThread`, `DirectMessage` |
| Bộ sưu tập cá nhân | `Collection`, `CollectionItem` |
| Nhóm học tập | `StudyGroup`, `GroupMember`, `GroupInvitation`, `GroupDocument`, `GroupCollection`, `GroupCollectionItem`, `GroupPost` |

Bản hỏi đáp bộ sưu tập hiện không thêm bảng embeddings, chỉ mục vector hoặc bảng lịch sử riêng.

## 15. Cấu trúc mã nguồn

```text
Doc_share/
├── backend/
│   ├── controllers/       # Xử lý nghiệp vụ API
│   ├── routes/            # Định tuyến API
│   ├── middleware/        # Xác thực, upload, giới hạn yêu cầu
│   ├── services/          # Tích hợp dịch vụ, xử lý RAG
│   ├── utils/             # Quyền tài liệu, quota, storage và tiện ích
│   ├── prisma/            # Schema và migrations
│   ├── jobs/              # Tác vụ dọn dẹp
│   └── test/              # Unit và integration tests
├── frontend/
│   ├── src/pages/         # Các màn hình
│   ├── src/components/    # Component giao diện
│   ├── src/hooks/         # Hook dùng chung
│   ├── src/api/           # Kết nối backend
│   ├── src/content/       # Hướng dẫn và nội dung chính sách
│   └── test/              # Kiểm thử trình duyệt
├── scripts/               # Chạy workspace và kiểm thử
├── LOCAL_TESTING.md       # Hướng dẫn chạy/kiểm thử
└── PROJECT_PROGRESS.md    # Lịch sử và bàn giao tiến độ
```

## 16. Trạng thái triển khai và kiểm thử

| Hạng mục | Trạng thái hiện tại |
|---|---|
| Giao diện và nghiệp vụ tài liệu nền tảng | Đã triển khai |
| Chat lưu lịch sử, Web Search | Đã triển khai |
| Bộ sưu tập cá nhân — Phần 1 | Đã triển khai |
| Theo dõi và thông báo bộ sưu tập | Đã triển khai |
| Nhóm học tập — Phần 2 | Đã triển khai |
| Hỏi đáp bộ cá nhân — Phần 3 | Đã triển khai bản đầu theo phạm vi ở mục 9.3 |
| Nhắn tin với người dùng và admin | Đã triển khai trong source; xem mục 19 |
| Flashcard/trắc nghiệm — Phần 4 đề xuất | Tạm hoãn theo yêu cầu người dùng |
| Theo dõi tiến độ học tập — Phần 5 đề xuất | Chưa triển khai |
| Kiểm thử dịch vụ thật và hoàn thiện vận hành | Còn công việc cần thực hiện |

Đợt kiểm tra gần nhất đã đạt `test:all`, gồm backend, lint/build, polling và 12 bộ kiểm thử trình duyệt. Kiểm thử PostgreSQL tạm đã đạt các nghiệp vụ liên quan cùng dump/restore 27 bảng. Bộ RAG có thêm kiểm tra đọc PDF/DOCX/TXT mẫu bằng parser thật.

Các kiểm thử dùng API/provider giả lập không chứng minh Cloudinary, Gemini, Tavily, SMTP, Google OAuth hoặc SePay thực tế đều hoạt động. Restore trên dữ liệu thử không thay thế kiểm tra khôi phục production và tài sản Cloudinary. Các thay đổi gần nhất chưa được ghi nhận là đã push/deploy trong bàn giao.

## 17. Hướng phát triển tiếp theo

### 17.1. Hoàn thiện hỏi đáp nhiều tài liệu

- Thử với tài liệu và provider thật trong môi trường kiểm thử được chỉ định.
- Nâng tìm kiếm ngữ nghĩa bằng embeddings nếu cần cải thiện khả năng tìm nội dung đồng nghĩa.
- Lưu lịch sử hỏi đáp bộ sưu tập và quản lý nguồn theo phiên bản/quyền truy cập.
- Mở rộng sang bộ sưu tập nhóm.
- Cân nhắc OCR và thêm định dạng tài liệu theo nhu cầu.

### 17.2. Công cụ ôn tập — đề xuất Phần 4

- Tạo flashcard từ tài liệu.
- Tạo câu hỏi trắc nghiệm, đáp án và giải thích.
- Làm bài, chấm điểm và lưu kết quả.
- Liên kết nội dung ôn tập với nguồn tài liệu để kiểm tra lại.

### 17.3. Theo dõi tiến độ học tập — đề xuất Phần 5

- Đánh dấu tài liệu đã học.
- Theo dõi lịch sử ôn tập và điểm số thực.
- Xác định nội dung cần ôn lại.

### 17.4. Hoàn thiện vận hành

- Kiểm thử đầu cuối bằng nhiều tài khoản với dịch vụ thật.
- Chốt và bật quota theo chính sách Free/VIP sau khi đối soát dữ liệu.
- Bổ sung phân trang các danh sách còn tải toàn bộ.
- Kiểm thử tải, theo dõi lỗi và cảnh báo vận hành.
- Thiết lập backup định kỳ và thử khôi phục dữ liệu/tệp thực tế.
- Rà cấu hình, commit và triển khai theo quy trình của dự án.

Các mục đề xuất ở phần này chưa được coi là tính năng sẵn có hoặc phạm vi triển khai chi tiết đã chốt.

## 18. Chạy dự án và tài liệu tham khảo

Sau khi chuẩn bị cấu hình môi trường theo hướng dẫn, chạy từ thư mục gốc:

```bash
npm run setup
npm run dev
```

Frontend local mặc định tại `http://localhost:5173`. Lệnh setup không tự migrate hoặc seed database. Với database mới, làm theo quy trình migration trong tài liệu kiểm thử; không dùng thao tác reset trên database có dữ liệu.

Các lệnh kiểm tra chính:

```bash
npm run test:all
npm run test:database
```

`test:all` cần trình duyệt kiểm thử; `test:database` cần PostgreSQL binaries trên môi trường phù hợp. Xem hướng dẫn đầy đủ trước khi chạy.

- [Hướng dẫn chạy và kiểm thử](LOCAL_TESTING.md)
- [Tiến độ và bàn giao dự án](PROJECT_PROGRESS.md)
- [Lịch sử AI Chat](CHAT_HISTORY.md)
- [Web Search](WEB_SEARCH.md)
- [Hạn mức tài khoản](ACCOUNT_QUOTAS.md)
- [Ảnh bìa tài liệu](DOCUMENT_COVERS.md)
- [Thiết kế giao diện](UI_REDESIGN.md)

Các tài liệu bàn giao có nhiều mốc cập nhật; khi có khác biệt, đối chiếu mục mới nhất và mã nguồn hiện tại.

## 19. Phân hệ nhắn tin với người dùng và admin

Phân hệ này được ưu tiên triển khai thay cho công cụ ôn tập đang tạm hoãn. Tin nhắn giữa người dùng không đi qua AI và không sử dụng quota AI.

### Chức năng

- Hộp thư tại `/messages`, liên kết trong điều hướng và biểu tượng có tổng số tin chưa đọc trên header.
- Tìm người nhận theo tên (tối thiểu 2 ký tự), chỉ hiển thị tài khoản đang hoạt động và đã xác minh. Kết quả không trả email hoặc thông tin xác thực.
- Tab Liên hệ admin liệt kê admin đủ điều kiện để người dùng chọn người trao đổi.
- Nút Nhắn tin trên hồ sơ người khác; nút Chat với admin từ trang hỗ trợ.
- Mỗi cặp tài khoản có một hội thoại riêng. Hai bên đều có thể gửi và trả lời bằng văn bản tối đa 4.000 ký tự/tin.
- Lưu tin nhắn trong PostgreSQL, mở lại sau reload; danh sách hội thoại phân trang 30, lịch sử tin nhắn 50 tin/lần.
- Kiểm tra tin mới mỗi 3 giây trong hội thoại; danh sách hộp thư mỗi 10 giây và badge mỗi 15 giây, có cập nhật khi focus và thay đổi trạng thái đọc.
- Theo dõi mốc đã đọc riêng từng người, không đánh dấu các tin mới hơn mốc đã hiển thị.
- Gửi lại cùng mã yêu cầu không tạo bản sao; UI giữ nội dung khi chưa xác nhận gửi thành công.

### Quyền riêng tư và giới hạn

- Chỉ hai tài khoản tham gia được đọc/gửi trong hội thoại; quyền ADMIN không tự cho phép đọc hội thoại của người khác.
- Chat với admin là chat riêng với admin được chọn, không phải một hàng đợi hỗ trợ chung. Các admin khác không tự nhận hoặc thấy tin này.
- Người nhận bị khóa hoặc chưa xác minh không thể nhận tin mới; lịch sử của bên còn lại vẫn được giữ khi tài khoản chưa bị xóa. Xóa tài khoản sẽ cascade xóa hội thoại liên quan.
- Nội dung được hiển thị dưới dạng văn bản, không thực thi HTML. Có giới hạn tần suất mở/gửi hội thoại.
- Chưa có tệp đính kèm, gọi thoại/video, sửa/xóa/thu hồi tin, chặn người dùng, trạng thái online hoặc thông báo đẩy/email.
- Cập nhật bằng polling, chưa WebSocket. Tin nhắn lưu trong database, không phải mã hóa đầu cuối.
- Schema cần migration `20261130090000_direct_messages`, tạo hai bảng mới; không có dịch vụ hoặc biến môi trường mới.
