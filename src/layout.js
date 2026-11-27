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
    // Thông tin viết tay
    T(P1_X0, 54.2, 2.7, 'Họ và tên: ' + '.'.repeat(96));
    T(P1_X0, 59.6, 2.7, 'Lớp: ' + '.'.repeat(24) + '   Môn: ' + '.'.repeat(30) + '   Ngày: ' + '.'.repeat(18));
    T(P1_X0, 63.6, 2.1, 'Tô kín ô bằng bút chì hoặc bút mực xanh/đen. Không tô bằng bút đỏ. Không viết, gạch vào 6 ô vuông đen.', 'fill="#555"');

    // Phần III
    T(P3_X0 - 12, 72.2, 2.9, 'PHẦN III', 'font-weight="700"');
    T(P3_X0 + 4, 72.2, 2.2, '(viết số vào ô trống rồi tô; dấu "−" ở cột đầu, dấu phẩy ở cột 2 hoặc 3)', 'fill="#555"');
    for (let q = 0; q < 6; q++) {
      const bx = P3_X0 + q * P3_BW;
      box(bx, 74, P3_BW - 2.2, 61.4);
      T(bx + 1.2, 77.3, 2.5, `Câu ${q + 1}`, 'font-weight="700"');
      for (let j = 0; j < 4; j++) rect(bx + 3.8 + j * P3_DX, 78.6, P3_DX, 4.8, `fill="none" stroke="${PINK}" stroke-width="0.25"`);
      for (let k = 0; k < 12; k++) T(bx + 1.9, P3_Y0 + k * P3_DY + 0.95, 2.6, P3_SYM[k], 'text-anchor="middle" font-weight="700"');
    }
    // các ô tròn
    for (const b of bubbles) {
      o.push(`<circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="none" stroke="${PINK}" stroke-width="0.28"/>`);
      const fs = b.r * 1.05;
      o.push(`<text x="${b.x}" y="${b.y + fs * 0.36}" font-size="${fs}" text-anchor="middle" fill="${PINK}">${esc(b.label)}</text>`);
    }
    return o.join('');
  }

  // Trang A4: mode 'single' (1 phiếu + tự luận) hoặc 'double' (2 phiếu/A4)
  function pageSVG(mode, opts = {}) {
    const W = 210, H = 297, ox = 10;
    const g = (oy) => `<g transform="translate(${ox},${oy})">${zoneSVG(opts)}</g>`;
    let body = '';
    if (mode === 'double') {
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

  LAYOUT.zoneSVG = zoneSVG;
  LAYOUT.pageSVG = pageSVG;
  if (typeof module !== 'undefined') module.exports = LAYOUT; else root.LAYOUT = LAYOUT;
})(typeof window !== 'undefined' ? window : globalThis);
