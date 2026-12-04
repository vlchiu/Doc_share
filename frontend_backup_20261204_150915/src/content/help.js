export const guides = [
  {
    id: "messages", title: "Nhắn tin với người dùng và admin", to: "/messages", action: "Mở hộp thư",
    steps: [
      "Mở Tin nhắn, nhập ít nhất 2 ký tự tên để tìm người dùng hoặc chọn Liên hệ admin. Bạn cũng có thể bấm Nhắn tin trên hồ sơ người khác.",
      "Chọn người nhận để mở hội thoại riêng; mỗi cặp tài khoản dùng chung một hội thoại. Nhập văn bản tối đa 4.000 ký tự rồi bấm Gửi tin nhắn.",
      "Tin nhắn được lưu theo tài khoản và mở lại sau khi tải trang. Hộp thư có số tin chưa đọc; hội thoại đang mở tự kiểm tra tin mới mỗi 3 giây. Có nút tải tin cũ và phân trang danh sách hội thoại.",
      "Nếu chưa xác nhận gửi thành công, giữ nguyên nội dung và bấm Gửi lại để tránh tạo bản sao. Sửa nội dung rồi gửi là tin nhắn mới.",
      "Chat với admin là nhắn riêng cho admin bạn chọn, không phải gửi tới toàn bộ quản trị viên. Admin khác không tự được đọc. Chưa hỗ trợ tệp đính kèm, gọi điện, thu hồi/xóa tin hoặc trạng thái online.",
    ],
  },
  {
    id: "groups",
    title: "Học tập cùng nhóm",
    to: "/groups",
    action: "Mở nhóm học tập",
    steps: [
      "Tạo nhóm, đặt tên và mô tả. Nhóm chỉ dành cho thành viên; người được mời cần chấp nhận trong tab Lời mời (lời mời có hiệu lực 7 ngày).",
      "Chủ nhóm phân quyền quản lý/thành viên và chuyển quyền chủ nhóm. Chủ nhóm/quản lý được mời thành viên; quản lý chỉ được đưa thành viên thường ra khỏi nhóm.",
      "Tab Tài liệu cho phép chia sẻ tài liệu đã duyệt từ Tài liệu của tôi hoặc Tài liệu đã lưu. Chỉ chủ tài liệu được chia sẻ tài liệu riêng tư; thành viên khác không được chia sẻ tiếp quyền riêng tư đó sang nhóm khác.",
      "Chọn Riêng tư khi tải lên hoặc đổi Quyền hiển thị tài liệu trên trang chi tiết. Tài liệu cũ vẫn công khai. Đổi riêng tư vẫn giữ các quyền chia sẻ nhóm mà chính bạn đã cấp; gỡ khỏi nhóm để thu hồi quyền cụ thể.",
      "Tab Bộ sưu tập tổ chức các tài liệu đã chia sẻ trong nhóm. Người tạo bộ và chủ nhóm/quản lý được sửa bộ; không có liên kết công khai cho bộ của nhóm.",
      "Tab Thảo luận cho phép đăng nội dung và xem các trang trước. Bạn được xóa bài của mình; chủ nhóm/quản lý được xóa bài trong nhóm.",
      "Khi rời nhóm hoặc bị đưa ra khỏi nhóm, bạn mất quyền đọc chỉ được cấp qua nhóm, kể cả qua file, ảnh bìa, tài liệu đã lưu và hội thoại AI. Quyền bạn cấp cho nhóm bằng cách chia sẻ tài liệu của mình cũng bị thu hồi. Tài liệu công khai vẫn công khai.",
      "Chủ nhóm cần chuyển quyền trước khi rời, hoặc xóa nhóm. Xóa nhóm/gỡ tài liệu/xóa bộ của nhóm không xóa tài liệu gốc. Hoạt động chính có thông báo trong chuông; chưa có email mời hoặc chat thời gian thực.",
    ],
  },
  {
    id: "collections",
    title: "Tổ chức bộ sưu tập tài liệu",
    to: "/collections",
    action: "Mở bộ sưu tập",
    steps: [
      "Tab Của tôi chứa bộ sưu tập bạn tạo; tab Đang theo dõi chứa bộ công khai bạn đã theo dõi.",
      "Tạo bộ sưu tập, nhập tên và mô tả. Bộ sưu tập mới mặc định riêng tư.",
      "Bấm Thêm tài liệu để chọn từ tài liệu của tôi hoặc tài liệu đã lưu; cũng có thể thêm ngay trên trang chi tiết tài liệu.",
      "Tìm theo tên hoặc mô tả; xóa từ khóa tìm kiếm để dùng nút lên/xuống sắp xếp tài liệu.",
      "Đổi sang Công khai qua liên kết rồi sao chép liên kết để chia sẻ. Người xem chỉ thấy tài liệu họ có quyền đọc.",
      "Bấm Theo dõi bộ sưu tập trên bộ công khai của người khác để mở lại trong tab Đang theo dõi. Theo dõi bộ không tự theo dõi chủ bộ và không cấp thêm quyền tài liệu.",
      "Khi bộ chuyển riêng tư, chỉ hiện Bộ sưu tập không còn công khai và bạn vẫn có thể bỏ theo dõi; nếu chủ bộ công khai lại, bộ sẽ hiển thị trở lại. Bộ bị xóa tự biến mất khỏi danh sách.",
      "Chuông thông báo kiểm tra cập nhật mỗi 30 giây và tải lại khi mở. Chọn Đánh dấu tất cả đã đọc để xóa số thông báo chưa đọc. Nếu nội dung mất quyền truy cập, thông báo cũ sẽ ẩn tên và không cho mở liên kết.",
      "Chỉ thông báo khi có tài liệu được thêm mới; không gửi khi tạo bộ mới, sắp xếp, thêm lại tài liệu đang có hoặc chuyển bộ sang công khai. Bỏ rồi thêm lại tài liệu là một lần thêm mới.",
      "Trong bộ sưu tập của mình, mục Hỏi AI cho phép chọn tối đa 8 tài liệu PDF có văn bản, DOCX hoặc TXT rồi đặt câu hỏi cụ thể. Mở nguồn trích dẫn để kiểm tra đoạn văn và trang PDF. Tệp quét chưa có OCR hoặc tệp quá giới hạn được báo riêng. Mỗi câu hỏi độc lập, kết quả chưa lưu vào lịch sử chat; trả lời thành công dùng hạn mức AI.",
      "Bỏ tài liệu khỏi bộ sưu tập hoặc xóa bộ sưu tập không xóa tài liệu gốc và không bỏ lưu tài liệu.",
    ],
  },
  {
    id: "following",
    title: "Người theo dõi và đang theo dõi",
    to: "/profile",
    action: "Mở hồ sơ",
    steps: [
      "Dưới thông tin hồ sơ, bấm Người theo dõi để xem ai đang theo dõi bạn; bấm Đang theo dõi để xem những người bạn theo dõi.",
      "Mỗi dòng có ảnh, tên, liên kết hồ sơ và nút theo dõi lại hoặc bỏ theo dõi. Bạn không thể tự theo dõi chính mình.",
      "Trên hồ sơ người khác, danh sách thuộc về người đó nhưng trạng thái và nút thao tác luôn theo tài khoản đang đăng nhập.",
      "Theo dõi là quan hệ một chiều và độc lập với theo dõi bộ sưu tập. Khi bộ công khai đang theo dõi được thêm tài liệu bạn có quyền đọc, thông báo sẽ xuất hiện ở biểu tượng chuông.",
    ],
  },
  {
    id: "account",
    title: "Tạo tài khoản và đăng nhập",
    to: "/register",
    action: "Tạo tài khoản",
    steps: [
      "Nhập họ tên, email và mật khẩu ở trang Đăng ký; nhập lại mật khẩu để xác nhận.",
      "Mở email và nhập mã OTP 6 chữ số. Nếu chưa thấy thư, kiểm tra Spam hoặc dùng nút gửi lại khi hết thời gian chờ.",
      "Đăng nhập bằng email/mật khẩu hoặc nút Google. Nếu quên mật khẩu, dùng liên kết khôi phục ở trang đăng nhập.",
    ],
  },
  {
    id: "documents",
    title: "Tìm, xem và lưu tài liệu",
    to: "/documents",
    action: "Khám phá tài liệu",
    steps: [
      "Nhập từ khóa ở thanh tìm kiếm. Lọc theo định dạng, danh mục hoặc ngày; chọn cách sắp xếp phù hợp.",
      "Mở Xem chi tiết để đọc thông tin và chọn xem trực tuyến hoặc tải xuống. Quyền xem và lượt tải phụ thuộc tài khoản, trạng thái tài liệu.",
      "Bấm Lưu tài liệu để xem lại trong Tài liệu đã lưu. Mục Lịch sử tải xuống giúp tìm các tài liệu đã tải.",
    ],
  },
  {
    id: "upload",
    title: "Chia sẻ tài liệu của bạn",
    to: "/upload",
    action: "Tải tài liệu lên",
    steps: [
      "Chuẩn bị tệp bạn có quyền chia sẻ. Tệp được hỗ trợ và dung lượng tối đa 20 MB được hiển thị ở trang tải lên.",
      "Chọn tệp, nhập tiêu đề, mô tả, loại tài liệu và danh mục. Kiểm tra thông tin rồi gửi.",
      "Theo dõi trạng thái trong Tài liệu của tôi. Mở chi tiết tài liệu → Quản lý ảnh bìa tài liệu để chọn JPG, PNG hoặc WebP tối đa 5 MB. Thay ảnh bìa hoặc nội dung cần được duyệt lại.",
    ],
  },
  {
    id: "ai",
    title: "Hỏi AI và tìm thông tin trên web",
    to: "/ai-chat",
    action: "Mở AI Chat",
    steps: [
      "Dùng AI Chat để đặt câu hỏi chung. Để hỏi theo tài liệu, mở trang chi tiết rồi chọn Hỏi AI về tài liệu này.",
      "Đặt câu hỏi cụ thể: tóm tắt một phần, giải thích thuật ngữ hoặc tạo câu hỏi ôn tập. Hội thoại được lưu theo tài khoản sau mỗi câu trả lời thành công. Chọn lịch sử để mở lại, đổi tên hoặc xóa; dùng Tải tin nhắn cũ để xem thêm.",
      "Dùng Web Search để tìm nguồn trên Internet. Mở các trích dẫn để kiểm chứng; nếu AI chưa tạo được tổng hợp, bạn vẫn có thể đọc nguồn tìm được.",
    ],
  },
  {
    id: "vip",
    title: "Gói VIP và chuyển khoản QR",
    to: "/vip",
    action: "Xem các gói VIP",
    steps: [
      "Xem giá và thời hạn đang hiển thị, chọn gói rồi kiểm tra tổng tiền trước khi tiếp tục.",
      "Nếu được người vận hành hướng dẫn thử thanh toán, kiểm tra tài khoản nhận, số tiền và nội dung chuyển khoản trên màn QR. Website thử nghiệm không đồng nghĩa giao dịch ngân hàng là mô phỏng.",
      "Giữ mã đơn và chứng từ. Dùng nút kiểm tra trạng thái khi cần; nếu chưa được xác nhận, đừng tạo thêm giao dịch cho cùng mục đích trước khi đối chiếu.",
    ],
  },
];
export const faqs = [
  [
    "Không nhận được OTP thì làm gì?",
    "Kiểm tra địa chỉ email, thư rác và chờ hết thời gian đếm ngược để gửi lại. Nếu vẫn không nhận được, ghi lại thời điểm và thông báo lỗi để trao đổi với người vận hành bản thử nghiệm.",
  ],
  [
    "Vì sao không tìm thấy tài liệu?",
    "Thử từ khóa ngắn hơn hoặc xóa bộ lọc. Tài liệu chưa được duyệt, đã bị xóa hoặc không được cấp quyền có thể không xuất hiện. Lỗi kết nối sẽ có thông báo và nút Thử lại riêng.",
  ],
  [
    "Tại sao AI không trả lời hoặc không có bản tổng hợp?",
    "Dịch vụ AI có thể tạm lỗi hoặc hết hạn mức. Với Web Search, hãy mở danh sách nguồn nếu đã có kết quả. Khi thử lại, giữ câu hỏi ngắn và rõ; không xem câu trả lời AI là nguồn xác nhận cuối cùng.",
  ],
  [
    "Có thể khôi phục tài liệu đã xóa không?",
    "Mở Thùng rác và chọn Khôi phục nếu thao tác được cho phép. Tài liệu bị quản trị viên gỡ có giới hạn riêng. Xóa vĩnh viễn không có thao tác hoàn tác trong giao diện.",
  ],
  [
    "Xóa lịch sử có hoàn lại lượt tải không?",
    "Xóa lịch sử chỉ dọn danh sách hiển thị; không phải thao tác hoàn lại lượt tải hoặc hủy giao dịch.",
  ],
  [
    "Báo lỗi hoặc báo cáo bản quyền ở đâu?",
    "Trang Hỗ trợ giúp chuẩn bị nội dung gửi cho người vận hành. Bản thử nghiệm chưa công bố email hỗ trợ; sử dụng kênh đã nhận lời mời thử nghiệm, không gửi mật khẩu, OTP hay API key.",
  ],
];
