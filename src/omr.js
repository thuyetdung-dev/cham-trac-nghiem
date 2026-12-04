/* ===== Bộ đọc phiếu trắc nghiệm (OMR) – chạy hoàn toàn trên máy, không gửi ảnh đi đâu ===== */
(function (root) {
  const LDEF = (typeof module !== 'undefined') ? require('./layout.js') : root.LAYOUT;
  const LAYOUTS = [LDEF, LDEF.big].filter(Boolean);

  // ---------- tiện ích ảnh ----------
  // Lấy kênh đỏ: nét in màu hồng/đỏ gần như biến mất, nét bút chì / mực xanh / đen vẫn đậm.
  function grayOf(img, maxSide) {
    const { width: W, height: H, data } = img;
    const k = Math.max(1, Math.ceil(Math.max(W, H) / (maxSide || 1e9)));
    const w = Math.floor(W / k), h = Math.floor(H / k);
    const g = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let dy = 0; dy < k; dy++) {
        let p = ((y * k + dy) * W + x * k) * 4;
        for (let dx = 0; dx < k; dx++, p += 4) s += data[p];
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
      if (Math.min(bw, bh) < Math.max(5, long / 160) || Math.max(bw, bh) > long / 6) continue;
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
    const top = cand.slice(0, 14);
    let bestAll = null;
    for (const L of (opts.layout ? [opts.layout] : LAYOUTS)) {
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
        const vo = meanAt(G, po[0], po[1], 1.1 * pxmm), vw = meanAt(G, pw[0], pw[1], 1.1 * pxmm);
        const orientOk = vo < vw * 0.6;
        if (mids < 2 || !orientOk) continue;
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
    if (!best) return { ok: false, reason: 'Không xác định được 4 góc phiếu. Chụp thẳng, thấy đủ 4 ô vuông đen.', nCand: cand.length };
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
  function paperAt(G, x, y, half) {
    const { g, w, h } = G; const hist = new Uint32Array(256); let n = 0;
    const step = Math.max(1, Math.floor(half / 12));
    for (let yy = Math.max(0, Math.floor(y - half)); yy <= Math.min(h - 1, y + half); yy += step)
      for (let xx = Math.max(0, Math.floor(x - half)); xx <= Math.min(w - 1, x + half); xx += step) { hist[g[yy * w + xx]]++; n++; }
    let c = 0, t = n * 0.8;
    for (let v = 0; v < 256; v++) { c += hist[v]; if (c >= t) return Math.max(v, 30); }
    return 255;
  }

  // ---------- đọc toàn bộ phiếu ----------
  function readSheet(img, opts = {}) {
    const thr = opts.thr ?? 0.22;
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
    if (opts.refine !== false) {
      const base0 = P.map(q => dAt(q, q.x, q.y)).sort((a, c) => a - c)[Math.floor(P.length * 0.4)];
      for (const [R, st] of [[1.25, 0.25], [0.8, 0.2], [0.5, 0.15]]) {
        const found = [];
        for (const q of P) {
          const cx = q.x + q.ox, cy = q.y + q.oy, rr = R * q.b.r * q.s, step = Math.max(0.6, st * q.b.r * q.s);
          let best = -1, bx = 0, by = 0;
          for (let dy = -rr; dy <= rr + 1e-6; dy += step) for (let dx = -rr; dx <= rr + 1e-6; dx += step) {
            if (dx * dx + dy * dy > rr * rr) continue;
            const v = dAt(q, cx + dx, cy + dy); if (v > best) { best = v; bx = dx; by = dy; }
          }
          // chỉ tin ô tô đậm rõ, và tâm đậm nhất nằm bên trong vùng dò (không phải vệt ô bên cạnh ở mép)
          if (best - base0 > Math.max(0.3, 2 * thr) && Math.hypot(bx, by) < 0.8 * rr) found.push({ q, ex: q.ox + bx, ey: q.oy + by });
        }
        if (found.length < 3) break;
        const wmed = (arr) => { arr.sort((a, c) => a[0] - c[0]); const tot = arr.reduce((t, a) => t + a[1], 0); let c = 0; for (const a of arr) { c += a[1]; if (c >= tot / 2) return a[0]; } return 0; };
        for (const q of P) {
          const ax = [], ay = [];
          for (const f of found) {
            const dd = Math.hypot(f.q.b.x - q.b.x, f.q.b.y - q.b.y); if (dd > 30) continue;
            const w = Math.exp(-dd * dd / (2 * 9 * 9)) + 1e-3; ax.push([f.ex, w]); ay.push([f.ey, w]);
          }
          if (ax.length >= 2) { q.ox = wmed(ax); q.oy = wmed(ay); }
          else { q.ox = wmed(found.map(f => [f.ex, 1])); q.oy = wmed(found.map(f => [f.ey, 1])); }
          const lim = 1.4 * q.b.r * q.s, n = Math.hypot(q.ox, q.oy); if (n > lim) { q.ox *= lim / n; q.oy *= lim / n; }
        }
      }
    }
    for (const q of P) {
      const x = q.x + q.ox, y = q.y + q.oy, d = dAt(q, x, y), b = q.b;
      marks[b.id] = { x: x / sc, y: y / sc, r: b.r * q.s / sc, d };
      (groups[b.g] = groups[b.g] || []).push(d);
    }
    // trừ nền của nhóm (đa số ô để trống)
    // Nền mỗi nhóm lấy ở mức thấp, và không được cao hơn nền chung của cả phiếu quá nhiều:
    // nhóm nhỏ (Phần II: 8 ô) mà học sinh tô nhiều ô (tô cả Đ lẫn S) thì phân vị 40% rơi vào ô đã tô
    // → trước đây cả câu bị đọc thành trống.
    const all = Object.values(groups).flat().sort((x, y) => x - y), gBase = all[Math.floor(all.length * 0.4)];
    const base = {};
    for (const g in groups) { const a = groups[g].slice().sort((x, y) => x - y); base[g] = Math.min(a[Math.floor(a.length * 0.4)], a[Math.floor(a.length * 0.25)], gBase + 0.08); }
    for (const b of L.bubbles) { const m = marks[b.id]; m.s = m.d - base[b.g]; m.on = m.s > thr; }

    // chọn trong một tập ô: trả về chỉ số ô được tô (bỏ vết tẩy mờ)
    const pick = (ids) => {
      const ss = ids.map(id => marks[id].s);
      const on = ids.map((id, i) => i).filter(i => ss[i] > thr).sort((a, b) => ss[b] - ss[a]);
      if (on.length > 1 && ss[on[0]] >= 2.2 * ss[on[1]]) { for (const i of on.slice(1)) marks[ids[i]].on = false; return [on[0]]; }
      return on.sort((a, b) => a - b);
    };
    const digits = (pre, ncol) => {
      let s = '';
      for (let c = 0; c < ncol; c++) {
        const ids = [...Array(10).keys()].map(d => `${pre}_${c}_${d}`);
        const on = pick(ids);
        s += on.length === 1 ? String(on[0]) : on.length === 0 ? '_' : '?';
      }
      return s;
    };
    const sbd = digits('sbd', 6), made = digits('made', 3);
    const p1 = [];
    for (let q = 0; q < 12; q++) p1.push(pick([0, 1, 2, 3].map(j => `p1_${q}_${j}`)).map(j => 'ABCD'[j]).join(''));
    const p2 = [];
    for (let q = 0; q < 4; q++) {
      const row = [];
      for (let i = 0; i < 4; i++) {
        const on = pick([`p2_${q}_${i}_T`, `p2_${q}_${i}_F`]);
        row.push(on.length === 1 ? (on[0] === 0 ? 'Đ' : 'S') : on.length === 0 ? '' : 'X');
      }
      p2.push(row);
    }
    const p3 = [];
    for (let q = 0; q < 6; q++) {
      let s = '';
      for (let j = 0; j < 4; j++) {
        const ids = [], syms = [];
        for (let k = 0; k < 12; k++) { const id = `p3_${q}_${j}_${k}`; if (L.byId[id]) { ids.push(id); syms.push(L.P3_SYM[k]); } }
        const on = pick(ids);
        if (on.length === 1) s += syms[on[0]] === '−' ? '-' : syms[on[0]];
        else s += on.length > 1 ? '?' : '_';
      }
      // bỏ cột trống ở đầu/cuối; cột trống ở giữa giữ '_' để báo sai và giáo viên kiểm tra
      p3.push(s.replace(/^_+|_+$/g, ''));
    }
    const warn = [];
    if (!F.orientOk) warn.push('Không thấy ô chỉ hướng – kiểm tra phiếu có bị ngược không');
    if (F.mids < 2) warn.push('Thiếu ô neo giữa mép – độ chính xác có thể giảm');
    return {
      ok: true, sbd, made, p1, p2, p3, warn,
      frame: F, marks, layout: L.name || 'std',
    };
  }

  const OMR = { findSheet, readSheet, grayOf, homography, apply };
  if (typeof module !== 'undefined') module.exports = OMR; else root.OMR = OMR;
})(typeof window !== 'undefined' ? window : globalThis);
