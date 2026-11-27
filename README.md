# Chấm trắc nghiệm – Tổ Toán THPT Phan Đăng Lưu

App web chấm phiếu trắc nghiệm bằng camera hoặc ảnh chụp. Dùng cho đề theo cấu trúc mới, **12 · 4 · 6 câu**:
- Phần I: 12 câu, chọn A–D
- Phần II: 4 câu Đúng/Sai, mỗi câu 4 ý
- Phần III: 6 câu trả lời ngắn

App chạy hoàn toàn trên trình duyệt của điện thoại hoặc máy tính. Ảnh và điểm **không gửi lên mạng**.

## Các tệp trong thư mục

| Tệp | Dùng để |
|---|---|
| `index.html` | Toàn bộ app, chỉ cần một tệp này để chạy |
| `Phieu_TN_12-4-6_co_tu_luan.pdf` | Phiếu in sẵn: 1 phiếu/A4, nửa dưới kẻ dòng cho phần tự luận |
| `Phieu_TN_12-4-6_2phieu_A4.pdf` | Phiếu in sẵn: 2 phiếu/A4, cắt đôi (chỉ trắc nghiệm) |
| `src/`, `build.py` | Mã nguồn để sửa app về sau (không cần đụng tới) |

## Đưa lên GitHub và Vercel (không cần biết code)

1. Vào https://github.com/new, đặt tên repo là `cham-trac-nghiem`, chọn **Public**, bấm **Create repository**.
2. Trong repo mới, bấm **uploading an existing file**. Kéo **tất cả** tệp và thư mục `src` trong thư mục này vào, rồi bấm **Commit changes**.
3. Vào https://vercel.com/new, chọn repo `cham-trac-nghiem`, bấm **Deploy**. Không cần chỉnh thiết lập gì.
4. Khoảng 1 phút sau, Vercel cấp link dạng `https://cham-trac-nghiem.vercel.app`. Gửi link này cho giáo viên trong tổ.

Lần sau muốn cập nhật app, chỉ cần tải tệp `index.html` mới lên repo (đè tệp cũ). Vercel sẽ tự cập nhật.

> Camera trực tiếp chỉ chạy khi mở app qua link **https** (link Vercel là https). Nếu mở tệp trực tiếp trên máy tính thì vẫn dùng được "Chọn ảnh có sẵn".

## Cách dùng

1. **In phiếu:** in tệp PDF, hoặc bấm "In phiếu trả lời" trong app (có thể đổi tên trường). In màu hay đen trắng đều được.
2. **Tạo đợt chấm:** bấm **+**. Nên tạo một đợt cho mỗi bài kiểm tra của mỗi lớp.
3. **Nhập đáp án** (tab Đáp án):
   - Cách 1: bấm "Tải file mẫu", điền vào rồi bấm "Nhập từ file Excel". Trong file, hàng đầu là các mã đề, sau đó là 22 dòng theo thứ tự 12 câu Phần I → 4 câu Phần II → 6 câu Phần III.
   - Cách 2: chạm chọn trực tiếp trên màn hình.
   - Ở tab này cũng chỉnh được điểm từng phần và cách tính Phần II (theo quy chế 10% · 25% · 50% · 100%, hoặc chia đều mỗi ý 1/4 điểm câu).
4. **Nhập danh sách** (tab Thí sinh, không bắt buộc): file Excel 3 cột: Số báo danh, Họ và tên, Lớp.
5. **Chấm** (tab Chấm bài):
   - **Chấm bằng camera:** đưa phiếu vào khung. Khi app thấy đủ 6 ô vuông đen, giữ yên khoảng nửa giây là app tự chấm và kêu bíp. Sau đó đổi sang phiếu tiếp theo.
   - **Chụp và chấm**, hoặc **Chọn ảnh có sẵn** (chọn nhiều ảnh một lúc).
6. **Kết quả:**
   - Xem thống kê, chạm vào từng bài để xem ảnh và sửa chỗ máy đọc sai.
   - Xuất Excel bảng điểm. Ở tab Thí sinh có thể xuất danh sách lớp kèm điểm.

## Lưu ý cho học sinh

- Tô kín ô bằng bút chì, hoặc bút mực xanh/đen. **Không tô bằng bút đỏ**, vì app không nhận màu đỏ.
- Số báo danh: tô đủ 6 cột. Số ngắn thì tô thêm các số 0 phía trước, ví dụ 000012.
- Mã đề: tô đủ 3 chữ số.
- Phần III:
  - dấu "−" chỉ có ở cột đầu;
  - dấu phẩy ở cột 2 hoặc 3;
  - tô từ cột trái sang, ví dụ −1,5 tô là `− 1 , 5`.
- Không viết, gạch hay làm bẩn 6 ô vuông đen. Không gấp phiếu qua vùng tô.

## Dữ liệu

Đáp án, danh sách và kết quả được lưu trong trình duyệt của máy đang dùng (IndexedDB). Vì vậy:
- Đừng xoá dữ liệu duyệt web.
- Nhớ xuất Excel sau mỗi đợt chấm.
- Đổi sang máy khác thì cần nhập lại đáp án.
