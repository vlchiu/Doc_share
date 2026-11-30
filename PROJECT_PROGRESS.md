# DocShare — trạng thái để tiếp tục sau khi reset ngữ cảnh

## Sửa các lỗi sau clone — 11/11/2026

Theo yêu cầu người dùng sửa lần lượt: quên mật khẩu cho tài khoản Google verified chưa có local password; chờ SMTP acceptance và xử lý gửi lỗi/thu hồi token; dọn file upload dù quota tắt, xử lý mất kết nối/commit và file dùng chung; danh mục có tài liệu trong thùng rác; lỗi API/provider không lộ chi tiết; OAuth optional khi thiếu cấu hình; SePay hết hạn sau30 phút và giữ receipt chuyển muộn để đối soát. Không có migration mới. Chi tiết/giới hạn ở CLONE_READINESS.md mục11/11 và LOCAL_TESTING.md.

Đã gửi đúng một thư reset thật tới tài khoản do người dùng chỉ định; Gmail chấp nhận, chưa xác nhận Inbox. Không tự đổi mật khẩu thật. Không ghi khóa/token/email vào bàn giao. Giữ thay đổi chưa commit từ các lượt trước, giữ trạng thái tracked của backup/frontend env theo quyết định trước. Chưa push/deploy; chưa quét file thừa cũ hoặc chuyển khoản thật. Các test mới dùng SMTP/DB/storage/payment mock, ngoại trừ thư reset thử được người dùng yêu cầu.

Cập nhật: 30/10/2026 (Asia/Ho_Chi_Minh).

## Yêu cầu và trạng thái

Người dùng yêu cầu thay giao diện React/Tailwind theo 10 ảnh tham chiếu: trang chủ, đăng nhập, đăng ký, danh sách tài liệu, chi tiết tài liệu, AI Chat, Web Search, VIP, hồ sơ và quản trị. Giữ API/backend hiện có, không dùng ảnh chụp nguyên trang làm nền, tách component tái sử dụng.

**Đã triển khai và kiểm chứng cục bộ.** Không còn bước triển khai bắt buộc đang chạy. Bước tiếp theo nếu người dùng nhắn “tiếp tục”: đọc tệp này và UI_REDESIGN.md, kiểm tra thay đổi mới trong Git/source, rồi xác định phản hồi hoặc chỉnh sửa tiếp theo người dùng muốn. Không tự viết lại những phần đã hoàn thành, không tự deploy hay sửa backend trong tác vụ giao diện.

Người dùng yêu cầu lưu trạng thái để tiếp tục sau khi reset token. Tệp này là bàn giao bền vững, không dựa vào lịch sử chat.

## Phần đã hoàn thành

- Shell dùng chung: header tìm kiếm, sidebar desktop/mobile, menu tài khoản, điều hướng quản trị theo quyền.
- Brand SVG; Hero và hình giấy/AI vẽ bằng CSS/DOM; ảnh bìa từ thumbnail_url với fallback.
- Component trong frontend/src/components/docshare: AppShell, AuthLayout, Brand, DocumentCard/DocumentRow/DocumentThumbnail/FileBadge, FormField, Primitives (Panel/Hero/DocumentArt/FeatureList/QuickAI/VipPromo/MoreLink).
- Trang Home và /documents đọc API thật, giữ lọc/sắp xếp/phân trang; map đúng PDF→pdf, PPT→powerpoint, DOC→word, XLS→excel.
- Login/Register giao diện hai cột; giữ API login/Google/register/OTP; xác nhận mật khẩu frontend.
- /ai-chat dùng /chat/general hoặc /chat/:id khi có ?document=id; phiên hiện tại, tác vụ nhanh, copy và abort khi unmount.
- Detail giữ quyền preview/tải/lưu/đánh giá/bình luận, thêm cột metadata/nguồn liên quan và liên kết AI Chat. Không tự mở preview vì có thể trừ lượt tải.
- Web Search summary cột phải trên desktop, mobile chuyển thành một cột; giữ hủy và lỗi.
- VIP dùng giá từ API và SePay thật trong source. Profile chỉ sửa trường API hỗ trợ. Admin giữ handler và dữ liệu thống kê, sidebar chuyển các tab qua query string.
- Style chung frontend/src/docshare.css, import từ main.jsx. App.jsx giữ các route cũ và bổ sung /documents, /ai-chat.
- Tài liệu: UI_REDESIGN.md; WEB_SEARCH.md đã cập nhật phần shell.

## Kiểm thử đã chạy

- Frontend npm run build đạt sau thay đổi giao diện cuối. Cảnh báo chunk chính khoảng 1.10 MB (gzip khoảng 331 kB), >500 kB.
- ESLint phạm vi component/page được thay đổi: 0 lỗi, 2 warnings effect dependencies ở AdminDashboard và VIPUpgrade (luồng cũ). Lỗi vị trí eslint-disable ở Home do format đã sửa và lint lại đạt ngày 30/10.
- frontend/test/docshare-ui.browser.cjs: PASS 10 route × 3 viewport (1440, 768, 375), không tràn ngang; PASS các thao tác tìm kiếm/file type, login error, register→OTP, AI Chat và SePay create. Dùng mock API, không chạm DB hoặc dịch vụ thật.
- Đã xem ảnh browser trang chủ/login/mobile để đối chiếu bố cục. Screenshot nằm /tmp/docshare-ui-shots (có thể mất sau reset môi trường).
- git diff --check đạt trước bàn giao.
- Các kiểm thử backend 55/55 đã đạt ở tác vụ Web Search trước đó; không sửa backend trong tác vụ giao diện này.

## Chạy lại

Từ frontend: npm run dev -- --host 127.0.0.1. Chọn đúng cổng Vite in ra (lần kiểm tra dùng 5174 vì 5173 đã bận).

Từ root:
PLAYWRIGHT_MODULE=/tmp/docshare-web-test/node_modules/playwright TEST_BASE_URL=http://127.0.0.1:5173 node frontend/test/docshare-ui.browser.cjs

Playwright và Prettier được cài vào /tmp/docshare-web-test, không thêm dependencies vào project. Chrome: /usr/bin/google-chrome. Nếu /tmp bị dọn thì cài lại công cụ kiểm thử. Sandbox chặn mở cổng/Chrome; dùng quy trình approval escalation nếu cần, không lách sandbox.

## Giới hạn / lựa chọn có chủ đích

- Ảnh mẫu có số liệu/trường/tính năng không tồn tại trong API: không làm giả dung lượng, tăng trưởng, lịch sử chat, bộ lọc web giả, phương thức MoMo/VNPay đang bị tắt hoặc trường hồ sơ chưa lưu được.
- Nội dung và ảnh bìa thật phụ thuộc dữ liệu; minh họa CSS là bản dựng tương tự, không phải asset 3D gốc. UI không phải bản sao từng pixel.
- Chưa chạy E2E với DB/email/payment/provider thật; chỉ mock API và build.
- Không có commit/deploy được tạo. Working tree có thay đổi của nhiều tác vụ trước; không reset/ghi đè.

## Ngữ cảnh Web Search trước đó

- /api/web-search JWT + quota user + Tavily + Gemini summary, kiểm tra citation, timeout, cache, abort.
- Ban đầu Groq đã được thay bằng Gemini theo yêu cầu. Web Search dùng GEMINI_API_KEY và GEMINI_WEB_SEARCH_MODEL (mặc định giống lựa chọn đầu trong Chat). Groq service vẫn phục vụ fallback của AI Chat cũ.
- Khóa Tavily người dùng cung cấp đã lưu vào backend/.env. **Không đưa khóa, token hoặc nội dung .env vào bàn giao/log/chat.** Không ghi lại giá trị khóa ở đây. Chưa xác minh end-to-end với provider thật.
- Các file backend hiện modified/untracked thuộc tác vụ Web Search trước đó, không phải thay đổi backend của redesign.

## Cập nhật footer — 30/10/2026

Người dùng nhận xét thiếu footer và yêu cầu đánh giá giao diện. Đã thêm component `frontend/src/components/docshare/Footer.jsx` vào cuối AppShell: giới thiệu ngắn, liên kết tài liệu/upload/AI Chat/Web Search, copyright và nút về đầu trang (đưa focus vào main). Layout đăng nhập/đăng ký riêng vẫn giữ thiết kế tối giản. Không tạo liên kết chính sách/hỗ trợ giả khi chưa có trang nội dung. Build và lint Footer/AppShell đạt; chưa chạy lại browser suite cho riêng thay đổi nhỏ này.

Các điểm đề xuất cho lần sau, chưa tự mở rộng phạm vi: trang hướng dẫn/hỗ trợ/chính sách với nội dung do chủ dự án cung cấp; đồng bộ error/loading/empty cho các trang cũ; nâng độ chi tiết minh họa và ảnh bìa thật; kiểm tra bàn phím/focus trên menu và dialog toàn hệ thống. Lịch sử chat lâu dài cần chức năng lưu, không phải chỉ đổi giao diện.

## Hoàn thiện UX và chính sách thử nghiệm — 30/10/2026

Người dùng đã đồng ý làm lần lượt các đề xuất và xác nhận: “tất cả đều là bản thử, ra chính sách chung chung”. Đã triển khai frontend, giữ nguyên backend/API:

- Trang công khai `/help` (hướng dẫn + FAQ tìm không dấu), `/support` (soạn và sao chép yêu cầu; không gửi tin nhắn/ticket), `/terms`, `/privacy`, `/copyright`. Footer và auth layout có liên kết thật. Chính sách mô tả bản thử, không bịa đơn vị/email/SLA hoặc chứng nhận tuân thủ; nội dung trong `frontend/src/content/`.
- `useRemoteData` hủy request cũ, tách lỗi/tải/rỗng và nút thử lại cho MyDocuments, SavedDocuments, Trash, DownloadHistory, Profile, VIP và UserProfile. Detail, Upload và Admin có xử lý lỗi tải/thử lại; lỗi danh mục Upload giữ nội dung đang nhập. Notifications có tải/lỗi/thử lại.
- `ResourceState` dùng chung; thumbnail fallback theo màu/nhãn định dạng, lazy load và ghi nhớ URL lỗi thay vì chặn mọi ảnh mới. Link ảnh có tên truy cập rõ ràng. Loại bỏ liên kết bọc nút thao tác ở My/Saved.
- `Modal` native dialog dùng cho mobile navigation, danh sách theo dõi, xử lý báo cáo quản trị: Tab vòng, Escape, khóa scroll nền, trả focus. Menu tài khoản focus vào liên kết đầu/đóng khi rời; notifications dùng nút bàn phím. Thêm skip link và focus-visible.
- Build đạt; ESLint các file thay đổi: 0 lỗi, 1 cảnh báo dependency `userSearch` ở Admin từ luồng tìm kiếm bấm nút cũ. Bundle chính khoảng 1.13 MB vẫn có cảnh báo >500 kB.
- `docshare-ui.browser.cjs` đạt 10 route × 3 viewport và các hợp đồng API mock (search/login/OTP/AI/SePay).
- `ux-improvements.browser.cjs`: kiểm tra lỗi 503 → retry thành công trên 10 trang, 5 trang công khai × 3 viewport, bàn phím menu/dialog, FAQ, fallback thumbnail và support không POST. Toàn bộ API giả lập, không gửi email/chuyển tiền/gọi provider thật.

Không có deploy/commit. Nội dung chính sách dành cho bản thử theo yêu cầu; khi vận hành thật cần cập nhật danh tính, kênh hỗ trợ, thực tế lưu trữ và điều kiện dịch vụ. Các kiểm tra bàn phím tập trung vào các menu/dialog nêu trên, không phải chứng nhận accessibility toàn ứng dụng. Các tab quản trị thứ cấp và widget chat cũ có thể cần một đợt kiểm tra riêng. Không tự mở rộng backend để lưu hội thoại lâu dài hoặc gửi yêu cầu hỗ trợ.

Kết quả xác nhận cuối: `ux-improvements.browser.cjs` PASS toàn bộ, bao gồm FAQ, ảnh bìa hỏng, retry 10 trang, keyboard và support không POST; không có pageerror. `git diff --check` đạt. Vite dùng để kiểm thử đã được dừng.

## Lưu lịch sử AI Chat — 30/10/2026

Người dùng yêu cầu triển khai lưu hội thoại, cho phép mở rộng backend/database (khác phạm vi UI trước đó). Đã thêm Conversation/ChatMessage, migration `20261030090000_chat_history` **đã áp dụng thành công vào PostgreSQL hiện tại**, Prisma Client đã generate. Không có migration cũ nào đang chờ khi áp dụng.

- API CRUD hội thoại và gửi tin nhắn có JWT/quyền sở hữu/quyền tài liệu; atomic pair, chống trùng request, khóa gửi đồng thời và chống ghi lại hội thoại đã xóa. Ngữ cảnh lấy 10 tin nhắn gần nhất từ DB.
- AIChat dùng lịch sử thật, reload/mở lại/đổi tên/xóa/phân trang. Nút chat nổi chuyển đến cùng trang lưu trữ. Sửa CSS mobile để lịch sử không bị ẩn; sidebar desktop được display:none trên mobile vì đã có dialog riêng.
- Đã cập nhật hướng dẫn và quyền riêng tư để mô tả lịch sử lưu theo tài khoản. Các tin nhắn trước đây chỉ nằm trong RAM không tự khôi phục.
- 64/64 backend tests đạt; PostgreSQL smoke check rollback đạt; browser lịch sử và regression 10 route × 3 viewport đạt; build/lint chat đạt. Không gọi AI thật, không deploy hosting, không commit.
- Bàn giao/API/triển khai/giới hạn chi tiết: `CHAT_HISTORY.md`. Tính năng lưu lịch sử không cần thuê thêm server; cần chạy backend/frontend source mới. Các mục cũ trong file này ghi “chỉ phiên hiện tại” đã được thay thế bởi phần cập nhật này.

Xác nhận cuối phần chat: kiểm thử lịch sử trình duyệt đã PASS sau khi chờ đúng màn hình mới của React Router; lịch sử hiển thị ở cả 1440/768/375 px. Đã xem screenshot mobile. Bộ UX (retry, menu Tab/Escape, FAQ, thumbnail, support) chạy lại PASS sau sửa sidebar. Build và lint chat cuối cùng đạt, `git diff --check` đạt. Vite kiểm thử đã được dừng; chưa khởi động lại/deploy tiến trình backend của người dùng.


## Hoàn tất hai nhóm độ ổn định + tối ưu tải trang — 30/10/2026

Người dùng đã xác nhận phạm vi hai nhóm (không chỉ hai dòng đầu bảng review). Đã hoàn thành:

- Backend runtime `node index.js`, kiểm tra bản cài production riêng ở /tmp/docshare-production-check bằng npm ci --omit=dev + Prisma generate + HTTP health với thông tin giả.
- AI deadline tổng 45s, per-attempt Gemini 20s, AbortSignal, timeout504 không lưu dở/không giữ khóa; UI phục hồi cặp tin nhắn đã commit khi HTTP response bị mất.
- Polling SePay tuần tự và hủy request, không xử lý thành công của đơn đã đóng; không reload trang sau kích hoạt VIP, clipboard await/catch.
- Admin users/AI moderation dùng useLatestRequest để chống response cũ; search theo nút/Enter.
- Lazy routes + Suspense + RouteBoundary, không tải trước Admin/chart/AI Chat trên trang chủ. Lint toàn frontend sạch.
- JS tải ban đầu cả entry/modulepreload: 462.360 byte, gzip cộng 156.475 byte (trước ~1.118 MB/~338 KB gzip). Không còn chunk >500 KB. Không khẳng định đây là số đo tốc độ trên thiết bị thật.

Kiểm tra cuối: backend 69/69, poller3/3; production startup smoke; lint/build; production browser regression10×3, chat-history/mất response, stale admin search, thanh toán chậm/hủy/thành công và lỗi chunk tải lại đều PASS. git diff --check đạt. Cập nhật QUALITY_REVIEW.md và CHAT_HISTORY.md. Không deploy hosting, không thay schema/database hoặc gọi provider thật trong lượt này. Không tự làm tiếp thumbnail/UX mobile/quota/live E2E vì nằm ngoài hai nhóm đã chọn.

Preview production phục vụ kiểm thử đã dừng. Nếu tiếp tục, đọc phần cập nhật đầu QUALITY_REVIEW.md để tránh làm lại các mục đã hoàn thành. Working tree có thể đã được người dùng commit trong quá trình thực hiện; luôn kiểm tra git status trước khi chỉnh sửa, không reset.


## Tiếp tục ảnh bìa an toàn và UX Chat

Người dùng yêu cầu làm các phần tiếp theo. Đã hoàn thành ảnh bìa chọn riêng trên chi tiết tài liệu (owner/admin), chuẩn hóa bằng sharp, Cloudinary authenticated asset riêng và proxy WebP có kiểm tra quyền/version; không lộ tệp gốc, không trừ quota tải. Dùng thumbnail_url cũ, không migration. Thêm dependency sharp vào backend production; chưa gọi Cloudinary thật hoặc deploy.

AI Chat: thu gọn lịch sử/tác vụ trên mobile, tìm tên hội thoại trên server theo owner, câu hỏi pending hiển thị ngay có trạng thái chưa lưu; giữ retry/idempotency. Desktop giữ layout cũ. Đã bổ sung hướng dẫn ảnh bìa trong trang Help.

Kiểm chứng: backend76/76; frontend lint sạch/build đạt; browser covers-mobile và chat-history, regression10route×3viewport đều PASS. Đã xem screenshot mobile. Test files: backend/test/covers.test.js, frontend/test/covers-mobile.browser.cjs; bàn giao `DOCUMENT_COVERS.md`. Các lượt test dùng API/provider mock, riêng chuẩn hóa ảnh dùng sharp thật. Chưa thực hiện quota dài hạn/live E2E/backup restore/load test. Preview kiểm thử đã dừng.

## Sửa kết nối local cổng 5174 — 31/10/2026

Ảnh người dùng mở localhost:5174, trong khi backend allowlist chỉ có localhost:5173 và frontend gọi localhost:5000. Đã thêm origin localhost:5174 vào backend/.env local (không đổi chính sách CORS production). Cần restart backend để áp dụng. Home dùng useRemoteData cho danh mục để phân biệt loading/error/empty và có retry, không nuốt lỗi thành danh mục rỗng. Frontend lint/build đạt; chưa xác minh HTTP với backend đang chạy của người dùng.

## Chuẩn hóa local và kiểm thử một lệnh — 31/10/2026

Đã thêm package.json gốc + scripts/workspace.cjs: setup, dev, test, test:browser, test:all, browser:install. Dev chạy hai ứng dụng, đồng bộ API theo PORT backend, thêm origin local vào môi trường tiến trình; Vite cố định 5173/strictPort. Không ghi đè .env, không migrate database. Backend có script generate riêng để npm --prefix chạy đúng thư mục Prisma.

Playwright là devDependency frontend (lockfile cập nhật); browser mặc định dùng Chromium Playwright, CHROME_PATH tùy chọn, ảnh test dùng thư mục tạm hệ điều hành. Runner test build API giả lập, mở preview cổng 4174, chạy sáu suite tuần tự và đóng preview. Đã thêm GitHub Actions Node22; chưa chạy trên GitHub/Windows. Hướng dẫn LOCAL_TESTING.md.

Kiểm chứng local: CHROME_PATH=/usr/bin/google-chrome npm run test:all đạt exit0, backend76/76, poller3/3, lint/build, sáu suite trình duyệt. Prisma generate từ gốc đạt. Không chạy dev với database live, không gọi provider/email/thanh toán thật. Test bị sandbox chặn HTTP lúc đầu, chạy lại ngoài sandbox thành công. npm install báo 35 cảnh báo dependency (2 low,14 moderate,18 high,1 critical); chưa audit phân loại production/dev hay tự nâng version phá vỡ tương thích. Cần rà riêng. Chưa commit/deploy.

## Bổ sung kiểm thử thanh toán tự động

Thêm backend/test/sepay-payment.test.js với 8 ca nghiệp vụ SePay (giá server/QR, gói/cấu hình lỗi, giao dịch cá nhân, thanh toán và gửi lại không cộng VIP/email trùng, code mâu thuẫn, thiếu/thừa tiền, user bị khóa, quyền polling). Không sửa logic thanh toán. Full backend npm test đạt84/84 ngoài sandbox; không gọi dịch vụ thật, không chạy lại browser vì chỉ thêm test backend. LOCAL_TESTING.md có lệnh chạy riêng và giới hạn mock. Các test mới tự tích hợp test:all/CI hiện có.

## Kiểm thử vận hành theo sáu nhóm

Thêm test:database (PostgreSQL tạm Unix socket, migrations + integration concurrency + pg_dump/restore so sánh14 bảng/chat/sequence), test:security (npm audit production/all hai app + tracked dump/env), test:staging (explicit staging URL/two tokens/private doc fixture, GET quyền/lists/history/timings). Không dùng DB live hoặc gửi email/thanh toán.

Đã chạy test:database PASS PostgreSQL14, cluster tự dọn. test:security FAIL có high/critical cả production/dev và tracked backup.sql, frontend/.env, frontend/.env.production. Không in nội dung bí mật, không sửa dependency/delete Git. test:staging mới syntax checked, chưa chạy live do thiếu staging fixture. LOCAL_TESTING.md phân biệt rõ nhóm còn thiếu: order expiry/late transfer, AI/storage quota, live upload/AI/OTP, backup schedule/cloud assets, load. Không tuyên bố sáu nhóm đều đạt. Các script mới được gọi riêng, không nối vào CI/test:all mặc định.

## Làm lần lượt kế hoạch hoàn thiện — bắt đầu bảo mật, 02/11/2026

User yêu cầu làm tuần tự bảo mật → quota AI/dung lượng → SePay → dịch vụ thật → bộ sưu tập. Đợt này nâng dependency tương thích, Cloudinary2/Nodemailer10, bỏ SendGrid không dùng; untrack dump/env giữ file local. Không commit/deploy, không rewrite history. Audit high/critical=0; moderate/low còn được ghi rõ trong SECURITY_CHANGES.md. test:security PASS. Hai test SDK local bổ sung đạt; regression toàn ứng dụng đang chạy. Những nhóm quota/SePay expiry/bộ sưu tập chưa triển khai; staging cần URL/tài khoản/fixture riêng. Không được coi mọi nhóm hoàn tất chỉ từ kết quả audit.

Xác nhận cuối đợt bảo mật: test:all exit0 (backend84/84, poller3/3, lint/build và sáu bộ browser); hai test SDK bổ sung chạy riêng đạt2/2. Không chạy lại toàn suite sau thêm test không đổi source. Preview test tự đóng. Không gọi provider thật.

## Hoàn tác untrack theo yêu cầu — 02/11/2026

User xác nhận production Render/Vercel tự deploy khi push và yêu cầu revert phần bỏ theo dõi file. Đã git restore --staged chỉ backup.sql, frontend/.env, frontend/.env.production để giữ trạng thái tracked trước đó, không sửa nội dung file. Giữ các bản vá dependency. Không push/deploy. Kết quả test:security PASS trước đây không còn áp dụng cho kiểm tra tracked artifacts vì ba file đã được theo dõi lại.

## Hạn mức AI Chat và dung lượng tài liệu — 02/11/2026

Thêm migration additive 20261102090000_account_quotas (Document.file_size nullable, UsageReservation FK user), chưa áp dụng production. Flag ACCOUNT_QUOTAS_ENABLED mặc định false; Free/VIP AI daily và storage MB từ env,0 unlimited. Chat lưu reserve sau replay/lock, complete cùng transaction tin nhắn, failure refund; legacy endpoints bọc quota. Reset ngày UTC+7; VIP expired về Free. Storage reserve theo upper bound Content-Length trước Cloudinary, persist document/size + release cùng transaction; trash vẫn tính. Legacy null size chặn khi bật storage limit; có script backfill dry-run/--apply metadata Cloudinary chưa chạy thật.

Profile có UsagePanel/API auth/usage JWT/no-store. ACCOUNT_QUOTAS.md mô tả triển khai Render/Vercel, mặc định chưa chặn, scope không gồm WebSearch/AI moderation/avatar/cover/chat bytes và cần đối soát pending sau crash. Không áp mức Free/VIP tự chọn, không push/deploy. Cần chủ dự án đặt env và backfill trước bật.

Validation: Prisma generate đạt; lint/build và sáu browser suite (quota off) đạt; backend90/90 đạt. PostgreSQL tạm concurrency AI/storage, refund/reset/VIP/unknown bytes/trash/delete và restore15 bảng đạt; bổ sung replay/failure chat integration đang kiểm tra lần cuối. Không gọi Cloudinary/email/AI thật hoặc chạy backfill thật.

Xác nhận cuối quota: test:database exit0, gồm AI lỗi refund, retry thành công, replay không trừ thêm và câu hỏi mới bị429 khi hết lượt. PostgreSQL tạm đã dừng/dọn. Không có migration chạy vào database hiện tại.

## Áp dụng migration quota theo xác nhận — 02/11/2026

Local lỗi tải tài liệu: kiểm tra chỉ đọc xác nhận Document.file_size và UsageReservation chưa tồn tại, Prisma P2022. User đã đồng ý áp migration vào database cấu hình hiện tại (có thể dùng chung production). Kiểm tra chỉ có 20261102090000_account_quotas pending; prisma migrate deploy exit0. Sau đó truy vấn danh sách tài liệu kèm category/user và bảng quota thành công. Không sửa dữ liệu tài liệu, không bật quota, không push/deploy. Các ghi chú trước nói chưa áp dụng migration đã được thay thế bởi cập nhật này.

## Bộ sưu tập tài liệu — 25/11/2026

User yêu cầu triển khai Phần 1 của kế hoạch mở rộng đồ án. Working tree sạch khi bắt đầu; đã mở rộng backend/database theo phạm vi mới, giữ chức năng SavedDocument hiện có.

- Collection/CollectionItem và migration `20261125090000_collections`: tên, mô tả, PRIVATE/PUBLIC, thứ tự tài liệu, FK cascade chỉ xóa liên kết khi xóa bộ sưu tập/tài liệu. Không xóa tài liệu gốc khi xóa bộ sưu tập.
- API `/api/collections`: GET danh sách của tôi, POST tạo; GET/PUT/DELETE `/:id`; POST `/:id/items`; DELETE/PATCH `/:id/items/:documentId` (PATCH direction up/down). GET chi tiết hỗ trợ q tìm tên/mô tả. Kiểm tra độ dài/ID/visibility; response no-store; lỗi database không lộ chi tiết.
- Chỉ chủ sở hữu được chỉnh sửa, kể cả admin không tự có quyền sửa bộ riêng của người khác. Riêng tư trả404 cho người ngoài/khách. Công khai qua liên kết không tự cấp quyền tài liệu; dùng readableWhere/publicDocument hiện có, ẩn tài liệu xóa/gỡ/không được phép xem và không trả file_url. Số tài liệu trên danh sách chỉ đếm tài liệu người dùng đọc được.
- Mutation khóa hàng Collection trong transaction để serialize thêm/sắp xếp/xóa; thêm trùng idempotent qua khóa ghép. Khi tài liệu bị thu hồi quyền, lần đọc tiếp theo lọc lại quyền.
- Frontend lazy routes `/collections`, `/collections/:id`; navigation sidebar/account, form tạo/sửa, xác nhận xóa, chọn tài liệu mine/saved, tìm cục bộ theo tên/mô tả, lên/xuống (tắt khi đang lọc), sao chép liên kết công khai; thêm từ trang chi tiết tài liệu và tạo nhanh bộ mới. Dialog/loading/error/retry dùng component hiện có. Hướng dẫn Help cập nhật.
- Validation: backend115/115 và poller3/3, frontend lint/build đạt; sáu browser regression cũ đạt. Suite mới `collections.browser.cjs` đạt CRUD, chọn mine/saved, thêm từ chi tiết, sắp xếp/reload, tìm kiếm, đổi công khai, xóa, retry và1440/768/375px; đã xem ảnh mobile không tràn ngang. Browser dùng API mock, không gọi provider thật.
- `npm run test:database` đạt trên PostgreSQL14 tạm: kiểm thử owner/stranger/anonymous, public/private, lọc quyền, concurrent/idempotent add, move, search, trash/admin removal, count và safe delete; các test quota/payment hiện có và backup/restore17 bảng đạt. Các bảng collection rỗng ở thời điểm dump của fixture sau kiểm thử xóa; không coi đây là kiểm thử restore nội dung bộ sưu tập thực tế.
- Prisma Client đã generate. Sau xác nhận escalation, đã kiểm tra database cấu hình chỉ có migration collection đang chờ và áp dụng thành công; SELECT schema hai bảng mới đạt. Không sửa tài liệu hiện có, không tạo dữ liệu mẫu trên DB thật. Không in cấu hình/kết nối/bí mật.
- Chưa push/deploy hoặc restart tiến trình backend đang chạy của người dùng. Cần chạy backend source mới (ví dụ restart `npm run dev`) để nhận route mới. Không làm nhóm học tập/AI RAG/ôn tập trong Phần1.
- Giới hạn: công khai qua liên kết, chưa có trang khám phá bộ công khai; danh sách bộ sưu tập và nội dung tải toàn bộ, chưa phân trang. Không có ghi chú riêng từng tài liệu ở phần này. Không thay đổi chính sách quyền tài liệu hiện có.

## Theo dõi người dùng và bộ sưu tập — 25/11/2026

User đã chốt hai nhóm độc lập: followers/following trên hồ sơ; theo dõi bộ công khai và tab Đang theo dõi. Không làm thông báo cập nhật bộ sưu tập trong đợt này. Working tree sạch khi bắt đầu (phần bộ sưu tập trước đã được commit bởi người dùng).

- `UserConnections` dùng chung dưới thông tin Profile và UserProfile: số lượng thật, danh sách ảnh/tên/link, theo dõi lại/bỏ theo dõi, loading/error/retry/empty, dialog bàn phím, khóa nút khi mutation. Danh sách thuộc hồ sơ đang xem, trạng thái thao tác thuộc viewer được server xác nhận; không dựa vào localStorage userId để xác định self. Bỏ theo dõi trong danh sách following của mình gỡ dòng và tải lại số lượng. Guest xem danh sách nhưng đăng nhập mới thao tác được.
- Follow API giữ POST toggle cũ; thêm PUT/DELETE `/api/follow/:userId` đặt trạng thái idempotent. Kiểm tra ID/self/user tồn tại; GET status/list có optionalAuth, no-store, isSelf/isFollowing theo viewer. List chỉ trả thông tin công khai. Khóa hàng viewer trong transaction để serialize thao tác; thông báo theo dõi người dùng vốn có được tạo cùng transaction chỉ khi tạo quan hệ mới. Không có thông báo theo dõi bộ hoặc tài liệu mới.
- CollectionFollow khóa ghép user_id/collection_id, FK cascade và indexes; migration `20261125110000_collection_follows`. GET `/api/collections/following` chỉ của viewer; PUT/DELETE `/:id/follow`, read trả is_following. Chặn tự theo dõi bộ của mình và theo dõi bộ riêng tư; lock collection chung với đổi privacy để kiểm tra quyền nhất quán khi đồng thời. DELETE theo dõi idempotent kể cả bộ riêng tư/đã xóa.
- Bộ chuyển PRIVATE: API following chỉ trả id + available:false, không trả tên/mô tả/chủ bộ/số tài liệu. UI hiện “Bộ sưu tập không còn công khai” và bỏ theo dõi; không có link xem nội dung. Nếu công khai lại thì quan hệ còn giữ sẽ hiển thị lại. Xóa bộ cascade gỡ quan hệ. Theo dõi bộ không theo dõi chủ bộ và không thay đổi readableWhere tài liệu.
- Collections có tab Của tôi/Đang theo dõi, query `?tab=following` giữ tab khi reload; chi tiết công khai của người khác có nút theo dõi/bỏ theo dõi. Help cập nhật hướng dẫn cả hai nhóm. UserProfile chỉnh bố cục mobile để thông tin dài không tràn và avatar nằm trên banner.
- Kiểm chứng: `test:all` exit0 gồm backend115/115, poller3/3, lint/build và8 suite browser. Suite `follows.browser.cjs` kiểm tra own/other/self, stale localStorage identity, follow-back/unfollow/count/reload, disabled khi pending, retry, collection tabs/follow/private placeholder, hai loại theo dõi độc lập, guest và responsive. Đã xem screenshot mobile; chạy lại riêng follows với build mới sau cập nhật Help/vị trí avatar đạt. Không coi API mock là live E2E.
- `test:database` PASS PostgreSQL14 tạm: test mới `follows.integration.js` về counts/relations theo viewer, invalid/self, repeated/concurrent follow chỉ một quan hệ/thông báo, legacy toggle, private redaction, độc lập người/bộ, cascade, race đổi PRIVATE đang giữ lock. Backup/restore18 bảng đạt, có giữ fixture collection và relation theo dõi thực tế trong dump để đối chiếu.
- Prisma Client đã generate; sau escalation được chấp thuận, kiểm tra chỉ migration theo dõi bộ pending rồi migrate deploy thành công vào database cấu hình hiện tại; SELECT schema CollectionFollow đạt. Không sửa các bản ghi hiện có, không tạo follow/notification thử trên DB thật, không in bí mật.
- Chưa commit/push/deploy hoặc restart backend của người dùng. Không cần biến môi trường mới. Deploy phải chứa migration mới và backend chạy npm run build (generate + migrate deploy) như hiện có. Danh sách vẫn tải toàn bộ, chưa phân trang; thông báo cập nhật bộ để đợt sau.

## Thông báo tài liệu mới trong bộ đang theo dõi — 26/11/2026

User chọn trường hợp2: khi bộ đang theo dõi được thêm tài liệu mới. Không triển khai trường hợp1 (người đang theo dõi tạo bộ mới), chưa bắt đầu Phần2 nhóm học tập. Working tree sạch lúc bắt đầu.

- `notifyCollectionAddition` chạy cùng transaction thêm CollectionItem, dưới khóa hàng Collection hiện có. Thêm tài liệu đã có trả thành công nhưng không đổi thứ tự/timestamp hoặc tạo thông báo; concurrent/retry không tạo trùng. Lỗi tạo thông báo rollback cả item để retry an toàn. Bỏ rồi thêm lại là một sự kiện thêm mới.
- Chỉ bộ PUBLIC; người nhận là CollectionFollow hiện tại, tài khoản active/verified và có quyền đọc tài liệu; loại actor. Theo dõi tác giả đơn thuần không được nhận. Tài liệu pending chỉ thông báo cho follower có quyền (admin/chủ tài liệu). Unfollow dùng cùng khóa Collection để serialize với việc thêm tài liệu.
- Dùng Notification hiện có, không migration/env mới. Lưu nội dung chung không có tên + link nội bộ `/collections/:id?document=:documentId`. `resolveCollectionNotifications` nhận diện loại thông báo qua định dạng link này, truy vấn theo lô và xác minh PUBLIC + membership tài liệu trong bộ + readableWhere tại mỗi GET rồi mới hiển thị tên bộ/tài liệu hiện tại. Nếu mất quyền/bộ riêng tư/bộ hoặc tài liệu bị xóa/gỡ khỏi bộ: nội dung chung không chứa tên và link=null. Không truy cập file hoặc trừ quota. Loại thông báo cũ khác giữ nguyên; endpoint no-store, thứ tự created_at/id ổn định.
- Chuông kiểm tra tuần tự mỗi30giây, khi focus cửa sổ và khi mở; abort khi unmount, tránh response cũ ghi đè sau mark-read. Mở chuông không còn tự mark-all; thêm nút “Đánh dấu tất cả đã đọc”, chỉ cập nhật sau API thành công và tải lại để nhận sự kiện đến sau. Lỗi mark-read giữ unread và báo lỗi. Thông báo không khả dụng là nút disabled; mobile popup nằm trong màn hình. Help cập nhật.
- Kiểm chứng: test:all exit0 với backend115/115, poller3/3, lint/build,9 browser suites. Suite mới `collection-notifications.browser.cjs`: mở chuông lấy mới, badge, điều hướng bộ, read-all lỗi/thành công/reload, abort GET cũ, retry, unavailable và3viewport. Sau sửa vị trí popup mobile, build + suite mới chạy lại PASS, lint cuối sạch; đã xem screenshot mobile.
- test:database PASS PostgreSQL14 tạm, thêm `collection-notifications.integration.js`: đúng người nhận, không nhận khi chỉ follow tác giả, concurrent replay, pending/private, thu hồi quyền/remove/delete không lộ tên, read-all riêng từng tài khoản, rollback khi createMany lỗi, retry và thông báo cũ. Backup/restore18 bảng đạt.
- Không áp migration vì schema không đổi; không tạo thông báo/ghi dữ liệu trên database thật, không gọi email/provider thật. Chưa commit/push/deploy/restart tiến trình người dùng. Chỉ cần deploy cả backend/frontend source mới.
- Giới hạn rõ: thông báo trong ứng dụng, không email/push hệ điều hành; không gửi hồi tố cho tài liệu đã có, khi bộ mới công khai hoặc khi tài liệu đang có được duyệt sau đó. Thông báo cũ vẫn nằm trong lịch sử khi bỏ theo dõi; không nhận các lần thêm sau khi bỏ theo dõi. GET vẫn30 thông báo mới nhất, unreadCount toàn bộ như API cũ. Fan-out đồng bộ trong transaction, chưa hàng đợi/gộp nhiều sự kiện/tắt thông báo riêng từng bộ. Nếu thêm một bộ có rất nhiều follower, cần đo tải trước khi mở rộng quy mô.


## Phần 2 — Nhóm học tập (26/11/2026)

User yêu cầu tiếp tục Phần2. Đã đọc progress/UI_REDESIGN, giữ toàn bộ thay đổi thông báo bộ sưu tập chưa commit từ lượt trước.

- Nhóm riêng tư: tạo/sửa/xóa; OWNER/MANAGER/MEMBER; mời qua email tài khoản đã đăng ký, active/verified, chấp nhận/từ chối/hủy, hạn7ngày; đổi vai trò, xóa thành viên, rời nhóm, chuyển chủ sở hữu. Chủ nhóm phải chuyển quyền trước khi rời. Manager chỉ xóa MEMBER. Admin hệ thống không tự có quyền vào nhóm. API `/api/groups` xác thực, giới hạn mutation và khóa hàng nhóm trong transaction để kiểm tra quyền nhất quán.
- Tài liệu nhóm: thành viên chia sẻ tài liệu PUBLIC đã duyệt hoặc tài liệu PRIVATE đã duyệt do mình sở hữu. Chỉ chủ tài liệu được cấp owner_grant; việc lưu tài liệu công khai của người khác vào nhóm không cấp quyền nếu sau này tài liệu chuyển riêng tư. Không chia sẻ tiếp tài liệu riêng của người khác qua nhóm khác. Khi người cấp quyền rời/bị xóa khỏi nhóm, gỡ share do họ cấp và các liên kết bộ sưu tập liên quan. Gỡ share/xóa nhóm không xóa tài liệu gốc.
- Thêm Document.visibility PUBLIC/PRIVATE mặc định PUBLIC. Upload chọn quyền; chủ tài liệu đổi quyền tại chi tiết với content_version chống ghi đè cũ. Danh mục/tìm kiếm/hồ sơ công khai loại tài liệu PRIVATE. Chi tiết, file, ảnh bìa, Saved, bộ sưu tập và AI/chat kiểm tra quyền nhóm hiện tại; thông báo không lộ tên sau thu hồi quyền. Chuyển PRIVATE không tự hủy grant đã cấp cho nhóm; cần gỡ chia sẻ để thu hồi.
- Bộ sưu tập trong nhóm độc lập bộ cá nhân, chỉ thêm tài liệu đang chia sẻ vào chính nhóm; chủ bộ/manager/owner chỉnh sửa. Thảo luận20bài/trang, request_id chống gửi trùng, tác giả/staff xóa bài. Thông báo hoạt động dùng chuông hiện có, nội dung lưu chung, không lộ nội dung riêng tư; nhóm mất quyền không còn link truy cập.
- Frontend `/groups`, `/groups/:id`: nhóm của tôi/lời mời, bốn tab tài liệu/bộ sưu tập/thành viên/thảo luận, loading/error/retry, xác nhận thao tác xóa/chuyển quyền, navigation và Help. Giao diện dùng dữ liệu API thực.
- Kiểm chứng: backend115/115, poller3/3, lint/build và9 browser suites cũ đạt. Lệnh test:all ban đầu dừng ở locator test nhóm chọn nhầm option ẩn; đã sửa locator và bước retry. Suite nhóm chạy riêng sau build đạt toàn bộ, gồm đổi PUBLIC/PRIVATE persist và chọn quyền upload, bốn tab ở1440/768/375 không tràn. Lint cuối và git diff --check sạch. Không ghi nhận test:all nguyên lệnh exit0 ở lượt này; các thành phần đã đạt riêng sau sửa test.
- test:database đạt PostgreSQL tạm: invitations/expiry/replay/roles, concurrent sharing, private access và public-list filtering, cross-group isolation, discussion idempotency, leave/removal/transfer, saved/chat revocation; file route trả bytes trước rời và từ chối sau rời; delete không mất tài liệu. Backup/restore25 bảng đạt, fixture giữ dữ liệu nhóm. Không gọi provider thật.
- Prisma Client generate đạt. Sau approval escalation, script kiểm tra chỉ migration `20261126090000_study_groups` đang chờ, áp dụng thành công vào database cấu hình và SELECT xác minh cột visibility +7bảng mới. Không tạo dữ liệu mẫu/nhóm/lời mời trên DB thật. Không in cấu hình bí mật.
- Chưa commit/push/deploy/restart tiến trình người dùng. Cần deploy cả backend/frontend; môi trường DB khác cần migrate deploy và generate Prisma theo quy trình hiện có. Không thêm env. Chưa bắt đầu Phần3.
- Giới hạn: lời mời trong ứng dụng, chỉ tài khoản đã đăng ký, không gửi email; tài liệu riêng vẫn phải được duyệt trước chia sẻ nhóm. Danh sách nhóm/thành viên/tài liệu/bộ chưa phân trang; thảo luận phân trang20. Không realtime thảo luận; thông báo theo poller hiện có. Fan-out thông báo đồng bộ, chưa chứng nhận tải lớn.

## Chốt kiểm thử Phần 2 — 30/11/2026

- Theo yêu cầu tiếp tục, giữ nguyên toàn bộ source chưa commit của thông báo và nhóm học tập. Không thay đổi nghiệp vụ trong lượt này.
- `CHROME_PATH=/usr/bin/google-chrome npm run test:all` đã chạy trọn vẹn exit0: backend115/115, poller3/3, lint/build và10 browser suites, gồm nhóm học tập. Kết quả này thay thế ghi chú chưa có một lượt test:all hoàn chỉnh ở bàn giao26/11.
- `npm run test:database` exit0: PostgreSQL tạm kiểm tra payment/quota/collections/follows/notifications/groups và backup/restore25 bảng. Không dùng DB cấu hình hoặc provider thật. Lần chạy sandbox bị chặn, đã chạy lại ngoài sandbox theo approval.
- Cập nhật LOCAL_TESTING.md:10 browser suites, quota đã triển khai, SePay30phút, restore fixture25bảng và OAuth tùy chọn. Phân biệt kết quả security lịch sử với trạng thái hiện tại.
- Chưa thử thủ công nhiều tài khoản trên dịch vụ thật, chưa commit/push/deploy/restart ứng dụng người dùng. Phần3 chưa triển khai; bàn giao chưa có phạm vi chi tiết, đã hỏi lựa chọn AI RAG nhiều tài liệu hoặc ôn tập.

## Phần 3 — Hỏi đáp bộ sưu tập cá nhân, bản đầu (30/11/2026)

- User đồng ý triển khai hướng hỏi đáp nhiều tài liệu trong bộ cá nhân kèm nguồn. Đã giữ thay đổi nhóm/thông báo chưa commit.
- POST /api/collections/:id/ask: chỉ chủ bộ, JWT/AI limiter/quota; chọn1–8 documentIds, câu hỏi tối đa4000ký tự. Đọc nội dung thật PDF/DOCX/TXT, chia đoạn1200ký tự chồng200, xếp hạng từ khóa chuẩn hóa dấu tiếng Việt và chọn tối đa12nguồn có ưu tiên đa tài liệu. Chưa embeddings/vector index, chưa mở trực tiếp bộ nhóm.
- Parser chạy worker riêng, giới hạn thời gian12s/worker, heap128MB, tệp10MB/200trang PDF/200.000ký tự, tối đa2tệp song song. Nguồn file qua sourceForDocument có sẵn, không nhận URL từ client, không trừ quota tải xuống. Không OCR, không ghi chỉ mục/cache mới vào DB/đĩa.
- Dùng Gemini service hiện có; prompt chỉ dùng nguồn được chọn, không dùng web/metadata làm bằng chứng. Kiểm tra số citation thuộc nguồn được gửi, trả excerpt/title/documentId/page/chunk và link nội bộ. Kiểm tra citation không xác nhận tính đúng đắn ngữ nghĩa từng nhận định. UI render plain text để nội dung nguồn/AI không tạo HTML hoặc link ngoài.
- Kiểm tra owner/membership/readableWhere/content_version trước đọc, trước provider và trước trả lời. Thu hồi quyền hoặc sửa nội dung trong lúc AI chạy chặn kết quả. Quota refund khi lỗi/no evidence; trả lời thành công tính1lượt nếu quota bật. Deadline45s hiện có.
- CollectionChat ngay trên CollectionDetail của owner: chọn tài liệu, nhập câu hỏi, kết quả với đoạn nguồn/trang PDF, danh sách tệp bỏ qua, lỗi/thử lại/dừng chờ. Mỗi câu hỏi độc lập, chưa lưu lịch sử; dừng chờ chỉ hủy client, server có thể hoàn tất/tính lượt. Help và LOCAL_TESTING cập nhật.
- Kiểm chứng: test:all trọn lượt exit0 (backend122/122 tại thời điểm chạy, poller3/3, lint/build,11browser suites). Sau bổ sung fixture parser, suite RAG riêng8/8 đạt gồm PDF/DOCX/TXT thật. Browser RAG chạy lại đạt cả dừng chờ và screenshot375px; đã xem ảnh, không tràn ngang ở375/768/1440. git diff --check đạt.
- test:database exit0: thêm collection-rag.integration.js kiểm tra ownership, private/group grant, rời nhóm, gỡ tài liệu, thu hồi quyền khi đang sinh, no-evidence/provider refund và quota429; regression cũ và backup/restore25bảng đạt. DB tạm tự dọn; provider/storage trong integration và browser đều mock.
- Không migration/dependency/env mới, không chạm DB cấu hình, không gọi Gemini/Cloudinary thật, không commit/push/deploy/restart tiến trình người dùng. Cần restart source mới để thử thủ công. Không dùng dist của test để deploy.
- Phạm vi tiếp theo tùy yêu cầu: thử thật với tài liệu kiểm thử; nâng retrieval ngữ nghĩa/embeddings, lưu lịch sử hỏi đáp bộ, mở bộ nhóm; công cụ ôn tập chưa triển khai.

## Nhắn tin riêng với người dùng và admin — 30/11/2026

- User tạm hoãn công cụ ôn tập, yêu cầu chat với admin và người khác. Đã giữ mọi thay đổi chưa commit của nhóm/thông báo/RAG và file tổng quan.
- DirectThread theo cặp low_id/high_id unique, DirectMessage có mã gửi unique theo thread/sender/request. Migration20261130090000_direct_messages tạo2bảng/index/FK/check, không sửa dữ liệu cũ. Xóa tài khoản cascade xóa hội thoại liên quan; cleanup đăng ký có guard giữ tài khoản có dữ liệu hộp thư.
- API /api/messages JWT: tìm người dùng theo tên, danh sách admin active/verified không trả email; tạo/mở cặp; list30/trang; lịch sử50/lần với before/after; gửi văn bản4000ký tự; unread tổng; read-through riêng từng bên. Chỉ thành viên cặp được đọc/gửi, admin không bypass. Không có inbox hỗ trợ dùng chung: người dùng chọn admin cụ thể.
- Transaction lock thread serialize send/read, retry cùng mã trả tin cũ, mã dùng nội dung khác409. Read marker chỉ tăng và xác minh mốc thuộc thread, không tự đọc các tin mới hơn. Người nhận bị khóa/unverified không nhận tin mới. Mở/gửi có limiter40/phút theo tài khoản. Không gửi email/notification ngoài ứng dụng, không AI/quota AI.
- UI /messages: tìm người nhận, chọn admin, list hội thoại/số unread, nội dung/tải cũ/gửi/lỗi/thử lại. Hộp đang mở poll3s tuần tự, list10s và header badge15s, focus refresh; hủy khi chuyển thread/rời trang. Pending requestId giữ khi retry cùng nội dung trong màn hình; không lưu pending qua reload. Nội dung plain text. Nút Nhắn tin trên hồ sơ người khác và Chat với admin trên Support; Help/privacy/tổng quan/LOCAL_TESTING cập nhật.
- test:all exit0: backend123/123, polling3/3, lint/build và12browser suites. Suite mới kiểm tra start user/admin, mất response đã commit→retry không trùng, reload, incoming polling, read error/retry, tin cũ, search và375/768/1440; đã xem screenshot mobile.
- test:database exit0: quyền private/admin ngoài cuộc, pair concurrency, idempotency, unread/read race, before/after pagination, peer disabled, safe cascade; dump/restore27bảng có giữ hội thoại admin/tin nhắn fixture. Test mới ban đầu đếm cả admin fixture của suite cũ, đã lọc theo tên fixture rồi chạy lại đạt. Không gửi tin vào database thật trong kiểm thử.
- Prisma generate đạt. Sau approval escalation, script xác minh chỉ migration direct_messages pending rồi migrate deploy thành công vào DB cấu hình hiện tại, SELECT LIMIT0 xác minh schema2bảng. Không tạo user/hội thoại/tin mẫu hoặc in cấu hình bí mật. Môi trường khác cần áp migration khi deploy.
- Chưa commit/push/deploy hoặc restart tiến trình của người dùng; cần restart npm run dev để nhận route/Prisma Client mới. git diff --check đạt. Không dependency/env mới.
- Giới hạn: polling chưa WebSocket, chỉ văn bản; chưa attachments/call/edit/delete/retract/block/online/push. Không mã hóa đầu cuối. Lịch sử lưu trong DB; chỉ kiểm thử dịch vụ nội bộ bằng DB tạm/API mock, chưa chat thủ công giữa tài khoản thật. Phần ôn tập vẫn tạm hoãn.

## Sửa lỗi kiểm thử CI sau push — 30/11/2026

- User gửi log GitHub Actions commit6dc9582: collection-notifications.browser.cjs timeout ở bước chờ nút Đánh dấu tất cả đã đọc xuất hiện lại sau API mark-read503 (dòng58 cũ). Các suite trước đó đã PASS trong log.
- Tái hiện xác định bằng focusout relatedTarget=null khi nút đang disabled: NotificationBell đóng popup do coi mất focus tạm thời là chuyển focus ra ngoài. Ca mới thất bại trên source cũ (aria-expanded=false), đạt sau sửa onBlur chỉ đóng khi có relatedTarget thực sự nằm ngoài. Outside mousedown/Escape vẫn hoạt động.
- Bổ sung regression giữ request lỗi pending để chủ động tái hiện mất focus; kiểm tra retry, stale GET, Tab và click ngoài. Bắt rejection của waitForResponse ngay khi tạo để không che lỗi assertion khi đóng browser. Không tăng timeout/loại bỏ assertion cũ.
- Frontend lint/build đạt; chạy riêng collection-notifications và ux-improvements exit0 trên Chrome local, gồm3viewport và keyboard/menus/dialog. git diff --check đạt. Chưa rerun GitHub Actions, chưa commit/push; cần đưa bản sửa lên để CI kiểm chứng trên Chromium của runner. Không sửa backend/DB/env.
