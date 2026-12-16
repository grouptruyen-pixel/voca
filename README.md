# Voca · Học và ôn từ vựng TOEIC

**Học theo tuyến 10 điểm, rồi kiểm tra từng từ ngay cả khi không đi theo thứ tự.**
Bộ TOEIC 600 giữ 600 mã thẻ, chia 60 nhóm. TOEIC 3000 là mục chờ dữ liệu, không gộp thêm bản sao để đủ số.

## Mở và học

- Giải nén toàn bộ gói, sau đó mở `index.html` bằng trình duyệt hiện đại. Không cần tài khoản, máy chủ hay bước cài đặt. Không mở trực tiếp trong cửa sổ xem trước tệp nén.
- Muốn thử qua HTTP trên máy đang dùng? Từ thư mục có `index.html`, chạy `python -m http.server 8000 --bind 127.0.0.1` và mở <http://127.0.0.1:8000/>. Dừng bằng Ctrl+C. Chỉ chạy lệnh này nếu cổng 8000 đang trống.
- Bắt đầu bằng nhóm 01. Nghe mẫu, thử nói lại rồi hình dung hành động ở đúng địa điểm. Khi tự nhớ, hãy nói từ, cách đọc và nghĩa trước khi xem lại đáp án.
- Tìm theo từ tiếng Anh, nghĩa tiếng Việt có hoặc không dấu, hay mã như `103`. Ví dụ, so sánh hai thẻ **Close**: 103 là tính từ có âm cuối /s/, 104 là động từ có âm cuối /z/.
- Dùng mục ôn tập để xem lại thẻ đến hạn. Khi làm trắc nghiệm, hãy đọc cả ngữ cảnh nếu gặp từ có nhiều nghĩa. Kết quả bài làm không phải điểm thi TOEIC chính thức.

### Nội dung nào dùng để học phát âm?

Dùng **thẻ v2** để học. Móc gần âm tiếng Việt chỉ là liên tưởng, không thay IPA hoặc giọng mẫu. Đường dẫn từ điển cần Internet: chọn đúng từ loại và nghĩa khi nghe. Giọng tổng hợp, nếu trình duyệt có hỗ trợ, phụ thuộc thiết bị và không phải bản thu của từ điển.

**LOCI động**: mở `#loci` hoặc một mốc như `#loci/363`. Các chi tiết trong chính tranh gốc tự chuyển động khi mở mốc. **Dừng** giữ nguyên tư thế và **Tiếp tục** chạy từ đó. Nếu thiết bị bật giảm chuyển động, tranh mặc định đứng yên. Mỗi thẻ có mốc → hành động → nghĩa và mẹo gợi âm tiếng Việt riêng với IPA/mẫu nghe. Ví dụ, *mít* giúp liên tưởng *meet* (/miːt/), nhưng không thay cách đọc tiếng Anh. Chọn **Tự nhớ** để ẩn tranh, từ, đáp án và phần nghe. Dữ liệu học tập, thư viện tranh tĩnh và PDF/ZIP gốc không đổi.

**Mười tranh gốc** và tài liệu PDF giữ lại tuyến ghi nhớ ban đầu. Một số cảnh và câu gợi nhớ của tuyến này khác bản v2. Hãy xem riêng như tư liệu gốc, không ghép hình cũ với cách đọc mới một cách máy móc. Thư viện có 600 tranh: 10 tranh gốc và 590 minh họa bổ sung từ mốc 011 đến 600 theo nội dung thẻ v2. Trang chỉ hiển thị và tải hình cho nhóm đang xem. Mỗi trang có 10 tranh; PDF và ZIP gốc vẫn chỉ chứa mốc 001–010.

### Tiến độ nằm ở đâu?

Dấu lưu, lịch ôn và kết quả chỉ nằm trong bộ nhớ cục bộ của trình duyệt, không đồng bộ giữa các thiết bị. Hãy sử dụng cùng địa chỉ và hồ sơ trình duyệt. Mở tệp khác, chuyển từ tệp sang web, đổi cổng, dùng chế độ riêng tư hoặc xóa dữ liệu trang có thể làm mất hoặc tách tiến độ. Một số ứng dụng mở tệp trên điện thoại không hỗ trợ JavaScript hoặc lưu cục bộ; khi đó hãy dùng trình duyệt và địa chỉ web ổn định.

## Dữ liệu và mã nguồn

| Tệp | Nội dung |
| --- | --- |
| `index.html`, `styles.css` | Bố cục, giao diện đáp ứng và kiểu chữ cục bộ |
| `app.js`, `voca-core.js` | Điều hướng, thẻ học, ôn tập và trắc nghiệm |
| `data/Worlds600-IPA-meo-nho-v2.csv` | Bảng nguồn v2 |
| `data/toeic600.json`, `data/toeic600.js` | Cùng dữ liệu đã chuẩn hóa; bản JS nạp được cả khi mở tệp cục bộ |
| `data/original-gallery.*`, `data/original-guide.js` | Hình, địa điểm và bài hướng dẫn gốc |
| `assets/original/` | 10 tranh WebP, ảnh thu nhỏ, [PDF gốc](assets/original/10-tu-dau.pdf) và [ZIP gốc](assets/original/10-tranh.zip) |
| `data/illustrated-gallery.*`, `assets/illustrated/` | 590 tranh bổ sung & mô tả thay thế |
| `assets/fonts/` | Be Vietnam Pro và Newsreader, đi kèm từng giấy phép SIL OFL |

Không dùng từ tiếng Anh làm khóa riêng. Có 595 cách viết cho 600 thẻ vì Address (016/017), Anticipate (040/058), Break (077/078), Close (103/104), Commercial (111/112) xuất hiện hai lần. Tiến độ cần bám mã khóa học và mã thẻ.

## Kiểm tra và cập nhật

- Chạy `python tools/import-toeic600.py --check` để đối chiếu các bản dùng cho trình duyệt với CSV và bảng từ loại, địa điểm. Kiểm tra này không thay tệp.
- Từ loại do người biên soạn bổ sung theo nghĩa của từng mốc; nhóm 02–60 dùng tuyến gợi ý. Bảng CSV được kiểm tra bằng SHA-256; giữ nguyên cả mã hóa và dấu xuống dòng. Khi cần chỉnh từ loại hoặc địa điểm, cập nhật `tools/word-classes.txt` hoặc `tools/routes.txt` và chạy `python tools/import-toeic600.py`. Lệnh không có `--check` sẽ **ghi lại hai tệp** `data/toeic600.js` và `data/toeic600.json`.
- Chạy `node tools/test-voca.cjs` (Node.js 22) để kiểm tra bộ lọc, cách lưu tiến độ, lịch ôn và cách tạo câu hỏi theo hai chiều. Không cần npm.
- Chạy `python tools/check-gallery.py` để kiểm tra ID 011–600, ảnh SVG tự chứa và mô tả thay thế.
- Chạy `python tools/check-loci.py` để xác minh đủ 600 mốc, cue được chia nhóm và mã SVG tĩnh tự chứa.
- Kiểm tra nhanh sau mỗi lần cập nhật: mở thẳng `#learn/103`, tải lại trang và so sánh với `#learn/104`; xem bộ 10 tranh gốc; lưu một thẻ và làm trọn một bài trắc nghiệm trên điện thoại.

## Xem trước và đóng gói

- Website dùng đường dẫn tương đối. Khi triển khai tại một thư mục con như `/voca/`, giữ nguyên cây thư mục và để `index.html` ở đầu thư mục đó. Không cần máy chủ ứng dụng. Có thể mở trực tiếp `/voca/#gallery/page/60` hoặc `/voca/#gallery/600`.
- Chạy `python tools/export_standalone.py` để kiểm tra dữ liệu, tranh, tệp gốc và các đường dẫn có thể đóng gói. Yêu cầu Python 3.10 trở lên; không cần thư viện bổ sung.
- Chạy `python tools/export_standalone.py Voca.html` để tạo **một tệp học ngoại tuyến**. Chọn tên tệp chưa tồn tại. Bản này có nội dung bài học và 600 tranh; các nút tải PDF và ZIP gốc chỉ có ở bản đầy đủ. Tệp đơn không cần đặt cạnh tệp nguồn.
- Trước khi đưa lên một kho công khai, kiểm tra quyền chia sẻ của cả tệp đính kèm và bảng nguồn. Bản phát hành cục bộ không tự đưa nội dung hay lịch sử học lên mạng.

### LOCI động trên tranh gốc

Mở một mốc ở `#loci/NNN` để xem các chi tiết trong chính tranh gốc chuyển động lặp tự động. Dùng **Dừng** giữ nguyên khung hình và **Tiếp tục** chạy từ cùng vị trí. Thiết bị có cài đặt giảm chuyển động mặc định xem tranh tĩnh. Danh sách, thẻ cũ và thư viện vẫn là tranh tĩnh; không tự phát âm thanh.

Trang đọc từng khối dữ liệu thời gian và đúng một cảnh SVG khi mở mốc. 590 cảnh SVG giữ phần nét/màu/lớp từ nguồn gốc; 10 cảnh raster dùng lại pixel gốc và chỉ khôi phục vùng bị lộ sau khi tách chi tiết. Files nguồn trong `assets/original/` và `assets/illustrated/` không bị thay thế.

Kiểm tra bản dựng bằng `python tools/check-native.py`. Để xem ứng dụng nhiều tệp, chạy một máy chủ tĩnh trên HTTP; nếu cần mở trực tiếp bằng file, xuất một tệp bằng `python tools/export_standalone.py Voca-LOCI.html`.


### Vuốt và MP3 offline

Vuốt trái/phải trên thẻ học, cảnh LOCI đang mở hoặc tranh để sang mốc kế bên. Vuốt dọc vẫn cuộn bình thường; không tự vượt đầu/cuối bộ từ. Nút trước/sau giữ nguyên. **Tự nhớ** không lộ đáp án qua lần vuốt.

**Nghe từ tiếng Anh** mở tệp MP3 Anh–Mỹ; **Nghe cách nhớ** mở phần hướng dẫn tiếng Việt đúng với mốc hiện tại. Hai tệp này là giọng máy được tổng hợp ngoại tuyến, không phải bản thu từ điển. Không tự phát hoặc tải chúng khi chỉ lật thẻ, và chúng dừng khi rời mốc. Xem [ghi công phiên bản giọng máy](audio/CREDITS.md).

Bảng `data/mnemonics.json` đối chiếu đủ 600 ID với chính nội dung LOCI đã công bố, cách nhớ và hai đường dẫn audio. Tiến độ người học vẫn lưu trên thiết bị như trước. Không có tranh vẽ mới trong bản này.
