# Chấm trắc nghiệm – Tổ Toán THPT Phan Đăng Lưu

App web chấm phiếu trắc nghiệm bằng camera hoặc ảnh chụp. Số câu tối đa là **12 · 4 · 6**:
- Phần I: 12 câu, chọn A–D
- Phần II: 4 câu Đúng/Sai, mỗi câu 4 ý
- Phần III: 6 câu trả lời ngắn

Việc nhận diện phiếu chạy ngay trên điện thoại hoặc máy tính. Khi đăng nhập, dữ liệu được lưu vào tài khoản để dùng chung giữa các máy.

## Các tệp trong thư mục

| Tệp | Dùng để |
|---|---|
| `index.html` | Toàn bộ app, chỉ cần một tệp này để chạy |
| `Phieu_TN_12-4-4_tu_luan_2cau_co_phach.pdf` | Mẫu **12 · 4 · 4 + tự luận 2 câu** có đầu phách: Phần 1 (3,0đ), Phần 2 (4,0đ), Phần 3 4 câu (2,0đ), Phần 4 tự luận 2 câu (1,0đ); trang 2 là phiếu tự luận Câu 1, Câu 2 |
| `Phieu_TN_kho_lon_12-4-6_co_phach.pdf` | **Khổ lớn** (ô tô to hơn ~35%, kín trang A4) có đầu phách – nên dùng khi photo |
| `Phieu_TN_kho_lon_12-4-4_tu_luan_co_phach.pdf` | Khổ lớn 12 · 4 · 4 + tự luận 2 câu |
| `Phieu_TN_12-4-6_co_phach.pdf` | Phiếu in sẵn **có đầu phách** (2 trang): trang 1 là phách + phần tô trắc nghiệm; trang 2 là phiếu tự luận riêng, có phách riêng (in mặt sau hoặc tờ rời đều được) |
| `Phieu_TN_co_phach_khong_SBD_ma_de_4_so.pdf` | **Mẫu tổ dùng khi rọc phách**: phần làm bài KHÔNG có SBD (chỉ Số phách + STT), mã đề 4 số, ô tô to, in đậm; trang 2 là lưu ý (in mặt sau) |
| `Phieu_TN_TL_A3_co_phach_khong_SBD.pdf` | Tờ **A3 gấp đôi = 4 trang** (kiểu giấy thi): trang 1 là phiếu trắc nghiệm (giống mẫu A4 không SBD, app chấm bình thường), trang 2–4 là giấy làm Phần IV tự luận; dải trên cùng của cả 4 trang được rọc cùng phách. In 2 mặt khổ A3 ngang, lật theo cạnh ngắn, rồi gấp đôi |
| `Phieu_TN_TL_4_trang_A4_co_phach_khong_SBD.pdf` | Cùng mẫu 4 trang trên giấy A4 (máy in không có A3): 2 tờ in 2 mặt, ghim lại |
| `Phieu_TN_12-4-6_ma_de_4_so_co_phach.pdf` | Như mẫu trên nhưng **mã đề 4 chữ số** (có thêm ô vuông nhỏ cạnh ô chỉ hướng để app tự nhận ra mẫu 4 số) |
| `Phieu_TN_12-4-6_co_tu_luan.pdf` | Phiếu in sẵn: 1 phiếu/A4, nửa dưới kẻ dòng cho phần tự luận |
| `Phieu_TN_12-4-6_2phieu_A4.pdf` | Phiếu in sẵn: 2 phiếu/A4, cắt đôi (chỉ trắc nghiệm) |
| `Phieu_TLTN_BGD_2025_40-8-6_SBD_8_so_ma_de_4_so.pdf` | **Phiếu trả lời trắc nghiệm Bộ GD&ĐT – mẫu 2025** (M.2025.40.8.6): 40 · 8 · 6, SBD 8 số, mã đề 4 số, không phách. App tự nhận (8 ô vuông neo 3 mm, vạch định vị bên phải cột SBD) |
| `Phieu_TLTN_BGD_40-8-6_ma_de_4_so.pdf` | **Phiếu trả lời trắc nghiệm của Bộ GD&ĐT**: 40 · 8 · 6, SBD 8 số, mã đề 4 số |
| `Phieu_TN_co_phach_2_mat_40-8-6.pdf` | Mẫu **có phách 2 mặt** (bố cục như phiếu Bộ, mã đề 4 số, không có ô SBD); mặt sau là giấy tự luận |
| `src/`, `build.py` | Mã nguồn để sửa app về sau (không cần đụng tới) |

## Đưa lên GitHub và Vercel (không cần biết code)

1. Vào https://github.com/new, đặt tên repo là `cham-trac-nghiem`, chọn **Public**, bấm **Create repository**.
2. Trong repo mới, bấm **uploading an existing file**. Kéo **tất cả** tệp và thư mục `src` trong thư mục này vào, rồi bấm **Commit changes**.
3. Vào https://vercel.com/new, chọn repo `cham-trac-nghiem`, bấm **Deploy**. Không cần chỉnh thiết lập gì.
4. Khoảng 1 phút sau, Vercel cấp link dạng `https://cham-trac-nghiem.vercel.app`. Gửi link này cho giáo viên trong tổ.

Khi cập nhật app, chép toàn bộ nội dung bản mới vào thư mục gốc của repo, gồm `index.html`, `src/`, `api/`, `package.json` và `sw.js`. Vercel sẽ tự triển khai lại. Nếu tự sửa mã trong `src/`, chạy `python build.py` từ thư mục gốc để tạo lại `index.html` rồi tăng phiên bản trong `sw.js`.

> Camera trực tiếp chỉ chạy khi mở app qua link **https** (link Vercel là https). Nếu mở tệp trực tiếp trên máy tính thì vẫn dùng được "Chọn ảnh có sẵn".

## Cài app vào máy tính Windows (hoặc điện thoại)

App cài được như một phần mềm: có biểu tượng **Chấm TN** trên màn hình và menu Start, mở trong cửa sổ riêng, mất mạng vẫn mở được.

- **Windows:** mở link app bằng **Edge** hoặc **Chrome** → ở trang "Các đợt chấm" bấm **💻 Cài app vào máy này**. Nếu không thấy nút, bấm biểu tượng ⊕ ở cuối thanh địa chỉ, hoặc menu **⋯ → Ứng dụng → Cài đặt trang này dưới dạng ứng dụng**.
- **Android (Chrome):** menu **⋮ → Cài đặt ứng dụng / Thêm vào màn hình chính**.
- **iPhone (Safari):** nút **Chia sẻ → Thêm vào MH chính**.
- Gỡ app trên Windows: **Settings → Apps → Chấm TN → Uninstall** (dữ liệu trong tài khoản vẫn còn).
- App đã cài tự nhận bản mới mỗi lần mở khi có mạng. Khi sửa app, nhớ tăng số phiên bản `VER` trong `sw.js`.

## Cách dùng

1. **In phiếu:** in tệp PDF, hoặc bấm "In phiếu trả lời" trong app (có thể đổi tên trường). In màu hay đen trắng đều được.
   - Mẫu **có đầu phách**: học sinh ghi họ tên, ngày sinh, lớp, phòng thi, SBD ở phần phách phía trên; giám thị ký ở phách. Sau khi thu bài, rọc theo đường "✂ ĐƯỜNG RỌC PHÁCH" rồi mới chấm. Phần còn lại không có tên học sinh, chỉ có ô Số phách, Điểm và chữ ký Giám khảo. App vẫn chấm được dù đã rọc phách hay chưa.
2. **Tạo đợt chấm:** bấm **+**. Nên tạo một đợt cho mỗi bài kiểm tra của mỗi lớp.
3. **Nhập đáp án** (tab Đáp án):
   - Chọn **Số câu mỗi phần** trước. Ví dụ mẫu 12 · 4 · 4 có tự luận dùng 12, 4, 4 và điểm tự luận tối đa 1.
   - Cách 1: bấm "Tải file mẫu", điền vào rồi bấm "Nhập từ file Excel". Hàng đầu là các mã đề, các dòng sau theo thứ tự Phần I → Phần II → Phần III và số câu đã chọn. Tệp đủ 22 dòng theo mẫu cũ vẫn nhập được.
   - Cách 2: chạm chọn trực tiếp trên màn hình.
   - Điền đáp án cho mọi câu trong phạm vi đã chọn. Phần II cần đủ bốn ý. Thiếu đáp án thì app hiện điểm tạm tính trên phiếu và ghi **Đáp án chưa hoàn tất** khi xuất bảng điểm. Với đợt cũ chưa từng đặt số câu cho một phần, ô đáp án trống hoàn toàn trong phần đó vẫn được bỏ qua theo cách chấm trước đây.
   - Ở tab này cũng chỉnh được điểm từng phần và cách tính Phần II (theo quy chế 10% · 25% · 50% · 100%, hoặc chia đều mỗi ý 1/4 điểm câu).
4. **Nhập danh sách** (tab Thí sinh, không bắt buộc): file Excel 3 cột: Số báo danh, Họ và tên, Lớp.
5. **Quét ảnh → Rà soát → Chấm bài** (từ v65, thanh tab xếp theo thứ tự làm: Đáp án · Thí sinh · Quét ảnh · Rà soát · Chấm bài · Kết quả):
   - **📷 Quét ảnh:** bấm **Chọn ảnh có sẵn** (chọn nhiều ảnh một lúc), **Chụp ảnh** hoặc **Lấy ảnh từ Google Drive**. Ở bước này app chỉ đọc phiếu, **chưa tính điểm**.
   - **🔍 Rà soát:** tab hiện các phiếu cần xem lại (viền đỏ, ghi rõ lỗi): thiếu SBD/STT, không tô mã đề, mã đề chưa có đáp án, tô 2 ô, trùng SBD, Số phách/STT chưa chắc, và danh sách **ảnh không đọc được**. Mở phiếu để sửa, bấm **Phiếu cần rà soát tiếp theo ›** để đi tiếp. Số trên biểu tượng tab là số phiếu còn phải rà soát.
   - **✅ Chấm bài:** danh sách kiểm tra (đáp án đủ chưa, còn phiếu lỗi không) và nút **Chấm … phiếu**. App tính điểm một lần cho mọi phiếu đã rà soát xong, phiếu còn lỗi để lại chấm sau.
   - **Chấm bằng camera** (ở tab Quét ảnh) vẫn chấm nhanh như cũ: đưa phiếu vào khung, thấy đủ 6 ô vuông đen, giữ yên khoảng nửa giây là app tự chấm, kêu bíp và hiện điểm ngay, không qua bước rà soát.
   - Bài chấm trước v65 coi như đã chấm.
6. **Kết quả:**
   - Bật **Cần xử lý** để tìm phiếu thiếu số báo danh, chưa khớp mã đề, thiếu đáp án hoặc điểm tự luận, và phiếu cần xem lại ảnh. Mở phiếu để sửa chỗ máy đọc sai. Nếu thấy kết quả đọc đã đúng, bấm **Đã đối chiếu, giữ kết quả đọc**. Ô tô nhiều phương án vẫn được chấm theo quy tắc hiện hành sau khi xác nhận.
   - Nếu có tự luận, nhập cả điểm 0 cho bài được 0 điểm. Khi ô điểm tự luận còn trống, điểm toàn bài chỉ xuất hiện dưới dạng tạm tính khi mở phiếu.
   - Nếu cùng SBD có nhiều bài làm khác nhau, mở từng ảnh để đối chiếu và bấm **Chọn làm phiếu chính thức**. Bảng điểm ghi **Cần xác nhận** cho tới khi chọn xong.
   - Xuất bảng điểm Excel hoặc PDF. Các trường hợp cần xử lý có ghi chú trong cột **Trạng thái** và ô điểm chính thức để trống. Ở tab Thí sinh có thể xuất danh sách lớp kèm điểm.
   - **🗂 Tải tất cả ảnh phiếu (ZIP)**: gom ảnh mọi bài của đợt vào một tệp ZIP. Ảnh đặt tên theo dạng `001 - SBD 000012 - Họ tên - Lớp - Đề 101 - 8,5đ.jpg`, kèm sẵn `_bang_diem.xlsx` để lưu hồ sơ.

## Chấm phiếu của Bộ GD&ĐT (40 · 8 · 6)

Ở tab **Đáp án**, mục **Loại phiếu**, chọn trước khi chấm (đợt đã có bài thì không đổi được):
- **Phiếu của Bộ GD&ĐT**: số báo danh 8 chữ số, mã đề 4 chữ số. App tạo SBD 8 chữ số từ danh sách lớp (12A11, STT 1 → 00121101) và in/xuất bảng điểm với SBD đủ 8 số; danh sách cũ có SBD 6 số (121101) vẫn khớp. Phiếu in từ app có 6 cột SBD: học sinh tô 6 số cuối.
- **Phiếu có phách 2 mặt**: không có ô tô SBD. Mỗi đợt chấm là **một phòng thi (một số phách, 24 bài)**. Xếp bài theo số thứ tự rồi chấm lần lượt; app tự đánh **STT 01, 02, 03…** theo thứ tự chấm, bảng điểm xuất theo STT. Chấm sai thứ tự thì mở bài để sửa STT.
- Chọn **Số câu mỗi phần** theo đề (mặc định 12 · 4 · 6, tối đa 40 · 8 · 6). Mã đề nhập 1–4 chữ số, ví dụ 0101.

## Phiếu có phách KHÔNG có SBD

Phần làm bài chỉ có **Số phách | STT** (thẳng cột với ô ở đầu phách), không có số báo danh để tránh lộ bài. App tự nhận mẫu này (2 ô vuông nhỏ cạnh ô chỉ hướng) và tự chuyển đợt sang loại *Phiếu có phách KHÔNG SBD*. Với tờ A3 chỉ cần chụp nửa trái (chụp cả tờ cũng được).

**Nhận dạng bài (từ v56):** app đọc **Số phách** do hội đồng phách đóng (mực đỏ, đọc riêng kênh màu để thấy rõ dấu đỏ) và **STT** giám khảo viết tay ngay cạnh. Mỗi bài được nhận theo cặp *Số phách + STT* (nhiều phòng có thể trùng STT). Bài nào app đọc chưa chắc sẽ báo *Cần kiểm tra Số phách / STT*: mở bài, xem ảnh cắt ô Số phách | STT, sửa nếu sai rồi bấm **✔ Đúng**; nếu số phách chỉ lệch 1 chữ số so với các bài khác cùng đợt, app gợi ý nút đổi nhanh. Không đọc được STT thì app đánh STT tiếp theo trong cùng số phách. Bảng điểm ghi cột **Số phách, STT**, xếp theo số phách rồi STT. Bài chấm trước v56: bấm *Chấm lại từ ảnh đã lưu* để app đọc lại số phách.

**Phiếu có SBD (mẫu cũ):** bảng điểm Excel/PDF **luôn xếp theo số báo danh**, không theo thứ tự đưa bài vào chấm.

## Xuất bảng điểm

Tab **Kết quả** → mục **Bảng điểm ghi theo**: *Số báo danh*, *Số báo danh + số thứ tự bài*, hoặc *Số thứ tự bài*. Với mọi loại phiếu, họ tên và lớp lấy theo **số báo danh tô trên phiếu** khớp với danh sách ở tab Thí sinh (nếu đã nhập). Đợt đánh STT (mẫu có phách) vẫn đọc SBD học sinh tô nếu phiếu có ô SBD; bài chấm trước bản v51 bấm **Chấm lại từ ảnh đã lưu** để app đọc lại SBD.

Tab **Thí sinh** → **📄 Bảng điểm PDF theo danh sách**: đủ mọi học sinh theo thứ tự danh sách (em chưa chấm vẫn có dòng); trang sau liệt kê các bài **trùng SBD** hoặc **không có trong danh sách** để đối chiếu. Khi hai bài cùng một SBD, app không tự chọn bài nào – mở bài sửa SBD cho đúng.

## Bộ đọc ô tô (từ v66)

- App đo **phần sáng nhất bên trong ô** thay cho độ đậm trung bình. Ô trống vẫn còn giấy trắng quanh chữ in (A, B, Đ, S, số…), còn ô đã tô (kể cả tô bút chì nhạt) thì không. Nhờ vậy app nhận được ô tô nhạt mà trước đây bị sót.
- Mỗi ô được so với mức tô thường của chính học sinh đó **trong cùng khung** (SBD, mã đề, mỗi khối Phần I, mỗi câu Phần II/III). Vết tẩy còn lại bị loại; câu nào chỉ có một vết quá mờ thì app báo *"ô … tô rất mờ"* ở tab Rà soát.
- Lưới ô tự nắn theo các ô đã tô, kể cả khi ảnh chụp nghiêng hoặc giấy cong.
- Đợt đã quét bằng bản cũ: vào tab **Rà soát** bấm **🔄 Đọc lại tất cả ảnh** (bài thầy cô đã sửa tay được giữ nguyên).

## Lưu ý cho học sinh

- Tô kín ô bằng bút chì, hoặc bút mực xanh/đen. **Không tô bằng bút đỏ**, vì app không nhận màu đỏ.
- Số báo danh: tô đủ 6 cột. Số ngắn thì tô thêm các số 0 phía trước, ví dụ 000012.
- Mã đề: tô đủ 3 chữ số (mẫu mã đề 4 số: tô đủ 4 chữ số, ví dụ 0101).
- Phần III:
  - dấu "−" chỉ có ở cột đầu;
  - dấu phẩy ở cột 2 hoặc 3;
  - tô từ cột trái sang, ví dụ −1,5 tô là `− 1 , 5`.
- Không viết, gạch hay làm bẩn 6 ô vuông đen. Không gấp phiếu qua vùng tô.

## Tài khoản và đồng bộ

App có đăng nhập để dùng chung dữ liệu giữa máy tính và điện thoại: soạn đáp án trên máy tính, chụp bài trên điện thoại. Đợt chấm, đáp án, danh sách, ảnh phiếu và điểm được lưu trong tài khoản.

**Cài đặt một lần trên Vercel** (project `cham-trac-nghiem`):
1. **Storage → Create Database → Upstash (Redis)**: chọn gói Free, rồi Connect vào project.
2. **Storage → Create Database → Blob**: để **Private** (mặc định), Connect vào project. Đây là kho ảnh phiếu; ảnh chỉ xem được trong app khi đã đăng nhập đúng tài khoản đã chấm.
3. **Settings → Environment Variables**:
   - `MA_MOI`: mã mời do tổ trưởng đặt. Giáo viên phải nhập đúng mã này mới đăng ký được.
   - `ADMIN_EMAIL`: email của tài khoản quản trị, dùng để đặt lại mật khẩu cho giáo viên.
4. Vào **Deployments**, bấm **Redeploy** để app nhận cài đặt mới.

**Giáo viên dùng:**
- Bấm **Đăng ký**, nhập họ tên, email, mật khẩu và mã mời. Bấm nút 👁 để xem lại mật khẩu vừa gõ.
- Quên mật khẩu thì nhắn tổ trưởng. Tổ trưởng vào **👤 → Tài khoản → Quản trị** để đặt lại.
- Dữ liệu cũ đã chấm trên máy (khi chưa đăng nhập) được tự chuyển vào tài khoản ở lần đăng nhập đầu tiên.
- Khi hai thiết bị sửa các mục khác nhau cùng lúc, app gộp các thay đổi. Nếu hai bên sửa cùng một mã đề, dòng học sinh hoặc mục cài đặt khác nhau, bấm **Xem và chọn dữ liệu**, chọn bản cần giữ cho từng mục rồi lưu.
- Ảnh được nhận diện ngay trên máy. Lúc mất mạng vẫn chấm bình thường; có mạng lại thì app tự gửi lên.
- Ai không muốn đăng nhập thì bấm **Dùng không cần đăng nhập**: dữ liệu chỉ lưu trên máy đó.

## Dữ liệu

Khi **không đăng nhập**, đáp án, danh sách và kết quả chỉ lưu trong trình duyệt của máy đang dùng (IndexedDB). Vì vậy:
- Đừng xoá dữ liệu duyệt web.
- Nhớ xuất Excel sau mỗi đợt chấm.
- Đổi sang máy khác thì cần nhập lại đáp án.

## Chạy thử trên máy tính

1. Cài Python 3 và chạy `python build.py` tại thư mục gốc để dựng lại ứng dụng từ `src/`.
2. Chạy `python -m http.server 8000`, rồi mở [localhost:8000](http://localhost:8000) bằng Chrome hoặc Edge.
3. Bấm **Dùng không cần đăng nhập** để thử nhập đáp án, chấm ảnh, đối chiếu phiếu và xuất Excel. Máy chủ Python chỉ phục vụ tệp tĩnh. Các chức năng tài khoản và đồng bộ cần môi trường Vercel đã cấu hình ở trên.
