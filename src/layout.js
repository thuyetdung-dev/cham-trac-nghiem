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
  LAYOUT.P3_SYM = P3_SYM;
  LAYOUT.structure = { p1: 12, p2: 4, p3: 6 };
  // ô viết tay số báo danh / mã đề (phía trên cột tô): x đầu, bề rộng ô, y trên, chiều cao
  LAYOUT.hw = { sbd: SBD_X0, made: MADE_X0, dx: DIG_DX, y: 13.2, h: 5 };

  // ================= Vẽ phiếu (SVG) =================
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const PINK = '#d6336c';

  function zoneSVG(opts = {}) {
    const school = esc(opts.school || 'TRƯỜNG THPT PHAN ĐĂNG LƯU');
    const title = esc(opts.title || 'PHIẾU TRẢ LỜI TRẮC NGHIỆM');
    const o = [];
    const T = (x, y, s, t, extra = '') => o.push(`<text x="${x}" y="${y}" font-size="${s}" ${extra}>${t}</text>`);
    const rect = (x, y, w, h, extra = '') => o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`);
    const M = LAYOUT.markers;
    for (const k in M) rect(M[k][0] - MK / 2, M[k][1] - MK / 2, MK, MK, 'fill="#000"');
    rect(LAYOUT.orient.x, LAYOUT.orient.y, LAYOUT.orient.s, LAYOUT.orient.s, 'fill="#000"');
    T(ZW / 2 + 3, 5.2, 3.6, `${school} — ${title}`, 'text-anchor="middle" font-weight="700"');

    // khung các khối
    const box = (x, y, w, h) => rect(x, y, w, h, `fill="none" stroke="${PINK}" stroke-width="0.3" rx="1"`);
    // SBD + mã đề
    T(SBD_X0 + 13.8, 11.2, 2.6, 'Số báo danh', 'text-anchor="middle" font-weight="700"');
    T(MADE_X0 + 6.9, 11.2, 2.6, 'Mã đề', 'text-anchor="middle" font-weight="700"');
    for (let c = 0; c < 6; c++) rect(SBD_X0 + c * DIG_DX, 13.2, DIG_DX, 5, `fill="none" stroke="${PINK}" stroke-width="0.25"`);
    for (let c = 0; c < 3; c++) rect(MADE_X0 + c * DIG_DX, 13.2, DIG_DX, 5, `fill="none" stroke="${PINK}" stroke-width="0.25"`);
    box(SBD_X0 - 0.8, 19.6, 6 * DIG_DX + 1.6, 45.2);
    box(MADE_X0 - 0.8, 19.6, 3 * DIG_DX + 1.6, 45.2);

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
    if (opts.phach) {
      // Có đầu phách: phần chấm KHÔNG ghi tên học sinh; thay bằng ô điểm, giám khảo, số phách
      const line = (x1, y1, x2, y2) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${PINK}" stroke-width="0.3"/>`);
      const TX = 112, TY = 41.5, TW = 69, TH = 23, RH = 11;
      rect(TX, TY, TW, TH, `fill="none" stroke="${PINK}" stroke-width="0.35"`);
      line(TX, TY + RH, TX + TW, TY + RH);
      const c1 = [0, 17, 34, 51, 69], h1 = ['Số phách', 'Điểm TN', 'Điểm TL', 'Tổng điểm'];
      for (let i = 1; i < 4; i++) line(TX + c1[i], TY, TX + c1[i], TY + RH);
      for (let i = 0; i < 4; i++) T(TX + (c1[i] + c1[i + 1]) / 2, TY + 3, 2.2, h1[i], 'text-anchor="middle" font-weight="700"');
      line(TX + TW / 2, TY + RH, TX + TW / 2, TY + TH);
      T(TX + TW / 4, TY + RH + 3, 2.2, 'Giám khảo 1', 'text-anchor="middle" font-weight="700"');
      T(TX + TW * 3 / 4, TY + RH + 3, 2.2, 'Giám khảo 2', 'text-anchor="middle" font-weight="700"');
      T(TX + TW / 4, TY + RH + 5.6, 1.8, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
      T(TX + TW * 3 / 4, TY + RH + 5.6, 1.8, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
      T(P1_X0, 54.4, 2.3, 'Lưu ý:', 'font-weight="700"');
      T(P1_X0, 57.6, 1.95, '• Tô kín ô bằng bút chì, bút xanh/đen; không dùng bút đỏ.', 'fill="#444"');
      T(P1_X0, 60.6, 1.95, '• Không ghi tên, không làm dấu riêng ở bài làm.', 'fill="#444"');
      T(P1_X0, 63.6, 1.95, '• Không viết, gạch vào 6 ô vuông đen.', 'fill="#444"');
    } else {
      // Thông tin viết tay
      T(P1_X0, 54.2, 2.7, 'Họ và tên: ' + '.'.repeat(96));
      T(P1_X0, 59.6, 2.7, 'Lớp: ' + '.'.repeat(24) + '   Môn: ' + '.'.repeat(30) + '   Ngày: ' + '.'.repeat(18));
      T(P1_X0, 63.6, 2.1, 'Tô kín ô bằng bút chì hoặc bút mực xanh/đen. Không tô bằng bút đỏ. Không viết, gạch vào 6 ô vuông đen.', 'fill="#555"');
    }

    // Phần III
    T(P3_X0 - 12, 72.2, 2.9, 'PHẦN III', 'font-weight="700"');
    T(P3_X0 + 4, 72.2, 2.2, '(viết số vào ô trống rồi tô; dấu "−" ở cột đầu, dấu phẩy ở cột 2 hoặc 3)', 'fill="#555"');
    const P3N = opts.p3n || 6;
    for (let q = 0; q < P3N; q++) {
      const bx = P3_X0 + q * P3_BW;
      box(bx, 74, P3_BW - 2.2, 61.4);
      T(bx + 1.2, 77.3, 2.5, `Câu ${q + 1}`, 'font-weight="700"');
      for (let j = 0; j < 4; j++) rect(bx + 3.8 + j * P3_DX, 78.6, P3_DX, 4.8, `fill="none" stroke="${PINK}" stroke-width="0.25"`);
      for (let k = 0; k < 12; k++) T(bx + 1.9, P3_Y0 + k * P3_DY + 0.95, 2.6, P3_SYM[k], 'text-anchor="middle" font-weight="700"');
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
    // các ô tròn
    for (const b of bubbles) {
      if (b.id.startsWith('p3_') && +b.id.split('_')[1] >= P3N) continue;
      o.push(`<circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="none" stroke="${PINK}" stroke-width="0.28"/>`);
      const fs = b.r * 1.05;
      o.push(`<text x="${b.x}" y="${b.y + fs * 0.36}" font-size="${fs}" text-anchor="middle" fill="${PINK}">${esc(b.label)}</text>`);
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
    const L0 = ox, RX = 137;
    T(L0 + 32, 10.5, 2.7, dept, 'text-anchor="middle"');
    T(L0 + 32, 14.6, 2.9, school, 'text-anchor="middle" font-weight="700"');
    o.push(`<line x1="${L0 + 20}" y1="16" x2="${L0 + 44}" y2="16" stroke="#000" stroke-width="0.25"/>`);
    T(98, 10.5, 3.1, 'KỲ KIỂM TRA ' + '.'.repeat(30), 'text-anchor="middle" font-weight="700"');
    T(98, 14.6, 2.8, 'NĂM HỌC 20....... – 20.......', 'text-anchor="middle" font-weight="700"');
    const f = 2.75, fy = [22.5, 28.5, 34.5, 40.5, 46.5, 52.5];
    T(L0, fy[0], f, 'Họ và tên thí sinh: ' + '.'.repeat(70));
    T(L0, fy[1], f, 'Ngày sinh: ......../......../...............      Lớp: ' + '.'.repeat(26));
    T(L0, fy[2], f, 'Môn: ' + '.'.repeat(42) + '   Phòng thi: ' + '.'.repeat(16));
    T(L0, fy[3], f, 'Số báo danh: ' + '.'.repeat(30) + '   Mã đề: ' + '.'.repeat(16));
    T(L0, fy[4], f, 'Chữ ký thí sinh: ' + '.'.repeat(58));
    T(L0, fy[5], 2.15, opts.essay ? 'Trang làm bài tự luận. Thí sinh ghi đầy đủ thông tin; phần này được rọc phách trước khi chấm.' : 'Thí sinh ghi đầy đủ thông tin ở phần này. Phần này sẽ được cắt rời (rọc phách) trước khi chấm.', 'fill="#555" font-style="italic"');
    // Giám thị + số phách
    const bw = (W - ox - RX) / 2;
    rect(RX, 19, W - ox - RX, 21, 'fill="none" stroke="#000" stroke-width="0.3"');
    o.push(`<line x1="${RX + bw}" y1="19" x2="${RX + bw}" y2="40" stroke="#000" stroke-width="0.3"/>`);
    T(RX + bw / 2, 22.6, 2.4, 'Giám thị 1', 'text-anchor="middle" font-weight="700"');
    T(RX + bw * 1.5, 22.6, 2.4, 'Giám thị 2', 'text-anchor="middle" font-weight="700"');
    T(RX + bw / 2, 25.4, 1.9, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
    T(RX + bw * 1.5, 25.4, 1.9, '(ký, ghi rõ họ tên)', 'text-anchor="middle" fill="#555"');
    rect(RX, 42, W - ox - RX, 13.5, 'fill="none" stroke="#000" stroke-width="0.45"');
    T(RX + (W - ox - RX) / 2, 45.6, 2.5, 'SỐ PHÁCH', 'text-anchor="middle" font-weight="700"');
    T(RX + (W - ox - RX) / 2, 48.2, 1.8, '(do Hội đồng chấm ghi)', 'text-anchor="middle" fill="#555"');
    // đường rọc phách
    o.push(`<line x1="0" y1="60" x2="${W}" y2="60" stroke="#555" stroke-width="0.35" stroke-dasharray="2.2,1.4"/>`);
    o.push(`<rect x="${W / 2 - 23}" y="57.8" width="46" height="4.4" fill="#fff"/>`);
    T(W / 2, 61.1, 2.5, '✂  ĐƯỜNG RỌC PHÁCH  ✂', 'text-anchor="middle" font-weight="700" fill="#555"');
    return o.join('');
  }

  // Trang A4: mode 'phach' (đầu phách + 1 phiếu + tự luận), 'single' (1 phiếu + tự luận) hoặc 'double' (2 phiếu/A4)
  function pageSVG(mode, opts = {}) {
    const W = 210, H = 297, ox = 10;
    const g = (oy, o2 = opts) => `<g transform="translate(${ox},${oy})">${zoneSVG(o2)}</g>`;
    const ruled = (y0, y1) => { let s = ''; for (let y = y0; y <= y1; y += 7.2) s += `<line x1="${ox}" y1="${y}" x2="${W - ox}" y2="${y}" stroke="#888" stroke-width="0.2" stroke-dasharray="0.4,0.9"/>`; return s; };
    let body = '';
    if (mode === 'phach') {
      // Trang 1: đầu phách + phần trắc nghiệm (tự luận làm ở trang riêng)
      body = phachSVG(ox, opts) + g(66, Object.assign({}, opts, { phach: true, title: opts.title || 'PHIẾU LÀM BÀI' }));
      body += `<text x="${W / 2}" y="214" font-size="2.8" text-anchor="middle" fill="#555" font-style="italic">Phần IV (Tự luận) làm ở trang riêng.</text>`;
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
        o.push(`<circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="none" stroke="${PINK}" stroke-width="0.32"/>`);
        const fs = b.r * 1.1;
        o.push(`<text x="${b.x}" y="${b.y + fs * 0.36}" font-size="${fs}" text-anchor="middle" fill="${PINK}">${esc(b.label)}</text>`);
      }
      return o.join('');
    };
    return B;
  })();
  LAYOUT.big = BIG;

  LAYOUT.zoneSVG = zoneSVG;
  LAYOUT.pageSVG = pageSVG;
  if (typeof module !== 'undefined') module.exports = LAYOUT; else root.LAYOUT = LAYOUT;
})(typeof window !== 'undefined' ? window : globalThis);
