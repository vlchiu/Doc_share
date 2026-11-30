# Chạy và kiểm thử DocShare

Chạy các lệnh dưới đây ở thư mục gốc Doc_share. Khuyến nghị Node.js 22 và npm; CI dùng Node 22. Lượt xác minh local dùng Node 20 và Chrome hệ thống. Không đưa `.env`, token hoặc dữ liệu thật vào báo cáo lỗi.

## Cài lần đầu

Chuẩn bị backend/.env và frontend/.env theo cấu hình dự án của bạn, sau đó:

```bash
npm run setup
npm run browser:install
```

Setup cài dependency hai ứng dụng và generate Prisma Client; không tự migrate, seed hay xóa database. Cần DATABASE_URL cho Prisma generate. Trên Linux thiếu thư viện trình duyệt, chạy `npm --prefix frontend exec playwright install --with-deps chromium` (có thể cần quyền quản trị).

## Chạy local

### Cấu hình bản clone mới

- Sao chép `backend/.env.example` sang `backend/.env` nếu chưa có; không ghi đè cấu hình đang dùng. Điền database, JWT secret ngẫu nhiên riêng, Google OAuth, Cloudinary và Gmail. Điền Tavily/Gemini để bật Web Search, SePay để bật thanh toán.
- Gmail hiện dùng SMTP: `EMAIL_USER` là tài khoản gửi, `EMAIL_PASS` phải là thông tin xác thực được Gmail chấp nhận. Nếu xác thực trả `EAUTH/535`, kiểm tra tài khoản và App Password; thay đổi trong `.env`, không gửi khóa vào chat và khởi động lại backend. Không bỏ qua OTP để che lỗi gửi mail.
- Google OAuth là tùy chọn khi thiếu cấu hình; để bật đăng nhập Google cần client ID/secret hợp lệ. Callback local đăng ký trong Google Console là `http://localhost:5000/api/auth/google/callback` (đổi cổng nếu PORT khác).
- Nếu dùng **database mới do bạn tạo**, sau `npm run setup`, chạy `npx prisma migrate deploy` trực tiếp trong thư mục backend. Không dùng migrate reset/db push để thay thế trên database có dữ liệu. Repo chưa có seed tự động: cần tạo tài khoản qua đăng ký, gán ADMIN bằng quy trình quản trị database của chủ dự án rồi tạo danh mục trong trang quản trị. Không tự áp dụng lên database dùng chung.
- Nếu database hiện có đã đủ migration, không cần migrate hoặc tạo lại dữ liệu. MoMo/VNPay đang bị tắt; Groq chỉ là fallback tùy chọn.
- `npm run test:database` hiện yêu cầu Linux/PostgreSQL binaries; trên Windows dùng môi trường Linux phù hợp. Các backend unit/API tests chạy được trực tiếp trên Windows.

### Sau bản sửa ngày 11/11/2026

- Quên mật khẩu hỗ trợ tài khoản Google đã xác minh để tạo mật khẩu riêng. Trang chỉ báo hoàn tất sau khi SMTP chấp nhận thư; kiểm tra Spam/Quảng cáo nếu chưa thấy. SMTP acceptance không chứng minh thư đã vào Inbox.
- Khởi động lại backend để tải mã mới (`Ctrl+C`, rồi `npm run dev` từ root). Link reset có hiệu lực một giờ; tạo yêu cầu mới thay thế link cũ.
- SePay: mỗi đơn có hiệu lực 30 phút. Khi hết hạn, tạo đơn mới trước khi chuyển khoản; giao dịch đến muộn cần đối soát qua receipt, không tự cấp VIP/hoàn tiền. Không cần migration mới cho thay đổi này.
- Cleanup file mới hoạt động cả khi quota tắt. Bản sửa không tự quét hoặc xóa các file thừa từ các lần upload trước đây.

```bash
npm run dev
```

Mở http://localhost:5173. Lệnh này chạy backend và frontend cùng lúc, dùng PORT từ backend/.env (mặc định 5000), đặt API frontend tương ứng và thêm origin localhost:5173 cho phiên chạy local. Không ghi đè .env. Ctrl+C dừng cả hai tiến trình.

Vite dùng strictPort: nếu 5173 bận sẽ báo lỗi, không âm thầm chuyển sang 5174. Dừng phiên Vite cũ rồi chạy lại. Nếu chạy backend/frontend riêng, vẫn cần tự khớp VITE_API_URL, PORT và ALLOWED_ORIGINS. Backend local dùng database/provider trong .env của bạn; đây không phải môi trường dữ liệu giả.

## Kiểm thử một lệnh

```bash
npm run test:all
```

Thứ tự: backend unit/API tests → frontend lint → kiểm thử polling → build frontend → tự mở preview 127.0.0.1:4174 → mười hai bộ test trình duyệt → đóng preview. Dừng ngay khi một bước lỗi, trả exit code khác 0. Cổng 4174 phải trống.

- `npm test`: backend tests, lint, polling và build; không cần trình duyệt.
- `npm run test:browser`: build và mười hai bộ test trình duyệt.
- Các bộ trình duyệt: giao diện 10 route × 3 kích thước, UX/lỗi/thử lại, lịch sử chat, ảnh bìa/mobile, độ ổn định, Web Search, bộ sưu tập, theo dõi, thông báo bộ sưu tập, nhóm học tập, hỏi đáp bộ sưu tập và tin nhắn riêng.
- Không cần khởi động backend thật để chạy các bài này. Browser API được mock; bản build kiểm thử dùng origin API không phải backend thật. Không dùng thư mục dist sau test để deploy: build lại bằng `npm --prefix frontend run build` với cấu hình deployment.
- Mặc định dùng Chromium do Playwright cài. Có thể đặt CHROME_PATH để dùng Chrome hệ thống; không còn bắt buộc đường dẫn Linux. Screenshot được ghi vào thư mục tạm của hệ điều hành.
- CI tại `.github/workflows/checks.yml` cài dependency, Chromium và chạy test:all; không cần secret production. CI chỉ có hiệu lực sau khi thay đổi được đưa lên GitHub.

## Những gì vẫn cần kiểm thử thực tế

Bộ test giả lập không chứng minh Cloudinary/Gemini/OTP/OAuth/SePay thật hoạt động. Dùng tài khoản và tài liệu thử để kiểm tra upload → duyệt → xem/tải → hỏi AI → tải lại lịch sử. Kiểm tra bằng tài khoản thứ hai để xác nhận quyền riêng tư. Email và thanh toán cần môi trường/tài khoản kiểm thử phù hợp trước khi thực hiện. Đã thử dump/restore trên PostgreSQL tạm; chưa kiểm chứng khôi phục production hoặc file Cloudinary, và chưa có load test.

## Kiểm thử thanh toán SePay riêng

Tại thư mục gốc:

```bash
node --test backend/test/sepay-payment.test.js
```

Bộ bổ sung gồm 8 ca: giá/QR lấy từ server (bỏ qua giá và chủ đơn do client gửi), gói/cấu hình không hợp lệ, giao dịch cá nhân cùng số tiền, tạo đơn → webhook → VIP chỉ một lần, code/content mâu thuẫn, thiếu/thừa tiền, tài khoản bị khóa, trạng thái đơn chỉ chủ sở hữu được đọc. Database và email được giả lập, không chuyển tiền hay truy cập tài khoản SePay. Tự được chạy trong npm test/test:all và CI qua backend test/*.test.js.

Các bài security.test.js hiện có tiếp tục kiểm tra xác thực webhook, sai tài khoản nhận/tiền ra, replay, rollback và gửi trùng đồng thời. Mock DB tuần tự hóa transaction; chưa chứng minh khả năng xử lý đồng thời của PostgreSQL thật. Bộ lọc trong dashboard SePay và webhook từ Internet vẫn cần xác minh riêng. Đơn đã có thời hạn 30 phút theo bản sửa ngày 11/11; giao dịch đến muộn được giữ receipt để đối soát, không tự cấp VIP hoặc hoàn tiền. Chưa xác minh chuyển khoản muộn bằng dịch vụ thật.

## Kiểm tra sáu nhóm trước triển khai

| Nhóm | Lệnh / phạm vi | Giới hạn |
|---|---|---|
| Luồng ứng dụng | `npm run test:all` | Mock API/provider; không phải live E2E |
| API staging | `npm run test:staging` | Đọc API thật bằng hai tài khoản; kiểm tra quyền tài liệu riêng, danh sách và lịch sử. Chưa upload/gọi AI/OTP |
| SePay và quota tải đồng thời | `npm run test:database` | PostgreSQL thật nhưng cluster tạm, email/storage giả lập; không gọi SePay |
| Dependency và tệp Git | `npm run test:security` | Cần mạng npm registry; high/critical hoặc dump/env đang tracked trả exit1 |
| Backup/restore | `npm run test:database` | Dump/restore fixture của 25 bảng; không xác minh backup production hoặc ảnh/file Cloudinary |
| UI/mobile/polling/lazy loading | `npm run test:all` | Kích thước viewport giả lập; không phải đo tải nhiều người dùng |

### PostgreSQL và restore

Yêu cầu Linux, PostgreSQL binaries và Prisma Client đã generate. Mặc định PG_BIN=/usr/lib/postgresql/14/bin; có thể đổi biến này theo bản đã cài. Chạy bằng user thường, không phải root:

```bash
npm run test:database
```

Script tự tạo cluster trong `/tmp/docshare-security-pg.*`, chỉ mở Unix socket trong thư mục riêng, apply migration vào database trống, chạy kiểm thử transaction/quota có sẵn, thêm dữ liệu chat, pg_dump → pg_restore sang DB khác, so sánh toàn bộ dữ liệu từng bảng và thử sequence. Cuối cùng dừng và xóa cluster tạm. Không đọc .env/DATABASE_URL, không restore vào database hiện hành. Đã chạy thành công local PostgreSQL14.

### Staging thật, chủ động bật

Cần backend staging riêng và tài khoản A/B là hai người dùng khác nhau (B không phải admin). Chuẩn bị một tài liệu PENDING/riêng thuộc A. Cung cấp qua biến môi trường, không commit giá trị:

- ALLOW_STAGING_TEST=1
- STAGING_API_URL: URL gốc API staging, bao gồm `/api`
- STAGING_TOKEN_A và STAGING_TOKEN_B: access token hai tài khoản thử
- STAGING_PRIVATE_DOCUMENT_ID: ID tài liệu riêng của A

Sau đó `npm run test:staging`. Script chỉ đọc API (GET chi tiết có thể tăng lượt xem theo backend). Không gửi email, tạo thanh toán, upload hoặc gọi AI. Báo p50/max của mẫu nhỏ tuần tự, không khẳng định khả năng chịu tải. Lỗi không in token/body. Chưa chạy trên staging thật vì chưa có fixture/tài khoản staging được chỉ định.

### Những tiêu chí chưa có test thực thi đầy đủ

- Hết hạn đơn SePay và chuyển khoản muộn: đã triển khai thời hạn 30 phút và receipt đối soát; còn cần xác minh với dịch vụ thật.
- Quota AI/ngày và tổng dung lượng: đã triển khai và kiểm thử PostgreSQL tạm, gồm reset ngày và đặt chỗ đồng thời. Cần chọn hạn mức, backfill dung lượng tài liệu cũ và kiểm tra staging trước khi bật; xem ACCOUNT_QUOTAS.md.
- Upload → duyệt → file Cloudinary → AI thật và OTP/OAuth: cần staging fixture + provider sandbox và quy trình dọn dữ liệu; chưa được bao phủ bởi staging smoke.
- Lịch backup tự động, khôi phục production và tài sản Cloudinary: chưa được chứng nhận bởi restore fixture.
- Load test, log cảnh báo, tối ưu phân trang quản trị: vẫn cần thực hiện riêng.

Kết quả lịch sử của lượt bổ sung ban đầu (trước các cập nhật bên dưới): test:database PASS; test:security FAIL vì dependency có high/critical và Git theo dõi backup.sql/frontend/.env/frontend/.env.production. Flag env theo tên tệp không khẳng định mọi tệp đó chứa secret; cần rà nội dung an toàn. Không tự xóa dữ liệu hoặc sửa lịch sử Git. Các lệnh mới chạy riêng, không âm thầm đòi PostgreSQL/mạng hoặc staging trong test:all/CI hiện có.

### Bộ sưu tập tài liệu (25/11/2026)

- `npm run test:database` tự áp toàn bộ migrations trên PostgreSQL tạm và chạy `backend/test/collections.integration.js`; không dùng DATABASE_URL thật. Bao gồm owner/stranger/anonymous, public/private, thêm trùng/đồng thời, đổi thứ tự, lọc tài liệu mất quyền và xóa bộ không xóa tài liệu.
- `CHROME_PATH=/usr/bin/google-chrome npm run test:browser` chạy thêm `frontend/test/collections.browser.cjs` sau các suite cũ. Có thể bỏ CHROME_PATH khi đã cài Chromium của Playwright. Suite mới mock toàn bộ API, kiểm tra thao tác bộ sưu tập, mine/saved, trang chi tiết, retry và desktop/tablet/mobile.
- Migration `20261125090000_collections` đã áp vào database cấu hình hiện tại ngày25/11/2026; khi triển khai môi trường khác vẫn cần áp migrations và generate Prisma Client theo quy trình hiện có.
- Thử thủ công: restart backend/frontend, vào `/collections`, tạo bộ riêng tư; thêm tài liệu của tôi/đã lưu, đổi thứ tự, tải lại; đổi công khai và mở liên kết bằng khách/tài khoản khác. Tài liệu chưa duyệt của chủ sở hữu không được xuất hiện cho khách. Xóa bộ không được xóa tài liệu gốc hoặc bỏ lưu tài liệu.

### Theo dõi người dùng / bộ sưu tập (25/11/2026)

- `npm run test:database` chạy thêm `backend/test/follows.integration.js` trên database tạm: identity/self, counts, idempotency/concurrency, quan hệ độc lập, privacy/cascade và follow chờ lock khi bộ chuyển riêng tư. Fixture giữ một CollectionFollow để dump/restore kiểm tra dữ liệu thật của bảng mới.
- `npm run test:browser` / `npm run test:all` chạy thêm `frontend/test/follows.browser.cjs`. Mọi API được mock; gồm hai loại hồ sơ, follow-back/unfollow, số lượng sau reload, lỗi/retry, khóa nút khi pending, tab bộ theo dõi và bộ riêng tư, guest/mobile.
- Migration `20261125110000_collection_follows` đã áp vào DB cấu hình ngày25/11/2026. Môi trường khác cần chạy migration khi deploy backend, không cần env mới.
- Thử thủ công bằng hai tài khoản: A theo dõi B → hồ sơ A có B ở Đang theo dõi; hồ sơ B có A ở Người theo dõi. B theo dõi lại A rồi bỏ theo dõi, kiểm tra số lượng và reload. A theo dõi bộ công khai của B → xem ở `/collections?tab=following`; B chuyển PRIVATE → A chỉ thấy thông báo không còn công khai và có thể bỏ theo dõi; B xóa bộ → dòng tự biến mất sau tải lại. Theo dõi bộ không thay đổi quan hệ theo dõi B.

### Thông báo bộ sưu tập (26/11/2026)

- `npm run test:database` chạy thêm `backend/test/collection-notifications.integration.js` trên PostgreSQL tạm. Kiểm tra người nhận, concurrent/retry, quyền đọc, thông báo cũ khi thu hồi quyền, rollback nếu tạo thông báo lỗi và read-all riêng tài khoản; không gửi thông báo thử trên DB đang cấu hình.
- `npm run test:browser` / `npm run test:all` chạy thêm `frontend/test/collection-notifications.browser.cjs`: GET khi mở, badge, link tới bộ, read-all lỗi/thành công/persist, bỏ kết quả GET cũ, retry, unavailable và hộp thông báo trong viewport375/768/1440.
- Thử thủ công với A là chủ bộ và B theo dõi bộ công khai: A thêm tài liệu được duyệt → B mở chuông thấy tên bộ/tài liệu, bấm mở bộ. Thêm lại tài liệu đang có không thêm thông báo. B bỏ theo dõi → các lần thêm sau không nhận. Đổi bộ riêng tư hoặc gỡ tài liệu → B tải lại chuông thấy nội dung không khả dụng, không có tên/link. Bấm Đánh dấu tất cả đã đọc rồi reload kiểm tra unread.
- Không có migration hoặc env mới. Dùng API Notification hiện có; không gửi thông báo khi tạo bộ mới hoặc thông báo hồi tố cho tài liệu cũ. Thông báo trong ứng dụng cập nhật mỗi30giây/khi focus/khi mở chuông, không phải WebSocket hoặc email.


### Nhóm học tập — Phần2 (26/11/2026)

- `npm run test:database` chạy thêm `backend/test/groups.integration.js` trên PostgreSQL tạm: phân quyền, lời mời/hết hạn/idempotency, chia sẻ riêng, thu hồi sau rời nhóm (bao gồm file bytes, saved/chat), cách ly bộ sưu tập, thảo luận/chuyển chủ/xóa nhóm an toàn; backup/restore25 bảng.
- `npm run test:browser` / `npm run test:all` chạy thêm `frontend/test/groups.browser.cjs`, mock API: tạo/mời/nhận/phân quyền/chia sẻ/bộ nhóm/thảo luận/chuyển chủ/rời/retry/xóa, bốn tab ở3viewport, đổi quyền tài liệu persist và chọn quyền upload. Dùng CHROME_PATH nếu chạy Chrome hệ thống.
- Migration `20261126090000_study_groups` đã áp vào DB cấu hình ngày26/11/2026. Tài liệu cũ mặc định PUBLIC, không env mới. Restart backend/frontend để nhận route và Prisma Client mới.
- Kiểm tra thủ công: A tạo nhóm và mời email B đã đăng ký; B nhận tại `/groups?tab=invitations`. A chia sẻ tài liệu riêng đã duyệt, B xem/tải được, C ngoài nhóm bị từ chối. Tạo bộ nhóm, thêm tài liệu đã chia sẻ, gửi thảo luận rồi reload. B rời nhóm: mở lại chi tiết/file/chat bằng liên kết cũ phải mất quyền, trừ khi B vẫn được cấp qua nhóm khác hoặc là chủ tài liệu/admin theo quyền tài liệu sẵn có. Chuyển chủ trước khi chủ cũ rời; xóa nhóm không xóa tài liệu gốc.
- Kiểm tra chuyển quyền: B lưu tài liệu công khai của A vào nhóm; A đổi PRIVATE thì B không tự được đọc. A phải vào nhóm và chủ động chia sẻ để cấp quyền. Việc đổi PRIVATE vẫn giữ grant đã cấp; gỡ share để thu hồi quyền nhóm.

### Hỏi đáp bộ sưu tập — Phần 3 (30/11/2026)

- Trong bộ sưu tập do mình tạo, chọn tối đa 8 tài liệu ở mục Hỏi AI về bộ sưu tập. Nhập câu hỏi có chủ đề cụ thể; đọc đoạn nguồn và số trang PDF bên dưới câu trả lời. DOCX/TXT hiển thị số đoạn, không tự suy diễn số trang.
- Hỗ trợ PDF có văn bản, DOCX, TXT; tối đa 10 MB/tệp, 200 trang PDF và 200.000 ký tự/tệp. Không OCR. Tệp không đọc được/vượt giới hạn được báo riêng; câu trả lời có thể chỉ dựa trên các tệp còn lại.
- Đây là retrieval theo từ khóa tiếng Việt đã chuẩn hóa, chia đoạn có phần chồng lặp; chưa embeddings/vector index. Câu hỏi quá chung hoặc dùng từ đồng nghĩa hoàn toàn có thể không tìm thấy nguồn. Không dùng mô tả thay cho nội dung tệp.
- Mỗi câu hỏi độc lập, không gửi lịch sử do client cung cấp và chưa lưu kết quả vào lịch sử chat. Tải lại trang sẽ mất kết quả. Dừng chờ hủy chờ ở trình duyệt; server có thể vẫn hoàn tất và tính lượt nếu trả lời thành công. Gửi lại là một yêu cầu mới.
- API mới: POST /api/collections/:id/ask với message và documentIds. JWT + AI rate limit + quota AI hiện có. Chỉ chủ bộ được gọi, kể cả bộ công khai; admin không tự có quyền hỏi trên bộ của người khác. Quyền đọc tài liệu qua nhóm vẫn áp dụng trong bộ cá nhân.
- Dùng Gemini service hiện có (GEMINI_API_KEY và lựa chọn model của service Web Search); không thêm env, dependency hoặc migration. Chưa gọi provider thật để kiểm thử.
- Backend kiểm tra lại membership/quyền/content_version trước provider và trước response; nguồn bị thu hồi sẽ chặn cả kết quả. Không lưu bản chỉ mục hoặc cache nội dung mới. Không trừ quota tải xuống. Nguồn trích dẫn chỉ lấy từ server; kiểm tra số trích dẫn không chứng minh mọi nhận định AI đều đúng.
- Unit tests: node --test backend/test/collection-rag.test.js, gồm retrieval/citation/validation/version changes và đọc PDF/DOCX/TXT fixture thật. test:database thêm collection-rag.integration.js để kiểm tra quyền, thu hồi trong lúc AI, quota/refund trên PostgreSQL tạm. test:all/test:browser thêm collection-rag.browser.cjs cho lựa chọn8tệp, nguồn/trang, lỗi/thử lại, không có nguồn, dừng chờ và3viewport.
- Khi thử thủ công, restart backend/frontend rồi mở bộ có tài liệu thử. Không dùng dist sinh bởi test:all để deploy; build lại với cấu hình deployment.

### Tin nhắn riêng với người dùng/admin (30/11/2026)

- Migration `20261130090000_direct_messages` tạo DirectThread/DirectMessage; generate Prisma Client khi cập nhật backend. Migration đã áp thành công vào DB cấu hình ngày30/11/2026; môi trường khác cần migrate deploy. Chi tiết ở PROJECT_PROGRESS.md.
- `test:database` chạy direct-messages.integration.js trên PostgreSQL tạm: quyền hai bên/admin ngoài cuộc, tìm người nhận, pair uniqueness khi đồng thời, retry không trùng, unread/read race, phân trang, tài khoản bị khóa và cascade. Dump/restore tăng lên27bảng, giữ hội thoại hỗ trợ và tin nhắn fixture để đối chiếu.
- `test:all`/`test:browser` thêm direct-messages.browser.cjs: mở từ hồ sơ, chọn admin, gửi/mất response/gửi lại, lưu qua reload, tin đến qua polling, tải tin cũ, lỗi trạng thái đọc, tìm kiếm và3viewport.
- Thử thủ công bằng A/B/admin: A mở hồ sơ B → Nhắn tin; gửi tin rồi B mở hộp thư, trả lời. A chọn Liên hệ admin, gửi tin tới admin cụ thể; admin mở Tin nhắn để trả lời. Một admin khác không được đọc qua URL hội thoại. Không có tin nhắn thử được gửi vào DB đang cấu hình bởi bộ test này.
- Kiểm tra badge khi B chưa mở hội thoại; mở hội thoại ở tab đang hiển thị và cuộn xuống cuối để cập nhật đã đọc. Khi đọc ở trên lịch sử, tin mới chưa được tự đánh dấu đã đọc cho đến khi về cuối.
- Gửi lại trong cùng màn hình giữ mã yêu cầu nếu nội dung không đổi. Không đảm bảo chống gửi lại sau reload vì mã pending chưa lưu bền vững trên trình duyệt.
- Hộp thư chỉ văn bản, không AI/provider, không email, không WebSocket. Không thu hồi/xóa tin trong UI; admin không được tự đọc hội thoại không tham gia.
