# Mạng nhận dạng chữ số viết tay (src/hwnet.js)

Dùng khi học sinh tô trống / tô 2 ô ở số báo danh hoặc mã đề: app đọc chữ số viết tay ở các ô phía trên cột tô.

- `train.py`: huấn luyện CNN nhỏ trên MNIST + chữ số kiểu viết Việt Nam (số 1 có móc, số 7 có gạch) + mẫu thật cắt từ phiếu (`real.json`, xuất bằng bộ cắt `hwStrip` trong `src/omr.js`). Chạy: `python3 train.py 10 all`
- `export.py`: lượng tử hoá 8 bit và ghi ra `src/hwnet.js`; sau đó chạy `python3 build.py`.
