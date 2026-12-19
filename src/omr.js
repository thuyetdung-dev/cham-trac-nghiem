/* ===== Bộ đọc phiếu trắc nghiệm (OMR) – chạy hoàn toàn trên máy, không gửi ảnh đi đâu ===== */
(function (root) {
  const LDEF = (typeof module !== 'undefined') ? require('./layout.js') : root.LAYOUT;
  const LAYOUTS = [LDEF, LDEF.big, LDEF.std4, LDEF.std4p, LDEF.bgd25].filter(Boolean);

  // ---------- tiện ích ảnh ----------
  // Lấy kênh đỏ: nét in màu hồng/đỏ gần như biến mất, nét bút chì / mực xanh / đen vẫn đậm.
  function grayOf(img, maxSide, ch = 0) {   // ch: 0 = kênh đỏ (mực hồng in trên phiếu gần như biến mất), 1 = kênh lục (thấy được mực đỏ)
    const { width: W, height: H, data } = img;
    const k = Math.max(1, Math.ceil(Math.max(W, H) / (maxSide || 1e9)));
    const w = Math.floor(W / k), h = Math.floor(H / k);
    const g = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let dy = 0; dy < k; dy++) {
        let p = ((y * k + dy) * W + x * k) * 4;
        for (let dx = 0; dx < k; dx++, p += 4) s += data[p + ch];
      }
      g[y * w + x] = s / (k * k);
    }
    return { g, w, h, k };
  }

  function binarize(G, f = 0.7) {
    const { g, w, h } = G;
    const I = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) {
        row += g[y * w + x];
        I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
      }
    }
    const R = Math.max(8, Math.round(Math.max(w, h) / 12));
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
        const sum = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
        const mean = sum / ((x1 - x0) * (y1 - y0));
        out[y * w + x] = g[y * w + x] < mean * f ? 1 : 0;
      }
    }
    return out;
  }

  // Co ảnh nhị phân 1 điểm ảnh (3x3): bỏ nét kẻ mảnh dính vào ô neo, ô neo đặc vẫn còn
  function erode(bin, w, h) {
    const out = new Uint8Array(w * h);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      out[i] = bin[i] & bin[i - 1] & bin[i + 1] & bin[i - w] & bin[i + w] & bin[i - w - 1] & bin[i - w + 1] & bin[i + w - 1] & bin[i + w + 1];
    }
    return out;
  }

  // Gán nhãn thành phần liên thông (4 lân cận), trả về thống kê từng vùng
  function components(bin, w, h) {
    const lab = new Int32Array(w * h);
    const parent = [0];
    const find = a => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    let next = 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!bin[i]) continue;
      const up = y ? lab[i - w] : 0, lf = x ? lab[i - 1] : 0;
      if (!up && !lf) { lab[i] = next; parent.push(next); next++; }
      else if (up && lf) { const a = find(up), b = find(lf); lab[i] = Math.min(a, b); if (a !== b) parent[Math.max(a, b)] = Math.min(a, b); }
      else lab[i] = up || lf;
    }
    const st = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!lab[i]) continue;
      const r = find(lab[i]);
      let s = st.get(r);
      if (!s) { s = { n: 0, sx: 0, sy: 0, sxx: 0, syy: 0, sxy: 0, x0: x, x1: x, y0: y, y1: y }; st.set(r, s); }
      s.n++; s.sx += x; s.sy += y; s.sxx += x * x; s.syy += y * y; s.sxy += x * y;
      if (x < s.x0) s.x0 = x; if (x > s.x1) s.x1 = x; if (y < s.y0) s.y0 = y; if (y > s.y1) s.y1 = y;
    }
    return [...st.values()];
  }

  // ---------- phép chiếu phối cảnh ----------
  function solve(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
      if (Math.abs(A[c][c]) < 1e-12) return null;
      for (let r = c + 1; r < n; r++) {
        const f = A[r][c] / A[c][c];
        for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
    return x;
  }
  function homography(src, dst) { // src[i]=[x,y] -> dst[i]
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = solve(A, b); if (!h) return null;
    h.push(1); return h;
  }
  const apply = (H, x, y) => { const z = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / z, (H[3] * x + H[4] * y + H[5]) / z]; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function meanAt(G, x, y, r) {
    const { g, w, h } = G; let s = 0, n = 0;
    const r2 = r * r;
    for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(h - 1, Math.ceil(y + r)); yy++)
      for (let xx = Math.max(0, Math.floor(x - r)); xx <= Math.min(w - 1, Math.ceil(x + r)); xx++)
        if ((xx - x) ** 2 + (yy - y) ** 2 <= r2) { s += g[yy * w + xx]; n++; }
    return n ? s / n : 255;
  }

  // ---------- tìm phiếu: 4 ô neo góc (+2 ô neo giữa, ô chỉ hướng) ----------
  function findSheet(img, opts = {}) {
    const G = grayOf(img, opts.detectSide || 1200);
    const { w, h, k } = G;
    const long = Math.max(w, h);
    const cand = [];
    // Hai lượt ngưỡng: lượt 2 (ngưỡng gắt hơn) tách được ô neo nằm sát mép giấy / chạm bóng tối,
    // mặt bàn gỗ; lượt 3 co ảnh để tách ô neo bị đường kẻ khung chạm vào (trước đây mất 1 ô neo góc
    // → chọn nhầm 4 ô đã tô làm 4 góc và đọc ra SBD / mã đề / đáp án sai hoàn toàn).
    for (const pass of [0, 1, 2]) {
    let bin = binarize(G, pass === 1 ? 0.5 : 0.7);
    if (pass === 2) bin = erode(bin, w, h);
    const comps = components(bin, w, h);
    for (const c of comps) {
      const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
      const asp = bw / bh, fill = c.n / (bw * bh);
      if (Math.min(bw, bh) < Math.max(5, long / 200) || Math.max(bw, bh) > long / 6) continue;
      if (asp < 0.6 || asp > 1.65 || fill < 0.55) continue;
      // hình đặc, gần vuông/tròn: kiểm bằng mô-men (không phụ thuộc góc xoay)
      const mx = c.sx / c.n, my = c.sy / c.n;
      const vxx = c.sxx / c.n - mx * mx, vyy = c.syy / c.n - my * my, vxy = c.sxy / c.n - mx * my;
      const tr = vxx + vyy, det = vxx * vyy - vxy * vxy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
      const l1 = tr / 2 + disc, l2 = Math.max(1e-6, tr / 2 - disc);
      const compact = c.n / Math.sqrt(l1 * l2);
      // ô neo ở mép dưới có thể bị 'dẹt' do giấy cong / chụp nghiêng (tỉ lệ cạnh tới ~1,6)
      if (l1 / l2 > 2.8 || compact < 10.5 || compact > 13.5) continue;
      const p = { x: c.sx / c.n, y: c.sy / c.n, a: c.n, side: Math.sqrt(c.n) };
      if (!cand.some(o => Math.hypot(o.x - p.x, o.y - p.y) < Math.max(o.side, p.side) * 0.7)) cand.push(p);
    }
    }
    if (cand.length < 4) return { ok: false, reason: 'Không thấy đủ 4 ô vuông đen ở góc phiếu', nCand: cand.length };
    cand.sort((a, b) => b.a - a.a);
    // 14 vết lớn nhất + các vết nằm ngoài cùng theo 8 hướng: ô neo của mẫu Bộ 2025 chỉ 3 mm, nhỏ hơn ô SBD đã tô,
    // nên có thể không lọt vào nhóm lớn nhất – nhưng ô neo luôn nằm ở góc / mép ngoài cùng của phiếu.
    const top = cand.slice(0, 14);
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ext = cand.slice().sort((p, q2) => (q2.x * dx + q2.y * dy) - (p.x * dx + p.y * dy));
      for (const p of ext.slice(0, dx && dy ? 2 : 3)) if (!top.includes(p)) top.push(p);
    }
    let bestAll = null;
    let nearMiss = false;
    for (const L of (opts.layout ? [opts.layout] : opts.layouts || LAYOUTS)) {
    const M = L.markers, ratio0 = (M.tr[0] - M.tl[0]) / (M.bl[1] - M.tl[1]);
    const zone4 = [M.tl, M.tr, M.br, M.bl];
    const wref = L.whiteRef, oc = [L.orient.x + L.orient.s / 2, L.orient.y + L.orient.s / 2];
    let best = null;
    const n = top.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
      const q = [top[a], top[b], top[c], top[d]];
      const amax = Math.max(...q.map(p => p.a)), amin = Math.min(...q.map(p => p.a));
      if (amax > 2.8 * amin) continue;
      const cx = q.reduce((s, p) => s + p.x, 0) / 4, cy = q.reduce((s, p) => s + p.y, 0) / 4;
      q.sort((p1, p2) => Math.atan2(p1.y - cy, p1.x - cx) - Math.atan2(p2.y - cy, p2.x - cx));
      // lồi?
      let sign = 0, convex = true;
      for (let i = 0; i < 4; i++) {
        const p = q[i], r = q[(i + 1) % 4], s = q[(i + 2) % 4];
        const cr = (r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x);
        if (!sign) sign = Math.sign(cr); else if (Math.sign(cr) !== sign) convex = false;
      }
      if (!convex) continue;
      for (let rot = 0; rot < 4; rot++) {
        const P = [0, 1, 2, 3].map(i => q[(i + rot) % 4]); // TL, TR, BR, BL
        const pts = P.map(p => [p.x, p.y]);
        const wd = (dist(pts[0], pts[1]) + dist(pts[3], pts[2])) / 2, ht = (dist(pts[0], pts[3]) + dist(pts[1], pts[2])) / 2;
        const ratio = wd / ht;
        if (ratio < ratio0 / 1.5 || ratio > ratio0 * 1.5) continue;
        // hai cạnh đối diện phải gần bằng nhau (chụp nghiêng cũng chỉ lệch ~25%): trước đây có lúc lấy nhầm
        // ô neo giữa mép trái làm góc dưới → tứ giác méo, lưới ô lệch hẳn mà app vẫn đọc ra SBD / đáp án sai
        const sL = dist(pts[0], pts[3]), sR = dist(pts[1], pts[2]), sT = dist(pts[0], pts[1]), sB = dist(pts[3], pts[2]);
        if (Math.max(sL, sR) > 1.35 * Math.min(sL, sR) || Math.max(sT, sB) > 1.35 * Math.min(sT, sB)) continue;
        const expSide = wd * L.MK / (M.tr[0] - M.tl[0]);
        if (P.some(p => p.side < expSide * 0.45 || p.side > expSide * 1.9)) continue;
        const H = homography(zone4, pts); if (!H) continue;
        const pxmm = wd / (M.tr[0] - M.tl[0]);
        // ô neo giữa
        let mids = 0; const mid = {};
        for (const key of ['ml', 'mr']) {
          const pr = apply(H, M[key][0], M[key][1]);
          let bestc = null, bd = 4 * pxmm;
          for (const cc of cand) {
            // ô neo giữa phải là ô khác 4 góc và khác ô neo giữa bên kia (trước đây có thể dùng lại 1 góc)
            if (P.includes(cc) || cc === mid.mlC) continue;
            const dd = Math.hypot(cc.x - pr[0], cc.y - pr[1]); if (dd < bd && cc.side > expSide * 0.45 && cc.side < expSide * 1.9) { bd = dd; bestc = cc; }
          }
          if (key === 'ml') mid.mlC = bestc;
          if (bestc) { mids++; mid[key] = [bestc.x, bestc.y]; } else mid[key] = pr;
        }
        // ô chỉ hướng
        const po = apply(H, oc[0], oc[1]), pw = apply(H, wref[0], wref[1]);
        const vo = meanAt(G, po[0], po[1], (L.orient.r || 1.1) * pxmm), vw = meanAt(G, pw[0], pw[1], 1.1 * pxmm);
        // vạch chỉ hướng của mẫu Bộ 2025 chỉ rộng 1 mm: ảnh chụp hơi mờ thì vạch xám hơn (≈ 0,62 lần nền giấy)
        const thinK = L.orient.s < 2 ? 0.72 : 0.6;
        const orientOk = vo < vw * thinK;
        if (mids < 2 || !orientOk) continue;
        nearMiss = true;   // đã thấy đủ 6 ô neo và ô chỉ hướng, chỉ hỏng ở bước kiểm tra sau → thường do giấy cong / chụp nghiêng
        // phân biệt các mẫu cùng vị trí ô neo (mã đề 3 / 4 chữ số) bằng ô nhận dạng
        // dò quanh điểm dự kiến (±1,2 mm): giấy cong / chụp nghiêng làm phép chiếu lệch 1–2 mm, ô nhận dạng chỉ 4 mm
        // nên đo đúng tâm có khi chỉ trùm nửa ô (trước đây nhận nhầm mẫu không SBD thành mẫu có SBD → đọc sai cả phiếu)
        const at = q => { const rr = (q[2] || 0.8) * pxmm, sh = q[2] && q[2] < 0.6 ? 0 : 1.2; let v = 255;
          for (const ox of [-sh, 0, sh]) for (const oy of [-sh, 0, sh]) { const pp = apply(H, q[0] + ox, q[1] + oy); v = Math.min(v, meanAt(G, pp[0], pp[1], rr)); }
          return v; };
        if ((L.darkAt || []).some(q => at(q) > vw * thinK) || (L.whiteAt || []).some(q => at(q) < vw * 0.75)) continue;
        if (wd < long * 0.25) continue;
        // phiếu thật chiếm phần lớn ảnh: ưu tiên tứ giác lớn, tránh chọn nhầm 4 ô đã tô ở giữa phiếu
        const areaFrac = Math.min(1, (wd * ht) / (w * h));
        const score = mids * 10 + (orientOk ? 25 : 0) + (q.reduce((s, p) => s + p.a, 0) / (top[0].a * 4)) * 5 + 6 * (1 - Math.min(1, Math.abs(Math.log(ratio / ratio0)))) + 20 * areaFrac;
        if (!best || score > best.score) best = { score, pts, mid, mids, orientOk, pxmm };
      }
    }
    if (best && (!bestAll || best.score > bestAll.score)) bestAll = Object.assign(best, { layout: L });
    }
    const best = bestAll;
    if (!best) return { ok: false, reason: nearMiss ? 'Phiếu bị cong/phồng hoặc chụp nghiêng nhiều nên lưới ô bị lệch. Ép phẳng phiếu (gỡ khỏi xấp bài), chụp thẳng từ trên xuống rồi chụp lại.' : 'Không xác định được 4 góc phiếu. Chụp thẳng, thấy đủ 4 ô vuông đen.', nCand: cand.length };
    const S = p => [p[0] * k + (k - 1) / 2, p[1] * k + (k - 1) / 2];
    return {
      ok: true,
      tl: S(best.pts[0]), tr: S(best.pts[1]), br: S(best.pts[2]), bl: S(best.pts[3]),
      ml: S(best.mid.ml), mr: S(best.mid.mr), mids: best.mids, orientOk: best.orientOk,
      pxmm: best.pxmm * k, layout: best.layout,
    };
  }

  function makeMapper(F, L) {
    const M = L.markers;
    const Hall = homography([M.tl, M.tr, M.br, M.bl], [F.tl, F.tr, F.br, F.bl]);
    if (F.mids < 2) return (x, y) => apply(Hall, x, y);
    const Ht = homography([M.tl, M.tr, M.mr, M.ml], [F.tl, F.tr, F.mr, F.ml]);
    const Hb = homography([M.ml, M.mr, M.br, M.bl], [F.ml, F.mr, F.br, F.bl]);
    const midY = M.ml[1];
    return (x, y) => apply(y <= midY ? Ht : Hb, x, y);
  }

  // Độ sáng giấy quanh ô (phân vị 80 trong cửa sổ ~6mm)
  // độ sáng ở phân vị p (0–1) của các điểm ảnh trong hình tròn bán kính r: ô trống vẫn còn giấy trắng giữa các nét chữ in,
  // ô đã tô (kể cả tô bút chì nhạt) thì phần sáng nhất bên trong cũng xám
  function pctAt(G, x, y, r, p) {
    const { g, w, h } = G, r2 = r * r, v = [];
    for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(h - 1, Math.ceil(y + r)); yy++)
      for (let xx = Math.max(0, Math.floor(x - r)); xx <= Math.min(w - 1, Math.ceil(x + r)); xx++)
        if ((xx - x) ** 2 + (yy - y) ** 2 <= r2) v.push(g[yy * w + xx]);
    if (!v.length) return 255;
    v.sort((a, c) => a - c);
    return v[Math.min(v.length - 1, Math.floor(p * v.length))];
  }
  function paperAt(G, x, y, half) {
    const { g, w, h } = G; const hist = new Uint32Array(256); let n = 0;
    const step = Math.max(1, Math.floor(half / 12));
    for (let yy = Math.max(0, Math.floor(y - half)); yy <= Math.min(h - 1, y + half); yy += step)
      for (let xx = Math.max(0, Math.floor(x - half)); xx <= Math.min(w - 1, x + half); xx += step) { hist[g[yy * w + xx]]++; n++; }
    let c = 0, t = n * 0.8;
    for (let v = 0; v < 256; v++) { c += hist[v]; if (c >= t) return Math.max(v, 30); }
    return 255;
  }


  // ---------- đọc chữ số viết tay ở ô SBD / mã đề (dùng khi phần tô bị lỗi) ----------
  // Cắt dải ô viết tay theo phép căn phiếu, bỏ đường kẻ khung, tách từng chữ số và chuẩn hoá về 28×28
  // (giống bộ dữ liệu chữ số viết tay dùng để huấn luyện mạng nhận dạng trong hwnet.js).
  function hwStrip(G, map, x0, n, dx, y, h) {
    const S = 8, mx = 1.2, top = y - 2.2, bot = y + h + 1.6;
    const W = Math.round((n * dx + 2 * mx) * S), H = Math.round((bot - top) * S);
    const v = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const p = map(x0 - mx + (i + 0.5) / S, top + (j + 0.5) / S);
      const xx = Math.min(G.w - 1.001, Math.max(0, p[0])), yy = Math.min(G.h - 1.001, Math.max(0, p[1]));
      const xi = Math.floor(xx), yi = Math.floor(yy), fx = xx - xi, fy = yy - yi, g = G.g, o = yi * G.w + xi;
      v[j * W + i] = g[o] * (1 - fx) * (1 - fy) + g[o + 1] * fx * (1 - fy) + g[o + G.w] * (1 - fx) * fy + g[o + G.w + 1] * fx * fy;
    }
    const sorted = Float32Array.from(v).sort(), paper = Math.max(40, sorted[Math.floor(sorted.length * 0.85)]);
    const dk = new Float32Array(W * H), bin = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { dk[i] = Math.max(0, (paper - v[i]) / paper); bin[i] = dk[i] > 0.3 ? 1 : 0; }
    const clear = i => { bin[i] = 0; dk[i] = 0; };
    // Tìm vị trí thật của khung ô (phép căn theo ô neo có thể lệch ~1 mm ở mép trên phiếu)
    // vạch kẻ là hàng/cột tối gần như liền; chọn vạch gần vị trí dự kiến nhất (tránh nhầm dòng chữ in)
    const lineAt = (prof, exp, rad, thr) => {
      let best = -1, bd = 1e9;
      for (let t = Math.max(0, exp - rad); t <= Math.min(prof.length - 1, exp + rad); t++) {
        if (prof[t] < thr) continue;
        const pk = (t === 0 || prof[t] >= prof[t - 1]) && (t === prof.length - 1 || prof[t] >= prof[t + 1]);
        if (pk && Math.abs(t - exp) < bd) { bd = Math.abs(t - exp); best = t; }
      }
      return best;
    };
    const rowP = new Float32Array(H), x1in = Math.round((mx + n * dx) * S);
    for (let j = 0; j < H; j++) { let c = 0; for (let i = Math.round(mx * S); i < x1in; i++) c += bin[j * W + i]; rowP[j] = c / (x1in - mx * S); }
    const tB = lineAt(rowP, Math.round((y - top) * S), Math.round(1.3 * S), 0.6);
    const by0 = tB >= 0 ? tB : Math.round((y - top) * S);
    const bB = lineAt(rowP, by0 + Math.round(h * S), Math.round(0.5 * S), 0.6);
    const by1 = bB >= 0 ? bB : by0 + Math.round(h * S);
    // bỏ chữ in phía trên ("Số báo danh") và khung cột tô phía dưới
    for (let j = 0; j < H; j++) if (j < by0 - 0.9 * S || j > by1 + 0.6 * S) for (let i = 0; i < W; i++) clear(j * W + i);
    const colP = new Float32Array(W);
    for (let i = 0; i < W; i++) { let c = 0; for (let j = by0 + 2; j < by1 - 1; j++) c += bin[j * W + i]; colP[i] = c / Math.max(1, by1 - by0 - 3); }
    const sep = [];
    for (let c = 0; c <= n; c++) {
      const e = c ? sep[c - 1] + Math.round(dx * S) : Math.round(mx * S), t = lineAt(colP, e, Math.round((c ? 0.5 : 1.0) * S), 0.55);
      sep.push(t >= 0 ? t : e);
    }
    // xoá vạch đứng (lấy cả cột bên cạnh nếu cũng tối gần hết chiều cao) và cạnh trên/dưới
    for (const ic of sep) for (let i = Math.max(0, ic - 3); i <= Math.min(W - 1, ic + 3); i++) {
      if (Math.abs(i - ic) <= 1 || colP[i] > 0.5) for (let j = 0; j < H; j++) if (j >= by0 - 0.9 * S) clear(j * W + i);
    }
    for (let c = 0; c < n; c++) {
      const xa = sep[c], xb = sep[c + 1];
      for (const jc of [by0, by1]) for (let j = Math.max(0, jc - 3); j <= Math.min(H - 1, jc + 3); j++) {
        let cnt = 0; for (let i = xa; i < xb; i++) cnt += bin[j * W + i];
        if (Math.abs(j - jc) <= 1 || cnt > 0.5 * (xb - xa)) for (let i = Math.max(0, xa - 2); i < Math.min(W, xb + 2); i++) clear(j * W + i);
      }
    }
    // thành phần liên thông 8 lân cận
    const lab = new Int32Array(W * H).fill(-1), comps = [];
    for (let s0 = 0; s0 < W * H; s0++) {
      if (!bin[s0] || lab[s0] >= 0) continue;
      const id = comps.length, st = [s0], px = []; lab[s0] = id;
      let x0c = W, x1c = 0, y0c = H, y1c = 0, sx = 0;
      while (st.length) {
        const q = st.pop(), qx = q % W, qy = (q - qx) / W; px.push(q); sx += qx;
        if (qx < x0c) x0c = qx; if (qx > x1c) x1c = qx; if (qy < y0c) y0c = qy; if (qy > y1c) y1c = qy;
        for (let dy = -1; dy <= 1; dy++) for (let dxx = -1; dxx <= 1; dxx++) {
          const nx = qx + dxx, ny = qy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const t = ny * W + nx; if (bin[t] && lab[t] < 0) { lab[t] = id; st.push(t); }
        }
      }
      comps.push({ px, cx: sx / px.length, x0: x0c, x1: x1c, y0: y0c, y1: y1c });
    }
    const cells = [...Array(n)].map(() => []);
    for (const c of comps) {
      const w = c.x1 - c.x0 + 1, hh = c.y1 - c.y0 + 1;
      if (c.px.length < 0.35 * S * S * 0.5) continue;                         // chấm bẩn
      if (hh < 0.35 * S && w > 0.6 * dx * S) continue;                         // mẩu đường kẻ
      if (Math.max(w, hh) < 0.9 * S) continue;                                  // quá nhỏ so với chữ số (~4 mm)
      let k = -1; for (let t = 0; t < n; t++) if (c.cx >= sep[t] && c.cx < sep[t + 1]) k = t;
      if (k < 0 && c.cx < sep[0] && c.cx > sep[0] - 0.5 * S) k = 0;
      if (k < 0 && c.cx >= sep[n] && c.cx < sep[n] + 0.5 * S) k = n - 1;
      if (k >= 0) cells[k].push(c);
    }
    // mẩu khung còn sót: nét mảnh nằm sát đường kẻ, chỉ bỏ khi trong ô còn nét khác (chữ số thật)
    const nearSep = c => sep.some(x => Math.abs(c.cx - x) < 0.55 * S);
    const nearHor = c => { const cy = (c.y0 + c.y1) / 2; return Math.abs(cy - by0) < 0.55 * S || Math.abs(cy - by1) < 0.55 * S; };
    for (let k = 0; k < n; k++) {
      cells[k] = cells[k].filter(c => !(c.y1 - c.y0 + 1 < 0.6 * S && nearHor(c)));
      if (cells[k].length < 2) continue;
      const big = Math.max(...cells[k].map(c => c.px.length));
      const main = cells[k].find(c => c.px.length === big);
      if (main.y1 - main.y0 > 1.5 * S) cells[k] = cells[k].filter(c => c === main ||
        !(c.y1 - c.y0 + 1 < 0.7 * S && (c.y1 < main.y0 - 0.4 * S || c.y0 > main.y1 + 0.4 * S)));
      cells[k] = cells[k].filter(c => {
        if (c.px.length === big) return true;
        const w = c.x1 - c.x0 + 1, hh = c.y1 - c.y0 + 1;
        return !((w < 0.45 * S && nearSep(c)) || (hh < 0.45 * S && nearHor(c)));
      });
    }
    return cells.map(cs => compImg(cs, dk, W, H, S));
  }
  // gom các thành phần liên thông của một chữ số thành ảnh 28×28 (chuẩn MNIST) cho mạng nhận dạng
  function compImg(cs, dk, W, H, S) {
      if (!cs.length) return null;
      let x0c = W, x1c = 0, y0c = H, y1c = 0, ink = 0;
      for (const c of cs) { x0c = Math.min(x0c, c.x0); x1c = Math.max(x1c, c.x1); y0c = Math.min(y0c, c.y0); y1c = Math.max(y1c, c.y1); ink += c.px.length; }
      const bw = x1c - x0c + 1, bh = y1c - y0c + 1;
      if (bh < 1.5 * S) return null;                                            // không đủ cao để là chữ số
      const m = new Float32Array(bw * bh);
      for (const c of cs) for (const q of c.px) { const qx = q % W, qy = (q - qx) / W; m[(qy - y0c) * bw + qx - x0c] = Math.min(1, dk[q] / 0.6); }
      // thu nhỏ (lấy trung bình vùng) cho cạnh lớn = 20, đặt vào 28×28 theo trọng tâm
      const sc = 20 / Math.max(bw, bh), tw = Math.max(1, Math.round(bw * sc)), th = Math.max(1, Math.round(bh * sc));
      const small = new Float32Array(tw * th);
      for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
        const sx0 = i / sc, sx1 = (i + 1) / sc, sy0 = j / sc, sy1 = (j + 1) / sc; let a = 0, wsum = 0;
        for (let yy = Math.floor(sy0); yy < Math.min(bh, Math.ceil(sy1)); yy++) for (let xx = Math.floor(sx0); xx < Math.min(bw, Math.ceil(sx1)); xx++) {
          const wx = Math.min(xx + 1, sx1) - Math.max(xx, sx0), wy = Math.min(yy + 1, sy1) - Math.max(yy, sy0); const ww = wx * wy;
          a += m[yy * bw + xx] * ww; wsum += ww;
        }
        small[j * tw + i] = wsum ? a / wsum : 0;
      }
      let mxs = 0, sxm = 0, sym = 0, tot = 0;
      for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) { const a = small[j * tw + i]; sxm += a * i; sym += a * j; tot += a; if (a > mxs) mxs = a; }
      const ox = Math.round(14 - (tot ? sxm / tot : tw / 2) - 0.5), oy = Math.round(14 - (tot ? sym / tot : th / 2) - 0.5);
      const out = new Float32Array(784);
      for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
        const X = i + ox, Y = j + oy; if (X < 0 || Y < 0 || X > 27 || Y > 27) continue;
        out[Y * 28 + X] = Math.min(1, small[j * tw + i] / Math.max(0.35, mxs));
      }
      return { img: out, ink };
  }
  // Đọc dãy chữ số viết/đóng dấu tự do trong một ô chữ nhật (không kẻ ô từng chữ số): Số phách, STT.
  // Vùng [x0,y0]–[x1,y1] tính theo toạ độ bố cục (mm), đã chừa nhãn in và khung.
  function readFree(G, map, bx0, by0, bx1, by1, net) {
    // nới vùng đọc 3 mm mỗi phía: giấy cong / chụp nghiêng làm ô Số phách – STT lệch khỏi vị trí tính theo ô neo
    // (trước đây cắt mất nửa trên con số đóng dấu, hoặc lấy cả khung ô + chữ in bên dưới → đọc ra 1 chữ số sai)
    const PAD = 3, x0 = bx0 - PAD, y0 = by0 - PAD, x1 = bx1 + PAD, y1 = by1 + PAD;
    const S = 8, W = Math.round((x1 - x0) * S), H = Math.round((y1 - y0) * S);
    const v = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const pp = map(x0 + (i + 0.5) / S, y0 + (j + 0.5) / S);
      const xx = Math.min(G.w - 1.001, Math.max(0, pp[0])), yy = Math.min(G.h - 1.001, Math.max(0, pp[1]));
      const xi = Math.floor(xx), yi = Math.floor(yy), fx = xx - xi, fy = yy - yi, g = G.g, o = yi * G.w + xi;
      v[j * W + i] = g[o] * (1 - fx) * (1 - fy) + g[o + 1] * fx * (1 - fy) + g[o + G.w] * (1 - fx) * fy + g[o + G.w + 1] * fx * fy;
    }
    const sorted = Float32Array.from(v).sort(), paper = Math.max(40, sorted[Math.floor(sorted.length * 0.8)]);
    const dk = new Float32Array(W * H), bin = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { dk[i] = Math.max(0, (paper - v[i]) / paper); bin[i] = dk[i] > 0.22 ? 1 : 0; }
    // nối nét đứt (bút bi mảnh, dấu mực đỏ nhòe): giãn 1 điểm ảnh rồi mới tách vết – chữ số không bị vỡ thành nhiều mảnh
    { const b2 = bin.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const t = y * W + x; if (!bin[t] && (bin[t - 1] + bin[t + 1] + bin[t - W] + bin[t + W] + bin[t - W - 1] + bin[t - W + 1] + bin[t + W - 1] + bin[t + W + 1]) >= 2) b2[t] = 1; } bin.set(b2); }
    const lab = new Int32Array(W * H).fill(-1), comps = [];
    for (let s0 = 0; s0 < W * H; s0++) {
      if (!bin[s0] || lab[s0] >= 0) continue;
      const id = comps.length, st = [s0], px = []; lab[s0] = id;
      let a0 = W, a1 = 0, b0 = H, b1 = 0, sx = 0;
      while (st.length) {
        const q = st.pop(), qx = q % W, qy = (q - qx) / W; px.push(q); sx += qx;
        if (qx < a0) a0 = qx; if (qx > a1) a1 = qx; if (qy < b0) b0 = qy; if (qy > b1) b1 = qy;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = qx + dx, ny = qy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const t = ny * W + nx; if (bin[t] && lab[t] < 0) { lab[t] = id; st.push(t); }
        }
      }
      comps.push({ px, cx: sx / px.length, x0: a0, x1: a1, y0: b0, y1: b1 });
    }
    // ---- khung ô: vết dài (cạnh khung, có thể nghiêng / cong) → tìm các vạch dọc, vạch ngang của khung,
    // lấy phần bên trong khung chứa tâm ô dự kiến; bỏ khung và mọi nét nằm ngoài (chữ in quanh ô, ô bên cạnh)
    const isFrame = c => { const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1; return (bw > 0.45 * W || bh > 0.55 * H) && c.px.length < 0.3 * bw * bh; };
    const fr = comps.filter(isFrame);
    let ix0 = 0, ix1 = W - 1, iy0 = 0, iy1 = H - 1;
    if (fr.length) {
      const colN = new Int32Array(W), rowN = new Int32Array(H);
      for (const c of fr) for (const q of c.px) { colN[q % W]++; rowN[(q - q % W) / W]++; }
      const cx = (bx0 + bx1) / 2 - x0, cy = (by0 + by1) / 2 - y0, CX = cx * S, CY = cy * S;
      // vạch: cột / hàng có nhiều điểm khung (cạnh nghiêng vẫn dồn vào vài cột liền nhau)
      const lines = (N, len, n) => { const out = []; for (let i = 0; i < n; i++) if (N[i] > 0.3 * len) out.push(i); return out; };
      const vx = lines(colN, H, W), hy = lines(rowN, W, H);
      for (const x of vx) { if (x < CX - 0.15 * (bx1 - bx0) * S) ix0 = Math.max(ix0, x + 2); else if (x > CX + 0.15 * (bx1 - bx0) * S) ix1 = Math.min(ix1, x - 2); }
      for (const y of hy) { if (y < CY - 0.2 * (by1 - by0) * S) iy0 = Math.max(iy0, y + 2); else if (y > CY + 0.2 * (by1 - by0) * S) iy1 = Math.min(iy1, y - 2); }
      for (const c of fr) for (const q of c.px) { bin[q] = 0; dk[q] = 0; }
    }
    // bỏ chấm bẩn, mẩu nét quá nhỏ; nét nằm ngoài khung; nét chạm mép vùng mà dẹt (mẩu khung) cũng bỏ
    let cs = comps.filter(c => !isFrame(c) && (c.x0 + c.x1) / 2 >= ix0 && (c.x0 + c.x1) / 2 <= ix1 && (c.y0 + c.y1) / 2 >= iy0 && (c.y0 + c.y1) / 2 <= iy1).filter(c => c.px.length >= 0.3 * S * S * 0.5 && Math.max(c.x1 - c.x0, c.y1 - c.y0) + 1 >= 0.8 * S &&
      !((c.y1 - c.y0 + 1) < 0.5 * S && (c.y0 < 2 || c.y1 > H - 3)) && !((c.x1 - c.x0 + 1) < 0.5 * S && (c.x0 < 2 || c.x1 > W - 3)));
    if (!cs.length) return { text: '', conf: 0, n: 0 };
    // chiều cao chữ số chủ đạo; bỏ nét thấp hơn nhiều (dấu chấm, gạch chân)
    const hs = cs.map(c => c.y1 - c.y0 + 1).sort((a, b) => a - b), hMed = hs[Math.floor(hs.length / 2)];
    cs = cs.filter(c => c.y1 - c.y0 + 1 >= 0.45 * hMed);
    // chữ in "SỐ PHÁCH" / "STT" ở đầu ô: nhỏ (cao < 2,6 mm) và nằm sát mép trên phần trong khung
    cs = cs.filter(c => !(c.y1 - c.y0 + 1 < 2.6 * S && (c.y0 + c.y1) / 2 < iy0 + 0.3 * (iy1 - iy0)));
    if (!cs.length) return { text: '', conf: 0, n: 0 };
    // gom các mảnh chồng lên nhau theo chiều ngang thành một chữ số
    cs.sort((a, b) => a.x0 - b.x0);
    const groups = [];
    for (const c of cs) {
      const g = groups[groups.length - 1];
      if (g && Math.min(g.x1, c.x1) - Math.max(g.x0, c.x0) > 0.4 * Math.min(g.x1 - g.x0, c.x1 - c.x0)) { g.cs.push(c); g.x0 = Math.min(g.x0, c.x0); g.x1 = Math.max(g.x1, c.x1); }
      else groups.push({ cs: [c], x0: c.x0, x1: c.x1 });
    }
    // 2 chữ số viết dính nhau (VD "04" liền nét) thành 1 vết rộng: tách ở cột ít mực nhất giữa vết
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi], gw = g.x1 - g.x0 + 1;
      if (g.cs.length !== 1 || gw < 1.15 * hMed) continue;
      const c = g.cs[0], col = new Int32Array(gw);
      for (const q of c.px) col[(q % W) - g.x0]++;
      let best = -1, bv = 1e9;
      for (let x = Math.floor(gw * 0.3); x <= Math.ceil(gw * 0.7); x++) if (col[x] < bv) { bv = col[x]; best = x; }
      if (best < 0 || bv > 0.25 * hMed) continue;
      const cut = g.x0 + best, A = [], Bp = [];
      for (const q of c.px) ((q % W) < cut ? A : Bp).push(q);
      const mk = px => { let a0 = W, a1 = 0, b0 = H, b1 = 0, sx = 0; for (const q of px) { const qx = q % W, qy = (q - qx) / W; a0 = Math.min(a0, qx); a1 = Math.max(a1, qx); b0 = Math.min(b0, qy); b1 = Math.max(b1, qy); sx += qx; } return { px, cx: sx / px.length, x0: a0, x1: a1, y0: b0, y1: b1 }; };
      if (A.length < 0.15 * c.px.length || Bp.length < 0.15 * c.px.length) continue;
      const ca = mk(A), cb = mk(Bp);
      groups.splice(gi, 1, { cs: [ca], x0: ca.x0, x1: ca.x1 }, { cs: [cb], x0: cb.x0, x1: cb.x1 }); gi++;
    }
    let text = '', conf = 1;
    for (const g of groups) {
      const r = compImg(g.cs, dk, W, H, S);
      if (!r) continue;
      if (!net) { text += '?'; conf = 0; continue; }
      const pr = net.predict(r.img); let k = 0; for (let t = 1; t < 10; t++) if (pr[t] > pr[k]) k = t;
      text += k; conf = Math.min(conf, pr[k]);
    }
    return { text, conf: Math.round(conf * 1000) / 1000, n: text.length };
  }
  function readHandwriting(G, map, L) {
    const hw = L.hw; if (!hw) return null;
    const net = (typeof module !== 'undefined') ? (() => { try { return require('./hwnet.js'); } catch (e) { return null; } })() : root.HWNET;
    const conv = cells => cells.map(c => {
      if (!c) return null;
      const o = { ink: c.ink }; if (net) o.p = Array.from(net.predict(c.img), x => Math.round(x * 1000) / 1000);
      Object.defineProperty(o, 'img', { value: c.img, enumerable: false });
      return o;
    });
    const st = L.structure || { sbd: 6, made: 3 };
    return { sbd: conv(hwStrip(G, map, hw.sbd, st.sbd, hw.dx, hw.y, hw.h)), made: conv(hwStrip(G, map, hw.made, st.made, hw.dxMade || hw.dx, hw.y, hw.h)) };
  }

  // ---------- đọc toàn bộ phiếu ----------

  // ---- Nắn lưới theo VÀNH IN của mọi ô (kể cả ô trống) ----
  // Phiếu chụp khi còn nằm trên xấp bài / tờ gấp đôi bị cong phồng: lưới căn theo 6 ô neo lệch dần tới 1/2 – 1 hàng ô
  // ở Phần III. Chỉ dựa vào ô đã tô thì không biết ô tô đó thuộc hàng nào (trước đây đọc 2 thành 3, 5 thành 6…).
  // Vành in của các ô (cả ô trống) có ở khắp nơi: với từng khối ô (cột mã đề, khung câu), tìm độ dời làm vành in rơi
  // vào chỗ tối và khe giữa các ô sáng; rồi chia khối thành mảng ~10 mm để theo độ cong, lọc trung vị và nội suy.
  // Trả về { ok, warn }: warn = các khối cạnh nhau lệch nhau quá xa (có thể khối nào đó bị nắn sang hàng bên cạnh).
  function ringAlign(G, P) {
    const { g, w, h } = G, NS = 24, CS = [], SN = [];
    for (let i = 0; i < NS; i++) { CS.push(Math.cos(i * 2 * Math.PI / NS)); SN.push(Math.sin(i * 2 * Math.PI / NS)); }
    const DG = [0, 1, 2, 3].map(i => [Math.cos(Math.PI / 4 + i * Math.PI / 2), Math.sin(Math.PI / 4 + i * Math.PI / 2)]);
    const px = (x, y) => { const xi = x | 0, yi = y | 0; return (xi < 0 || yi < 0 || xi >= w || yi >= h) ? 255 : g[yi * w + xi]; };
    const score = (q, dx, dy) => {             // dx, dy tính bằng mm
      const cx = q.x + dx * q.s, cy = q.y + dy * q.s, R = q.b.r * q.s;
      let ring = 0, out = 0;
      for (let i = 0; i < NS; i++) ring += Math.min(px(cx + 0.97 * R * CS[i], cy + 0.97 * R * SN[i]), px(cx + 0.88 * R * CS[i], cy + 0.88 * R * SN[i]), px(cx + 1.06 * R * CS[i], cy + 1.06 * R * SN[i]));
      for (const [c, sn] of DG) for (const f of [1.45, 1.6]) out += px(cx + f * R * c, cy + f * R * sn);   // khe trắng giữa 4 ô
      return (out / 8 - ring / NS) / q.paper;
    };
    const search = (mem, cx, cy, rng, st) => {
      let best = -1e9, bx = cx, by = cy;
      for (let dy = -rng; dy <= rng + 1e-9; dy += st) for (let dx = -rng; dx <= rng + 1e-9; dx += st) {
        const X = cx + dx, Y = cy + dy; let v = 0;
        for (const q of mem) v += score(q, X, Y);
        v = v / mem.length - 0.002 * (X * X + Y * Y);
        if (v > best) { best = v; bx = X; by = Y; }
      }
      return { dx: bx, dy: by, v: best };
    };
    const med = a => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; };
    const byG = {};
    for (const q of P) (byG[q.b.g] = byG[q.b.g] || []).push(q);
    const tilesAll = []; let n = 0;
    for (const gk in byG) {
      const mem = byG[gk]; if (mem.length < 8) continue;
      let B0 = search(mem, 0, 0, 4, 0.5); B0 = search(mem, B0.dx, B0.dy, 0.5, 0.125);
      if (B0.v < 0.06) continue;                          // ảnh mờ, không thấy vành in → giữ lưới cũ
      const T = 10, cells = new Map();
      let x0 = 1e9, y0 = 1e9; for (const q of mem) { x0 = Math.min(x0, q.b.x); y0 = Math.min(y0, q.b.y); }
      for (const q of mem) { const ix = Math.round((q.b.x - x0) / T), iy = Math.round((q.b.y - y0) / T), k = ix + ',' + iy; if (!cells.has(k)) cells.set(k, { ix, iy, tx: x0 + ix * T, ty: y0 + iy * T }); }
      const tl = [];
      for (const t of cells.values()) {
        const m2 = mem.filter(q => Math.abs(q.b.x - t.tx) <= 7 && Math.abs(q.b.y - t.ty) <= 7);
        if (m2.length < 3) continue;
        let r = search(m2, B0.dx, B0.dy, 2, 0.5); r = search(m2, r.dx, r.dy, 0.4, 0.125);
        tl.push(Object.assign(t, { dx: r.dx, dy: r.dy }));
      }
      const sm = tl.map(t => { const nb = tl.filter(o => Math.abs(o.ix - t.ix) <= 1 && Math.abs(o.iy - t.iy) <= 1); return { g: gk, tx: t.tx, ty: t.ty, dx: med(nb.map(o => o.dx)), dy: med(nb.map(o => o.dy)) }; });
      for (const q of mem) {
        let sw = 0, sx = 0, sy = 0;
        for (const t of sm) { const d2 = (q.b.x - t.tx) ** 2 + (q.b.y - t.ty) ** 2 + 4, wt = 1 / (d2 * d2); sw += wt; sx += wt * t.dx; sy += wt * t.dy; }
        q.ox = (sw ? sx / sw : B0.dx) * q.s; q.oy = (sw ? sy / sw : B0.dy) * q.s;
      }
      tilesAll.push(...sm); n++;
    }
    // giấy cong thì độ dời đổi dần; hai khối cạnh nhau (cùng hàng) lệch nhau > 2,5 mm là dấu hiệu một khối bị nắn nhầm hàng
    const bad = new Set();
    for (const a of tilesAll) for (const b of tilesAll)
      if (a.g < b.g && Math.abs(a.ty - b.ty) <= 3 && Math.abs(a.tx - b.tx) <= 35 && Math.hypot(a.dx - b.dx, a.dy - b.dy) > 2.5) { bad.add(a.g); bad.add(b.g); }
    return { ok: n >= 3, bad: [...bad] };
  }

  function readSheet(img, opts = {}) {
    const thr = opts.thr ?? 0.22, thrS = 0.55 * thr;
    const F = opts.frame || findSheet(img, opts);
    if (!F.ok) return F;
    const L = F.layout || LDEF;
    const G = grayOf(img, opts.readSide || 2400);
    const sc = 1 / G.k;
    const map0 = makeMapper(F, L);
    const map = (x, y) => { const p = map0(x, y); return [p[0] * sc, p[1] * sc]; };
    const marks = {};
    const groups = {};
    // vị trí dự kiến theo 6 ô neo
    const P = L.bubbles.map(b => {
      const p = map(b.x, b.y), px = map(b.x + 1, b.y), py = map(b.x, b.y + 1);
      const s = (dist(p, px) + dist(p, py)) / 2;
      return { b, x: p[0], y: p[1], s, rad: Math.max(1, 0.6 * b.r * s), paper: paperAt(G, p[0], p[1], 3 * s), ox: 0, oy: 0 };
    });
    const dAt = (q, x, y) => Math.max(0, (q.paper - meanAt(G, x, y, q.rad)) / q.paper);
    // Nắn lưới theo vị trí thật của các ô đã tô (giấy cong/phồng khi chụp làm vùng giữa phiếu lệch khỏi
    // phép căn phẳng theo 6 ô neo – có thể lệch tới nửa ô). Mỗi ô tô đậm cho một vectơ lệch;
    // mỗi ô lấy độ lệch trung vị có trọng số của các ô tô đậm xung quanh (≈ 2 cm), lặp 2 lần.
    const RA = opts.rings !== false ? ringAlign(G, P) : { ok: false, bad: [] }, ringed = RA.ok;
    for (const q of P) { q.bx0 = q.ox; q.by0 = q.oy; }
    if (opts.refine !== false) {
      const base0 = P.map(q => dAt(q, q.x, q.y)).sort((a, c) => a - c)[Math.floor(P.length * 0.4)];
      // đã nắn theo vành in thì chỉ chỉnh nhỏ (dò rộng dễ bắt nhầm ô tô ở hàng bên cạnh)
      for (const [R, st] of (ringed ? [[0.45, 0.15]] : [[1.25, 0.25], [0.8, 0.2], [0.5, 0.15]])) {
        const found = [];
        for (const q of P) {
          const cx = q.x + q.ox, cy = q.y + q.oy, rr = R * q.b.r * q.s, step = Math.max(0.6, st * q.b.r * q.s);
          let best = -1, bx = 0, by = 0;
          for (let dy = -rr; dy <= rr + 1e-6; dy += step) for (let dx = -rr; dx <= rr + 1e-6; dx += step) {
            if (dx * dx + dy * dy > rr * rr) continue;
            const v = dAt(q, cx + dx, cy + dy); if (v > best) { best = v; bx = dx; by = dy; }
          }
          // chỉ tin ô tô đậm rõ, và tâm đậm nhất nằm bên trong vùng dò (không phải vệt ô bên cạnh ở mép)
          if (best - base0 > Math.max(0.2, thr) && Math.hypot(bx, by) < 0.8 * rr) found.push({ q, ex: q.ox + bx - q.bx0, ey: q.oy + by - q.by0 });
        }
        if (found.length < 3) break;
        const wmed = (arr) => { arr.sort((a, c) => a[0] - c[0]); const tot = arr.reduce((t, a) => t + a[1], 0); let c = 0; for (const a of arr) { c += a[1]; if (c >= tot / 2) return a[0]; } return 0; };
        for (const q of P) {
          const ax = [], ay = [];
          for (const f of found) {
            const dd = Math.hypot(f.q.b.x - q.b.x, f.q.b.y - q.b.y); if (dd > 30) continue;
            const w = Math.exp(-dd * dd / (2 * 9 * 9)) + 1e-3; ax.push([f.ex, w]); ay.push([f.ey, w]);
          }
          // độ lệch còn lại so với lưới đã nắn theo vành in (bx0, by0); không nắn thì bx0 = by0 = 0 như trước
          let rx, ry;
          if (ax.length >= 2) { rx = wmed(ax); ry = wmed(ay); }
          else { rx = wmed(found.map(f => [f.ex, 1])); ry = wmed(found.map(f => [f.ey, 1])); }
          const lim = (ringed ? 0.6 : 1.4) * q.b.r * q.s, n = Math.hypot(rx, ry); if (n > lim) { rx *= lim / n; ry *= lim / n; }
          q.ox = q.bx0 + rx; q.oy = q.by0 + ry;
        }
      }
    }
    for (const q of P) {
      const x = q.x + q.ox, y = q.y + q.oy, d = dAt(q, x, y), b = q.b;
      // dò quanh tâm ±0,3 bán kính ô (lưới còn lệch ít do giấy cong) – vòng đo vẫn nằm gọn trong viền ô
      const rr = b.r * q.s, P2 = opts.p2 ?? 0.6;
      let d2 = 0;
      for (const [ox, oy] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.21, 0.21], [-0.21, 0.21], [0.21, -0.21], [-0.21, -0.21]])
        d2 = Math.max(d2, (q.paper - pctAt(G, x + ox * rr, y + oy * rr, 0.6 * rr, P2)) / q.paper);
      marks[b.id] = { x: x / sc, y: y / sc, r: b.r * q.s / sc, d, d2 };
      (groups[b.g] = groups[b.g] || []).push(d2);
    }
    // trừ nền của nhóm (đa số ô để trống)
    // Nền mỗi nhóm lấy ở mức thấp, và không được cao hơn nền chung của cả phiếu quá nhiều:
    // nhóm nhỏ (Phần II: 8 ô) mà học sinh tô nhiều ô (tô cả Đ lẫn S) thì phân vị 40% rơi vào ô đã tô
    // → trước đây cả câu bị đọc thành trống.
    const all = Object.values(groups).flat().sort((x, y) => x - y), gBase = all[Math.floor(all.length * 0.4)];
    const base = {};
    for (const g in groups) { const a = groups[g].slice().sort((x, y) => x - y); base[g] = Math.min(a[Math.floor(a.length * 0.4)], a[Math.floor(a.length * 0.25)], gBase + 0.08); }
    // Độ tô s tính theo phần sáng nhất trong ô (d2) thay cho độ đậm trung bình (d): ô trống có chữ in A/B/Đ/S… vẫn còn giấy trắng
    // nên d2 ≈ 0, ô tô bút chì nhạt d2 ≈ 0,15–0,3 – trước đây bị lẫn với ô trống vì nét chữ in kéo độ đậm trung bình lên.
    // Ngưỡng thrS ứng với độ nhạy thr cũ (mặc định 22% → 0,12).
    for (const b of L.bubbles) { const m = marks[b.id]; m.s = m.d2 - base[b.g]; m.on = m.s > thrS; }

    // ---- ô bị gạch bỏ: học sinh tô (hoặc lỡ tô) rồi gạch chéo / gạch X để chọn ô khác ----
    // Nét gạch luôn chạy xuyên qua ô và thò ra ngoài vành ở HAI phía đối diện, còn tô lem chỉ phình ra một phía.
    // Dò mực ở vành ngoài ô (1,3R và 1,45R) theo 72 hướng; bỏ các điểm rơi vào ô bên cạnh.
    const PI = {}; P.forEach(q => { PI[q.b.id] = q; });
    const isCrossed = (id, inkD) => {
      const q = PI[id], b = q.b;
      // ảnh quá nhỏ (ô < 7 điểm ảnh): vành ngoài ô dính vào khung in / vết lem – không đủ chi tiết để thấy nét gạch
      if (b.r * q.s < 6.8) return false;
      const nbs = L.bubbles.filter(o => o !== b && Math.hypot(o.x - b.x, o.y - b.y) < 4.5 * b.r);
      const T = Math.max(0.12, 0.3 * inkD), sr = Math.max(0.7, 0.09 * b.r * q.s);
      // đặt tâm vòng dò vào đúng tâm vết tô (lưới có thể lệch ~1/3 ô – mực của chính ô đó lọt vào vành, tưởng là nét gạch)
      let cx = b.x, cy = b.y, best = -1;
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
        const lx = b.x + i * 0.1 * b.r, ly = b.y + j * 0.1 * b.r, p = map(lx, ly);
        const v = q.paper - meanAt(G, p[0] + q.ox, p[1] + q.oy, 0.75 * b.r * q.s);
        if (v > best) { best = v; cx = lx; cy = ly; }
      }
      const dark = (th, rho) => {
        const lx = cx + rho * b.r * Math.cos(th), ly = cy + rho * b.r * Math.sin(th);
        if (nbs.some(o => Math.hypot(lx - o.x, ly - o.y) < (marks[o.id].s > thrS ? 1.8 : 1.3) * o.r)) return null;   // vùng ô bên cạnh (ô đã tô thì mực lem rộng hơn) – không xét
        const p = map(lx, ly);
        return Math.max(0, (q.paper - meanAt(G, p[0] + q.ox, p[1] + q.oy, sr)) / q.paper);
      };
      const N = 72;
      // hướng k có nét mực thò ra ngoài vành ở mọi bán kính trong rhos
      const armsAt = rhos => {
        const arm = [];
        for (let k = 0; k < N; k++) {
          let ok = true, valid = 0;
          for (const rho of rhos) {
            let v = null;
            for (const dt of [-1, 0, 1]) { const x = dark((k + dt * 0.6) * 2 * Math.PI / N, rho); if (x !== null) v = Math.max(v ?? 0, x); }
            if (v === null) continue;
            valid++; if (v < T) ok = false;
          }
          arm.push(ok && valid === rhos.length);
        }
        const cov = arm.filter(Boolean).length;
        if (!cov || cov > N * 0.4) return [];                  // không có nét thò ra, hoặc mực lem quanh cả ô
        // gom các hướng có mực thành từng nhánh; nhánh rộng (> 50°) là vết tô lem, không phải nét gạch
        const runs = [], st = arm.findIndex(v => !v);
        for (let i = 1, run = null; i <= N; i++) {
          const k = (st + i) % N;
          if (arm[k]) { if (!run) run = { a: k, n: 0 }; run.n++; }
          if ((!arm[k] || i === N) && run) { runs.push(run); run = null; }
        }
        return runs.filter(a => a.n * 360 / N <= 50).map(a => ((a.a + (a.n - 1) / 2) * 360 / N) % 360);
      };
      const opp = (a, c) => { const d = Math.abs(a - c) % 360; return Math.min(d, 360 - d) >= 155; };
      const pairs = arms => { let n = 0; const used = new Set();
        for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++)
          if (!used.has(i) && !used.has(j) && opp(arms[i], arms[j])) { used.add(i); used.add(j); n++; }
        return n; };
      const sh = armsAt([1.25]), lg = armsAt([1.3, 1.45]);
      if (pairs(lg) >= 1) return true;                         // nét gạch dài thò ra hai phía (tô đậm lem ra vành thì vành 1,25R kín mực)
      if (pairs(sh) >= 2) return true;                         // dấu X: 4 nhánh thành 2 cặp đối nhau
      // nét gạch chéo (/): 2 nhánh đối nhau, ít nhất một nhánh thò ra xa
      const near = (a, c) => { const d = Math.abs(a - c) % 360; return Math.min(d, 360 - d) <= 15; };
      for (let i = 0; i < sh.length; i++) for (let j = i + 1; j < sh.length; j++)
        if (opp(sh[i], sh[j]) && lg.some(a => near(a, sh[i]) || near(a, sh[j]))) return true;
      return false;
    };
    const cancelled = [];
    // độ đậm tô tiêu biểu của chính phiếu này (trung vị các ô đã tô)
    const onS = L.bubbles.map(b => marks[b.id]).filter(m => m.on).map(m => m.s).sort((a, c) => a - c);
    const fillRef = onS.length >= 5 ? onS[Math.floor(onS.length / 2)] : 0;

    // chọn trong một tập ô: trả về chỉ số ô được tô (bỏ vết tẩy mờ, bỏ ô bị gạch)
    // Mức tô thường của học sinh trong từng khung (SBD, mã đề, mỗi khối Phần I, mỗi câu Phần II/III): phân vị 75% các ô đã tô.
    // Vết tẩy còn lại (xám nhạt) thường chỉ bằng 1/5–1/3 mức này, còn học sinh tô bút chì nhạt thì cả khung đều nhạt.
    const famOf = id => /^(sbd|made)_/.test(id) ? id.split('_')[0] : L.byId[id].g;
    const famRef = {};
    for (const b of L.bubbles) { const m = marks[b.id]; if (m.on) (famRef[famOf(b.id)] = famRef[famOf(b.id)] || []).push(m.s); }
    for (const k in famRef) { const a = famRef[k].sort((x, y) => x - y); famRef[k] = a[Math.min(a.length - 1, Math.floor(a.length * 0.75))]; }
    const faint = [];
    const pick = (ids, label, name) => {
      const ss = ids.map(id => marks[id].s);
      const ref = famRef[famOf(ids[0])] || fillRef || 0;
      let on = ids.map((id, i) => i).filter(i => ss[i] > thrS).sort((a, b) => ss[b] - ss[a]);
      // nhiều ô: ô nhạt hẳn so với ô đậm nhất trong câu (dưới 60%) là vết tẩy
      if (on.length > 1) {
        const top = ss[on[0]], drop = on.filter(i => ss[i] < 0.6 * top || ss[i] < 0.4 * ref);
        if (drop.length && drop.length < on.length) { for (const i of drop) marks[ids[i]].on = false; on = on.filter(i => !drop.includes(i)); }
      }
      if (on.length > 1 && ss[on[0]] >= 2.2 * ss[on[1]]) { for (const i of on.slice(1)) marks[ids[i]].on = false; return [on[0]]; }
      // một ô duy nhất nhưng quá mờ so với các ô học sinh đã tô trong cùng khung: coi là vết tẩy, báo để giáo viên xem lại
      if (on.length === 1 && ref && ss[on[0]] < 0.5 * ref) {
        marks[ids[on[0]]].on = false;
        if (name) faint.push(name(on[0]));
        return [];
      }
      // tô bút chì nhạt hơn ngưỡng: nhận ô nổi bật hẳn trong câu và đậm cỡ các ô khác học sinh này đã tô trong khung
      if (!on.length && ref) {
        const o = ids.map((id, i) => i).sort((a, b) => ss[b] - ss[a]), t = o[0], t2 = ss[o[1]] ?? 0;
        if (ss[t] >= Math.max(0.5 * ref, 0.6 * thrS) && ss[t] >= 3 * Math.max(t2, 0.025)) { marks[ids[t]].on = true; return [t]; }
      }
      // SBD / mã đề: khung in sát ô ở hàng 0 và 9 dễ bị nhận nhầm là nét gạch – không dò, để chữ viết tay và giáo viên xử lý
      if (on.length > 1 && opts.cross !== false && !/^(sbd|made)_/.test(ids[0])) {
        const inkD = Math.max(...on.map(i => marks[ids[i]].d));
        const x = on.filter(i => isCrossed(ids[i], inkD));
        if (x.length && x.length < on.length) {
          for (const i of x) { marks[ids[i]].on = false; marks[ids[i]].crossed = true; }
          on = on.filter(i => !x.includes(i));
          if (label) cancelled.push(label(x));
        }
      }
      return on.sort((a, b) => a - b);
    };
    const digits = (pre, ncol) => {
      let s = '';
      for (let c = 0; c < ncol; c++) {
        const ids = [...Array(10).keys()].map(d => `${pre}_${c}_${d}`);
        const on = pick(ids, x => `${pre === 'sbd' ? 'SBD' : 'Mã đề'} cột ${c + 1}: gạch bỏ ${x.join(', ')}`, i => `${pre === 'sbd' ? 'SBD' : 'Mã đề'} cột ${c + 1}: ô ${i} tô rất mờ`);
        s += on.length === 1 ? String(on[0]) : on.length === 0 ? '_' : '?';
      }
      return s;
    };
    const ST = L.structure || { p1: 12, p2: 4, p3: 6, sbd: 6, made: 3 };
    const sbd = digits('sbd', ST.sbd), made = digits('made', ST.made);
    const p1 = [];
    for (let q = 0; q < ST.p1; q++) p1.push(pick([0, 1, 2, 3].map(j => `p1_${q}_${j}`), x => `Câu I.${q + 1}: gạch bỏ ${x.map(j => 'ABCD'[j]).join(', ')}`, j => `Câu I.${q + 1}: ô ${'ABCD'[j]} tô rất mờ`).map(j => 'ABCD'[j]).join(''));
    const p2 = [];
    for (let q = 0; q < ST.p2; q++) {
      const row = [];
      for (let i = 0; i < 4; i++) {
        const on = pick([`p2_${q}_${i}_T`, `p2_${q}_${i}_F`], x => `Câu II.${q + 1}${'abcd'[i]}: gạch bỏ ${x.map(j => j ? 'S' : 'Đ').join(', ')}`, j => `Câu II.${q + 1}${'abcd'[i]}: ô ${j ? 'S' : 'Đ'} tô rất mờ`);
        row.push(on.length === 1 ? (on[0] === 0 ? 'Đ' : 'S') : on.length === 0 ? '' : 'X');
      }
      p2.push(row);
    }
    const p3 = [];
    for (let q = 0; q < ST.p3; q++) {
      let s = '';
      for (let j = 0; j < 4; j++) {
        const ids = [], syms = [];
        for (let k = 0; k < 12; k++) { const id = `p3_${q}_${j}_${k}`; if (L.byId[id]) { ids.push(id); syms.push(L.P3_SYM[k]); } }
        const on = pick(ids, x => `Câu III.${q + 1} cột ${j + 1}: gạch bỏ ${x.map(i => syms[i]).join(', ')}`, i => `Câu III.${q + 1} cột ${j + 1}: ô ${syms[i]} tô rất mờ`);
        if (on.length === 1) s += syms[on[0]] === '−' ? '-' : syms[on[0]];
        else s += on.length > 1 ? '?' : '_';
      }
      // bỏ cột trống ở đầu/cuối; cột trống ở giữa giữ '_' để báo sai và giáo viên kiểm tra
      p3.push(s.replace(/^_+|_+$/g, ''));
    }
    let hw = null;
    if (opts.hw !== false) { try { hw = readHandwriting(G, map, L); } catch (e) { hw = null; } }
    // Số phách (hội đồng đóng dấu mực đỏ) và STT viết tay ở phần làm bài – đọc trên kênh lục để thấy mực đỏ
    let idr = null;
    if (L.idBoxes && opts.ids !== false) {
      try {
        const net = (typeof module !== 'undefined') ? (() => { try { return require('./hwnet.js'); } catch (e) { return null; } })() : root.HWNET;
        const G2 = grayOf(img, opts.readSide || 2400, 1), sc2 = 1 / G2.k, map2 = (x, y) => { const pp = map0(x, y); return [pp[0] * sc2, pp[1] * sc2]; };
        idr = {};
        for (const k in L.idBoxes) { const b = L.idBoxes[k]; idr[k] = readFree(G2, map2, b[0], b[1], b[2], b[3], net); }
      } catch (e) { idr = null; }
    }
    const warn = [];
    if (!F.orientOk) warn.push('Không thấy ô chỉ hướng – kiểm tra phiếu có bị ngược không');
    if (F.mids < 2) warn.push('Thiếu ô neo giữa mép – độ chính xác có thể giảm');
    warn.push(...faint);
    // vệt mực / vết bẩn máy photo kéo ngang qua nhiều ô cùng hàng: khe giữa 2 ô kề nhau cũng tối như ô tô
    // (học sinh tô 2 ô cạnh nhau thì khe giữa vẫn sáng hơn lòng ô; vệt bẩn thì khe tối bằng hoặc hơn). Chỉ cảnh báo để giáo viên xem lại.
    {
      const smear = new Set();
      for (const q of P) {
        const t = q.b.id.split('_'); if (t[0] !== 'p3' || !marks[q.b.id].on) continue;
        const nb = PI[`p3_${t[1]}_${+t[2] + 1}_${t[3]}`]; if (!nb || !marks[nb.b.id].on) continue;
        const mx = (q.x + q.ox + nb.x + nb.ox) / 2, my = (q.y + q.oy + nb.y + nb.oy) / 2;
        const gap = Math.max(0, (q.paper - meanAt(G, mx, my, Math.max(1, 0.3 * q.b.r * q.s))) / q.paper);
        if (gap > 1.05 * Math.min(marks[q.b.id].d, marks[nb.b.id].d)) smear.add(+t[1] + 1);
      }
      for (const k of smear) warn.push(`Câu III.${k}: có vệt mực/vết bẩn kéo ngang qua nhiều ô – kiểm tra lại`);
    }
    if (RA.bad.length) {
      const nm = gk => { const t = gk.split('_'); return t[0] === 'p3' ? 'III.' + (+t[1] + 1) : t[0] === 'p2' ? 'II.' + (+t[1] + 1) : t[0] === 'p1' ? 'Phần I' : t[0] === 'made' ? 'Mã đề' : t[0] === 'sbd' ? 'SBD' : gk; };
      warn.push('Phiếu bị cong, có thể đọc lệch hàng ở ' + [...new Set(RA.bad.map(nm))].join(', ') + ' – đối chiếu với số viết tay, nên chụp lại phẳng');
    }
    return {
      ok: true, sbd, made, p1, p2, p3, warn, hw, cancelled, ids: idr,
      frame: F, marks, layout: L.name || 'std',
    };
  }

  const OMR = { findSheet, readSheet, grayOf, homography, apply };
  if (typeof module !== 'undefined') module.exports = OMR; else root.OMR = OMR;
})(typeof window !== 'undefined' ? window : globalThis);
