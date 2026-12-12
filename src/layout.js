/* ===== Hình học phiếu 12 · 4 · 6 (đơn vị: mm, gốc = góc trên trái ô neo TL) ===== */
(function (root) {
  const ZW = 190, ZH = 138, MK = 7;            // kích thước vùng đọc, cạnh ô neo
  const MID_Y = 65.5;                           // mép trên ô neo giữa
  const LAYOUT = {
    ZW, ZH, MK,
    // Tâm 6 ô neo
    markers: {
      tl: [MK / 2, MK / 2], tr: [ZW - MK / 2, MK / 2],
      ml: [MK / 2, MID_Y + MK / 2], mr: [ZW - MK / 2, MID_Y + MK / 2],
      bl: [MK / 2, ZH - MK / 2], br: [ZW - MK / 2, ZH - MK / 2],
    },
    orient: { x: 10, y: 1.5, s: 4 },            // ô vuông nhỏ chỉ hướng (cạnh ô TL)
    whiteRef: [3.5, 16],                        // điểm giấy trắng để so
    groups: [],                                  // các nhóm ô (dùng để chuẩn hoá độ đậm)
  };

  const bubbles = [];   // {id, x, y, r, g (group), label}
  const add = (id, x, y, r, g, label) => bubbles.push({ id, x, y, r, g, label });

  // ---- Số báo danh (6 cột) & Mã đề (3 cột): hàng 0–9
  const DIG_Y0 = 22.5, DIG_DY = 4.4, DIG_DX = 4.6, R1 = 1.85;
  const SBD_X0 = 10, MADE_X0 = 40.6;
  for (let c = 0; c < 6; c++) for (let d = 0; d < 10; d++)
    add(`sbd_${c}_${d}`, SBD_X0 + DIG_DX / 2 + c * DIG_DX, DIG_Y0 + d * DIG_DY, R1, `sbd_${c}`, String(d));
  for (let c = 0; c < 3; c++) for (let d = 0; d < 10; d++)
    add(`made_${c}_${d}`, MADE_X0 + DIG_DX / 2 + c * DIG_DX, DIG_Y0 + d * DIG_DY, R1, `made_${c}`, String(d));

  // ---- Phần I: 12 câu, 2 cột × 6 câu
  const P1_X0 = 58, P1_COLW = 26, P1_Y0 = 22.5, P1_DY = 5, P1_DX = 4.8;
  for (let q = 0; q < 12; q++) {
    const k = Math.floor(q / 6), i = q % 6, xs = P1_X0 + k * P1_COLW;
    for (let j = 0; j < 4; j++)
      add(`p1_${q}_${j}`, xs + 7.4 + j * P1_DX, P1_Y0 + i * P1_DY, R1, `p1_${k}`, 'ABCD'[j]);
  }

  // ---- Phần II: 4 câu × 4 ý × (Đ, S)
  const P2_X0 = 112, P2_BW = 17.3, P2_Y0 = 22.5, P2_DY = 5;
  for (let q = 0; q < 4; q++) {
    const bx = P2_X0 + q * P2_BW;
    for (let i = 0; i < 4; i++) {
      add(`p2_${q}_${i}_T`, bx + 8, P2_Y0 + i * P2_DY, R1, `p2_${q}`, 'Đ');
      add(`p2_${q}_${i}_F`, bx + 13, P2_Y0 + i * P2_DY, R1, `p2_${q}`, 'S');
    }
  }

  // ---- Phần III: 6 câu × 4 cột; hàng 0 = "−" (cột 1), hàng 1 = "," (cột 2–3), hàng 2..11 = 0..9
  const P3_X0 = 22, P3_BW = 24.5, P3_Y0 = 87, P3_DY = 4.2, P3_DX = 4.6, R3 = 1.75;
  const P3_SYM = ['−', ',', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  for (let q = 0; q < 6; q++) {
    const bx = P3_X0 + q * P3_BW;
    for (let k = 0; k < 12; k++) for (let j = 0; j < 4; j++) {
      if (k === 0 && j !== 0) continue;
      if (k === 1 && (j === 0 || j === 3)) continue;
      add(`p3_${q}_${j}_${k}`, bx + 3.8 + P3_DX / 2 + j * P3_DX, P3_Y0 + k * P3_DY, R3, `p3_${q}`, P3_SYM[k]);
    }
  }

  LAYOUT.bubbles = bubbles;
  LAYOUT.byId = Object.fromEntries(bubbles.map(b => [b.id, b]));

  // ---- Biến thể mã đề 4 chữ số (cùng ô neo, Phần I–III giữ nguyên; chỉ SBD + mã đề đổi chỗ)
  const D4 = { sx: 8, mx: 37.6, dx: 4.5 };
  const VAR4 = [19, 3.5];                       // tâm ô nhận dạng mẫu 4 chữ số
  const VAR5 = [26, 3.5];                       // ô nhận dạng thứ hai: mẫu có phách KHÔNG SBD
  LAYOUT.whiteAt = [VAR4];
  const bubbles4 = [];
  for (let c = 0; c < 6; c++) for (let d = 0; d < 10; d++)
    bubbles4.push({ id: `sbd_${c}_${d}`, x: D4.sx + D4.dx / 2 + c * D4.dx, y: DIG_Y0 + d * DIG_DY, r: R1, g: `sbd_${c}`, label: String(d) });
  for (let c = 0; c < 4; c++) for (let d = 0; d < 10; d++)
    bubbles4.push({ id: `made_${c}_${d}`, x: D4.mx + D4.dx / 2 + c * D4.dx, y: DIG_Y0 + d * DIG_DY, r: R1, g: `made_${c}`, label: String(d) });
  for (const b of bubbles) if (!/^(sbd|made)_/.test(b.id)) bubbles4.push(Object.assign({}, b));
  // Mẫu 4 chữ số dàn kín trang A4: giãn theo chiều dọc (ngang giữ nguyên), ô tô to hơn một chút.
  // Y(y): toạ độ dọc sau khi giãn; ô neo vẫn vuông 7 mm, tâm ô neo hàng trên giữ nguyên.
  const ZH4 = 224, SY4 = (ZH4 - MK - 0) / (ZH - MK), Y4 = y => MK / 2 + (y - MK / 2) * SY4;
  for (const b of bubbles4) { b.y = Math.round(Y4(b.y) * 1000) / 1000; b.r = b.r + 0.12; }
  // Mẫu có phách KHÔNG SBD (phần làm bài không có số báo danh): đầu phách cao hơn nên phần tô ngắn hơn một chút
  const ZH5 = 212, SY5 = (ZH5 - MK) / (ZH - MK), Y5 = y => MK / 2 + (y - MK / 2) * SY5;
  const bubbles5 = bubbles4.map(b => Object.assign({}, b, { y: Math.round(Y5(MK / 2 + (b.y - MK / 2) / SY4) * 1000) / 1000 }));
  // mẫu không SBD: ô Mã đề và ô Phần III to hơn (dễ tô, không tràn sang ô bên)
  // mẫu không SBD: mọi ô tô cùng cỡ (r 2,35 mm); Mã đề – Phần I – Phần II dàn đều kín bề ngang, thẳng mép trên/dưới
  const D5 = { mx: 9.2, dx: 6, r: 2.35 }, P3B = { x0: 9, bw: 29, dx: 5.6, off: 4.2, r: 2.35 };
  const P1B = { x0: 37.8, colw: 31.2, w: 30, dx: 5.6, off: 6, y0: 23.6, dy: 7.6, top: 12.6, bot: 64.8 };
  const P2B = { x0: 103, bw: 19.2, w: 18.5, xd: 8.7, xs: 14.6 };
  for (const b of bubbles5) {
    const t = b.id.split('_');
    if (t[0] === 'made') { b.x = D5.mx + D5.dx / 2 + +t[1] * D5.dx; b.r = D5.r; }
    if (t[0] === 'p1') { const q = +t[1], k = Math.floor(q / 6), i = q % 6; b.x = P1B.x0 + k * P1B.colw + P1B.off + P1B.dx / 2 + +t[2] * P1B.dx; b.y = Math.round(Y5(P1B.y0 + i * P1B.dy) * 1000) / 1000; b.r = 2.35; }
    if (t[0] === 'p2') { b.x = P2B.x0 + +t[1] * P2B.bw + (t[3] === 'T' ? P2B.xd : P2B.xs); b.r = 2.35; }
    if (t[0] === 'p3') { b.x = P3B.x0 + +t[1] * P3B.bw + P3B.off + P3B.dx / 2 + +t[2] * P3B.dx; b.r = P3B.r; }
  }
  const GEO3 = { sx: SBD_X0, mx: MADE_X0, dx: DIG_DX, nm: 3, bubbles };
  const GEO4 = { sx: D4.sx, mx: D4.mx, dx: D4.dx, nm: 4, bubbles: bubbles4, Y: Y4, SY: SY4 };
  const GEO5 = Object.assign({}, GEO4, { bubbles: bubbles5, Y: Y5, SY: SY5, mx: D5.mx, dx: D5.dx });
  LAYOUT.P3_SYM = P3_SYM;
  LAYOUT.structure = { p1: 12, p2: 4, p3: 6 };
  // ô viết tay số báo danh / mã đề (phía trên cột tô): x đầu, bề rộng ô, y trên, chiều cao
  LAYOUT.hw = { sbd: SBD_X0, made: MADE_X0, dx: DIG_DX, y: 13.2, h: 5 };

  // ================= Vẽ phiếu (SVG) =================
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const PINK = '#d6336c';
  // Ô tròn kiểu "sáng, không nhòe": viền xám đậm mảnh, chữ trong ô hồng nhạt, nhỏ (kênh đỏ gần như không thấy) – bút chì tô đè lên là che hết,
  // ảnh chụp ô trống gần như trắng nên ô tô nổi rõ. Nét viết bằng style để không bị khâu "in đậm" làm dày thêm.
  const BUB = { stroke: '#333', w: 0.2, text: '#e58aa6' };
  const bubbleSVG = (b, k) => {
    const fs = b.r * 0.95 * k;
    return `<circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="none" stroke="${BUB.stroke}" style="stroke-width:${BUB.w}"/>` +
      `<text x="${b.x}" y="${b.y + fs * 0.36}" font-size="${fs}" text-anchor="middle" style="fill:${BUB.text}">${esc(b.label)}</text>`;
  };

  function zoneSVG(opts = {}) {
    const school = esc(opts.school || 'TRƯỜNG THPT PHAN ĐĂNG LƯU');
    const title = esc(opts.title || 'PHIẾU TRẢ LỜI TRẮC NGHIỆM');
    const o = [];
    const T = (x, y, s, t, extra = '') => o.push(`<text x="${x}" y="${y}" font-size="${s}" ${extra}>${t}</text>`);
    const rect = (x, y, w, h, extra = '') => o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`);
    const M = opts.nosbd ? STD4P.markers : opts.d4 ? STD4.markers : LAYOUT.markers;
    for (const k in M) rect(M[k][0] - MK / 2, M[k][1] - MK / 2, MK, MK, 'fill="#000"');
    rect(LAYOUT.orient.x, LAYOUT.orient.y, LAYOUT.orient.s, LAYOUT.orient.s, 'fill="#000"');
    // ô nhận dạng mẫu mã đề 4 chữ số (mẫu 3 chữ số để trắng chỗ này)
    if (opts.d4) rect(VAR4[0] - 2, VAR4[1] - 2, 4, 4, 'fill="#000"');
    if (opts.nosbd) rect(VAR5[0] - 2, VAR5[1] - 2, 4, 4, 'fill="#000"');
    const n0 = o.length;            // từ đây trở đi là phần được giãn dọc (mẫu 4 chữ số)
    if (opts.d4) T(opts.nosbd ? 85 : 92, 5.6, Math.min(4.6, 77 / (String(opts.title || title).length * 0.66)), title, 'text-anchor="middle" font-weight="700" letter-spacing="0.3"');
    else T(ZW / 2 + 3, 5.2, 3.6, `${school} — ${title}`, 'text-anchor="middle" font-weight="700"');

    // khung các khối
    const box = (x, y, w, h) => rect(x, y, w, h, `fill="none" stroke="${PINK}" stroke-width="0.3" rx="1"`);
    // SBD + mã đề
    // opts.d4: mẫu mã đề 4 chữ số (cột SBD và mã đề hẹp hơn một chút, dời sang trái)
    const G = opts.nosbd ? GEO5 : opts.d4 ? GEO4 : GEO3;
    if (!opts.nosbd) {
      T(G.sx + 3 * G.dx, 11.2, 2.6, 'Số báo danh', 'text-anchor="middle" font-weight="700"');
      for (let c = 0; c < 6; c++) rect(G.sx + c * G.dx, 13.2, G.dx, 5, `fill="none" stroke="${PINK}" stroke-width="0.25"`);
      box(G.sx - 0.8, 19.6, 6 * G.dx + 1.6, 45.2);
    }
    // mẫu không SBD: phần làm bài không có số báo danh (tránh lộ bài); lưu ý in ở mặt sau
    T(G.mx + G.nm * G.dx / 2, 11.2, 2.6, 'Mã đề', 'text-anchor="middle" font-weight="700"');
    for (let c = 0; c < G.nm; c++) rect(G.mx + c * G.dx, 13.2, G.dx, 5, `fill="none" stroke="${PINK}" stroke-width="0.25"`);
    box(G.mx - 0.8, 19.6, G.nm * G.dx + 1.6, 45.2);

    if (opts.nosbd) {
      // Phần I, II (mẫu không SBD): cùng mép trên 12,6 – mép dưới 64,8 với khối Mã đề và bảng điểm
      T(P1B.x0, 11.2, 2.9, 'PHẦN I', 'font-weight="700"');
      T(P1B.x0 + 15, 11.2, 2.2, '(chọn 1 phương án)', 'fill="#555"');
      for (let k = 0; k < 2; k++) {
        const xs = P1B.x0 + k * P1B.colw;
        box(xs - 0.5, P1B.top, P1B.w, P1B.bot - P1B.top);
        for (let j = 0; j < 4; j++) T(xs + P1B.off + P1B.dx / 2 + j * P1B.dx, 17.4, 2.6, 'ABCD'[j], `text-anchor="middle" font-weight="700" fill="${PINK}"`);
        for (let i = 0; i < 6; i++) T(xs + 2.9, P1B.y0 + i * P1B.dy + 1.0, 2.9, k * 6 + i + 1, 'text-anchor="middle" font-weight="700"');
      }
      T(P2B.x0, 11.2, 2.9, 'PHẦN II', 'font-weight="700"');
      T(P2B.x0 + 15.5, 11.2, 2.2, '(mỗi ý chọn Đúng hoặc Sai)', 'fill="#555"');
      for (let q = 0; q < 4; q++) {
        const bx = P2B.x0 + q * P2B.bw;
        box(bx, 12.6, P2B.w, 27.4);
        T(bx + P2B.w / 2, 15.6, 2.5, `Câu ${q + 1}`, 'text-anchor="middle" font-weight="700"');
        T(bx + P2B.xd, 18.9, 2.3, 'Đ', `text-anchor="middle" font-weight="700" fill="${PINK}"`);
        T(bx + P2B.xs, 18.9, 2.3, 'S', `text-anchor="middle" font-weight="700" fill="${PINK}"`);
        for (let i = 0; i < 4; i++) T(bx + 3, P2_Y0 + i * P2_DY + 0.9, 2.6, 'abcd'[i] + ')', 'text-anchor="middle" font-weight="700"');
      }
    } else {
    // Phần I
    T(P1_X0, 11.2, 2.9, 'PHẦN I', 'font-weight="700"');
    T(P1_X0 + 17, 11.2, 2.2, '(chọn 1 phương án)', 'fill="#555"');
    for (let k = 0; k < 2; k++) {
      const xs = P1_X0 + k * P1_COLW;
      box(xs - 0.5, 14.8, 25, 35.6);
      for (let j = 0; j < 4; j++) T(xs + 7.4 + j * P1_DX, 18.4, 2.4, 'ABCD'[j], `text-anchor="middle" font-weight="700" fill="${PINK}"`);
      for (let i = 0; i < 6; i++) T(xs + 2.6, P1_Y0 + i * P1_DY + 0.95, 2.7, k * 6 + i + 1, 'text-anchor="middle" font-weight="700"');
    }
    // Phần II
    T(P2_X0, 11.2, 2.9, 'PHẦN II', 'font-weight="700"');
    T(P2_X0 + 19, 11.2, 2.2, '(mỗi ý chọn Đúng hoặc Sai)', 'fill="#555"');
    for (let q = 0; q < 4; q++) {
      const bx = P2_X0 + q * P2_BW;
      box(bx, 12.6, P2_BW - 0.8, 27.4);
      T(bx + 8.2, 15.6, 2.5, `Câu ${q + 1}`, 'text-anchor="middle" font-weight="700"');
      T(bx + 8, 18.9, 2.2, 'Đ', `text-anchor="middle" font-weight="700" fill="${PINK}"`);
      T(bx + 13, 18.9, 2.2, 'S', `text-anchor="middle" font-weight="700" fill="${PINK}"`);
      for (let i = 0; i < 4; i++) T(bx + 2.8, P2_Y0 + i * P2_DY + 0.9, 2.5, 'abcd'[i] + ')', 'text-anchor="middle" font-weight="700"');
    }
    }
    if (opts.phach) {
      // Có đầu phách: phần chấm KHÔNG ghi tên học sinh; thay bằng ô điểm, giám khảo, số phách
      const line = (x1, y1, x2, y2) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${PINK}" stroke-width="0.3"/>`);
      const TX = opts.nosbd ? P2B.x0 : 112, TY = 41.5, TW = opts.nosbd ? 3 * P2B.bw + P2B.w : 69, TH = opts.nosbd ? 23.3 : 23, RH = 11;
      if (opts.nosbd) {
        // bảng điểm kiểu Hội đồng thi: Điểm bài thi (bằng số / bằng chữ) – Giám khảo 1, 2 – Số tờ
        rect(TX, TY, TW, TH, `fill="none" stroke="${PINK}" stroke-width="0.35"`);
        line(TX, TY + RH, TX + TW, TY + RH);
        T(TX + TW / 2, TY + 2.6, 2.2, 'ĐIỂM BÀI THI', 'text-anchor="middle" font-weight="700"');
        line(TX, TY + 3.6, TX + TW, TY + 3.6);
        line(TX + TW * 0.38, TY + 3.6, TX + TW * 0.38, TY + RH);
        T(TX + TW * 0.19, TY + 5.6, 1.9, 'Bằng số', 'text-anchor="middle" fill="#555"');
        T(TX + TW * 0.69, TY + 5.6, 1.9, 'Bằng chữ', 'text-anchor="middle" fill="#555"');
        line(TX + TW / 2, TY + RH, TX + TW / 2, TY + TH);   // phiếu chỉ 1 tờ: không cần ô Số tờ
        T(TX + TW / 4, TY + RH + 3, 2.2, 'Giám khảo 1', 'text-anchor="middle" font-weight="700"');
        T(TX + TW * 3 / 4, TY + RH + 3, 2.2, 'Giám khảo 2', 'text-anchor="middle" font-weight="700"');
        T(TX + TW / 4, TY + RH + 5.6, 1.8, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
        T(TX + TW * 3 / 4, TY + RH + 5.6, 1.8, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
      } else {
      rect(TX, TY, TW, TH, `fill="none" stroke="${PINK}" stroke-width="0.35"`);
      line(TX, TY + RH, TX + TW, TY + RH);
      // mẫu 4 chữ số: ô Số phách chuyển lên cạnh tiêu đề, bảng điểm còn 3 cột
      const c1 = opts.d4 ? [0, 23, 46, 69] : [0, 17, 34, 51, 69], h1 = opts.d4 ? ['Điểm TN', 'Điểm TL', 'Tổng điểm'] : ['Số phách', 'Điểm TN', 'Điểm TL', 'Tổng điểm'];
      for (let i = 1; i < h1.length; i++) line(TX + c1[i], TY, TX + c1[i], TY + RH);
      for (let i = 0; i < h1.length; i++) T(TX + (c1[i] + c1[i + 1]) / 2, TY + 3, 2.2, h1[i], 'text-anchor="middle" font-weight="700"');
      line(TX + TW / 2, TY + RH, TX + TW / 2, TY + TH);
      T(TX + TW / 4, TY + RH + 3, 2.2, 'Giám khảo 1', 'text-anchor="middle" font-weight="700"');
      T(TX + TW * 3 / 4, TY + RH + 3, 2.2, 'Giám khảo 2', 'text-anchor="middle" font-weight="700"');
      T(TX + TW / 4, TY + RH + 5.6, 1.8, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
      T(TX + TW * 3 / 4, TY + RH + 5.6, 1.8, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
      T(P1_X0, 54.4, 2.3, 'Lưu ý:', 'font-weight="700"');
      T(P1_X0, 57.6, 1.95, '• Tô kín ô bằng bút chì, bút xanh/đen; không dùng bút đỏ.', 'fill="#444"');
      T(P1_X0, 60.6, 1.95, '• Không ghi tên, không làm dấu riêng ở bài làm.', 'fill="#444"');
      T(P1_X0, 63.6, 1.95, '• Không viết, gạch vào 6 ô vuông đen.', 'fill="#444"');
      }
    } else {
      // Thông tin viết tay
      T(P1_X0, 54.2, 2.7, 'Họ và tên: ' + '.'.repeat(96));
      T(P1_X0, 59.6, 2.7, 'Lớp: ' + '.'.repeat(24) + '   Môn: ' + '.'.repeat(30) + '   Ngày: ' + '.'.repeat(18));
      T(P1_X0, 63.6, 2.1, 'Tô kín ô bằng bút chì hoặc bút mực xanh/đen. Không tô bằng bút đỏ. Không viết, gạch vào 6 ô vuông đen.', 'fill="#555"');
    }

    // Phần III
    const PB = opts.nosbd ? { x0: 9, bw: 29, dx: 5.6, off: 4.2, gap: 1.8 } : { x0: P3_X0, bw: P3_BW, dx: P3_DX, off: 3.8, gap: 2.2 };
    T(opts.nosbd ? 9 : P3_X0 - 12, 72.2, 2.9, 'PHẦN III', 'font-weight="700"');
    T(opts.nosbd ? 25 : P3_X0 + 4, 72.2, 2.2, '(viết số vào ô trống rồi tô; dấu "−" ở cột đầu, dấu phẩy ở cột 2 hoặc 3)', 'fill="#555"');
    const P3N = opts.p3n || 6;
    for (let q = 0; q < P3N; q++) {
      const bx = PB.x0 + q * PB.bw;
      box(bx, 74, PB.bw - PB.gap, 61.4);
      T(bx + 1.2, 77.3, 2.5, `Câu ${q + 1}`, 'font-weight="700"');
      for (let j = 0; j < 4; j++) rect(bx + PB.off + j * PB.dx, 78.6, PB.dx, 4.8, `fill="none" stroke="${PINK}" stroke-width="0.25"`);
      for (let k = 0; k < 12; k++) T(bx + PB.off / 2, P3_Y0 + k * P3_DY + 0.95, 2.6, P3_SYM[k], 'text-anchor="middle" font-weight="700"');
    }
    if (P3N < 6) {
      // Chỗ trống của Phần III câu 5–6 dùng cho ô PHẦN IV (tự luận) – không có ô tô nên máy không đọc vùng này
      const bx = P3_X0 + P3N * P3_BW, bw = (6 - P3N) * P3_BW - 2.2;
      const line = (x1, y1, x2, y2) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${PINK}" stroke-width="0.3"/>`);
      box(bx, 74, bw, 61.4);
      T(bx + bw / 2, 79, 2.9, 'PHẦN IV', 'text-anchor="middle" font-weight="700"');
      T(bx + bw / 2, 83, 2.3, `Tự luận · ${opts.p4n || 2} câu · ${opts.p4pts || '1,0'} điểm`, 'text-anchor="middle"');
      T(bx + bw / 2, 89, 2.2, 'Thí sinh làm bài ở trang', 'text-anchor="middle" fill="#555"');
      T(bx + bw / 2, 92.4, 2.2, '“PHẦN IV. TỰ LUẬN”', 'text-anchor="middle" fill="#555" font-weight="700"');
      const ty = 99, n = opts.p4n || 2, cw = (bw - 4) / (n + 1);
      T(bx + bw / 2, ty - 1.6, 2.1, 'Điểm do giám khảo ghi', 'text-anchor="middle" fill="#555"');
      rect(bx + 2, ty, bw - 4, 16, `fill="none" stroke="${PINK}" stroke-width="0.3"`);
      line(bx + 2, ty + 5, bx + bw - 2, ty + 5);
      for (let i = 1; i <= n; i++) line(bx + 2 + i * cw, ty, bx + 2 + i * cw, ty + 16);
      for (let i = 0; i < n; i++) T(bx + 2 + i * cw + cw / 2, ty + 3.6, 2.2, `Câu ${i + 1}`, 'text-anchor="middle" font-weight="700"');
      T(bx + 2 + n * cw + cw / 2, ty + 3.6, 2.2, 'Tổng', 'text-anchor="middle" font-weight="700"');
    }
    if (opts.d4) {
      // giãn dọc phần nội dung (chữ, khung, đường kẻ); ô tròn vẽ theo toạ độ đã giãn ở dưới
      const yk = { y: 1, y1: 1, y2: 1, cy: 1 };
      for (let i = n0; i < o.length; i++) o[i] = o[i].replace(/\b(y|y1|y2|cy|height)="(-?[0-9.]+)"/g, (m, a, v) =>
        `${a}="${Math.round((a in yk ? G.Y(+v) : +v * G.SY) * 1000) / 1000}"`);
      // ô Số phách cạnh tiêu đề (phần chấm, giám khảo ghi sau khi rọc phách)
      if (opts.nosbd) {
        // thẳng cột với ô Số phách / STT ở đầu phách (trang: x 150–174 và 174–191)
        // ô cao hơn, nhô lên trên vùng tô (vẫn cách đường rọc phách 6 mm)
        rect(129, -4, 52, 17, 'fill="none" stroke="#000" stroke-width="0.45"');
        o.push(`<line x1="164" y1="-4" x2="164" y2="13" stroke="#000" stroke-width="0.45"/>`);
        T(146.5, -0.6, 2.5, 'SỐ PHÁCH', 'text-anchor="middle" font-weight="700"');
        T(172.5, -0.6, 2.5, 'STT', 'text-anchor="middle" font-weight="700"');
      } else {
        rect(146, 0.6, 33, 12.2, 'fill="none" stroke="#000" stroke-width="0.4"');
        T(162.5, 3.9, 2.5, 'SỐ PHÁCH / STT', 'text-anchor="middle" font-weight="700"');
      }
    }
    // các ô tròn
    for (const b of G.bubbles) {
      if (b.id.startsWith('p3_') && +b.id.split('_')[1] >= P3N) continue;
      if (opts.nosbd && b.id.startsWith('sbd_')) continue;
      o.push(bubbleSVG(b, 1.0));
    }
    return o.join('');
  }

  // Đầu phách (phần ghi thông tin thí sinh, cắt rời trước khi chấm tự luận)
  function phachSVG(ox, opts) {
    const o = [], W = 210;
    const T = (x, y, s, t, extra = '') => o.push(`<text x="${x}" y="${y}" font-size="${s}" ${extra}>${t}</text>`);
    const rect = (x, y, w, h, extra = '') => o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`);
    const school = esc(opts.school || 'TRƯỜNG THPT PHAN ĐĂNG LƯU').toUpperCase();
    const dept = esc(opts.dept || 'SỞ GD&ĐT THÀNH PHỐ HỒ CHÍ MINH');
    // Kỳ kiểm tra / năm học / môn thi do giáo viên nhập khi in; để trống thì in dòng chấm để ghi tay
    const up = v => String(v || '').trim().toUpperCase();
    const exam = up(opts.exam), year = String(opts.year || '').trim(), subj = up(opts.subject);
    const examLine = exam ? esc(/^(KỲ|KIỂM TRA|ĐỀ|THI)/.test(exam) ? exam : 'KỲ KIỂM TRA ' + exam) : 'KỲ KIỂM TRA ' + '.'.repeat(30);
    const yearLine = 'NĂM HỌC ' + (year ? esc(year.replace(/\s*[-–]\s*/, ' – ')) : '20....... – 20.......');
    // khối lớp in sẵn sau chữ "Lớp:" (học sinh ghi tiếp tên lớp, VD 12A11)
    const gr = String(opts.grade || '').trim(), lopTxt = n => gr ? `<tspan font-weight="700" font-size="1.25em">${esc(gr)}</tspan>` + '.'.repeat(Math.max(6, n - 6)) : '.'.repeat(n);
    const subjFs = (max, w) => Math.min(max, w / Math.max(1, subj.length * 0.62));
    if (opts.nosbd) {
      // đầu phách dạng bảng (theo mẫu Hội đồng thi): mọi thông tin nhận dạng thí sinh chỉ nằm ở phần này
      const X0 = ox, X1 = 191, ln = (x1, y1, x2, y2, w = 0.3) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="${w}"/>`);
      T(X0 + 30, 6.2, 2.6, dept, 'text-anchor="middle"');
      T(X0 + 30, 10.1, 2.8, school, 'text-anchor="middle" font-weight="700"');
      T(136, 6.4, Math.min(3.1, 105 / Math.max(1, examLine.length * 0.6)), examLine, 'text-anchor="middle" font-weight="700"');
      T(136, 10.3, 2.8, yearLine, 'text-anchor="middle" font-weight="700"');
      const Y0 = 13, Y1 = 36, Y2 = 63, XM = 128;   // hàng ô cao 27 mm cho giám thị ký, ghi số phách
      rect(X0, Y0, X1 - X0, Y2 - Y0, 'fill="none" stroke="#000" stroke-width="0.45"');
      ln(X0, Y1, X1, Y1, 0.45); ln(XM, Y0, XM, Y1);
      const f = 2.6, dots = n => '.'.repeat(n);
      T(X0 + 1.5, 18, f, '1. Họ và tên thí sinh: ' + dots(62));
      T(X0 + 1.5, 23.5, f, '2. Ngày sinh: ......./......./...........   3. Lớp: ' + lopTxt(22));
      T(X0 + 1.5, 29, f, '4. Số báo danh: ' + dots(70));
      T(X0 + 1.5, 34.3, f, '5. Chữ ký thí sinh: ' + dots(64));
      T(XM + 1.5, 18, f, '6. Ngày thi: ' + dots(36));
      T(XM + 1.5, 23.5, f, '7. Phòng thi: ' + dots(35));
      T(XM + 1.5, 29, f, '8. Hội đồng / Điểm thi: ' + dots(17));
      const cx = [X0, 31, 57, 98, 139, 174, X1];   // Số phách 139–174, STT 174–191: thẳng cột với ô ở phần làm bài   // Số phách 150–174, STT 174–191: thẳng cột với ô ở phần làm bài
      for (let i = 1; i < cx.length - 1; i++) ln(cx[i], Y1, cx[i], Y2);
      T(X0 + 1.6, 47, 2.6, 'MÔN THI:');
      if (subj) T((X0 + 31) / 2, 54, subjFs(3.8, 31 - X0 - 2), esc(subj), 'text-anchor="middle" font-weight="700"');
      else T(X0 + 1.6, 55, 2.6, '.'.repeat(14));
      const hd = (i, t, sub) => { T((cx[i] + cx[i + 1]) / 2, Y1 + 3.6, 2.4, t, 'text-anchor="middle" font-weight="700"'); if (sub) T((cx[i] + cx[i + 1]) / 2, Y1 + 6.2, 1.8, sub, 'text-anchor="middle" fill="#555"'); };
      hd(1, 'Mã đề thi'); hd(2, 'Giám thị 1', '(ký, ghi rõ họ tên)'); hd(3, 'Giám thị 2', '(ký, ghi rõ họ tên)'); hd(4, 'SỐ PHÁCH', '(Hội đồng ghi)'); hd(5, 'STT');
      for (let c = 0; c < 4; c++) rect(cx[1] + 3.8 + c * 4.6, 46, 4.6, 6.5, 'fill="none" stroke="#000" stroke-width="0.3"');
      const CY = 66.5;   // đường rọc phách: cách bảng đầu phách 3,5 mm, cách ô Số phách phần làm bài 5,5 mm
      o.push(`<line x1="0" y1="${CY}" x2="${W}" y2="${CY}" stroke="#555" stroke-width="0.35" stroke-dasharray="2.2,1.4"/>`);
      o.push(`<rect x="${W / 2 - 23}" y="${CY - 2.2}" width="46" height="4.4" fill="#fff"/>`);
      T(W / 2, CY + 1.1, 2.5, '✂  ĐƯỜNG RỌC PHÁCH  ✂', 'text-anchor="middle" font-weight="700" fill="#555"');
      return o.join('');
    }
    const L0 = ox, RX = 137;
    T(L0 + 32, 10.5, 2.7, dept, 'text-anchor="middle"');
    T(L0 + 32, 14.6, 2.9, school, 'text-anchor="middle" font-weight="700"');
    o.push(`<line x1="${L0 + 20}" y1="16" x2="${L0 + 44}" y2="16" stroke="#000" stroke-width="0.25"/>`);
    T(98, 10.5, Math.min(3.1, 62 / Math.max(1, examLine.length * 0.6)), examLine, 'text-anchor="middle" font-weight="700"');
    T(98, 14.6, 2.8, yearLine, 'text-anchor="middle" font-weight="700"');
    const f = 2.75, fy = [22.5, 28.5, 34.5, 40.5, 46.5, 52.5];
    T(L0, fy[0], f, 'Họ và tên thí sinh: ' + '.'.repeat(70));
    T(L0, fy[1], f, 'Ngày sinh: ......../......../...............      Lớp: ' + lopTxt(26));
    if (subj) { T(L0, fy[2], f, 'Môn: '); T(L0 + 7, fy[2], subjFs(3.1, 41), esc(subj), 'font-weight="700"'); T(L0 + 50, fy[2], f, 'Phòng thi: ' + '.'.repeat(16)); }
    else T(L0, fy[2], f, 'Môn: ' + '.'.repeat(42) + '   Phòng thi: ' + '.'.repeat(16));
    T(L0, fy[3], f, 'Số báo danh: ' + '.'.repeat(30) + '   Mã đề: ' + '.'.repeat(16));
    T(L0, fy[4], f, 'Chữ ký thí sinh: ' + '.'.repeat(58));
    T(L0, fy[5], 2.15, opts.essay ? 'Trang làm bài tự luận. Thí sinh ghi đầy đủ thông tin; phần này được rọc phách trước khi chấm.' : 'Thí sinh ghi đầy đủ thông tin ở phần này. Phần này sẽ được cắt rời (rọc phách) trước khi chấm.', 'fill="#555" font-style="italic"');
    // Giám thị + số phách
    const bw = (W - ox - RX) / 2;
    if (opts.d4) {
      // mẫu 4 số: khung giám thị có dòng tiêu đề chung "GIÁM THỊ (ký và ghi rõ họ tên)"
      rect(RX, 17, W - ox - RX, 23, 'fill="none" stroke="#000" stroke-width="0.35"');
      o.push(`<line x1="${RX}" y1="21.6" x2="${W - ox}" y2="21.6" stroke="#000" stroke-width="0.3"/>`);
      o.push(`<line x1="${RX + bw}" y1="21.6" x2="${RX + bw}" y2="40" stroke="#000" stroke-width="0.3"/>`);
      T(RX + bw, 20.3, 2.6, 'GIÁM THỊ <tspan font-weight="400" font-style="italic" font-size="2.2">(ký và ghi rõ họ tên)</tspan>', 'text-anchor="middle" font-weight="700"');
      T(RX + bw / 2, 25, 2.4, 'Giám thị 1', 'text-anchor="middle" font-weight="700"');
      T(RX + bw * 1.5, 25, 2.4, 'Giám thị 2', 'text-anchor="middle" font-weight="700"');
    } else {
    rect(RX, 19, W - ox - RX, 21, 'fill="none" stroke="#000" stroke-width="0.3"');
    o.push(`<line x1="${RX + bw}" y1="19" x2="${RX + bw}" y2="40" stroke="#000" stroke-width="0.3"/>`);
    T(RX + bw / 2, 22.6, 2.4, 'Giám thị 1', 'text-anchor="middle" font-weight="700"');
    T(RX + bw * 1.5, 22.6, 2.4, 'Giám thị 2', 'text-anchor="middle" font-weight="700"');
    T(RX + bw / 2, 25.4, 1.9, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
    T(RX + bw * 1.5, 25.4, 1.9, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
    }
    rect(RX, 42, W - ox - RX, 13.5, 'fill="none" stroke="#000" stroke-width="0.45"');
    T(RX + (W - ox - RX) / 2, 45.6, 2.5, opts.d4 ? 'SỐ PHÁCH / STT' : 'SỐ PHÁCH', 'text-anchor="middle" font-weight="700"');
    T(RX + (W - ox - RX) / 2, 48.2, 1.8, '(do Hội đồng chấm ghi)', 'text-anchor="middle" fill="#555"');
    // đường rọc phách
    o.push(`<line x1="0" y1="60" x2="${W}" y2="60" stroke="#555" stroke-width="0.35" stroke-dasharray="2.2,1.4"/>`);
    o.push(`<rect x="${W / 2 - 23}" y="57.8" width="46" height="4.4" fill="#fff"/>`);
    T(W / 2, 61.1, 2.5, '✂  ĐƯỜNG RỌC PHÁCH  ✂', 'text-anchor="middle" font-weight="700" fill="#555"');
    return o.join('');
  }

  // Trang A4: mode 'phach' (đầu phách + 1 phiếu + tự luận), 'single' (1 phiếu + tự luận) hoặc 'double' (2 phiếu/A4)
  function pageSVG(mode, opts = {}) {
    if (mode === 'back' && opts.nosbd) return backNoteSVG(opts);
    const W = 210, H = 297, ox = 10;
    const g = (oy, o2 = opts) => `<g transform="translate(${ox},${oy})">${zoneSVG(o2)}</g>`;
    const ruled = (y0, y1) => { let s = ''; for (let y = y0; y <= y1; y += 7.2) s += `<line x1="${ox}" y1="${y}" x2="${W - ox}" y2="${y}" stroke="#888" stroke-width="0.2" stroke-dasharray="0.4,0.9"/>`; return s; };
    let body = '';
    if (mode === 'phach') {
      // Trang 1: đầu phách + phần trắc nghiệm (tự luận làm ở trang riêng)
      if (opts.d4 && opts.nosbd) {
        // mẫu có phách không SBD: đầu phách dạng bảng cao hơn, phần tô bắt đầu ở y = 76
        body = phachSVG(ox, opts) + g(76, Object.assign({}, opts, { phach: true, title: opts.title || 'PHIẾU LÀM BÀI' }));
        // in đậm hơn (máy in trắng đen của trường in màu hồng rất nhạt): nét dày hơn, chữ xám thành đen, hồng đậm hơn
        body = body.replace(/#d6336c/g, '#b0104f').replace(/fill="#(555|444|333)"/g, 'fill="#111"').replace(/stroke="#555"/g, 'stroke="#111"')
          .replace(/stroke-width="([0-9.]+)"/g, (m, v) => `stroke-width="${Math.min(0.75, Math.round(+v * 1.6 * 100) / 100)}"`);
      } else if (opts.d4) {
        // mẫu mã đề 4 chữ số: phần tô dàn kín trang A4
        body = phachSVG(ox, opts) + g(64, Object.assign({}, opts, { phach: true, title: opts.title || 'PHIẾU LÀM BÀI' }));
        body += `<text x="${W / 2}" y="${64 + 224 + 5}" font-size="2.6" text-anchor="middle" fill="#555" font-style="italic">Phần IV (Tự luận) làm ở trang riêng.</text>`;
      } else {
        body = phachSVG(ox, opts) + g(66, Object.assign({}, opts, { phach: true, title: opts.title || 'PHIẾU LÀM BÀI' }));
        body += `<text x="${W / 2}" y="214" font-size="2.8" text-anchor="middle" fill="#555" font-style="italic">Phần IV (Tự luận) làm ở trang riêng.</text>`;
      }
    } else if (mode === 'phachL' || mode === 'phachL4') {
      // Mẫu khổ lớn: đầu phách + vùng tô phóng to, chiếm hết phần còn lại của trang A4
      const four = mode === 'phachL4';
      body = phachSVG(ox, opts) + `<g transform="translate(${ox},64)">${BIG.zoneSVG(Object.assign({}, opts, four ? { p3n: 4, p4n: 2, p4pts: '1,0' } : {}))}</g>`;
      if (four) body += `<text x="${W / 2}" y="${64 + 224 + 5.5}" font-size="2.5" text-anchor="middle" font-style="italic"><tspan font-weight="700">Ghi chú cơ cấu điểm số:</tspan> Phần 1: 12 câu (3,0đ); Phần 2: 4 câu - 16 ý (4,0đ); Phần 3: 4 câu (2,0đ); Phần 4: 2 câu (1,0đ). Tổng: 34 câu/ý - 10,0 điểm.</text>`;
    } else if (mode === 'phach4') {
      // Mẫu 12 · 4 · 4 + tự luận 2 câu: Phần 1 3,0đ; Phần 2 4,0đ; Phần 3 2,0đ; Phần 4 1,0đ
      body = phachSVG(ox, opts) + g(66, Object.assign({}, opts, { phach: true, p3n: 4, p4n: 2, p4pts: '1,0', title: opts.title || 'PHIẾU LÀM BÀI' }));
      body += `<text x="${ox}" y="214" font-size="2.75"><tspan font-weight="700" font-style="italic">Ghi chú cơ cấu điểm số:</tspan><tspan font-style="italic"> Phần 1: 12 câu (3,0 điểm); Phần 2: 4 câu - 16 ý hỏi (4,0 điểm); Phần 3: 4 câu (2,0 điểm);</tspan></text>`;
      body += `<text x="${ox}" y="218.6" font-size="2.75" font-style="italic">Phần 4: 2 câu (1,0 điểm). Tổng cộng: 34 câu/ý hỏi - 10,0 điểm.</text>`;
    } else if (mode === 'back4') {
      body = phachSVG(ox, Object.assign({}, opts, { essay: true }));
      const o = [];
      o.push(`<text x="${W / 2}" y="70" font-size="3.6" text-anchor="middle" font-weight="700">PHIẾU LÀM BÀI – PHẦN IV. TỰ LUẬN (2 câu – 1,0 điểm)</text>`);
      const TY = 74, RH = 15, cols = [['Số phách', 26], ['Câu 1', 22], ['Câu 2', 22], ['Tổng Phần IV', 28], ['Giám khảo 1', 46], ['Giám khảo 2', 46]];
      let x = ox;
      o.push(`<rect x="${ox}" y="${TY}" width="${W - 2 * ox}" height="${RH}" fill="none" stroke="#000" stroke-width="0.3"/>`);
      cols.forEach(([h, w], i) => {
        if (i) o.push(`<line x1="${x}" y1="${TY}" x2="${x}" y2="${TY + RH}" stroke="#000" stroke-width="0.3"/>`);
        o.push(`<text x="${x + w / 2}" y="${TY + 3.6}" font-size="2.4" text-anchor="middle" font-weight="700">${h}</text>`);
        if (i >= 4) o.push(`<text x="${x + w / 2}" y="${TY + 6.2}" font-size="1.9" text-anchor="middle" fill="#555">(ký, ghi rõ họ tên)</text>`);
        x += w;
      });
      o.push(`<text x="${ox}" y="97" font-size="3" font-weight="700">Câu 1.</text>`);
      o.push(`<text x="${ox}" y="191" font-size="3" font-weight="700">Câu 2.</text>`);
      body += o.join('') + ruled(101, 183) + ruled(195, 289);
    } else if (mode === 'back') {
      // Trang tự luận riêng: có phách riêng (cùng vị trí rọc với trang 1, in 2 mặt hay tờ rời đều dùng được)
      body = phachSVG(ox, Object.assign({}, opts, { essay: true }));
      const o = [];
      o.push(`<text x="${W / 2}" y="70" font-size="3.6" text-anchor="middle" font-weight="700">PHIẾU LÀM BÀI – PHẦN IV. TỰ LUẬN</text>`);
      // ô số phách, điểm, giám khảo
      const TY = 74, RH = 15, cols = [['Số phách', 30], ['Điểm tự luận', 30], ['Giám khảo 1', 65], ['Giám khảo 2', 65]];
      let x = ox;
      o.push(`<rect x="${ox}" y="${TY}" width="${W - 2 * ox}" height="${RH}" fill="none" stroke="#000" stroke-width="0.3"/>`);
      cols.forEach(([h, w], i) => {
        if (i) o.push(`<line x1="${x}" y1="${TY}" x2="${x}" y2="${TY + RH}" stroke="#000" stroke-width="0.3"/>`);
        o.push(`<text x="${x + w / 2}" y="${TY + 3.6}" font-size="2.4" text-anchor="middle" font-weight="700">${h}</text>`);
        if (i >= 2) o.push(`<text x="${x + w / 2}" y="${TY + 6.2}" font-size="1.9" text-anchor="middle" fill="#555">(ký, ghi rõ họ tên)</text>`);
        x += w;
      });
      body += o.join('') + ruled(98, 289);
    } else if (mode === 'double') {
      body = g(4.5) + g(153) +
        `<line x1="0" y1="148.5" x2="210" y2="148.5" stroke="#999" stroke-width="0.3" stroke-dasharray="2,1.5"/>` +
        `<text x="205" y="147.4" font-size="2.4" text-anchor="end" fill="#999">✂ cắt theo đường này</text>`;
    } else {
      body = g(8);
      let y = 156;
      body += `<text x="${ox}" y="${y}" font-size="3.4" font-weight="700">PHẦN IV. TỰ LUẬN</text>`;
      for (y = 164; y <= 288; y += 7.2) body += `<line x1="${ox}" y1="${y}" x2="${W - ox}" y2="${y}" stroke="#888" stroke-width="0.2" stroke-dasharray="0.4,0.9"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" font-family="Arial, 'Times New Roman', sans-serif">` +
      `<rect width="${W}" height="${H}" fill="#fff"/>${body}</svg>`;
  }

  // ---- Lưu ý cho thí sinh (mẫu có phách không SBD): in ở mặt sau (A4) hoặc ở đầu phách nửa phải (A3)
  const NOTE_LINES = a3 => [
    a3 === 'book' ? '1. Chỉ gấp theo nếp giữa tờ giấy; giữ trang 1 phẳng, không bôi bẩn, không tẩy xoá.' : '1. Giữ phiếu phẳng, không gấp, không bôi bẩn, không tẩy xoá.',
    '2. KHÔNG ghi họ tên, số báo danh, không làm dấu riêng ở phần làm bài',
    '    (dưới đường rọc phách). Thông tin cá nhân chỉ ghi ở phần đầu phách.',
    '3. Dùng bút chì hoặc bút mực xanh/đen; KHÔNG dùng bút đỏ.',
    '4. Tô ĐẬM, KÍN một ô tròn cho mỗi lựa chọn; không tô tràn sang ô bên cạnh.',
    '5. Mã đề: viết đủ 4 chữ số vào ô rồi tô đủ 4 cột tương ứng.',
    '6. Phần III: viết số vào ô trống rồi tô; dấu “−” ở cột đầu, dấu phẩy ở cột 2 hoặc 3.',
    '7. Không viết, gạch, tô vào các ô vuông đen ở mép phiếu.',
    a3 === 'book' ? '8. Phần IV (tự luận) làm ở trang 2, 3, 4 của tờ giấy này, trên các dòng kẻ.' : a3 ? '8. Phần IV (tự luận) làm ở nửa phải tờ giấy này, trên các dòng kẻ.' : '8. Phần IV (tự luận) làm trên giấy thi riêng, ghi Số phách và STT như phiếu này.'];
  const darken = s => s.replace(/#d6336c/g, '#b0104f').replace(/fill="#(555|444|333)"/g, 'fill="#111"').replace(/stroke="#555"/g, 'stroke="#111"')
    .replace(/stroke-width="([0-9.]+)"/g, (m, v) => `stroke-width="${Math.min(0.75, Math.round(+v * 1.6 * 100) / 100)}"`);
  // Mặt sau A4 của phiếu không SBD: khung lưu ý (nằm sau phần làm bài nên rọc phách vẫn còn)
  function backNoteSVG(opts = {}) {
    // đề không có tự luận thì bỏ dòng 8 (làm Phần IV trên giấy thi riêng)
    const lines = NOTE_LINES(false).slice(0, opts.essay4 ? 9 : 8);
    const W = 210, H = 297, o = [], X = 22, Wb = W - 44;
    o.push(`<rect x="${X}" y="92" width="${Wb}" height="${lines.length * 10.4 + 18}" rx="3" fill="none" stroke="#111" stroke-width="0.6" stroke-dasharray="2.2,1.2"/>`);
    o.push(`<text x="${W / 2}" y="104" font-size="5" text-anchor="middle" font-weight="700">THÍ SINH LƯU Ý</text>`);
    lines.forEach((t, i) => o.push(`<text x="${X + 6}" y="${117 + i * 10.4}" font-size="3.3" xml:space="preserve">${esc(t)}</text>`));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" font-family="Arial, 'Times New Roman', sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${o.join('')}</svg>`;
  }
  // Tờ A3 ngang: nửa trái = phiếu trắc nghiệm có phách không SBD, nửa phải = giấy làm Phần IV (tự luận)
  // Nửa phải KHÔNG có ô vuông đen nên chụp cả tờ hay chỉ nửa trái app đều tìm đúng phiếu.
  // ===== Tờ A3 gấp đôi = 4 trang A4 (theo kiểu giấy thi): trang 1 = phiếu trắc nghiệm, trang 2–4 = giấy làm tự luận =====
  // Mặt ngoài tờ A3: [trang 4 | trang 1]; mặt trong: [trang 2 | trang 3]. In 2 mặt, khổ ngang, lật theo CẠNH NGẮN rồi gấp đôi.
  // Dải trên cùng (đến đường rọc phách y = 66,5 mm) của cả 4 trang bị rọc cùng lúc nên trang 2–4 không cho viết vào đó.
  function essayPage(n, opts = {}) {
    const o = [], X0 = 14, X1 = 196, PINKD = '#b0104f';
    const T = (x, y, s, t, extra = '') => o.push(`<text x="${x}" y="${y}" font-size="${s}" ${extra}>${t}</text>`);
    const ln = (x1, y1, x2, y2, w = 0.28, c = '#666') => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`);
    const CY = 66.5;
    if (n === 2) {
      // trang đầu tiên học sinh mở ra: lưu ý làm bài (bị rọc cùng phách sau khi thu bài)
      o.push(`<rect x="${X0}" y="11" width="${X1 - X0}" height="51" rx="2.5" fill="none" stroke="#111" stroke-width="0.5" stroke-dasharray="2,1.1"/>`);
      T(105, 17.5, 3.6, 'THÍ SINH LƯU Ý', 'text-anchor="middle" font-weight="700"');
      NOTE_LINES('book').forEach((t, i) => T(X0 + 4, 23.2 + i * 4.3, 2.75, esc(t), 'xml:space="preserve"'));
    } else {
      o.push(`<rect x="${X0}" y="11" width="${X1 - X0}" height="51" fill="none" stroke="#999" stroke-width="0.35"/>`);
      ln(X0, 11, X1, 62, 0.35, '#999'); ln(X0, 62, X1, 11, 0.35, '#999');
      o.push(`<rect x="45" y="32" width="120" height="9" fill="#fff"/>`);
      T(105, 38.2, 3.1, 'KHÔNG VIẾT VÀO PHẦN NÀY', 'text-anchor="middle" font-weight="700" fill="#777"');
      T(105, 46.4, 2.4, '(phần này được rọc cùng phách)', 'text-anchor="middle" font-style="italic" fill="#777"');
    }
    o.push(`<line x1="0" y1="${CY}" x2="210" y2="${CY}" stroke="#111" stroke-width="0.55" stroke-dasharray="2.2,1.4"/>`);
    o.push(`<rect x="82" y="${CY - 2.2}" width="46" height="4.4" fill="#fff"/>`);
    T(105, CY + 1.1, 2.5, '✂  ĐƯỜNG RỌC PHÁCH  ✂', 'text-anchor="middle" font-weight="700" fill="#111"');
    let y0;
    if (n === 2) {
      T(105, 79, 4.6, 'PHẦN IV. TỰ LUẬN', 'text-anchor="middle" font-weight="700" letter-spacing="0.3"');
      const TY = 84, TH = 22, cx = [X0, X0 + 30, X0 + 70, X0 + 126, X1];
      o.push(`<rect x="${X0}" y="${TY}" width="${X1 - X0}" height="${TH}" fill="none" stroke="${PINKD}" stroke-width="0.55"/>`);
      for (let i = 1; i < 4; i++) ln(cx[i], i === 1 ? TY + 4.6 : TY, cx[i], TY + TH, 0.45, PINKD);
      ln(X0, TY + 4.6, X0 + 70, TY + 4.6, 0.45, PINKD);
      T(X0 + 35, TY + 3.4, 2.4, 'ĐIỂM PHẦN IV (TỰ LUẬN)', 'text-anchor="middle" font-weight="700"');
      T(X0 + 15, TY + 7.6, 2, 'Bằng số', 'text-anchor="middle" fill="#111"');
      T(X0 + 50, TY + 7.6, 2, 'Bằng chữ', 'text-anchor="middle" fill="#111"');
      [['Giám khảo 1', 2], ['Giám khảo 2', 3]].forEach(([t, i]) => { T((cx[i] + cx[i + 1]) / 2, TY + 3.6, 2.4, t, 'text-anchor="middle" font-weight="700"'); T((cx[i] + cx[i + 1]) / 2, TY + 6.4, 1.9, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#111"'); });
      T(X0 + 1, 114, 2.8, 'BÀI LÀM', 'font-weight="700"'); y0 = 121;
    } else { T(105, 77, 3.6, 'PHẦN IV. TỰ LUẬN (tiếp theo)', 'text-anchor="middle" font-weight="700"'); y0 = 85; }
    for (let y = y0; y <= 284; y += 7.7) ln(X0, y, X1, y);
    ln(X0 + 12, y0 - 6, X0 + 12, 284, 0.35, PINKD);   // đường kẻ dọc làm lề
    T(105, 291, 2.4, `Trang ${n}/4`, 'text-anchor="middle" fill="#555"');
    return o.join('');
  }
  const svgA4 = inner => `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297" font-family="Arial, 'Times New Roman', sans-serif"><rect width="210" height="297" fill="#fff"/>${inner}</svg>`;
  const svgA3 = (l, r) => `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="Arial, 'Times New Roman', sans-serif"><rect width="420" height="297" fill="#fff"/>` +
    `${l}<g transform="translate(210,0)">${r}</g><line x1="210" y1="70" x2="210" y2="297" stroke="#bbb" stroke-width="0.2" stroke-dasharray="1,3"/></svg>`;
  const tnInner = opts => pageSVG('phach', Object.assign({}, opts, { d4: true, nosbd: true })).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  function a3SVG(opts = {}) { return svgA3(essayPage(4, opts), tnInner(opts)); }        // mặt ngoài: trang 4 | trang 1
  function a3BackSVG(opts = {}) { return svgA3(essayPage(2, opts), essayPage(3, opts)); }   // mặt trong: trang 2 | trang 3
  // cùng 4 trang nhưng in rời trên giấy A4 (máy in không có khổ A3)
  function bookA4(opts = {}) { return [svgA4(tnInner(opts)), svgA4(essayPage(2, opts)), svgA4(essayPage(3, opts)), svgA4(essayPage(4, opts))]; }

  // ================= MẪU KHỔ LỚN (full A4, ô tô to hơn ~35%) =================
  // Cùng mã ô (sbd_, made_, p1_, p2_, p3_) và cùng thứ tự như mẫu thường → phần chấm/hiển thị dùng chung.
  const BIG = (() => {
    const ZW = 190, ZH = 224, MK = 7, MID = 131;
    const B = { name: 'big', ZW, ZH, MK, groups: [], P3_SYM,
      markers: { tl: [MK / 2, MK / 2], tr: [ZW - MK / 2, MK / 2], ml: [MK / 2, MID + MK / 2], mr: [ZW - MK / 2, MID + MK / 2], bl: [MK / 2, ZH - MK / 2], br: [ZW - MK / 2, ZH - MK / 2] },
      orient: { x: 10, y: 1.5, s: 4 }, whiteRef: [3.5, 16] };
    const bb = [], ad = (id, x, y, r, g, label) => bb.push({ id, x, y, r, g, label });
    const R = 2.2, D = { y0: 23, dy: 5.2, dx: 5.4, sbdX: 11, madeX: 50 };
    B.hw = { sbd: D.sbdX, made: D.madeX, dx: D.dx, y: 13.6, h: 5.6 };
    for (let c = 0; c < 6; c++) for (let d = 0; d < 10; d++) ad(`sbd_${c}_${d}`, D.sbdX + D.dx / 2 + c * D.dx, D.y0 + d * D.dy, R, `sbd_${c}`, String(d));
    for (let c = 0; c < 3; c++) for (let d = 0; d < 10; d++) ad(`made_${c}_${d}`, D.madeX + D.dx / 2 + c * D.dx, D.y0 + d * D.dy, R, `made_${c}`, String(d));
    const P1 = { x: [74, 110], y0: 27, dy: 8, dx: 5.9, off: 10.5 };
    for (let q = 0; q < 12; q++) { const k = Math.floor(q / 6), i = q % 6; for (let j = 0; j < 4; j++) ad(`p1_${q}_${j}`, P1.x[k] + P1.off + j * P1.dx, P1.y0 + i * P1.dy, R, `p1_${k}`, 'ABCD'[j]); }
    const P2 = { x0: 10, bw: 43, y0: 92, dy: 5.1 };
    for (let q = 0; q < 4; q++) { const bx = P2.x0 + q * P2.bw; for (let i = 0; i < 4; i++) { ad(`p2_${q}_${i}_T`, bx + 21, P2.y0 + i * P2.dy, R, `p2_${q}`, 'Đ'); ad(`p2_${q}_${i}_F`, bx + 32, P2.y0 + i * P2.dy, R, `p2_${q}`, 'S'); } }
    const P3 = { x0: 9.4, bw: 28.8, y0: 140.5, dy: 6.3, dx: 5.45, off: 5.2, r: 2.4 };
    for (let q = 0; q < 6; q++) { const bx = P3.x0 + q * P3.bw; for (let k = 0; k < 12; k++) for (let j = 0; j < 4; j++) {
      if (k === 0 && j !== 0) continue; if (k === 1 && (j === 0 || j === 3)) continue;
      ad(`p3_${q}_${j}_${k}`, bx + P3.off + P3.dx / 2 + j * P3.dx, P3.y0 + k * P3.dy, P3.r, `p3_${q}`, P3_SYM[k]); } }
    B.bubbles = bb; B.byId = Object.fromEntries(bb.map(b => [b.id, b]));
    B.zoneSVG = function (opts = {}) {
      const school = esc(opts.school || 'TRƯỜNG THPT PHAN ĐĂNG LƯU'), title = esc(opts.title || 'PHIẾU LÀM BÀI');
      const o = [], P3N = opts.p3n || 6;
      const T = (x, y, s, tx, ex = '') => o.push(`<text x="${x}" y="${y}" font-size="${s}" ${ex}>${tx}</text>`);
      const rect = (x, y, w, h, ex = '') => o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${ex}/>`);
      const box = (x, y, w, h) => rect(x, y, w, h, `fill="none" stroke="${PINK}" stroke-width="0.35" rx="1.2"`);
      const line = (x1, y1, x2, y2) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${PINK}" stroke-width="0.3"/>`);
      const M = B.markers;
      for (const k in M) rect(M[k][0] - MK / 2, M[k][1] - MK / 2, MK, MK, 'fill="#000"');
      rect(B.orient.x, B.orient.y, B.orient.s, B.orient.s, 'fill="#000"');
      T(ZW / 2 + 3, 5.4, 3.9, `${school} — ${title}`, 'text-anchor="middle" font-weight="700"');
      // SBD + mã đề
      T(D.sbdX + 16.2, 11.8, 3, 'Số báo danh', 'text-anchor="middle" font-weight="700"');
      T(D.madeX + 8.1, 11.8, 3, 'Mã đề', 'text-anchor="middle" font-weight="700"');
      for (let c = 0; c < 6; c++) rect(D.sbdX + c * D.dx, 13.6, D.dx, 5.6, `fill="none" stroke="${PINK}" stroke-width="0.3"`);
      for (let c = 0; c < 3; c++) rect(D.madeX + c * D.dx, 13.6, D.dx, 5.6, `fill="none" stroke="${PINK}" stroke-width="0.3"`);
      box(D.sbdX - 0.9, 20, 6 * D.dx + 1.8, 52.2); box(D.madeX - 0.9, 20, 3 * D.dx + 1.8, 52.2);
      // Phần I
      T(P1.x[0], 11.8, 3.3, 'PHẦN I', 'font-weight="700"'); T(P1.x[0] + 20, 11.8, 2.4, '(chọn 1 phương án)', 'fill="#555"');
      for (let k = 0; k < 2; k++) { const xs = P1.x[k]; box(xs - 0.6, 15.6, 33.6, 56.6);
        for (let j = 0; j < 4; j++) T(xs + P1.off + j * P1.dx, 20.6, 2.7, 'ABCD'[j], `text-anchor="middle" font-weight="700" fill="${PINK}"`);
        for (let i = 0; i < 6; i++) T(xs + 4, P1.y0 + i * P1.dy + 1.1, 3.2, k * 6 + i + 1, 'text-anchor="middle" font-weight="700"'); }
      // bảng số phách / điểm / giám khảo
      { const X = 147, W2 = 34, rows = [['Số phách', 10], ['Điểm TN', 9.4], ['Điểm TL', 9.4], ['Tổng điểm', 9.4], ['Giám khảo 1', 10.4], ['Giám khảo 2', 10.4]];
        let yy = 13.6; rect(X, yy, W2, rows.reduce((a, r) => a + r[1], 0), `fill="none" stroke="${PINK}" stroke-width="0.35"`);
        rows.forEach(([h, rh], i) => { if (i) line(X, yy, X + W2, yy); T(X + 1.4, yy + 3.2, 2.3, h, 'font-weight="700"'); yy += rh; }); }
      // Phần II
      T(P2.x0, 78.2, 3.3, 'PHẦN II', 'font-weight="700"'); T(P2.x0 + 21, 78.2, 2.4, '(mỗi ý chọn Đúng hoặc Sai)', 'fill="#555"');
      for (let q = 0; q < 4; q++) { const bx = P2.x0 + q * P2.bw; box(bx, 80.4, P2.bw - 1.2, 30.6);
        T(bx + 21, 84.6, 2.9, `Câu ${q + 1}`, 'text-anchor="middle" font-weight="700"');
        T(bx + 21, 88.6, 2.6, 'Đ', `text-anchor="middle" font-weight="700" fill="${PINK}"`); T(bx + 32, 88.6, 2.6, 'S', `text-anchor="middle" font-weight="700" fill="${PINK}"`);
        for (let i = 0; i < 4; i++) T(bx + 8, P2.y0 + i * P2.dy + 1.1, 3, 'abcd'[i] + ')', 'text-anchor="middle" font-weight="700"'); }
      T(ZW / 2, 115.2, 2.25, 'Tô kín ô bằng bút chì hoặc bút xanh/đen, không dùng bút đỏ · Không ghi tên, không làm dấu riêng ở bài làm · Không viết, gạch vào 6 ô vuông đen.', 'text-anchor="middle" fill="#444"');
      // Phần III
      T(P3.x0 + 1, 120.6, 3.5, 'PHẦN III', 'font-weight="700"'); T(P3.x0 + 23, 120.6, 2.5, '(viết số vào ô trống rồi tô; dấu "−" ở cột đầu, dấu phẩy ở cột 2 hoặc 3)', 'fill="#555"');
      for (let q = 0; q < P3N; q++) { const bx = P3.x0 + q * P3.bw; box(bx, 122.8, P3.bw - 1.2, 93.2);
        T(bx + (P3.bw - 1.2) / 2, 127.6, 3.3, `Câu ${q + 1}`, 'text-anchor="middle" font-weight="700"');
        for (let j = 0; j < 4; j++) rect(bx + P3.off + j * P3.dx, 129.6, P3.dx, 6.6, `fill="none" stroke="${PINK}" stroke-width="0.3"`);
        for (let k = 0; k < 12; k++) T(bx + 2.7, P3.y0 + k * P3.dy + 1.2, 3.4, P3_SYM[k], 'text-anchor="middle" font-weight="700"'); }
      if (P3N < 6) {
        const bx = P3.x0 + P3N * P3.bw, bw = (6 - P3N) * P3.bw - 1.2;
        box(bx, 122.8, bw, 93.2);
        T(bx + bw / 2, 140, 3.6, 'PHẦN IV', 'text-anchor="middle" font-weight="700"');
        T(bx + bw / 2, 146, 2.8, `Tự luận · ${opts.p4n || 2} câu · ${opts.p4pts || '1,0'} điểm`, 'text-anchor="middle"');
        T(bx + bw / 2, 156, 2.6, 'Thí sinh làm bài ở trang', 'text-anchor="middle" fill="#555"');
        T(bx + bw / 2, 160.5, 2.6, '“PHẦN IV. TỰ LUẬN”', 'text-anchor="middle" fill="#555" font-weight="700"');
        const ty = 176, n = opts.p4n || 2, cw = (bw - 6) / (n + 1);
        T(bx + bw / 2, ty - 2, 2.3, 'Điểm do giám khảo ghi', 'text-anchor="middle" fill="#555"');
        rect(bx + 3, ty, bw - 6, 20, `fill="none" stroke="${PINK}" stroke-width="0.3"`); line(bx + 3, ty + 6, bx + bw - 3, ty + 6);
        for (let i = 1; i <= n; i++) line(bx + 3 + i * cw, ty, bx + 3 + i * cw, ty + 20);
        for (let i = 0; i < n; i++) T(bx + 3 + i * cw + cw / 2, ty + 4.3, 2.5, `Câu ${i + 1}`, 'text-anchor="middle" font-weight="700"');
        T(bx + 3 + n * cw + cw / 2, ty + 4.3, 2.5, 'Tổng', 'text-anchor="middle" font-weight="700"');
      }
      for (const b of bb) {
        if (b.id.startsWith('p3_') && +b.id.split('_')[1] >= P3N) continue;
        o.push(bubbleSVG(b, 1.05));
      }
      return o.join('');
    };
    return B;
  })();
  LAYOUT.big = BIG;
  BIG.whiteAt = [VAR4];
  LAYOUT.name = 'std';
  LAYOUT.structure = BIG.structure = { p1: 12, p2: 4, p3: 6, sbd: 6, made: 3 };

  // ================= PHIẾU TRẢ LỜI TRẮC NGHIỆM CỦA BỘ GD&ĐT (40 · 8 · 6, SBD 8 số, mã đề 4 số) =================
  // Đơn vị mm theo trang A4 của mẫu "Phiếu TLTN BGD". Mẫu "Có phách 2 mặt" là cùng bố cục này thu nhỏ đều
  // (chỉ bỏ phần tô Số báo danh) nên dùng chung. Vị trí từng ô đo trực tiếp từ tệp PDF mẫu (lệch < 0,15 mm).
  // Ô neo: 4 góc + 2 ô giữa mép trái/phải (y = 93,05); ô vuông giữa mép trên dùng làm ô chỉ hướng.
  const BGD = (() => {
    const MK = 5.33;
    const B = { name: 'bgd', MK, P3_SYM, groups: [],
      markers: { tl: [13.04, 12.7], tr: [196.64, 12.7], ml: [13.04, 93.05], mr: [196.64, 93.05], bl: [13.04, 283.97], br: [196.64, 283.97] },
      orient: { x: 136.3 - 1.5, y: 12.7 - 1.5, s: 3 }, whiteRef: [126, 12.7],
      structure: { p1: 40, p2: 8, p3: 6, sbd: 8, made: 4 },
      hw: { sbd: 139.62, made: 177.68, dx: 3.96, y: 23.0, h: 5.8 } };
    const T = [["sbd_0_0",141.6,32.94,1.74,"sbd_0","0"],["sbd_0_1",141.6,38.69,1.74,"sbd_0","1"],["sbd_0_2",141.6,44.45,1.74,"sbd_0","2"],["sbd_0_3",141.6,50.21,1.74,"sbd_0","3"],["sbd_0_4",141.6,55.96,1.74,"sbd_0","4"],["sbd_0_5",141.6,61.76,1.74,"sbd_0","5"],["sbd_0_6",141.6,67.52,1.74,"sbd_0","6"],["sbd_0_7",141.6,73.28,1.74,"sbd_0","7"],["sbd_0_8",141.6,79.08,1.74,"sbd_0","8"],["sbd_0_9",141.6,84.84,1.74,"sbd_0","9"],["sbd_1_0",145.67,32.94,1.82,"sbd_1","0"],["sbd_1_1",145.67,38.69,1.74,"sbd_1","1"],["sbd_1_2",145.67,44.45,1.74,"sbd_1","2"],["sbd_1_3",145.67,50.21,1.74,"sbd_1","3"],["sbd_1_4",145.67,55.96,1.74,"sbd_1","4"],["sbd_1_5",145.67,61.76,1.74,"sbd_1","5"],["sbd_1_6",145.67,67.52,1.74,"sbd_1","6"],["sbd_1_7",145.67,73.28,1.74,"sbd_1","7"],["sbd_1_8",145.67,79.08,1.74,"sbd_1","8"],["sbd_1_9",145.67,84.84,1.74,"sbd_1","9"],["sbd_2_0",149.73,32.94,1.74,"sbd_2","0"],["sbd_2_1",149.73,38.69,1.74,"sbd_2","1"],["sbd_2_2",149.73,44.45,1.74,"sbd_2","2"],["sbd_2_3",149.73,50.21,1.74,"sbd_2","3"],["sbd_2_4",149.73,55.96,1.74,"sbd_2","4"],["sbd_2_5",149.73,61.76,1.74,"sbd_2","5"],["sbd_2_6",149.73,67.52,1.74,"sbd_2","6"],["sbd_2_7",149.73,73.28,1.74,"sbd_2","7"],["sbd_2_8",149.73,79.08,1.74,"sbd_2","8"],["sbd_2_9",149.73,84.84,1.74,"sbd_2","9"],["sbd_3_0",153.75,32.94,1.78,"sbd_3","0"],["sbd_3_1",153.75,38.69,1.78,"sbd_3","1"],["sbd_3_2",153.75,44.45,1.78,"sbd_3","2"],["sbd_3_3",153.75,50.21,1.78,"sbd_3","3"],["sbd_3_4",153.75,55.96,1.78,"sbd_3","4"],["sbd_3_5",153.75,61.76,1.78,"sbd_3","5"],["sbd_3_6",153.75,67.52,1.78,"sbd_3","6"],["sbd_3_7",153.75,73.28,1.78,"sbd_3","7"],["sbd_3_8",153.75,79.08,1.78,"sbd_3","8"],["sbd_3_9",153.75,84.84,1.78,"sbd_3","9"],["sbd_4_0",157.73,32.94,1.78,"sbd_4","0"],["sbd_4_1",157.73,38.69,1.78,"sbd_4","1"],["sbd_4_2",157.73,44.45,1.78,"sbd_4","2"],["sbd_4_3",157.73,50.21,1.78,"sbd_4","3"],["sbd_4_4",157.73,55.96,1.78,"sbd_4","4"],["sbd_4_5",157.73,61.76,1.78,"sbd_4","5"],["sbd_4_6",157.73,67.52,1.78,"sbd_4","6"],["sbd_4_7",157.73,73.28,1.78,"sbd_4","7"],["sbd_4_8",157.73,79.08,1.78,"sbd_4","8"],["sbd_4_9",157.73,84.84,1.78,"sbd_4","9"],["sbd_5_0",161.63,32.94,1.78,"sbd_5","0"],["sbd_5_1",161.63,38.69,1.78,"sbd_5","1"],["sbd_5_2",161.63,44.45,1.78,"sbd_5","2"],["sbd_5_3",161.63,50.21,1.78,"sbd_5","3"],["sbd_5_4",161.63,55.96,1.78,"sbd_5","4"],["sbd_5_5",161.63,61.76,1.78,"sbd_5","5"],["sbd_5_6",161.63,67.52,1.78,"sbd_5","6"],["sbd_5_7",161.63,73.28,1.78,"sbd_5","7"],["sbd_5_8",161.63,79.08,1.78,"sbd_5","8"],["sbd_5_9",161.63,84.84,1.78,"sbd_5","9"],["sbd_6_0",165.69,32.94,1.78,"sbd_6","0"],["sbd_6_1",165.69,38.69,1.78,"sbd_6","1"],["sbd_6_2",165.69,44.45,1.78,"sbd_6","2"],["sbd_6_3",165.69,50.21,1.78,"sbd_6","3"],["sbd_6_4",165.69,55.96,1.78,"sbd_6","4"],["sbd_6_5",165.69,61.76,1.78,"sbd_6","5"],["sbd_6_6",165.69,67.52,1.78,"sbd_6","6"],["sbd_6_7",165.69,73.28,1.78,"sbd_6","7"],["sbd_6_8",165.69,79.08,1.78,"sbd_6","8"],["sbd_6_9",165.69,84.84,1.78,"sbd_6","9"],["sbd_7_0",169.67,32.94,1.78,"sbd_7","0"],["sbd_7_1",169.67,38.69,1.78,"sbd_7","1"],["sbd_7_2",169.67,44.45,1.78,"sbd_7","2"],["sbd_7_3",169.67,50.21,1.78,"sbd_7","3"],["sbd_7_4",169.67,55.96,1.78,"sbd_7","4"],["sbd_7_5",169.67,61.76,1.78,"sbd_7","5"],["sbd_7_6",169.67,67.52,1.78,"sbd_7","6"],["sbd_7_7",169.67,73.28,1.78,"sbd_7","7"],["sbd_7_8",169.67,79.08,1.78,"sbd_7","8"],["sbd_7_9",169.67,84.84,1.78,"sbd_7","9"],["made_0_0",179.66,32.94,1.78,"made_0","0"],["made_0_1",179.66,38.69,1.78,"made_0","1"],["made_0_2",179.66,44.45,1.78,"made_0","2"],["made_0_3",179.66,50.21,1.78,"made_0","3"],["made_0_4",179.66,55.96,1.78,"made_0","4"],["made_0_5",179.66,61.76,1.78,"made_0","5"],["made_0_6",179.66,67.52,1.78,"made_0","6"],["made_0_7",179.66,73.28,1.78,"made_0","7"],["made_0_8",179.66,79.08,1.78,"made_0","8"],["made_0_9",179.66,84.84,1.78,"made_0","9"],["made_1_0",183.73,32.94,1.78,"made_1","0"],["made_1_1",183.73,38.69,1.78,"made_1","1"],["made_1_2",183.73,44.45,1.78,"made_1","2"],["made_1_3",183.73,50.21,1.78,"made_1","3"],["made_1_4",183.73,55.96,1.78,"made_1","4"],["made_1_5",183.73,61.76,1.78,"made_1","5"],["made_1_6",183.73,67.52,1.78,"made_1","6"],["made_1_7",183.73,73.28,1.78,"made_1","7"],["made_1_8",183.73,79.08,1.78,"made_1","8"],["made_1_9",183.73,84.84,1.78,"made_1","9"],["made_2_0",187.71,32.94,1.78,"made_2","0"],["made_2_1",187.71,38.69,1.78,"made_2","1"],["made_2_2",187.71,44.45,1.78,"made_2","2"],["made_2_3",187.71,50.21,1.78,"made_2","3"],["made_2_4",187.71,55.96,1.78,"made_2","4"],["made_2_5",187.71,61.76,1.78,"made_2","5"],["made_2_6",187.71,67.52,1.78,"made_2","6"],["made_2_7",187.71,73.28,1.78,"made_2","7"],["made_2_8",187.71,79.08,1.78,"made_2","8"],["made_2_9",187.71,84.84,1.78,"made_2","9"],["made_3_0",191.6,32.94,1.78,"made_3","0"],["made_3_1",191.6,38.69,1.78,"made_3","1"],["made_3_2",191.6,44.45,1.78,"made_3","2"],["made_3_3",191.6,50.21,1.78,"made_3","3"],["made_3_4",191.6,55.96,1.78,"made_3","4"],["made_3_5",191.6,61.76,1.78,"made_3","5"],["made_3_6",191.6,67.52,1.78,"made_3","6"],["made_3_7",191.6,73.28,1.78,"made_3","7"],["made_3_8",191.6,79.08,1.78,"made_3","8"],["made_3_9",191.6,84.84,1.78,"made_3","9"],["p1_0_0",29.34,113.33,1.74,"p1_0","A"],["p1_0_1",37.97,113.33,1.74,"p1_0","B"],["p1_0_2",46.61,113.33,1.74,"p1_0","C"],["p1_0_3",55.12,113.33,1.69,"p1_0","D"],["p1_1_0",29.34,117.73,1.74,"p1_0","A"],["p1_1_1",37.97,117.73,1.74,"p1_0","B"],["p1_1_2",46.61,117.73,1.74,"p1_0","C"],["p1_1_3",55.12,117.73,1.69,"p1_0","D"],["p1_2_0",29.34,122.17,1.74,"p1_0","A"],["p1_2_1",37.97,122.17,1.74,"p1_0","B"],["p1_2_2",46.61,122.17,1.74,"p1_0","C"],["p1_2_3",55.12,122.17,1.69,"p1_0","D"],["p1_3_0",29.34,126.62,1.74,"p1_0","A"],["p1_3_1",37.97,126.62,1.74,"p1_0","B"],["p1_3_2",46.61,126.62,1.74,"p1_0","C"],["p1_3_3",55.12,126.62,1.69,"p1_0","D"],["p1_4_0",29.34,131.02,1.74,"p1_0","A"],["p1_4_1",37.97,131.02,1.74,"p1_0","B"],["p1_4_2",46.61,131.02,1.74,"p1_0","C"],["p1_4_3",55.12,131.02,1.69,"p1_0","D"],["p1_5_0",29.34,135.72,1.74,"p1_0","A"],["p1_5_1",37.97,135.72,1.74,"p1_0","B"],["p1_5_2",46.61,135.72,1.74,"p1_0","C"],["p1_5_3",55.12,135.72,1.69,"p1_0","D"],["p1_6_0",29.34,140.17,1.74,"p1_0","A"],["p1_6_1",37.97,140.17,1.74,"p1_0","B"],["p1_6_2",46.61,140.17,1.74,"p1_0","C"],["p1_6_3",55.12,140.17,1.69,"p1_0","D"],["p1_7_0",29.34,144.31,1.74,"p1_0","A"],["p1_7_1",37.97,144.57,1.74,"p1_0","B"],["p1_7_2",46.61,144.57,1.74,"p1_0","C"],["p1_7_3",55.12,144.57,1.69,"p1_0","D"],["p1_8_0",29.34,148.76,1.74,"p1_0","A"],["p1_8_1",37.97,148.97,1.74,"p1_0","B"],["p1_8_2",46.61,148.97,1.74,"p1_0","C"],["p1_8_3",55.12,148.97,1.69,"p1_0","D"],["p1_9_0",29.34,153.42,1.74,"p1_0","A"],["p1_9_1",37.97,153.42,1.74,"p1_0","B"],["p1_9_2",46.61,153.42,1.74,"p1_0","C"],["p1_9_3",55.12,153.42,1.69,"p1_0","D"],["p1_10_0",72.52,113.33,1.74,"p1_1","A"],["p1_10_1",81.15,113.33,1.74,"p1_1","B"],["p1_10_2",89.79,113.33,1.74,"p1_1","C"],["p1_10_3",98.3,113.33,1.69,"p1_1","D"],["p1_11_0",72.52,117.73,1.74,"p1_1","A"],["p1_11_1",81.15,117.73,1.74,"p1_1","B"],["p1_11_2",89.79,117.73,1.74,"p1_1","C"],["p1_11_3",98.3,117.73,1.69,"p1_1","D"],["p1_12_0",72.52,122.17,1.74,"p1_1","A"],["p1_12_1",81.15,122.17,1.74,"p1_1","B"],["p1_12_2",89.79,122.17,1.74,"p1_1","C"],["p1_12_3",98.3,122.17,1.69,"p1_1","D"],["p1_13_0",72.52,126.62,1.74,"p1_1","A"],["p1_13_1",81.15,126.58,1.74,"p1_1","B"],["p1_13_2",89.79,126.58,1.74,"p1_1","C"],["p1_13_3",98.3,126.58,1.69,"p1_1","D"],["p1_14_0",72.52,131.02,1.74,"p1_1","A"],["p1_14_1",81.15,131.02,1.74,"p1_1","B"],["p1_14_2",89.79,131.02,1.74,"p1_1","C"],["p1_14_3",98.3,131.02,1.69,"p1_1","D"],["p1_15_0",72.52,135.68,1.74,"p1_1","A"],["p1_15_1",81.15,135.68,1.74,"p1_1","B"],["p1_15_2",89.79,135.68,1.74,"p1_1","C"],["p1_15_3",98.3,135.68,1.69,"p1_1","D"],["p1_16_0",72.52,140.17,1.74,"p1_1","A"],["p1_16_1",81.15,140.12,1.74,"p1_1","B"],["p1_16_2",89.79,140.12,1.74,"p1_1","C"],["p1_16_3",98.3,140.12,1.69,"p1_1","D"],["p1_17_0",72.52,144.31,1.74,"p1_1","A"],["p1_17_1",81.15,144.57,1.74,"p1_1","B"],["p1_17_2",89.79,144.57,1.74,"p1_1","C"],["p1_17_3",98.3,144.57,1.69,"p1_1","D"],["p1_18_0",72.52,148.72,1.74,"p1_1","A"],["p1_18_1",81.15,148.97,1.74,"p1_1","B"],["p1_18_2",89.79,148.97,1.74,"p1_1","C"],["p1_18_3",98.3,148.97,1.69,"p1_1","D"],["p1_19_0",72.52,153.42,1.74,"p1_1","A"],["p1_19_1",81.15,153.42,1.74,"p1_1","B"],["p1_19_2",89.79,153.42,1.74,"p1_1","C"],["p1_19_3",98.3,153.42,1.69,"p1_1","D"],["p1_20_0",115.61,113.33,1.74,"p1_2","A"],["p1_20_1",124.25,113.33,1.74,"p1_2","B"],["p1_20_2",132.88,113.33,1.74,"p1_2","C"],["p1_20_3",141.44,113.33,1.74,"p1_2","D"],["p1_21_0",115.61,117.73,1.74,"p1_2","A"],["p1_21_1",124.25,117.73,1.74,"p1_2","B"],["p1_21_2",132.88,117.73,1.74,"p1_2","C"],["p1_21_3",141.44,117.73,1.74,"p1_2","D"],["p1_22_0",115.61,122.17,1.74,"p1_2","A"],["p1_22_1",124.25,122.17,1.74,"p1_2","B"],["p1_22_2",132.88,122.17,1.74,"p1_2","C"],["p1_22_3",141.44,122.17,1.74,"p1_2","D"],["p1_23_0",115.61,126.62,1.74,"p1_2","A"],["p1_23_1",124.25,126.58,1.74,"p1_2","B"],["p1_23_2",132.88,126.58,1.74,"p1_2","C"],["p1_23_3",141.44,126.58,1.74,"p1_2","D"],["p1_24_0",115.61,131.02,1.74,"p1_2","A"],["p1_24_1",124.25,131.02,1.74,"p1_2","B"],["p1_24_2",132.88,131.02,1.74,"p1_2","C"],["p1_24_3",141.44,131.02,1.74,"p1_2","D"],["p1_25_0",115.61,135.68,1.74,"p1_2","A"],["p1_25_1",124.25,135.68,1.74,"p1_2","B"],["p1_25_2",132.88,135.68,1.74,"p1_2","C"],["p1_25_3",141.44,135.68,1.74,"p1_2","D"],["p1_26_0",115.61,140.17,1.74,"p1_2","A"],["p1_26_1",124.25,140.12,1.74,"p1_2","B"],["p1_26_2",132.88,140.12,1.74,"p1_2","C"],["p1_26_3",141.44,140.12,1.74,"p1_2","D"],["p1_27_0",115.61,144.31,1.74,"p1_2","A"],["p1_27_1",124.25,144.57,1.74,"p1_2","B"],["p1_27_2",132.88,144.57,1.74,"p1_2","C"],["p1_27_3",141.44,144.57,1.74,"p1_2","D"],["p1_28_0",115.61,148.72,1.74,"p1_2","A"],["p1_28_1",124.25,148.97,1.74,"p1_2","B"],["p1_28_2",132.88,148.97,1.74,"p1_2","C"],["p1_28_3",141.44,148.97,1.74,"p1_2","D"],["p1_29_0",115.61,153.42,1.74,"p1_2","A"],["p1_29_1",124.25,153.42,1.74,"p1_2","B"],["p1_29_2",132.88,153.42,1.74,"p1_2","C"],["p1_29_3",141.44,153.42,1.74,"p1_2","D"],["p1_30_0",158.79,113.33,1.74,"p1_3","A"],["p1_30_1",167.47,113.33,1.69,"p1_3","B"],["p1_30_2",176.11,113.33,1.69,"p1_3","C"],["p1_30_3",184.53,113.33,1.74,"p1_3","D"],["p1_31_0",158.79,117.73,1.74,"p1_3","A"],["p1_31_1",167.47,117.73,1.69,"p1_3","B"],["p1_31_2",176.11,117.73,1.69,"p1_3","C"],["p1_31_3",184.53,117.73,1.74,"p1_3","D"],["p1_32_0",158.79,122.17,1.74,"p1_3","A"],["p1_32_1",167.47,122.17,1.69,"p1_3","B"],["p1_32_2",176.11,122.17,1.69,"p1_3","C"],["p1_32_3",184.53,122.17,1.74,"p1_3","D"],["p1_33_0",158.79,126.62,1.74,"p1_3","A"],["p1_33_1",167.47,126.58,1.69,"p1_3","B"],["p1_33_2",176.11,126.58,1.69,"p1_3","C"],["p1_33_3",184.53,126.58,1.74,"p1_3","D"],["p1_34_0",158.79,131.02,1.74,"p1_3","A"],["p1_34_1",167.47,131.02,1.69,"p1_3","B"],["p1_34_2",176.11,131.02,1.69,"p1_3","C"],["p1_34_3",184.53,131.02,1.74,"p1_3","D"],["p1_35_0",158.79,135.68,1.74,"p1_3","A"],["p1_35_1",167.47,135.68,1.69,"p1_3","B"],["p1_35_2",176.11,135.68,1.69,"p1_3","C"],["p1_35_3",184.53,135.68,1.74,"p1_3","D"],["p1_36_0",158.79,140.17,1.74,"p1_3","A"],["p1_36_1",167.47,140.12,1.69,"p1_3","B"],["p1_36_2",176.11,140.12,1.69,"p1_3","C"],["p1_36_3",184.53,140.12,1.74,"p1_3","D"],["p1_37_0",158.79,144.31,1.74,"p1_3","A"],["p1_37_1",167.47,144.57,1.69,"p1_3","B"],["p1_37_2",176.11,144.57,1.69,"p1_3","C"],["p1_37_3",184.53,144.57,1.74,"p1_3","D"],["p1_38_0",158.79,148.72,1.74,"p1_3","A"],["p1_38_1",167.47,148.97,1.69,"p1_3","B"],["p1_38_2",176.11,148.97,1.69,"p1_3","C"],["p1_38_3",184.53,148.97,1.74,"p1_3","D"],["p1_39_0",158.79,153.42,1.74,"p1_3","A"],["p1_39_1",167.47,153.42,1.69,"p1_3","B"],["p1_39_2",176.11,153.42,1.69,"p1_3","C"],["p1_39_3",184.53,153.42,1.74,"p1_3","D"],["p2_0_0_T",29.25,177.84,1.74,"p2_0","Đ"],["p2_0_0_F",37.97,177.84,1.74,"p2_0","S"],["p2_0_1_T",29.25,182.24,1.74,"p2_0","Đ"],["p2_0_1_F",37.97,182.24,1.74,"p2_0","S"],["p2_0_2_T",29.25,186.69,1.74,"p2_0","Đ"],["p2_0_2_F",37.97,186.69,1.74,"p2_0","S"],["p2_0_3_T",29.25,191.13,1.74,"p2_0","Đ"],["p2_0_3_F",37.97,191.13,1.74,"p2_0","S"],["p2_1_0_T",46.78,177.84,1.74,"p2_1","Đ"],["p2_1_0_F",55.2,177.84,1.69,"p2_1","S"],["p2_1_1_T",46.78,182.24,1.74,"p2_1","Đ"],["p2_1_1_F",55.2,182.24,1.69,"p2_1","S"],["p2_1_2_T",46.78,186.69,1.74,"p2_1","Đ"],["p2_1_2_F",55.2,186.69,1.69,"p2_1","S"],["p2_1_3_T",46.78,191.13,1.74,"p2_1","Đ"],["p2_1_3_F",55.2,191.13,1.69,"p2_1","S"],["p2_2_0_T",72.6,177.84,1.74,"p2_2","Đ"],["p2_2_0_F",81.24,177.84,1.74,"p2_2","S"],["p2_2_1_T",72.6,182.24,1.74,"p2_2","Đ"],["p2_2_1_F",81.24,182.24,1.74,"p2_2","S"],["p2_2_2_T",72.6,186.69,1.74,"p2_2","Đ"],["p2_2_2_F",81.24,186.69,1.74,"p2_2","S"],["p2_2_3_T",72.6,191.13,1.74,"p2_2","Đ"],["p2_2_3_F",81.24,191.13,1.74,"p2_2","S"],["p2_3_0_T",89.87,177.84,1.74,"p2_3","Đ"],["p2_3_0_F",98.51,177.84,1.74,"p2_3","S"],["p2_3_1_T",89.87,182.24,1.74,"p2_3","Đ"],["p2_3_1_F",98.51,182.24,1.74,"p2_3","S"],["p2_3_2_T",89.87,186.69,1.74,"p2_3","Đ"],["p2_3_2_F",98.51,186.69,1.74,"p2_3","S"],["p2_3_3_T",89.87,191.13,1.74,"p2_3","Đ"],["p2_3_3_F",98.51,191.13,1.74,"p2_3","S"],["p2_4_0_T",115.65,177.84,1.69,"p2_4","Đ"],["p2_4_0_F",124.33,177.84,1.74,"p2_4","S"],["p2_4_1_T",115.65,182.24,1.69,"p2_4","Đ"],["p2_4_1_F",124.33,182.24,1.74,"p2_4","S"],["p2_4_2_T",115.65,186.69,1.69,"p2_4","Đ"],["p2_4_2_F",124.33,186.69,1.74,"p2_4","S"],["p2_4_3_T",115.65,191.13,1.69,"p2_4","Đ"],["p2_4_3_F",124.33,191.13,1.74,"p2_4","S"],["p2_5_0_T",133.18,177.84,1.69,"p2_5","Đ"],["p2_5_0_F",141.82,177.84,1.69,"p2_5","S"],["p2_5_1_T",133.18,182.24,1.69,"p2_5","Đ"],["p2_5_1_F",141.82,182.24,1.69,"p2_5","S"],["p2_5_2_T",133.18,186.69,1.69,"p2_5","Đ"],["p2_5_2_F",141.82,186.69,1.69,"p2_5","S"],["p2_5_3_T",133.18,191.13,1.69,"p2_5","Đ"],["p2_5_3_F",141.82,191.13,1.69,"p2_5","S"],["p2_6_0_T",159.0,177.84,1.69,"p2_6","Đ"],["p2_6_0_F",167.64,177.84,1.69,"p2_6","S"],["p2_6_1_T",159.0,182.24,1.69,"p2_6","Đ"],["p2_6_1_F",167.64,182.24,1.69,"p2_6","S"],["p2_6_2_T",159.0,186.69,1.69,"p2_6","Đ"],["p2_6_2_F",167.64,186.69,1.69,"p2_6","S"],["p2_6_3_T",159.0,191.13,1.69,"p2_6","Đ"],["p2_6_3_F",167.64,191.13,1.69,"p2_6","S"],["p2_7_0_T",176.28,177.84,1.69,"p2_7","Đ"],["p2_7_0_F",184.87,177.84,1.74,"p2_7","S"],["p2_7_1_T",176.28,182.24,1.69,"p2_7","Đ"],["p2_7_1_F",184.87,182.24,1.74,"p2_7","S"],["p2_7_2_T",176.28,186.69,1.69,"p2_7","Đ"],["p2_7_2_F",184.87,186.69,1.74,"p2_7","S"],["p2_7_3_T",176.28,191.13,1.69,"p2_7","Đ"],["p2_7_3_F",184.87,191.13,1.74,"p2_7","S"],["p3_0_0_0",27.94,217.47,1.69,"p3_0","−"],["p3_0_0_2",27.94,226.86,1.69,"p3_0","0"],["p3_0_0_3",27.94,231.27,1.69,"p3_0","1"],["p3_0_0_4",27.94,235.92,1.69,"p3_0","2"],["p3_0_0_5",27.94,240.62,1.69,"p3_0","3"],["p3_0_0_6",27.94,245.07,1.69,"p3_0","4"],["p3_0_0_7",27.94,249.47,1.69,"p3_0","5"],["p3_0_0_8",27.94,254.17,1.69,"p3_0","6"],["p3_0_0_9",27.94,258.61,1.69,"p3_0","7"],["p3_0_0_10",27.94,263.27,1.69,"p3_0","8"],["p3_0_0_11",27.94,267.93,1.69,"p3_0","9"],["p3_0_1_1",33.82,221.91,1.74,"p3_0",","],["p3_0_1_2",33.82,226.86,1.74,"p3_0","0"],["p3_0_1_3",33.82,231.27,1.74,"p3_0","1"],["p3_0_1_4",33.82,235.92,1.74,"p3_0","2"],["p3_0_1_5",33.82,240.62,1.74,"p3_0","3"],["p3_0_1_6",33.82,245.07,1.74,"p3_0","4"],["p3_0_1_7",33.82,249.47,1.74,"p3_0","5"],["p3_0_1_8",33.82,254.17,1.74,"p3_0","6"],["p3_0_1_9",33.82,258.61,1.74,"p3_0","7"],["p3_0_1_10",33.82,263.27,1.74,"p3_0","8"],["p3_0_1_11",33.82,267.93,1.74,"p3_0","9"],["p3_0_2_1",39.75,221.91,1.74,"p3_0",","],["p3_0_2_2",39.84,226.86,1.74,"p3_0","0"],["p3_0_2_3",39.84,231.27,1.74,"p3_0","1"],["p3_0_2_4",39.84,235.92,1.74,"p3_0","2"],["p3_0_2_5",39.84,240.62,1.74,"p3_0","3"],["p3_0_2_6",39.84,245.07,1.74,"p3_0","4"],["p3_0_2_7",39.84,249.47,1.74,"p3_0","5"],["p3_0_2_8",39.84,254.17,1.74,"p3_0","6"],["p3_0_2_9",39.84,258.61,1.74,"p3_0","7"],["p3_0_2_10",39.84,263.27,1.74,"p3_0","8"],["p3_0_2_11",39.84,267.93,1.74,"p3_0","9"],["p3_0_3_2",45.8,226.86,1.69,"p3_0","0"],["p3_0_3_3",45.8,231.27,1.69,"p3_0","1"],["p3_0_3_4",45.8,235.92,1.69,"p3_0","2"],["p3_0_3_5",45.8,240.62,1.69,"p3_0","3"],["p3_0_3_6",45.8,245.07,1.69,"p3_0","4"],["p3_0_3_7",45.8,249.47,1.69,"p3_0","5"],["p3_0_3_8",45.8,254.17,1.69,"p3_0","6"],["p3_0_3_9",45.8,258.61,1.69,"p3_0","7"],["p3_0_3_10",45.8,263.27,1.69,"p3_0","8"],["p3_0_3_11",45.8,267.93,1.69,"p3_0","9"],["p3_1_0_0",55.5,217.47,1.74,"p3_1","−"],["p3_1_0_2",55.5,226.86,1.74,"p3_1","0"],["p3_1_0_3",55.5,231.27,1.74,"p3_1","1"],["p3_1_0_4",55.5,235.92,1.74,"p3_1","2"],["p3_1_0_5",55.5,240.62,1.74,"p3_1","3"],["p3_1_0_6",55.5,245.07,1.74,"p3_1","4"],["p3_1_0_7",55.5,249.47,1.74,"p3_1","5"],["p3_1_0_8",55.5,254.17,1.74,"p3_1","6"],["p3_1_0_9",55.5,258.61,1.74,"p3_1","7"],["p3_1_0_10",55.5,263.27,1.74,"p3_1","8"],["p3_1_0_11",55.5,267.93,1.74,"p3_1","9"],["p3_1_1_1",61.43,221.91,1.74,"p3_1",","],["p3_1_1_2",61.43,226.86,1.74,"p3_1","0"],["p3_1_1_3",61.43,231.27,1.74,"p3_1","1"],["p3_1_1_4",61.43,235.92,1.74,"p3_1","2"],["p3_1_1_5",61.43,240.62,1.74,"p3_1","3"],["p3_1_1_6",61.43,245.07,1.74,"p3_1","4"],["p3_1_1_7",61.43,249.47,1.74,"p3_1","5"],["p3_1_1_8",61.43,254.17,1.74,"p3_1","6"],["p3_1_1_9",61.43,258.61,1.74,"p3_1","7"],["p3_1_1_10",61.43,263.27,1.74,"p3_1","8"],["p3_1_1_11",61.43,267.93,1.74,"p3_1","9"],["p3_1_2_1",67.31,221.91,1.69,"p3_1",","],["p3_1_2_2",67.39,226.86,1.69,"p3_1","0"],["p3_1_2_3",67.39,231.27,1.69,"p3_1","1"],["p3_1_2_4",67.39,235.92,1.69,"p3_1","2"],["p3_1_2_5",67.39,240.62,1.69,"p3_1","3"],["p3_1_2_6",67.39,245.07,1.69,"p3_1","4"],["p3_1_2_7",67.39,249.47,1.69,"p3_1","5"],["p3_1_2_8",67.39,254.17,1.69,"p3_1","6"],["p3_1_2_9",67.39,258.61,1.69,"p3_1","7"],["p3_1_2_10",67.39,263.27,1.69,"p3_1","8"],["p3_1_2_11",67.39,267.93,1.69,"p3_1","9"],["p3_1_3_2",73.36,226.86,1.74,"p3_1","0"],["p3_1_3_3",73.36,231.27,1.74,"p3_1","1"],["p3_1_3_4",73.36,235.92,1.74,"p3_1","2"],["p3_1_3_5",73.36,240.62,1.74,"p3_1","3"],["p3_1_3_6",73.36,245.07,1.74,"p3_1","4"],["p3_1_3_7",73.36,249.47,1.74,"p3_1","5"],["p3_1_3_8",73.36,254.17,1.74,"p3_1","6"],["p3_1_3_9",73.36,258.61,1.74,"p3_1","7"],["p3_1_3_10",73.36,263.27,1.74,"p3_1","8"],["p3_1_3_11",73.36,267.93,1.74,"p3_1","9"],["p3_2_0_0",83.06,217.47,1.69,"p3_2","−"],["p3_2_0_2",83.06,226.86,1.69,"p3_2","0"],["p3_2_0_3",83.06,231.27,1.69,"p3_2","1"],["p3_2_0_4",83.06,235.92,1.69,"p3_2","2"],["p3_2_0_5",83.06,240.62,1.69,"p3_2","3"],["p3_2_0_6",83.06,245.07,1.69,"p3_2","4"],["p3_2_0_7",83.06,249.47,1.69,"p3_2","5"],["p3_2_0_8",83.06,254.17,1.69,"p3_2","6"],["p3_2_0_9",83.06,258.61,1.69,"p3_2","7"],["p3_2_0_10",83.06,263.27,1.69,"p3_2","8"],["p3_2_0_11",83.06,267.93,1.69,"p3_2","9"],["p3_2_1_1",88.98,221.91,1.69,"p3_2",","],["p3_2_1_2",88.98,226.86,1.69,"p3_2","0"],["p3_2_1_3",88.98,231.27,1.69,"p3_2","1"],["p3_2_1_4",88.98,235.92,1.69,"p3_2","2"],["p3_2_1_5",88.98,240.62,1.69,"p3_2","3"],["p3_2_1_6",88.98,245.07,1.69,"p3_2","4"],["p3_2_1_7",88.98,249.47,1.69,"p3_2","5"],["p3_2_1_8",88.98,254.17,1.69,"p3_2","6"],["p3_2_1_9",88.98,258.61,1.69,"p3_2","7"],["p3_2_1_10",88.98,263.27,1.69,"p3_2","8"],["p3_2_1_11",88.98,267.93,1.69,"p3_2","9"],["p3_2_2_1",94.87,221.91,1.74,"p3_2",","],["p3_2_2_2",94.95,226.86,1.74,"p3_2","0"],["p3_2_2_3",94.95,231.27,1.74,"p3_2","1"],["p3_2_2_4",94.95,235.92,1.74,"p3_2","2"],["p3_2_2_5",94.95,240.62,1.74,"p3_2","3"],["p3_2_2_6",94.95,245.07,1.74,"p3_2","4"],["p3_2_2_7",94.95,249.47,1.74,"p3_2","5"],["p3_2_2_8",94.95,254.17,1.74,"p3_2","6"],["p3_2_2_9",94.95,258.61,1.74,"p3_2","7"],["p3_2_2_10",94.95,263.27,1.74,"p3_2","8"],["p3_2_2_11",94.95,267.93,1.74,"p3_2","9"],["p3_2_3_2",100.92,226.86,1.69,"p3_2","0"],["p3_2_3_3",100.92,231.27,1.69,"p3_2","1"],["p3_2_3_4",100.92,235.92,1.69,"p3_2","2"],["p3_2_3_5",100.92,240.62,1.69,"p3_2","3"],["p3_2_3_6",100.92,245.07,1.69,"p3_2","4"],["p3_2_3_7",100.92,249.47,1.69,"p3_2","5"],["p3_2_3_8",100.92,254.17,1.69,"p3_2","6"],["p3_2_3_9",100.92,258.61,1.69,"p3_2","7"],["p3_2_3_10",100.92,263.27,1.69,"p3_2","8"],["p3_2_3_11",100.92,267.93,1.69,"p3_2","9"],["p3_3_0_0",110.62,217.47,1.74,"p3_3","−"],["p3_3_0_2",110.62,226.86,1.74,"p3_3","0"],["p3_3_0_3",110.62,231.27,1.74,"p3_3","1"],["p3_3_0_4",110.62,235.92,1.74,"p3_3","2"],["p3_3_0_5",110.62,240.62,1.74,"p3_3","3"],["p3_3_0_6",110.62,245.07,1.74,"p3_3","4"],["p3_3_0_7",110.62,249.47,1.74,"p3_3","5"],["p3_3_0_8",110.62,254.17,1.74,"p3_3","6"],["p3_3_0_9",110.62,258.61,1.74,"p3_3","7"],["p3_3_0_10",110.62,263.27,1.74,"p3_3","8"],["p3_3_0_11",110.62,267.93,1.74,"p3_3","9"],["p3_3_1_1",116.8,221.91,1.74,"p3_3",","],["p3_3_1_2",116.8,226.86,1.74,"p3_3","0"],["p3_3_1_3",116.8,231.27,1.74,"p3_3","1"],["p3_3_1_4",116.8,235.92,1.74,"p3_3","2"],["p3_3_1_5",116.8,240.62,1.74,"p3_3","3"],["p3_3_1_6",116.8,245.07,1.74,"p3_3","4"],["p3_3_1_7",116.8,249.47,1.74,"p3_3","5"],["p3_3_1_8",116.8,254.17,1.74,"p3_3","6"],["p3_3_1_9",116.8,258.61,1.74,"p3_3","7"],["p3_3_1_10",116.8,263.27,1.74,"p3_3","8"],["p3_3_1_11",116.8,267.93,1.74,"p3_3","9"],["p3_3_2_1",122.68,221.91,1.69,"p3_3",","],["p3_3_2_2",122.77,226.86,1.69,"p3_3","0"],["p3_3_2_3",122.77,231.27,1.69,"p3_3","1"],["p3_3_2_4",122.77,235.92,1.69,"p3_3","2"],["p3_3_2_5",122.77,240.62,1.69,"p3_3","3"],["p3_3_2_6",122.77,245.07,1.69,"p3_3","4"],["p3_3_2_7",122.77,249.47,1.69,"p3_3","5"],["p3_3_2_8",122.77,254.17,1.69,"p3_3","6"],["p3_3_2_9",122.77,258.61,1.69,"p3_3","7"],["p3_3_2_10",122.77,263.27,1.69,"p3_3","8"],["p3_3_2_11",122.77,267.93,1.69,"p3_3","9"],["p3_3_3_2",128.74,226.86,1.74,"p3_3","0"],["p3_3_3_3",128.74,231.27,1.74,"p3_3","1"],["p3_3_3_4",128.74,235.92,1.74,"p3_3","2"],["p3_3_3_5",128.74,240.62,1.74,"p3_3","3"],["p3_3_3_6",128.74,245.07,1.74,"p3_3","4"],["p3_3_3_7",128.74,249.47,1.74,"p3_3","5"],["p3_3_3_8",128.74,254.17,1.74,"p3_3","6"],["p3_3_3_9",128.74,258.61,1.74,"p3_3","7"],["p3_3_3_10",128.74,263.27,1.74,"p3_3","8"],["p3_3_3_11",128.74,267.93,1.74,"p3_3","9"],["p3_4_0_0",138.43,217.47,1.69,"p3_4","−"],["p3_4_0_2",138.43,226.86,1.69,"p3_4","0"],["p3_4_0_3",138.43,231.27,1.69,"p3_4","1"],["p3_4_0_4",138.43,235.92,1.69,"p3_4","2"],["p3_4_0_5",138.43,240.62,1.69,"p3_4","3"],["p3_4_0_6",138.43,245.07,1.69,"p3_4","4"],["p3_4_0_7",138.43,249.47,1.69,"p3_4","5"],["p3_4_0_8",138.43,254.17,1.69,"p3_4","6"],["p3_4_0_9",138.43,258.61,1.69,"p3_4","7"],["p3_4_0_10",138.43,263.27,1.69,"p3_4","8"],["p3_4_0_11",138.43,267.93,1.69,"p3_4","9"],["p3_4_1_1",144.36,221.91,1.69,"p3_4",","],["p3_4_1_2",144.36,226.86,1.69,"p3_4","0"],["p3_4_1_3",144.36,231.27,1.69,"p3_4","1"],["p3_4_1_4",144.36,235.92,1.69,"p3_4","2"],["p3_4_1_5",144.36,240.62,1.69,"p3_4","3"],["p3_4_1_6",144.36,245.07,1.69,"p3_4","4"],["p3_4_1_7",144.36,249.47,1.69,"p3_4","5"],["p3_4_1_8",144.36,254.17,1.69,"p3_4","6"],["p3_4_1_9",144.36,258.61,1.69,"p3_4","7"],["p3_4_1_10",144.36,263.27,1.69,"p3_4","8"],["p3_4_1_11",144.36,267.93,1.69,"p3_4","9"],["p3_4_2_1",150.24,221.91,1.74,"p3_4",","],["p3_4_2_2",150.33,226.86,1.74,"p3_4","0"],["p3_4_2_3",150.33,231.27,1.74,"p3_4","1"],["p3_4_2_4",150.33,235.92,1.74,"p3_4","2"],["p3_4_2_5",150.33,240.62,1.74,"p3_4","3"],["p3_4_2_6",150.33,245.07,1.74,"p3_4","4"],["p3_4_2_7",150.33,249.47,1.74,"p3_4","5"],["p3_4_2_8",150.33,254.17,1.74,"p3_4","6"],["p3_4_2_9",150.33,258.61,1.74,"p3_4","7"],["p3_4_2_10",150.33,263.27,1.74,"p3_4","8"],["p3_4_2_11",150.33,267.93,1.74,"p3_4","9"],["p3_4_3_2",156.29,226.86,1.69,"p3_4","0"],["p3_4_3_3",156.29,231.27,1.69,"p3_4","1"],["p3_4_3_4",156.29,235.92,1.69,"p3_4","2"],["p3_4_3_5",156.29,240.62,1.69,"p3_4","3"],["p3_4_3_6",156.29,245.07,1.69,"p3_4","4"],["p3_4_3_7",156.29,249.47,1.69,"p3_4","5"],["p3_4_3_8",156.29,254.17,1.69,"p3_4","6"],["p3_4_3_9",156.29,258.61,1.69,"p3_4","7"],["p3_4_3_10",156.29,263.27,1.69,"p3_4","8"],["p3_4_3_11",156.29,267.93,1.69,"p3_4","9"],["p3_5_0_0",165.99,217.47,1.74,"p3_5","−"],["p3_5_0_2",165.99,226.86,1.74,"p3_5","0"],["p3_5_0_3",165.99,231.27,1.74,"p3_5","1"],["p3_5_0_4",165.99,235.92,1.74,"p3_5","2"],["p3_5_0_5",165.99,240.62,1.74,"p3_5","3"],["p3_5_0_6",165.99,245.07,1.74,"p3_5","4"],["p3_5_0_7",165.99,249.47,1.74,"p3_5","5"],["p3_5_0_8",165.99,254.17,1.74,"p3_5","6"],["p3_5_0_9",165.99,258.61,1.74,"p3_5","7"],["p3_5_0_10",165.99,263.27,1.74,"p3_5","8"],["p3_5_0_11",165.99,267.93,1.74,"p3_5","9"],["p3_5_1_1",171.92,221.91,1.74,"p3_5",","],["p3_5_1_2",171.92,226.86,1.74,"p3_5","0"],["p3_5_1_3",171.92,231.27,1.74,"p3_5","1"],["p3_5_1_4",171.92,235.92,1.74,"p3_5","2"],["p3_5_1_5",171.92,240.62,1.74,"p3_5","3"],["p3_5_1_6",171.92,245.07,1.74,"p3_5","4"],["p3_5_1_7",171.92,249.47,1.74,"p3_5","5"],["p3_5_1_8",171.92,254.17,1.74,"p3_5","6"],["p3_5_1_9",171.92,258.61,1.74,"p3_5","7"],["p3_5_1_10",171.92,263.27,1.74,"p3_5","8"],["p3_5_1_11",171.92,267.93,1.74,"p3_5","9"],["p3_5_2_1",177.84,221.91,1.74,"p3_5",","],["p3_5_2_2",177.93,226.86,1.74,"p3_5","0"],["p3_5_2_3",177.93,231.27,1.74,"p3_5","1"],["p3_5_2_4",177.93,235.92,1.74,"p3_5","2"],["p3_5_2_5",177.93,240.62,1.74,"p3_5","3"],["p3_5_2_6",177.93,245.07,1.74,"p3_5","4"],["p3_5_2_7",177.93,249.47,1.74,"p3_5","5"],["p3_5_2_8",177.93,254.17,1.74,"p3_5","6"],["p3_5_2_9",177.93,258.61,1.74,"p3_5","7"],["p3_5_2_10",177.93,263.27,1.74,"p3_5","8"],["p3_5_2_11",177.93,267.93,1.74,"p3_5","9"],["p3_5_3_2",183.85,226.86,1.74,"p3_5","0"],["p3_5_3_3",183.85,231.27,1.74,"p3_5","1"],["p3_5_3_4",183.85,235.92,1.74,"p3_5","2"],["p3_5_3_5",183.85,240.62,1.74,"p3_5","3"],["p3_5_3_6",183.85,245.07,1.74,"p3_5","4"],["p3_5_3_7",183.85,249.47,1.74,"p3_5","5"],["p3_5_3_8",183.85,254.17,1.74,"p3_5","6"],["p3_5_3_9",183.85,258.61,1.74,"p3_5","7"],["p3_5_3_10",183.85,263.27,1.74,"p3_5","8"],["p3_5_3_11",183.85,267.93,1.74,"p3_5","9"]];
    B.bubbles = T.map(([id, x, y, r, g, label]) => ({ id, x, y, r, g, label }));
    B.byId = Object.fromEntries(B.bubbles.map(b => [b.id, b]));
    return B;
  })();
  LAYOUT.bgd = BGD;
  // ================= PHIẾU TRẢ LỜI TRẮC NGHIỆM BỘ GD&ĐT – MẪU 2025 (M.2025.40.8.6, SBD 8 số, mã đề 4 số, không phách) =================
  // Đơn vị mm theo trang A4, vị trí từng ô lấy thẳng từ tệp PDF mẫu "04 - Mau Phieu 2025 - M.2025.40.8.6.BW".
  // 8 ô vuông đen 3 mm: 4 góc + 2 ô mỗi mép bên ở ngang Phần I (y 97), Phần II (y 165,8), Phần III (y 204,5).
  // Dùng 4 góc + cặp ô ngang Phần II làm ô neo. Mẫu không có ô chỉ hướng riêng: dùng các vạch định vị chỉ có ở
  // mép PHẢI cạnh cột SBD (3 × 1 mm) để nhận hướng phiếu (xoay ngược thì vạch nằm bên trái).
  const BGD25 = (() => {
    const B = { name: 'bgd25', MK: 3.0, P3_SYM, groups: [],
      markers: { tl: [10.87, 12.14], tr: [200.25, 12.14], ml: [9.24, 165.81], mr: [200.25, 165.81], bl: [10.87, 284.85], br: [200.25, 284.85] },
      orient: { x: 199.75, y: 35.7, s: 1.0, r: 0.42 }, whiteRef: [200.25, 39.0],
      darkAt: [[200.25, 47.4, 0.4], [200.25, 64.21, 0.4], [200.25, 81.04, 0.4]],
      structure: { p1: 40, p2: 8, p3: 6, sbd: 8, made: 4 },
      hw: { sbd: 128.5, made: 174.59, dx: 5.514, dxMade: 5.65, y: 26.56, h: 5.0 } };
    const T = [["made_3_0",194.2,36.32,1.75,"made_3","0"],["made_3_1",194.2,41.91,1.75,"made_3","1"],["made_3_2",194.2,47.52,1.75,"made_3","2"],["made_3_3",194.2,53.11,1.75,"made_3","3"],["made_3_4",194.2,58.72,1.75,"made_3","4"],["made_3_5",194.2,64.31,1.75,"made_3","5"],["made_3_6",194.2,69.92,1.75,"made_3","6"],["made_3_7",194.2,75.51,1.75,"made_3","7"],["made_3_8",194.2,81.12,1.75,"made_3","8"],["made_3_9",194.2,86.73,1.75,"made_3","9"],["made_2_0",188.51,36.32,1.75,"made_2","0"],["made_2_1",188.51,41.91,1.75,"made_2","1"],["made_2_2",188.51,47.52,1.75,"made_2","2"],["made_2_3",188.51,53.11,1.75,"made_2","3"],["made_2_4",188.51,58.72,1.75,"made_2","4"],["made_2_5",188.51,64.31,1.75,"made_2","5"],["made_2_6",188.51,69.92,1.75,"made_2","6"],["made_2_7",188.51,75.51,1.75,"made_2","7"],["made_2_8",188.51,81.12,1.75,"made_2","8"],["made_2_9",188.51,86.73,1.75,"made_2","9"],["made_0_0",177.15,36.32,1.75,"made_0","0"],["made_0_1",177.15,41.91,1.75,"made_0","1"],["made_0_2",177.15,47.52,1.75,"made_0","2"],["made_0_3",177.15,53.11,1.75,"made_0","3"],["made_0_4",177.15,58.72,1.75,"made_0","4"],["made_0_5",177.15,64.31,1.75,"made_0","5"],["made_0_6",177.15,69.92,1.75,"made_0","6"],["made_0_7",177.15,75.51,1.75,"made_0","7"],["made_0_8",177.15,81.12,1.75,"made_0","8"],["made_0_9",177.15,86.73,1.75,"made_0","9"],["sbd_2_0",142.91,36.32,1.75,"sbd_2","0"],["sbd_2_1",142.91,41.91,1.75,"sbd_2","1"],["sbd_2_2",142.91,47.52,1.75,"sbd_2","2"],["sbd_2_3",142.91,53.11,1.75,"sbd_2","3"],["sbd_2_4",142.91,58.72,1.75,"sbd_2","4"],["sbd_2_5",142.91,64.31,1.75,"sbd_2","5"],["sbd_2_6",142.91,69.92,1.75,"sbd_2","6"],["sbd_2_7",142.91,75.51,1.75,"sbd_2","7"],["sbd_2_8",142.91,81.12,1.75,"sbd_2","8"],["sbd_2_9",142.91,86.73,1.75,"sbd_2","9"],["sbd_3_0",148.31,36.32,1.75,"sbd_3","0"],["sbd_3_1",148.31,41.91,1.75,"sbd_3","1"],["sbd_3_2",148.31,47.52,1.75,"sbd_3","2"],["sbd_3_3",148.31,53.11,1.75,"sbd_3","3"],["sbd_3_4",148.31,58.72,1.75,"sbd_3","4"],["sbd_3_5",148.31,64.31,1.75,"sbd_3","5"],["sbd_3_6",148.31,69.92,1.75,"sbd_3","6"],["sbd_3_7",148.31,75.51,1.75,"sbd_3","7"],["sbd_3_8",148.31,81.12,1.75,"sbd_3","8"],["sbd_3_9",148.31,86.73,1.75,"sbd_3","9"],["sbd_4_0",153.71,36.32,1.75,"sbd_4","0"],["sbd_4_1",153.71,41.91,1.75,"sbd_4","1"],["sbd_4_2",153.71,47.52,1.75,"sbd_4","2"],["sbd_4_3",153.71,53.11,1.75,"sbd_4","3"],["sbd_4_4",153.71,58.72,1.75,"sbd_4","4"],["sbd_4_5",153.71,64.31,1.75,"sbd_4","5"],["sbd_4_6",153.71,69.92,1.75,"sbd_4","6"],["sbd_4_7",153.71,75.51,1.75,"sbd_4","7"],["sbd_4_8",153.71,81.12,1.75,"sbd_4","8"],["sbd_4_9",153.71,86.73,1.75,"sbd_4","9"],["sbd_5_0",159.1,36.32,1.75,"sbd_5","0"],["sbd_5_1",159.1,41.91,1.75,"sbd_5","1"],["sbd_5_2",159.1,47.52,1.75,"sbd_5","2"],["sbd_5_3",159.1,53.11,1.75,"sbd_5","3"],["sbd_5_4",159.1,58.72,1.75,"sbd_5","4"],["sbd_5_5",159.1,64.31,1.75,"sbd_5","5"],["sbd_5_6",159.1,69.92,1.75,"sbd_5","6"],["sbd_5_7",159.1,75.51,1.75,"sbd_5","7"],["sbd_5_8",159.1,81.12,1.75,"sbd_5","8"],["sbd_5_9",159.1,86.73,1.75,"sbd_5","9"],["sbd_6_0",164.5,36.32,1.75,"sbd_6","0"],["sbd_6_1",164.5,41.91,1.75,"sbd_6","1"],["sbd_6_2",164.5,47.52,1.75,"sbd_6","2"],["sbd_6_3",164.5,53.11,1.75,"sbd_6","3"],["sbd_6_4",164.5,58.72,1.75,"sbd_6","4"],["sbd_6_5",164.5,64.31,1.75,"sbd_6","5"],["sbd_6_6",164.5,69.92,1.75,"sbd_6","6"],["sbd_6_7",164.5,75.51,1.75,"sbd_6","7"],["sbd_6_8",164.5,81.12,1.75,"sbd_6","8"],["sbd_6_9",164.5,86.73,1.75,"sbd_6","9"],["sbd_7_0",169.92,36.32,1.75,"sbd_7","0"],["sbd_7_1",169.92,41.91,1.75,"sbd_7","1"],["sbd_7_2",169.92,47.52,1.75,"sbd_7","2"],["sbd_7_3",169.92,53.11,1.75,"sbd_7","3"],["sbd_7_4",169.92,58.72,1.75,"sbd_7","4"],["sbd_7_5",169.92,64.31,1.75,"sbd_7","5"],["sbd_7_6",169.92,69.92,1.75,"sbd_7","6"],["sbd_7_7",169.92,75.51,1.75,"sbd_7","7"],["sbd_7_8",169.92,81.12,1.75,"sbd_7","8"],["sbd_7_9",169.92,86.73,1.75,"sbd_7","9"],["sbd_0_0",132.12,36.32,1.75,"sbd_0","0"],["sbd_0_1",132.12,41.91,1.75,"sbd_0","1"],["sbd_0_2",132.12,47.52,1.75,"sbd_0","2"],["sbd_0_3",132.12,53.11,1.75,"sbd_0","3"],["sbd_0_4",132.12,58.72,1.75,"sbd_0","4"],["sbd_0_5",132.12,64.31,1.75,"sbd_0","5"],["sbd_0_6",132.12,69.92,1.75,"sbd_0","6"],["sbd_0_7",132.12,75.51,1.75,"sbd_0","7"],["sbd_0_8",132.12,81.12,1.75,"sbd_0","8"],["sbd_0_9",132.12,86.73,1.75,"sbd_0","9"],["sbd_1_0",137.51,36.32,1.75,"sbd_1","0"],["sbd_1_1",137.51,41.91,1.75,"sbd_1","1"],["sbd_1_2",137.51,47.52,1.75,"sbd_1","2"],["sbd_1_3",137.51,53.11,1.75,"sbd_1","3"],["sbd_1_4",137.51,58.72,1.75,"sbd_1","4"],["sbd_1_5",137.51,64.31,1.75,"sbd_1","5"],["sbd_1_6",137.51,69.92,1.75,"sbd_1","6"],["sbd_1_7",137.51,75.51,1.75,"sbd_1","7"],["sbd_1_8",137.51,81.12,1.75,"sbd_1","8"],["sbd_1_9",137.51,86.73,1.75,"sbd_1","9"],["made_1_0",182.83,36.32,1.75,"made_1","0"],["made_1_1",182.83,41.91,1.75,"made_1","1"],["made_1_2",182.83,47.52,1.75,"made_1","2"],["made_1_3",182.83,53.11,1.75,"made_1","3"],["made_1_4",182.83,58.72,1.75,"made_1","4"],["made_1_5",182.83,64.31,1.75,"made_1","5"],["made_1_6",182.83,69.92,1.75,"made_1","6"],["made_1_7",182.83,75.51,1.75,"made_1","7"],["made_1_8",182.83,81.12,1.75,"made_1","8"],["made_1_9",182.83,86.73,1.75,"made_1","9"],["p1_10_0",71.14,112.04,1.5,"p1_1","A"],["p1_10_1",79.52,112.04,1.5,"p1_1","B"],["p1_10_2",87.91,112.04,1.5,"p1_1","C"],["p1_10_3",96.31,112.04,1.5,"p1_1","D"],["p1_11_0",71.14,117.14,1.5,"p1_1","A"],["p1_11_1",79.52,117.14,1.5,"p1_1","B"],["p1_11_2",87.91,117.14,1.5,"p1_1","C"],["p1_11_3",96.31,117.14,1.5,"p1_1","D"],["p1_12_0",71.14,122.26,1.5,"p1_1","A"],["p1_12_1",79.52,122.26,1.5,"p1_1","B"],["p1_12_2",87.91,122.26,1.5,"p1_1","C"],["p1_12_3",96.31,122.26,1.5,"p1_1","D"],["p1_13_0",71.14,127.37,1.5,"p1_1","A"],["p1_13_1",79.52,127.37,1.5,"p1_1","B"],["p1_13_2",87.91,127.37,1.5,"p1_1","C"],["p1_13_3",96.31,127.37,1.5,"p1_1","D"],["p1_14_0",71.14,132.47,1.5,"p1_1","A"],["p1_14_1",79.52,132.47,1.5,"p1_1","B"],["p1_14_2",87.91,132.47,1.5,"p1_1","C"],["p1_14_3",96.31,132.47,1.5,"p1_1","D"],["p1_15_0",71.14,137.58,1.5,"p1_1","A"],["p1_15_1",79.52,137.58,1.5,"p1_1","B"],["p1_15_2",87.91,137.58,1.5,"p1_1","C"],["p1_15_3",96.31,137.58,1.5,"p1_1","D"],["p1_16_0",71.14,142.7,1.5,"p1_1","A"],["p1_16_1",79.52,142.7,1.5,"p1_1","B"],["p1_16_2",87.91,142.7,1.5,"p1_1","C"],["p1_16_3",96.31,142.7,1.5,"p1_1","D"],["p1_17_0",71.14,147.8,1.5,"p1_1","A"],["p1_17_1",79.52,147.8,1.5,"p1_1","B"],["p1_17_2",87.91,147.8,1.5,"p1_1","C"],["p1_17_3",96.31,147.8,1.5,"p1_1","D"],["p1_18_0",71.14,152.91,1.5,"p1_1","A"],["p1_18_1",79.52,152.91,1.5,"p1_1","B"],["p1_18_2",87.91,152.91,1.5,"p1_1","C"],["p1_18_3",96.31,152.91,1.5,"p1_1","D"],["p1_19_0",71.14,158.03,1.5,"p1_1","A"],["p1_19_1",79.52,158.03,1.5,"p1_1","B"],["p1_19_2",87.91,158.03,1.5,"p1_1","C"],["p1_19_3",96.31,158.03,1.5,"p1_1","D"],["p1_20_0",116.68,111.46,1.5,"p1_2","A"],["p1_20_1",125.06,111.46,1.5,"p1_2","B"],["p1_20_2",133.46,111.46,1.5,"p1_2","C"],["p1_20_3",141.85,111.46,1.5,"p1_2","D"],["p1_21_0",116.68,116.56,1.5,"p1_2","A"],["p1_21_1",125.06,116.56,1.5,"p1_2","B"],["p1_21_2",133.46,116.56,1.5,"p1_2","C"],["p1_21_3",141.85,116.56,1.5,"p1_2","D"],["p1_22_0",116.68,121.67,1.5,"p1_2","A"],["p1_22_1",125.06,121.67,1.5,"p1_2","B"],["p1_22_2",133.46,121.67,1.5,"p1_2","C"],["p1_22_3",141.85,121.67,1.5,"p1_2","D"],["p1_23_0",116.68,126.79,1.5,"p1_2","A"],["p1_23_1",125.06,126.79,1.5,"p1_2","B"],["p1_23_2",133.46,126.79,1.5,"p1_2","C"],["p1_23_3",141.85,126.79,1.5,"p1_2","D"],["p1_24_0",116.68,131.89,1.5,"p1_2","A"],["p1_24_1",125.06,131.89,1.5,"p1_2","B"],["p1_24_2",133.46,131.89,1.5,"p1_2","C"],["p1_24_3",141.85,131.89,1.5,"p1_2","D"],["p1_25_0",116.68,137.0,1.5,"p1_2","A"],["p1_25_1",125.06,137.0,1.5,"p1_2","B"],["p1_25_2",133.46,137.0,1.5,"p1_2","C"],["p1_25_3",141.85,137.0,1.5,"p1_2","D"],["p1_26_0",116.68,142.12,1.5,"p1_2","A"],["p1_26_1",125.06,142.12,1.5,"p1_2","B"],["p1_26_2",133.46,142.12,1.5,"p1_2","C"],["p1_26_3",141.85,142.12,1.5,"p1_2","D"],["p1_27_0",116.68,147.21,1.5,"p1_2","A"],["p1_27_1",125.06,147.21,1.5,"p1_2","B"],["p1_27_2",133.46,147.21,1.5,"p1_2","C"],["p1_27_3",141.85,147.21,1.5,"p1_2","D"],["p1_28_0",116.68,152.33,1.5,"p1_2","A"],["p1_28_1",125.06,152.33,1.5,"p1_2","B"],["p1_28_2",133.46,152.33,1.5,"p1_2","C"],["p1_28_3",141.85,152.33,1.5,"p1_2","D"],["p1_29_0",116.68,157.44,1.5,"p1_2","A"],["p1_29_1",125.06,157.44,1.5,"p1_2","B"],["p1_29_2",133.46,157.44,1.5,"p1_2","C"],["p1_29_3",141.85,157.44,1.5,"p1_2","D"],["p1_30_0",161.4,111.46,1.5,"p1_3","A"],["p1_30_1",169.77,111.46,1.5,"p1_3","B"],["p1_30_2",178.17,111.46,1.5,"p1_3","C"],["p1_30_3",186.57,111.46,1.5,"p1_3","D"],["p1_31_0",161.4,116.56,1.5,"p1_3","A"],["p1_31_1",169.77,116.56,1.5,"p1_3","B"],["p1_31_2",178.17,116.56,1.5,"p1_3","C"],["p1_31_3",186.57,116.56,1.5,"p1_3","D"],["p1_32_0",161.4,121.67,1.5,"p1_3","A"],["p1_32_1",169.77,121.67,1.5,"p1_3","B"],["p1_32_2",178.17,121.67,1.5,"p1_3","C"],["p1_32_3",186.57,121.67,1.5,"p1_3","D"],["p1_33_0",161.4,126.79,1.5,"p1_3","A"],["p1_33_1",169.77,126.79,1.5,"p1_3","B"],["p1_33_2",178.17,126.79,1.5,"p1_3","C"],["p1_33_3",186.57,126.79,1.5,"p1_3","D"],["p1_34_0",161.4,131.89,1.5,"p1_3","A"],["p1_34_1",169.77,131.89,1.5,"p1_3","B"],["p1_34_2",178.17,131.89,1.5,"p1_3","C"],["p1_34_3",186.57,131.89,1.5,"p1_3","D"],["p1_35_0",161.4,137.0,1.5,"p1_3","A"],["p1_35_1",169.77,137.0,1.5,"p1_3","B"],["p1_35_2",178.17,137.0,1.5,"p1_3","C"],["p1_35_3",186.57,137.0,1.5,"p1_3","D"],["p1_36_0",161.4,142.12,1.5,"p1_3","A"],["p1_36_1",169.77,142.12,1.5,"p1_3","B"],["p1_36_2",178.17,142.12,1.5,"p1_3","C"],["p1_36_3",186.57,142.12,1.5,"p1_3","D"],["p1_37_0",161.4,147.21,1.5,"p1_3","A"],["p1_37_1",169.77,147.21,1.5,"p1_3","B"],["p1_37_2",178.17,147.21,1.5,"p1_3","C"],["p1_37_3",186.57,147.21,1.5,"p1_3","D"],["p1_38_0",161.4,152.33,1.5,"p1_3","A"],["p1_38_1",169.77,152.33,1.5,"p1_3","B"],["p1_38_2",178.17,152.33,1.5,"p1_3","C"],["p1_38_3",186.57,152.33,1.5,"p1_3","D"],["p1_39_0",161.4,157.44,1.5,"p1_3","A"],["p1_39_1",169.77,157.44,1.5,"p1_3","B"],["p1_39_2",178.17,157.44,1.5,"p1_3","C"],["p1_39_3",186.57,157.44,1.5,"p1_3","D"],["p1_0_0",25.19,111.46,1.5,"p1_0","A"],["p1_0_1",33.57,111.46,1.5,"p1_0","B"],["p1_0_2",41.96,111.46,1.5,"p1_0","C"],["p1_0_3",50.36,111.46,1.5,"p1_0","D"],["p1_1_0",25.19,116.56,1.5,"p1_0","A"],["p1_1_1",33.57,116.56,1.5,"p1_0","B"],["p1_1_2",41.96,116.56,1.5,"p1_0","C"],["p1_1_3",50.36,116.56,1.5,"p1_0","D"],["p1_2_0",25.19,121.67,1.5,"p1_0","A"],["p1_2_1",33.57,121.67,1.5,"p1_0","B"],["p1_2_2",41.96,121.67,1.5,"p1_0","C"],["p1_2_3",50.36,121.67,1.5,"p1_0","D"],["p1_3_0",25.19,126.79,1.5,"p1_0","A"],["p1_3_1",33.57,126.79,1.5,"p1_0","B"],["p1_3_2",41.96,126.79,1.5,"p1_0","C"],["p1_3_3",50.36,126.79,1.5,"p1_0","D"],["p1_4_0",25.19,131.89,1.5,"p1_0","A"],["p1_4_1",33.57,131.89,1.5,"p1_0","B"],["p1_4_2",41.96,131.89,1.5,"p1_0","C"],["p1_4_3",50.36,131.89,1.5,"p1_0","D"],["p1_5_0",25.19,137.0,1.5,"p1_0","A"],["p1_5_1",33.57,137.0,1.5,"p1_0","B"],["p1_5_2",41.96,137.0,1.5,"p1_0","C"],["p1_5_3",50.36,137.0,1.5,"p1_0","D"],["p1_6_0",25.19,142.12,1.5,"p1_0","A"],["p1_6_1",33.57,142.12,1.5,"p1_0","B"],["p1_6_2",41.96,142.12,1.5,"p1_0","C"],["p1_6_3",50.36,142.12,1.5,"p1_0","D"],["p1_7_0",25.19,147.21,1.5,"p1_0","A"],["p1_7_1",33.57,147.21,1.5,"p1_0","B"],["p1_7_2",41.96,147.21,1.5,"p1_0","C"],["p1_7_3",50.36,147.21,1.5,"p1_0","D"],["p1_8_0",25.19,152.33,1.5,"p1_0","A"],["p1_8_1",33.57,152.33,1.5,"p1_0","B"],["p1_8_2",41.96,152.33,1.5,"p1_0","C"],["p1_8_3",50.36,152.33,1.5,"p1_0","D"],["p1_9_0",25.19,157.44,1.5,"p1_0","A"],["p1_9_1",33.57,157.44,1.5,"p1_0","B"],["p1_9_2",41.96,157.44,1.5,"p1_0","C"],["p1_9_3",50.36,157.44,1.5,"p1_0","D"],["p2_2_0_T",69.06,180.16,1.5,"p2_2","Đ"],["p2_2_0_F",77.28,180.16,1.5,"p2_2","S"],["p2_3_0_T",89.71,180.16,1.5,"p2_3","Đ"],["p2_3_0_F",97.68,180.16,1.5,"p2_3","S"],["p2_2_1_T",68.97,185.3,1.5,"p2_2","Đ"],["p2_2_1_F",77.19,185.3,1.5,"p2_2","S"],["p2_3_1_T",89.62,185.3,1.5,"p2_3","Đ"],["p2_3_1_F",97.6,185.3,1.5,"p2_3","S"],["p2_2_3_T",68.97,196.57,1.5,"p2_2","Đ"],["p2_2_3_F",77.19,196.57,1.5,"p2_2","S"],["p2_3_3_T",89.62,196.57,1.5,"p2_3","Đ"],["p2_3_3_F",97.6,196.57,1.5,"p2_3","S"],["p2_2_2_T",68.97,190.91,1.5,"p2_2","Đ"],["p2_2_2_F",77.19,190.91,1.5,"p2_2","S"],["p2_3_2_T",89.62,190.91,1.5,"p2_3","Đ"],["p2_3_2_F",97.6,190.91,1.5,"p2_3","S"],["p2_4_0_T",114.28,180.16,1.5,"p2_4","Đ"],["p2_4_0_F",122.5,180.16,1.5,"p2_4","S"],["p2_5_0_T",134.94,180.16,1.5,"p2_5","Đ"],["p2_5_0_F",142.91,180.16,1.5,"p2_5","S"],["p2_4_1_T",114.19,185.3,1.5,"p2_4","Đ"],["p2_4_1_F",122.41,185.3,1.5,"p2_4","S"],["p2_5_1_T",134.85,185.3,1.5,"p2_5","Đ"],["p2_5_1_F",142.82,185.3,1.5,"p2_5","S"],["p2_4_3_T",114.19,196.57,1.5,"p2_4","Đ"],["p2_4_3_F",122.41,196.57,1.5,"p2_4","S"],["p2_5_3_T",134.85,196.57,1.5,"p2_5","Đ"],["p2_5_3_F",142.82,196.57,1.5,"p2_5","S"],["p2_4_2_T",114.19,190.91,1.5,"p2_4","Đ"],["p2_4_2_F",122.41,190.91,1.5,"p2_4","S"],["p2_5_2_T",134.85,190.91,1.5,"p2_5","Đ"],["p2_5_2_F",142.82,190.91,1.5,"p2_5","S"],["p2_0_0_T",23.85,180.18,1.5,"p2_0","Đ"],["p2_0_0_F",32.07,180.18,1.5,"p2_0","S"],["p2_1_0_T",44.5,180.18,1.5,"p2_1","Đ"],["p2_1_0_F",52.48,180.18,1.5,"p2_1","S"],["p2_0_1_T",23.76,185.51,1.5,"p2_0","Đ"],["p2_0_1_F",31.98,185.51,1.5,"p2_0","S"],["p2_1_1_T",44.41,185.51,1.5,"p2_1","Đ"],["p2_1_1_F",52.39,185.51,1.5,"p2_1","S"],["p2_0_3_T",23.76,196.78,1.5,"p2_0","Đ"],["p2_0_3_F",31.98,196.78,1.5,"p2_0","S"],["p2_1_3_T",44.41,196.78,1.5,"p2_1","Đ"],["p2_1_3_F",52.39,196.78,1.5,"p2_1","S"],["p2_0_2_T",23.76,191.12,1.5,"p2_0","Đ"],["p2_0_2_F",31.98,191.12,1.5,"p2_0","S"],["p2_1_2_T",44.41,191.12,1.5,"p2_1","Đ"],["p2_1_2_F",52.39,191.12,1.5,"p2_1","S"],["p2_6_0_T",159.51,180.16,1.5,"p2_6","Đ"],["p2_6_0_F",167.73,180.16,1.5,"p2_6","S"],["p2_7_0_T",180.16,180.16,1.5,"p2_7","Đ"],["p2_7_0_F",188.14,180.16,1.5,"p2_7","S"],["p2_6_1_T",159.42,185.3,1.5,"p2_6","Đ"],["p2_6_1_F",167.64,185.3,1.5,"p2_6","S"],["p2_7_1_T",180.08,185.3,1.5,"p2_7","Đ"],["p2_7_1_F",188.05,185.3,1.5,"p2_7","S"],["p2_6_3_T",159.42,196.57,1.5,"p2_6","Đ"],["p2_6_3_F",167.64,196.57,1.5,"p2_6","S"],["p2_7_3_T",180.08,196.57,1.5,"p2_7","Đ"],["p2_7_3_F",188.05,196.57,1.5,"p2_7","S"],["p2_6_2_T",159.42,190.91,1.5,"p2_6","Đ"],["p2_6_2_F",167.64,190.91,1.5,"p2_6","S"],["p2_7_2_T",180.08,190.91,1.5,"p2_7","Đ"],["p2_7_2_F",188.05,190.91,1.5,"p2_7","S"],["p3_0_0_0",21.55,216.66,1.5,"p3_0","−"],["p3_0_2_1",32.65,221.9,1.5,"p3_0",","],["p3_0_1_1",27.02,221.9,1.5,"p3_0",","],["p3_1_0_0",51.65,216.66,1.5,"p3_1","−"],["p3_1_2_1",62.74,221.9,1.5,"p3_1",","],["p3_1_1_1",57.11,221.9,1.5,"p3_1",","],["p3_2_0_0",81.76,216.66,1.5,"p3_2","−"],["p3_2_2_1",92.85,221.9,1.5,"p3_2",","],["p3_2_1_1",87.22,221.9,1.5,"p3_2",","],["p3_3_0_0",111.87,216.66,1.5,"p3_3","−"],["p3_3_2_1",122.96,221.9,1.5,"p3_3",","],["p3_3_1_1",117.33,221.9,1.5,"p3_3",","],["p3_4_0_0",141.98,216.66,1.5,"p3_4","−"],["p3_4_2_1",153.07,221.9,1.5,"p3_4",","],["p3_4_1_1",147.44,221.9,1.5,"p3_4",","],["p3_4_0_2",142.15,227.22,1.5,"p3_4","0"],["p3_4_0_3",142.15,232.5,1.5,"p3_4","1"],["p3_4_0_4",142.15,237.77,1.5,"p3_4","2"],["p3_4_0_5",142.15,243.05,1.5,"p3_4","3"],["p3_4_0_7",142.15,253.59,1.5,"p3_4","5"],["p3_4_0_8",142.15,258.87,1.5,"p3_4","6"],["p3_4_0_9",142.15,264.14,1.5,"p3_4","7"],["p3_4_0_10",142.15,269.42,1.5,"p3_4","8"],["p3_4_0_11",142.15,274.71,1.5,"p3_4","9"],["p3_4_0_6",142.15,248.32,1.5,"p3_4","4"],["p3_4_1_2",147.5,227.22,1.5,"p3_4","0"],["p3_4_1_3",147.5,232.5,1.5,"p3_4","1"],["p3_4_1_4",147.5,237.77,1.5,"p3_4","2"],["p3_4_1_5",147.5,243.05,1.5,"p3_4","3"],["p3_4_1_7",147.5,253.59,1.5,"p3_4","5"],["p3_4_1_8",147.5,258.87,1.5,"p3_4","6"],["p3_4_1_9",147.5,264.14,1.5,"p3_4","7"],["p3_4_1_10",147.5,269.42,1.5,"p3_4","8"],["p3_4_1_11",147.5,274.71,1.5,"p3_4","9"],["p3_4_1_6",147.5,248.32,1.5,"p3_4","4"],["p3_4_2_2",153.0,227.22,1.5,"p3_4","0"],["p3_4_2_3",153.0,232.5,1.5,"p3_4","1"],["p3_4_2_4",153.0,237.77,1.5,"p3_4","2"],["p3_4_2_5",153.0,243.05,1.5,"p3_4","3"],["p3_4_2_7",153.0,253.59,1.5,"p3_4","5"],["p3_4_2_8",153.0,258.87,1.5,"p3_4","6"],["p3_4_2_9",153.0,264.14,1.5,"p3_4","7"],["p3_4_2_10",153.0,269.42,1.5,"p3_4","8"],["p3_4_2_11",153.0,274.71,1.5,"p3_4","9"],["p3_4_2_6",153.0,248.32,1.5,"p3_4","4"],["p3_4_3_2",158.68,227.22,1.5,"p3_4","0"],["p3_4_3_3",158.68,232.5,1.5,"p3_4","1"],["p3_4_3_4",158.68,237.77,1.5,"p3_4","2"],["p3_4_3_5",158.68,243.05,1.5,"p3_4","3"],["p3_4_3_7",158.68,253.59,1.5,"p3_4","5"],["p3_4_3_8",158.68,258.87,1.5,"p3_4","6"],["p3_4_3_9",158.68,264.14,1.5,"p3_4","7"],["p3_4_3_10",158.68,269.42,1.5,"p3_4","8"],["p3_4_3_11",158.68,274.71,1.5,"p3_4","9"],["p3_4_3_6",158.68,248.32,1.5,"p3_4","4"],["p3_5_0_0",172.08,216.66,1.5,"p3_5","−"],["p3_5_2_1",183.18,221.9,1.5,"p3_5",","],["p3_5_1_1",177.55,221.9,1.5,"p3_5",","],["p3_5_0_2",172.26,227.22,1.5,"p3_5","0"],["p3_5_0_3",172.26,232.5,1.5,"p3_5","1"],["p3_5_0_4",172.26,237.77,1.5,"p3_5","2"],["p3_5_0_5",172.26,243.05,1.5,"p3_5","3"],["p3_5_0_7",172.26,253.59,1.5,"p3_5","5"],["p3_5_0_8",172.26,258.87,1.5,"p3_5","6"],["p3_5_0_9",172.26,264.14,1.5,"p3_5","7"],["p3_5_0_10",172.26,269.42,1.5,"p3_5","8"],["p3_5_0_11",172.26,274.71,1.5,"p3_5","9"],["p3_5_0_6",172.26,248.32,1.5,"p3_5","4"],["p3_5_1_2",177.61,227.22,1.5,"p3_5","0"],["p3_5_1_3",177.61,232.5,1.5,"p3_5","1"],["p3_5_1_4",177.61,237.77,1.5,"p3_5","2"],["p3_5_1_5",177.61,243.05,1.5,"p3_5","3"],["p3_5_1_7",177.61,253.59,1.5,"p3_5","5"],["p3_5_1_8",177.61,258.87,1.5,"p3_5","6"],["p3_5_1_9",177.61,264.14,1.5,"p3_5","7"],["p3_5_1_10",177.61,269.42,1.5,"p3_5","8"],["p3_5_1_11",177.61,274.71,1.5,"p3_5","9"],["p3_5_1_6",177.61,248.32,1.5,"p3_5","4"],["p3_5_2_2",183.11,227.22,1.5,"p3_5","0"],["p3_5_2_3",183.11,232.5,1.5,"p3_5","1"],["p3_5_2_4",183.11,237.77,1.5,"p3_5","2"],["p3_5_2_5",183.11,243.05,1.5,"p3_5","3"],["p3_5_2_7",183.11,253.59,1.5,"p3_5","5"],["p3_5_2_8",183.11,258.87,1.5,"p3_5","6"],["p3_5_2_9",183.11,264.14,1.5,"p3_5","7"],["p3_5_2_10",183.11,269.42,1.5,"p3_5","8"],["p3_5_2_11",183.11,274.71,1.5,"p3_5","9"],["p3_5_2_6",183.11,248.32,1.5,"p3_5","4"],["p3_5_3_2",188.79,227.22,1.5,"p3_5","0"],["p3_5_3_3",188.79,232.5,1.5,"p3_5","1"],["p3_5_3_4",188.79,237.77,1.5,"p3_5","2"],["p3_5_3_5",188.79,243.05,1.5,"p3_5","3"],["p3_5_3_7",188.79,253.59,1.5,"p3_5","5"],["p3_5_3_8",188.79,258.87,1.5,"p3_5","6"],["p3_5_3_9",188.79,264.14,1.5,"p3_5","7"],["p3_5_3_10",188.79,269.42,1.5,"p3_5","8"],["p3_5_3_11",188.79,274.71,1.5,"p3_5","9"],["p3_5_3_6",188.79,248.32,1.5,"p3_5","4"],["p3_0_0_2",21.73,227.22,1.5,"p3_0","0"],["p3_0_0_3",21.73,232.5,1.5,"p3_0","1"],["p3_0_0_4",21.73,237.77,1.5,"p3_0","2"],["p3_0_0_5",21.73,243.05,1.5,"p3_0","3"],["p3_0_0_7",21.73,253.59,1.5,"p3_0","5"],["p3_0_0_8",21.73,258.87,1.5,"p3_0","6"],["p3_0_0_9",21.73,264.14,1.5,"p3_0","7"],["p3_0_0_10",21.73,269.42,1.5,"p3_0","8"],["p3_0_0_11",21.73,274.71,1.5,"p3_0","9"],["p3_0_0_6",21.73,248.32,1.5,"p3_0","4"],["p3_0_1_2",27.08,227.22,1.5,"p3_0","0"],["p3_0_1_3",27.08,232.5,1.5,"p3_0","1"],["p3_0_1_4",27.08,237.77,1.5,"p3_0","2"],["p3_0_1_5",27.08,243.05,1.5,"p3_0","3"],["p3_0_1_7",27.08,253.59,1.5,"p3_0","5"],["p3_0_1_8",27.08,258.87,1.5,"p3_0","6"],["p3_0_1_9",27.08,264.14,1.5,"p3_0","7"],["p3_0_1_10",27.08,269.42,1.5,"p3_0","8"],["p3_0_1_11",27.08,274.71,1.5,"p3_0","9"],["p3_0_1_6",27.08,248.32,1.5,"p3_0","4"],["p3_0_2_2",32.58,227.22,1.5,"p3_0","0"],["p3_0_2_3",32.58,232.5,1.5,"p3_0","1"],["p3_0_2_4",32.58,237.77,1.5,"p3_0","2"],["p3_0_2_5",32.58,243.05,1.5,"p3_0","3"],["p3_0_2_7",32.58,253.59,1.5,"p3_0","5"],["p3_0_2_8",32.58,258.87,1.5,"p3_0","6"],["p3_0_2_9",32.58,264.14,1.5,"p3_0","7"],["p3_0_2_10",32.58,269.42,1.5,"p3_0","8"],["p3_0_2_11",32.58,274.71,1.5,"p3_0","9"],["p3_0_2_6",32.58,248.32,1.5,"p3_0","4"],["p3_0_3_2",38.26,227.22,1.5,"p3_0","0"],["p3_0_3_3",38.26,232.5,1.5,"p3_0","1"],["p3_0_3_4",38.26,237.77,1.5,"p3_0","2"],["p3_0_3_5",38.26,243.05,1.5,"p3_0","3"],["p3_0_3_7",38.26,253.59,1.5,"p3_0","5"],["p3_0_3_8",38.26,258.87,1.5,"p3_0","6"],["p3_0_3_9",38.26,264.14,1.5,"p3_0","7"],["p3_0_3_10",38.26,269.42,1.5,"p3_0","8"],["p3_0_3_11",38.26,274.71,1.5,"p3_0","9"],["p3_0_3_6",38.26,248.32,1.5,"p3_0","4"],["p3_1_0_2",51.82,227.22,1.5,"p3_1","0"],["p3_1_0_3",51.82,232.5,1.5,"p3_1","1"],["p3_1_0_4",51.82,237.77,1.5,"p3_1","2"],["p3_1_0_5",51.82,243.05,1.5,"p3_1","3"],["p3_1_0_7",51.82,253.59,1.5,"p3_1","5"],["p3_1_0_8",51.82,258.87,1.5,"p3_1","6"],["p3_1_0_9",51.82,264.14,1.5,"p3_1","7"],["p3_1_0_10",51.82,269.42,1.5,"p3_1","8"],["p3_1_0_11",51.82,274.71,1.5,"p3_1","9"],["p3_1_0_6",51.82,248.32,1.5,"p3_1","4"],["p3_1_1_2",57.17,227.22,1.5,"p3_1","0"],["p3_1_1_3",57.17,232.5,1.5,"p3_1","1"],["p3_1_1_4",57.17,237.77,1.5,"p3_1","2"],["p3_1_1_5",57.17,243.05,1.5,"p3_1","3"],["p3_1_1_7",57.17,253.59,1.5,"p3_1","5"],["p3_1_1_8",57.17,258.87,1.5,"p3_1","6"],["p3_1_1_9",57.17,264.14,1.5,"p3_1","7"],["p3_1_1_10",57.17,269.42,1.5,"p3_1","8"],["p3_1_1_11",57.17,274.71,1.5,"p3_1","9"],["p3_1_1_6",57.17,248.32,1.5,"p3_1","4"],["p3_1_2_2",62.67,227.22,1.5,"p3_1","0"],["p3_1_2_3",62.67,232.5,1.5,"p3_1","1"],["p3_1_2_4",62.67,237.77,1.5,"p3_1","2"],["p3_1_2_5",62.67,243.05,1.5,"p3_1","3"],["p3_1_2_7",62.67,253.59,1.5,"p3_1","5"],["p3_1_2_8",62.67,258.87,1.5,"p3_1","6"],["p3_1_2_9",62.67,264.14,1.5,"p3_1","7"],["p3_1_2_10",62.67,269.42,1.5,"p3_1","8"],["p3_1_2_11",62.67,274.71,1.5,"p3_1","9"],["p3_1_2_6",62.67,248.32,1.5,"p3_1","4"],["p3_1_3_2",68.35,227.22,1.5,"p3_1","0"],["p3_1_3_3",68.35,232.5,1.5,"p3_1","1"],["p3_1_3_4",68.35,237.77,1.5,"p3_1","2"],["p3_1_3_5",68.35,243.05,1.5,"p3_1","3"],["p3_1_3_7",68.35,253.59,1.5,"p3_1","5"],["p3_1_3_8",68.35,258.87,1.5,"p3_1","6"],["p3_1_3_9",68.35,264.14,1.5,"p3_1","7"],["p3_1_3_10",68.35,269.42,1.5,"p3_1","8"],["p3_1_3_11",68.35,274.71,1.5,"p3_1","9"],["p3_1_3_6",68.35,248.32,1.5,"p3_1","4"],["p3_2_0_2",81.93,227.22,1.5,"p3_2","0"],["p3_2_0_3",81.93,232.5,1.5,"p3_2","1"],["p3_2_0_4",81.93,237.77,1.5,"p3_2","2"],["p3_2_0_5",81.93,243.05,1.5,"p3_2","3"],["p3_2_0_7",81.93,253.59,1.5,"p3_2","5"],["p3_2_0_8",81.93,258.87,1.5,"p3_2","6"],["p3_2_0_9",81.93,264.14,1.5,"p3_2","7"],["p3_2_0_10",81.93,269.42,1.5,"p3_2","8"],["p3_2_0_11",81.93,274.71,1.5,"p3_2","9"],["p3_2_0_6",81.93,248.32,1.5,"p3_2","4"],["p3_2_1_2",87.28,227.22,1.5,"p3_2","0"],["p3_2_1_3",87.28,232.5,1.5,"p3_2","1"],["p3_2_1_4",87.28,237.77,1.5,"p3_2","2"],["p3_2_1_5",87.28,243.05,1.5,"p3_2","3"],["p3_2_1_7",87.28,253.59,1.5,"p3_2","5"],["p3_2_1_8",87.28,258.87,1.5,"p3_2","6"],["p3_2_1_9",87.28,264.14,1.5,"p3_2","7"],["p3_2_1_10",87.28,269.42,1.5,"p3_2","8"],["p3_2_1_11",87.28,274.71,1.5,"p3_2","9"],["p3_2_1_6",87.28,248.32,1.5,"p3_2","4"],["p3_2_2_2",92.78,227.22,1.5,"p3_2","0"],["p3_2_2_3",92.78,232.5,1.5,"p3_2","1"],["p3_2_2_4",92.78,237.77,1.5,"p3_2","2"],["p3_2_2_5",92.78,243.05,1.5,"p3_2","3"],["p3_2_2_7",92.78,253.59,1.5,"p3_2","5"],["p3_2_2_8",92.78,258.87,1.5,"p3_2","6"],["p3_2_2_9",92.78,264.14,1.5,"p3_2","7"],["p3_2_2_10",92.78,269.42,1.5,"p3_2","8"],["p3_2_2_11",92.78,274.71,1.5,"p3_2","9"],["p3_2_2_6",92.78,248.32,1.5,"p3_2","4"],["p3_2_3_2",98.46,227.22,1.5,"p3_2","0"],["p3_2_3_3",98.46,232.5,1.5,"p3_2","1"],["p3_2_3_4",98.46,237.77,1.5,"p3_2","2"],["p3_2_3_5",98.46,243.05,1.5,"p3_2","3"],["p3_2_3_7",98.46,253.59,1.5,"p3_2","5"],["p3_2_3_8",98.46,258.87,1.5,"p3_2","6"],["p3_2_3_9",98.46,264.14,1.5,"p3_2","7"],["p3_2_3_10",98.46,269.42,1.5,"p3_2","8"],["p3_2_3_11",98.46,274.71,1.5,"p3_2","9"],["p3_2_3_6",98.46,248.32,1.5,"p3_2","4"],["p3_3_0_2",112.04,227.22,1.5,"p3_3","0"],["p3_3_0_3",112.04,232.5,1.5,"p3_3","1"],["p3_3_0_4",112.04,237.77,1.5,"p3_3","2"],["p3_3_0_5",112.04,243.05,1.5,"p3_3","3"],["p3_3_0_7",112.04,253.59,1.5,"p3_3","5"],["p3_3_0_8",112.04,258.87,1.5,"p3_3","6"],["p3_3_0_9",112.04,264.14,1.5,"p3_3","7"],["p3_3_0_10",112.04,269.42,1.5,"p3_3","8"],["p3_3_0_11",112.04,274.71,1.5,"p3_3","9"],["p3_3_0_6",112.04,248.32,1.5,"p3_3","4"],["p3_3_1_2",117.39,227.22,1.5,"p3_3","0"],["p3_3_1_3",117.39,232.5,1.5,"p3_3","1"],["p3_3_1_4",117.39,237.77,1.5,"p3_3","2"],["p3_3_1_5",117.39,243.05,1.5,"p3_3","3"],["p3_3_1_7",117.39,253.59,1.5,"p3_3","5"],["p3_3_1_8",117.39,258.87,1.5,"p3_3","6"],["p3_3_1_9",117.39,264.14,1.5,"p3_3","7"],["p3_3_1_10",117.39,269.42,1.5,"p3_3","8"],["p3_3_1_11",117.39,274.71,1.5,"p3_3","9"],["p3_3_1_6",117.39,248.32,1.5,"p3_3","4"],["p3_3_2_2",122.89,227.22,1.5,"p3_3","0"],["p3_3_2_3",122.89,232.5,1.5,"p3_3","1"],["p3_3_2_4",122.89,237.77,1.5,"p3_3","2"],["p3_3_2_5",122.89,243.05,1.5,"p3_3","3"],["p3_3_2_7",122.89,253.59,1.5,"p3_3","5"],["p3_3_2_8",122.89,258.87,1.5,"p3_3","6"],["p3_3_2_9",122.89,264.14,1.5,"p3_3","7"],["p3_3_2_10",122.89,269.42,1.5,"p3_3","8"],["p3_3_2_11",122.89,274.71,1.5,"p3_3","9"],["p3_3_2_6",122.89,248.32,1.5,"p3_3","4"],["p3_3_3_2",128.57,227.22,1.5,"p3_3","0"],["p3_3_3_3",128.57,232.5,1.5,"p3_3","1"],["p3_3_3_4",128.57,237.77,1.5,"p3_3","2"],["p3_3_3_5",128.57,243.05,1.5,"p3_3","3"],["p3_3_3_7",128.57,253.59,1.5,"p3_3","5"],["p3_3_3_8",128.57,258.87,1.5,"p3_3","6"],["p3_3_3_9",128.57,264.14,1.5,"p3_3","7"],["p3_3_3_10",128.57,269.42,1.5,"p3_3","8"],["p3_3_3_11",128.57,274.71,1.5,"p3_3","9"],["p3_3_3_6",128.57,248.32,1.5,"p3_3","4"]];
    B.bubbles = T.map(([id, x, y, r, g, label]) => ({ id, x, y, r, g, label }));
    B.byId = Object.fromEntries(B.bubbles.map(b => [b.id, b]));
    return B;
  })();
  LAYOUT.bgd25 = BGD25;
  // Phiếu 12 · 4 · 6 in từ app, mã đề 4 chữ số
  const M3 = LAYOUT.markers, M4 = {};
  for (const k in M3) M4[k] = [M3[k][0], Y4(M3[k][1])];
  const STD4 = { name: 'std4', ZW, ZH: ZH4, MK, markers: M4, orient: LAYOUT.orient, whiteRef: [3.5, Y4(16)], groups: [], P3_SYM,
    bubbles: bubbles4, byId: Object.fromEntries(bubbles4.map(b => [b.id, b])),
    structure: { p1: 12, p2: 4, p3: 6, sbd: 6, made: 4 }, darkAt: [VAR4], whiteAt: [VAR5],
    hw: { sbd: D4.sx, made: D4.mx, dx: D4.dx, y: Y4(13.2), h: 5 * SY4 } };
  LAYOUT.std4 = STD4;
  // Phiếu có phách KHÔNG SBD (mã đề 4 số) – bố cục để xem trước, chưa đưa vào bộ đọc
  const M5 = {};
  for (const k in M3) M5[k] = [M3[k][0], Y5(M3[k][1])];
  const STD4P = { name: 'std4p', ZW, ZH: ZH5, MK, markers: M5, orient: LAYOUT.orient, whiteRef: [3.5, Y5(16)], groups: [], P3_SYM,
    bubbles: bubbles5.filter(b => !b.id.startsWith('sbd_')), structure: { p1: 12, p2: 4, p3: 6, sbd: 0, made: 4 }, darkAt: [VAR4, VAR5],
    // ô Số phách / STT ở phần làm bài (vùng viết, đã chừa nhãn in phía trên và khung)
    idBoxes: { phach: [129.8, 0.5, 163.2, 12.4], stt: [164.8, 0.5, 180.2, 12.4] } };
  STD4P.byId = Object.fromEntries(STD4P.bubbles.map(b => [b.id, b]));
  LAYOUT.std4p = STD4P;
  LAYOUT.byName = { std: LAYOUT, big: BIG, bgd: BGD, bgd25: BGD25, std4: STD4, std4p: LAYOUT.std4p };

  LAYOUT.zoneSVG = zoneSVG;
  LAYOUT.pageSVG = pageSVG;
  LAYOUT.a3SVG = a3SVG; LAYOUT.bookA4 = bookA4;
  LAYOUT.a3BackSVG = a3BackSVG;
  if (typeof module !== 'undefined') module.exports = LAYOUT; else root.LAYOUT = LAYOUT;
})(typeof window !== 'undefined' ? window : globalThis);
