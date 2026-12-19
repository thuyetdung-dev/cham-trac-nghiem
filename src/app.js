/* ===== Chấm trắc nghiệm – Tổ Toán THPT Phan Đăng Lưu ===== */
(function () {
  'use strict';
  const L = window.LAYOUT, OMR = window.OMR;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  // Làm tròn điểm đến 2 chữ số thập phân theo quy định nhập điểm: 0,125 → 0,13; 9,875 → 9,88.
  // Bỏ sai số dấu phẩy động trước (0,1 + 0,2 = 0,30000000000000004), rồi làm tròn theo chữ số thập phân.
  const roundN = (x, d) => { const v = Math.round(Number(x) * 1e6) / 1e6; return Number.isFinite(v) ? Number(Math.round(Number(Math.abs(v) + 'e' + d)) + 'e-' + d) * Math.sign(v) || 0 : 0; };
  const round2 = x => roundN(x, 2);
  const dpOf = b => b?.cfg?.dp === 1 ? 1 : 2;   // tổng điểm: 2 chữ số (mặc định) hoặc 1 chữ số thập phân
  const fmt = x => round2(x).toString().replace('.', ',');
  const digitsOnly = (value, pattern) => {
    const s = String(value ?? '').trim();
    return pattern.test(s) ? s : '';
  };
  const normSbd = s => digitsOnly(s, /^[0-9]{1,8}$/).replace(/^0+(?=[0-9])/, '');
  // SBD hiển thị / in / xuất luôn đủ 8 chữ số (thêm 0 ở đầu): 121101 → 00121101 (khớp phiếu Bộ GD&ĐT 2025)
  const sbd8 = v => { const t = String(v ?? '').trim(); return /^[0-9]{1,8}$/.test(t) ? t.padStart(8, '0') : t; };
  // đưa SBD trong danh sách về đúng số cột tô của phiếu (bỏ các số 0 thừa ở đầu): 00121101 → 121101 khi phiếu có 6 cột
  const fitCode = (c, n) => { let t = String(c).padStart(n, '0'); while (t.length > n && t[0] === '0') t = t.slice(1); return t; };
  const cleanMade = s => digitsOnly(s, /^[0-9]{1,4}$/);
  // khoá nhận bài: SBD (phiếu có SBD) hoặc Số phách + STT (phiếu có phách không SBD)
  const normPhach = s => String(s ?? '').replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
  const gkey = x => { const k = normSbd(x?.sbd); return k && x.phach ? 'P' + normPhach(x.phach) + '-' + k : k; };
  // ---------------- loại phiếu của đợt chấm ----------------
  // 'pdl'  : phiếu in từ app (12 · 4 · 6, SBD 6 số, mã đề 3 số)
  // 'bgd'  : Phiếu trả lời trắc nghiệm của Bộ GD&ĐT (40 · 8 · 6, SBD 8 số, mã đề 4 số)
  // 'bgdp' : mẫu có phách 2 mặt (bố cục như phiếu Bộ, không có ô tô SBD) – mỗi đợt là một phòng thi
  //          (một số phách), bài phân biệt bằng số thứ tự app tự đánh theo thứ tự chấm
  const sheetOf = b => ['bgd', 'bgdp', 'pdlp'].includes(b?.cfg?.sheet) ? b.cfg.sheet : 'pdl';
  const isBgd = b => ['bgd', 'bgdp'].includes(sheetOf(b));
  const isStt = b => ['bgdp', 'pdlp'].includes(sheetOf(b));
  const SHEET_NAME = { pdl: 'Phiếu in từ app (12 · 4 · 6)', pdlp: 'Phiếu có phách KHÔNG SBD in từ app (12 · 4 · 6, mã đề 4 số; A4 hoặc A3)', bgd: 'Phiếu của Bộ GD&ĐT (40 · 8 · 6, SBD 8 số, mã đề 4 số – mẫu 2025 và mẫu cũ)', bgdp: 'Phiếu có phách 2 mặt (40 · 8 · 6, mã đề 4 số, không có SBD)' };
  const nmaxOf = b => isBgd(b) ? { n1: 40, n2: 8, n3: 6 } : { n1: 12, n2: 4, n3: 6 };
  const layOfRec = rec => (rec && L.byName[rec.lay]) || L;
  // bố cục để lưu vết tô: mẫu khổ lớn dùng chung mã ô và thứ tự với mẫu thường nên lưu như mẫu thường
  const layOfRead = r => ['bgd', 'bgd25', 'std4', 'std4p'].includes(r.layout) ? L.byName[r.layout] : L;
  // mọi đợt đều nhận đủ các mẫu (phiếu in từ app 3/4 số, khổ lớn, phiếu Bộ); loại phiếu của đợt chỉ quyết định số câu tối đa và cách đánh STT
  const readOpts = b => ({ layouts: isBgd(b) ? [L.bgd25, L.bgd, L, L.big, L.std4, L.std4p] : [L, L.big, L.std4, L.std4p, L.bgd25, L.bgd] });
  const idLabel = b => isStt(b) ? 'STT' : 'SBD';
  // nhãn nhận dạng bài: phiếu có phách không SBD → "Phách 4852 · STT 05"
  const idText = (b, r) => r && r.lay === 'std4p' ? `Phách ${r.phach || '?'} · STT ${r.sbd || '_'}` : idLabel(b) + ' ' + (r && r.sbd || '_');
  // SBD học sinh tô trên phiếu khi đợt đánh STT (mẫu có phách): phiếu Bộ phải đủ 8 số, phiếu in từ app chỉ cần có số
  const readSbdOf = r => (['bgd', 'bgd25'].includes(r.layout) ? /^[0-9]{8}$/.test(r.sbd) : /[0-9]/.test(r.sbd || '')) ? r.sbd : '';
  // SBD thật của bài (để tra danh sách học sinh) và số thứ tự bài trong đợt
  const realSbd = (b, r) => isStt(b) ? (r?.sbdRead || '') : (r?.sbd || '');
  function sttRank(b) {
    const m = new Map();
    RES.filter(r => r.batchId === b.id).sort((x, y) => x.time - y.time).forEach((r, i) => m.set(r.id, String(i + 1).padStart(2, '0')));
    return m;
  }
  const sttOf = (b, r, rank) => !r ? '' : isStt(b) ? (r.sbd || '') : ((rank || sttRank(b)).get(r.id) || '');
  // cột nhận dạng khi xuất bảng điểm: 'sbd' | 'both' | 'stt'
  const ID_MODES = { sbd: 'Số báo danh', both: 'Số báo danh + số thứ tự bài', stt: 'Số thứ tự bài' };
  // đợt phiếu có phách KHÔNG SBD (in từ app): bảng điểm luôn ghi Số phách + STT
  const isPhach = b => sheetOf(b) === 'pdlp' || RES.some(r => r.batchId === b?.id && r.lay === 'std4p');
  const idMode = b => isPhach(b) ? 'phach' : ID_MODES[b?.cfg?.idCols] ? b.cfg.idCols : isStt(b) ? (RES.some(r => r.batchId === b.id && r.sbdRead) ? 'both' : 'stt') : 'sbd';
  const idHead = b => ({ sbd: ['Số báo danh'], both: ['Số báo danh', 'STT bài'], stt: ['STT bài'], phach: ['Số phách', 'STT'] })[idMode(b)];
  const idVals = (b, r, rank, sbdFallback = '') => {
    if (idMode(b) === 'phach') return [r ? r.phach || '' : '', r ? r.sbd || '' : ''];
    const sb = sbd8(r ? realSbd(b, r) : sbdFallback), st = sttOf(b, r, rank);
    return ({ sbd: [sb], both: [sb, st], stt: [st] })[idMode(b)];
  };
  // nhóm bài theo SBD thật; một SBD có nhiều nhóm = trùng SBD (đợt đánh STT: học sinh tô nhầm SBD của bạn)
  function groupsByReal(b, groups = paperGroups(b, RES)) {
    const m = new Map();
    for (const gr of groups.values()) {
      const k = normSbd(realSbd(b, gr.paper || gr.records[0]));
      if (!k) continue;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(gr);
    }
    return m;
  }
  const dupNote = (b, grs, rank) => 'Trùng SBD: bài ' + grs.map(g => sttOf(b, g.paper || g.records[0], rank) || '?').sort((x, y) => x - y).join(', ');
  // thứ tự dòng khi xuất: theo SBD nếu chỉ xuất SBD, còn lại theo số thứ tự bài
  function sortForExport(b, list) {
    const rank = sttRank(b), num = v => Number(normSbd(v) || Infinity), np = v => Number(normPhach(v) || Infinity);
    // phiếu có phách không SBD: theo Số phách rồi STT
    if (idMode(b) === 'phach') return list.slice().sort((x, y) => np(x.phach) - np(y.phach) || num(x.sbd) - num(y.sbd));
    // phiếu có SBD: LUÔN theo số báo danh (giáo viên chấm lộn xộn, không theo danh sách lớp)
    if (!isStt(b)) return list.slice().sort((x, y) => num(realSbd(b, x)) - num(realSbd(b, y)) || x.time - y.time);
    return list.slice().sort(idMode(b) === 'sbd' ? (x, y) => num(realSbd(b, x)) - num(realSbd(b, y)) : (x, y) => num(sttOf(b, x, rank)) - num(sttOf(b, y, rank)));
  }
  const idName = b => isStt(b) ? 'Số thứ tự' : 'Số báo danh';
  const BIDXS = new Map();
  const bidx = lay => { if (!BIDXS.has(lay)) BIDXS.set(lay, Object.fromEntries(lay.bubbles.map((bb, i) => [bb.id, i]))); return BIDXS.get(lay); };

  // ---------------- lưu trữ (IndexedDB) ----------------
  let db;
  function openDB(name) {
    imgCache.clear();
    if (db) { try { db.close(); } catch (e) { } db = null; }
    return new Promise((ok, no) => {
      const rq = indexedDB.open(name, 1);
      rq.onupgradeneeded = () => {
        const d = rq.result;
        d.createObjectStore('kv');
        const s = d.createObjectStore('res', { keyPath: 'id' });
        s.createIndex('batch', 'batchId');
      };
      rq.onsuccess = () => { db = rq.result; ok(); };
      rq.onerror = () => no(rq.error);
    });
  }
  const tx = (st, mode, fn) => new Promise((ok, no) => {
    const t = db.transaction(st, mode); const s = t.objectStore(st); const r = fn(s);
    t.oncomplete = () => ok(r && r.result); t.onabort = () => no(t.error || new Error('Giao dịch lưu trữ bị huỷ'));
  });
  const kvGet = k => tx('kv', 'readonly', s => s.get(k));
  const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));
  const resPut = r => tx('res', 'readwrite', s => s.put(r));
  const resDel = id => tx('res', 'readwrite', s => s.delete(id));
  const resOfBatch = bid => tx('res', 'readonly', s => s.index('batch').getAll(bid));
  const resAll = () => tx('res', 'readonly', s => s.getAll());
  function readOtherDB(name) {   // đọc dữ liệu cũ (không đăng nhập) để chuyển vào tài khoản
    return new Promise(ok => {
      const rq = indexedDB.open(name, 1);
      rq.onupgradeneeded = () => { const d = rq.result; d.createObjectStore('kv'); d.createObjectStore('res', { keyPath: 'id' }).createIndex('batch', 'batchId'); };
      rq.onerror = () => ok(null);
      rq.onsuccess = () => {
        const d = rq.result, t = d.transaction(['kv', 'res'], 'readonly');
        const a = t.objectStore('kv').get('state'), b = t.objectStore('res').getAll();
        t.oncomplete = () => { d.close(); ok({ state: a.result, res: b.result || [] }); };
        t.onerror = () => { d.close(); ok(null); };
      };
    });
  }

  // ---------------- trạng thái ----------------
  const freshState = () => ({
    batches: [], cur: null, deleted: [],
    set: { thr: 0.22, school: 'TRƯỜNG THPT PHAN ĐĂNG LƯU', autoNext: true, sound: true, upd: 0 },
  });
  let S = freshState();
  let RES = [];                 // kết quả của đợt đang mở
  let view = 'home', tab = 'quet', rsAll = false, keyIdx = 0, resSort = 'new', reviewOnly = false, stuFilter = '', lastResult = null;
  const save = (what) => {
    if (what === 'set') S.set.upd = Date.now();
    else if (view === 'batch' && B()) B().upd = Date.now();
    const saved = kvSet('state', S);
    saved.catch(e => toast('Lỗi lưu: ' + e.message));
    schedulePush();
    return saved;
  };
  const APP_BUILD = 'v100';
  const B = () => S.batches.find(b => b.id === S.cur);
  // ---- nhắc tải bảng điểm / ảnh phiếu sau mỗi phòng thi (ghi nhận trên từng thiết bị) ----
  const expKey = id => 'tn_exp_' + id, lastKey = id => 'tn_last_' + id;
  const exportedAt = id => +(LS.get(expKey(id)) || 0);
  const lastGradedAt = id => +(LS.get(lastKey(id)) || 0);
  function noteGraded(id, time) { if (time > lastGradedAt(id)) LS.set(lastKey(id), String(time)); }
  function markExported(id) { if (id) LS.set(expKey(id), String(Date.now())); }
  const needExport = id => lastGradedAt(id) > exportedAt(id);
  function exportReminderHTML(b) {
    if (!b || !RES.length) return '';
    const exp = exportedAt(b.id), n = RES.filter(r => isGraded(r) && (r.gradedAt || r.time) > exp).length;
    if (!n) return '';
    return `<div class="warnbox remind"><b>📥 Có ${n} bài chấm chưa tải về máy.</b><br>
      Chấm xong mỗi phòng thi (mỗi lớp), thầy cô nhớ <b>tải bảng điểm và ảnh phiếu</b> để lưu hồ sơ${cloudOn() ? '' : ' – <b>đang dùng không đăng nhập nên dữ liệu chỉ nằm trên máy này</b>, xoá dữ liệu trình duyệt là mất'}.
      <div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="exportres">⬇ Bảng điểm Excel</button><button class="btn sm pri" data-act="printscores">👁 Xem · In bảng điểm PDF</button>${idMode(b) === 'phach' ? '<button class="btn sm pri" data-act="phieucham" style="background:#b91c1c;border-color:#b91c1c">📋 Phiếu chấm theo phòng</button>' : ''}<button class="btn sm" data-act="zipmarked">🖍 Ảnh đã chấm (đúng/sai)</button></div></div>`;
  }

  const emptyKey = (b = B()) => { const M = nmaxOf(b); return { p1: Array(M.n1).fill(''), p2: [...Array(M.n2)].map(() => ['', '', '', '']), p3: Array(M.n3).fill('') }; };
  // đáp án cũ (12 · 4 · 6) mở rộng đủ số câu của phiếu Bộ
  function padKey(b, k) {
    if (!k) return k;
    const M = nmaxOf(b);
    while (k.p1.length < M.n1) k.p1.push('');
    while (k.p2.length < M.n2) k.p2.push(['', '', '', '']);
    while (k.p3.length < M.n3) k.p3.push('');
    return k;
  }
  function newBatch(name) {
    const b = { id: uid(), name: name || ('Đợt ' + (S.batches.length + 1)), created: Date.now(), upd: Date.now(), keys: {}, students: [], cfg: { n1: 12, n2: 4, n3: 6, pts1: 0.25, pts2: 1, pts3: 0.5, p2mode: 'qc' } };
    S.batches.unshift(b); save(); return b;
  }

  // ---------------- chấm điểm ----------------
  const n2 = s => String(s ?? '').trim().replace(/−/g, '-').replace(/,/g, '.');
  const DECIMAL = /^-?[0-9]+(?:[.][0-9]+)?$/;
  function numEq(a, b) {
    const x = n2(a), y = n2(b);
    return DECIMAL.test(x) && DECIMAL.test(y) && Number.isFinite(+x) && Number.isFinite(+y) && Math.abs(+x - +y) < 1e-9;
  }
  function keyFor(b, made) {
    const m = cleanMade(made);
    if (!m) return null;
    if (Object.hasOwn(b.keys, m)) return { k: b.keys[m], code: m };
    const hits = Object.keys(b.keys).filter(c => /^[0-9]+$/.test(c) && Number(c) === Number(m));
    if (hits.length === 1) return { k: b.keys[hits[0]], code: hits[0] };
    return null;
  }
  const tlMax = b => Math.max(0, +b.cfg?.tlMax || 0);
  const tlOn = b => tlMax(b) > 0;
  // khoá điểm tự luận: phiếu có SBD → SBD; phiếu có phách không SBD → Số phách + STT ("P4852-5"), tránh ghép nhầm 2 phách cùng STT
  const tlKey = x => { const s = String(x ?? '').trim(); return /^P\d*-\d+$/.test(s) ? s : normSbd(s); };
  const tlOf = (b, k) => { const v = b.tl?.[tlKey(k)]; return typeof v === 'number' && isFinite(v) ? v : undefined; };
  function tlOfRec(b, r) {
    let v = tlOf(b, gkey(r));
    if (v === undefined && r && r.phach) {   // dữ liệu cũ lưu theo STT: chỉ dùng khi STT đó không trùng ở phách khác
      const n = normSbd(r.sbd), clash = RES.some(x => x.batchId === b.id && x.id !== r.id && normSbd(x.sbd) === n && normPhach(x.phach) !== normPhach(r.phach));
      if (!clash) v = tlOf(b, n);
    }
    return v;
  }
  // Số câu dùng của từng phần (phiếu in có tối đa 12 · 4 · 6 câu; câu ngoài số này bỏ qua, không tính điểm)
  const NMAX = { n1: 12, n2: 4, n3: 6 };
  const nPart = (b, p) => { const M = nmaxOf(b), v = b?.cfg?.[p]; return Number.isInteger(v) ? Math.min(M[p], Math.max(0, v)) : NMAX[p]; };
  const nums = b => ({ n1: nPart(b, 'n1'), n2: nPart(b, 'n2'), n3: nPart(b, 'n3') });
  const keyMax = b => {
    const N = nums(b);
    return N.n1 * b.cfg.pts1 + N.n2 * b.cfg.pts2 + N.n3 * b.cfg.pts3;
  };
  function missingKey(b, k) {
    if (!k) return [];
    const N = nums(b), missing = [];
    for (let q = 0; q < N.n1; q++) {
      if (!k.p1[q] && Object.hasOwn(b.cfg, 'n1')) missing.push(`Câu I.${q + 1}`);
    }
    for (let q = 0; q < N.n2; q++) {
      const row = k.p2[q] || [];
      const absent = [...'abcd'].filter((_, i) => !['Đ', 'S'].includes(row[i]));
      if (absent.length && (Object.hasOwn(b.cfg, 'n2') || row.some(Boolean))) {
        missing.push(`Câu II.${q + 1} (ý ${absent.join(', ')})`);
      }
    }
    for (let q = 0; q < N.n3; q++) {
      const value = n2(k.p3[q]);
      if ((value || Object.hasOwn(b.cfg, 'n3')) && (!DECIMAL.test(value) || !Number.isFinite(+value))) missing.push(`Câu III.${q + 1}`);
    }
    return missing;
  }
  function incompleteNotice(code, missing) {
    return missing.length ? `<div class="warnbox"><b>Đáp án chưa hoàn tất · Mã đề ${esc(code)}</b><br>
      Kiểm tra ${missing.join(' · ')}. Điểm chỉ là tạm tính.</div>` : '';
  }
  function keyNotices(b) {
    return Object.keys(b.keys).sort().map(c => incompleteNotice(c, missingKey(b, b.keys[c]))).join('');
  }
  function readingIssues(r, b) {
    const N = nums(b), issues = [...(r.warn || [])];
    r.p1.slice(0, N.n1).forEach((v, q) => { if (v.length > 1) issues.push(`Câu I.${q + 1}: tô nhiều ô`); });
    r.p2.slice(0, N.n2).forEach((row, q) => row.forEach((v, i) => { if (v === 'X') issues.push(`Câu II.${q + 1}${'abcd'[i]}: tô cả Đ và S`); }));
    r.p3.slice(0, N.n3).forEach((v, q) => { if (v && !DECIMAL.test(n2(v))) issues.push(`Câu III.${q + 1}: cần kiểm tra số đã tô`); });
    for (const kind of ['sbd', 'made']) {
      const f = r.hwFix && r.hwFix[kind];
      if (f) issues.push(`${hwLabel[kind]} ${r[kind]} lấy theo chữ viết tay (phần tô: ${f.read}) – cần xác nhận`);
      else if (hwConflict(r, kind)) issues.push(`${hwLabel[kind]} viết tay khác số đã tô`);
    }
    return issues;
  }
  const reviewSignature = (r, issues) => JSON.stringify([r.sbd, r.made, r.p1, r.p2, r.p3, issues]);
  const pendingReading = (r, issues) => issues.length > 0 && r.reviewedReading !== reviewSignature(r, issues);
  // ---- quy trình: 1 Quét ảnh → 2 Rà soát → 3 Chấm bài → 4 Kết quả ----
  // Bài quét từ ảnh (chọn ảnh có sẵn, chụp ảnh, Google Drive) có graded === false cho tới khi bấm "Chấm bài".
  // Bài chấm bằng camera và bài chấm từ bản cũ không có cờ này nên vẫn tính là đã chấm.
  const isGraded = r => r.graded !== false;
  const FAILED = new Map();   // ảnh không đọc được trong phiên làm việc: batchId → [{ name, reason, url }]
  function preIssues(b, r, groups) {
    const out = [], group = groups && groups.get(gkey(r));
    if (!normSbd(r.sbd)) out.push(isStt(b) ? 'Chưa có số thứ tự bài' : noSbd(r) ? 'Không có số báo danh' : 'Số báo danh đọc chưa đủ');
    if (r.idCheck) out.push('Cần kiểm tra Số phách / STT');
    if (group && group.needsChoice) out.push('Trùng ' + idName(b) + ' với bài khác');
    if (!cleanMade(r.made)) out.push('Không tô mã đề');
    else if (Object.keys(b.keys).length && !keyFor(b, r.made)) out.push('Mã đề ' + r.made + ' chưa có đáp án');
    const iss = readingIssues(r, b);
    if (pendingReading(r, iss)) out.push(...iss);
    return out;
  }
  // lưu ý không chặn việc chấm (SBD đủ số nhưng không có trong danh sách)
  function preNotes(b, r) {
    if (isStt(b) || r.lay === 'std4p' || !b.students.length || !normSbd(r.sbd)) return [];
    return studentOf(b, realSbd(b, r)) ? [] : [idName(b) + ' ' + r.sbd + ' không có trong danh sách'];
  }
  function reviewList(b = B()) {
    const groups = paperGroups(b, RES);
    return RES.filter(r => !isGraded(r)).map(r => ({ r, iss: preIssues(b, r, groups) })).filter(x => x.iss.length);
  }
  const flowHTML = step => `<div class="flow">${['1 · Quét ảnh', '2 · Rà soát', '3 · Chấm bài', '4 · Kết quả'].map((t, i) =>
    `<span data-tab="${['quet', 'rs', 'cham', 'res'][i]}" style="cursor:pointer" class="${i + 1 === step ? 'on' : ''}">${t}</span>`).join('<span style="background:none;padding:4px 0">›</span>')}</div>`;
  const P2QC = [0, 0.1, 0.25, 0.5, 1];
  function grade(r, b) {
    const cfg = b.cfg, kf = keyFor(b, r.made), N = nums(b);
    const g = { has: !!kf, code: kf?.code, missing: missingKey(b, kf?.k), p1: 0, p2: 0, p3: 0, total: 0, max: 0, c1: [], c2: [], c3: [], n1: 0, n3: 0 };
    if (!kf) return g;
    const k = kf.k, NM = nmaxOf(b);
    for (let q = 0; q < NM.n1; q++) {
      const key = q < N.n1 ? k.p1[q] || '' : '', ans = r.p1[q] || '';
      if (!key) { g.c1.push(null); continue; }
      g.max += cfg.pts1;
      const ok = key.length === 4 || (ans.length === 1 && key.includes(ans));
      g.c1.push(ok); if (ok) { g.p1 += cfg.pts1; g.n1++; }
    }
    for (let q = 0; q < NM.n2; q++) {
      const kr = q < N.n2 ? k.p2[q] || [] : [], ar = r.p2[q] || [];
      if (!kr.some(Boolean)) { g.c2.push([null, null, null, null]); continue; }
      g.max += cfg.pts2;
      const cs = [0, 1, 2, 3].map(i => kr[i] ? ar[i] === kr[i] : null);
      const cnt = cs.filter(x => x === true).length;
      g.p2 += cfg.p2mode === 'even' ? cfg.pts2 * cnt / 4 : cfg.pts2 * P2QC[cnt];
      g.c2.push(cs);
    }
    for (let q = 0; q < NM.n3; q++) {
      const key = q < N.n3 ? k.p3[q] ?? '' : '';
      if (!String(key).trim()) { g.c3.push(null); continue; }
      g.max += cfg.pts3;
      const ok = numEq(r.p3[q], key);
      g.c3.push(ok); if (ok) { g.p3 += cfg.pts3; g.n3++; }
    }
    const R = round2, raw = g.p1 + g.p2 + g.p3, dp = dpOf(b);
    g.tn = R(raw); g.total = roundN(raw, dp);
    g.p1 = R(g.p1); g.p2 = R(g.p2); g.p3 = R(g.p3); g.max = R(g.max);
    g.has = g.c1.some(x => x !== null) || g.c2.some(row => row.some(x => x !== null)) || g.c3.some(x => x !== null);
    if (g.missing.length) g.max = R(keyMax(b));
    if (tlOn(b)) {   // Phần IV tự luận: giáo viên nhập điểm theo số báo danh
      const tl = tlOfRec(b, r);
      g.tl = tl ?? null; g.tlMissing = tl == null;
      g.max = R(g.max + tlMax(b)); g.total = roundN(raw + (tl || 0), dp);
    }
    return g;
  }
  const studentOf = (b, sbd) => { const n = normSbd(sbd); return n ? b.students.find(s => normSbd(s.sbd) === n) : null; };

  // ---------------- xử lý ảnh ----------------
  function loadImage(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error('Không đọc được ảnh')); };
      im.src = url;
    });
  }
  function toCanvas(src, w, h, maxSide) {
    const k = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  const resSig = (x, b = B()) => {
    const sbd = isStt(b) ? (x.phach ? gkey(x) : '#') : normSbd(x.sbd), made = cleanMade(x.made);
    return sbd && made ? JSON.stringify([sbd, Number(made), x.p1, x.p2, x.p3]) : null;
  };
  // số thứ tự tiếp theo trong phòng (mẫu có phách, không có SBD)
  const nextStt = (batchId, phach) => String(1 + RES.filter(x => x.batchId === batchId && normPhach(x.phach) === normPhach(phach)).reduce((m, x) => Math.max(m, +normSbd(x.sbd) || 0), 0)).padStart(2, '0');
  // ---- nhận ra CÙNG MỘT PHIẾU bị quét nhiều lần (v89) ----
  // 1) cùng tệp ảnh: dấu vân tay SHA-1 của tệp; 2) chụp lại cùng phiếu: mẫu ô đã tô (kể cả SBD, mã đề) gần như trùng khớp.
  // Trước đây chỉ so kết quả đọc nên khi bộ đọc cập nhật / phiếu đã sửa tay thì cùng một ảnh vẫn bị nhận thêm lần nữa.
  async function fileHash(f) {
    try { const d = await crypto.subtle.digest('SHA-1', await f.arrayBuffer()); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch (e) { return ''; }
  }
  function sameSheet(a, c) {
    if (!a || !c || a.id === c.id) return false;
    if (a.fh && c.fh && a.fh === c.fh) return true;
    const m = a.marks, n = c.marks;
    if (!m || !n || m.length !== n.length || (a.lay || '') !== (c.lay || '')) return false;
    // ô SBD + mã đề phải giống hệt và SBD phải được tô (phiếu không có ô SBD thì không dùng cách này:
    // 2 em cùng phòng làm đúng hết cùng mã đề sẽ có mẫu tô giống nhau)
    const ids = layOfRec(a).bubbles.map(x => x.id);
    let d = 0, sbdOn = 0, on = 0;
    for (let i = 0; i < m.length; i++) {
      const id = ids[i] || '', diff = !!m[i][3] !== !!n[i][3];
      if (/^(sbd|made)_/.test(id)) { if (diff) return false; if (id.startsWith('sbd_') && m[i][3]) sbdOn++; }
      else if (diff && ++d > 2) return false;
      if (m[i][3]) on++;
    }
    return sbdOn >= 5 && on >= 12;
  }
  // các bài cần xoá để mỗi phiếu chỉ còn 1 bài: giữ phiếu chính thức > đã chấm > đã sửa tay > quét trước
  function dupIds(list, b) {
    const keep = [], del = [];
    const rank = r => [b && b.official?.[gkey(r)]?.id === r.id ? 0 : 1, isGraded(r) ? 0 : 1, r.edited ? 0 : 1, r.time];
    const cmp = (x, y) => { const p = rank(x), q = rank(y); for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i] - q[i]; return 0; };
    list.slice().sort(cmp).forEach(r => {
      const sig = resSig(r, b);
      if (keep.some(k => sameSheet(k, r) || (sig && resSig(k, b) === sig))) del.push(r.id); else keep.push(r);
    });
    return del;
  }
  async function gradeSource(src, w, h, batchId, review = false, fh = '') {
    if (S.cur !== batchId || view !== 'batch') throw new Error('Đợt chấm đã thay đổi');
    const c = toCanvas(src, w, h, 2400);
    const img = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    const bb = B();
    const r = OMR.readSheet(img, Object.assign({ thr: S.set.thr }, readOpts(bb)));
    if (!r.ok) return r;
    // phiếu có phách KHÔNG SBD: đợt chưa có bài thì tự chuyển sang loại phiếu này (đánh STT theo thứ tự chấm)
    if (r.layout === 'std4p' && !isStt(bb) && !RES.some(x => x.batchId === bb.id)) {
      bb.cfg.sheet = 'pdlp'; save(); toast('Phiếu không có số báo danh – app tự đánh STT theo thứ tự chấm');
    }
    const stt = isStt(bb) || r.layout === 'std4p';
    const sbdRead = stt ? readSbdOf(r) : '';
    if (stt) { r.sbd = ''; if (r.hw) r.hw.sbd = r.hw.sbd.map(() => null); }
    const c2 = toCanvas(c, c.width, c.height, 1400), k2 = c2.width / c.width;
    const blob = await new Promise(ok => c2.toBlob(ok, 'image/jpeg', 0.72));
    if (!blob) throw new Error('Không tạo được ảnh phiếu');
    if (S.cur !== batchId || view !== 'batch') throw new Error('Đợt chấm đã thay đổi');
    const lay = layOfRead(r);
    const marks = lay.bubbles.map(b => { const m = r.marks[b.id]; return [Math.round(m.x * k2 * 10) / 10, Math.round(m.y * k2 * 10) / 10, Math.round(m.r * k2 * 10) / 10, m.on ? 1 : 0]; });
    const rec = { id: uid(), batchId, time: Date.now(), sbd: r.sbd, made: r.made, p1: r.p1, p2: r.p2, p3: r.p3, warn: r.warn, cancelled: r.cancelled || [], marks, img: blob, edited: false };
    if (fh) rec.fh = fh;
    if (lay !== L) rec.lay = lay.name;
    if (r.hw) { rec.hw = compactHw(r.hw); try { hwFix(rec, B()); } catch (e) { } }
    if (stt && r.layout === 'std4p') {
      // phiếu có phách không SBD: nhận bài theo Số phách (dấu mực đỏ của hội đồng) + STT viết tay cạnh đó
      const ip = r.ids && r.ids.phach, is = r.ids && r.ids.stt;
      rec.phach = ip && ip.text ? ip.text : '';
      const okStt = is && /^[0-9]{1,3}$/.test(is.text) && +is.text > 0;
      rec.sbd = okStt ? is.text.padStart(2, '0') : '';
      rec.idConf = { phach: ip ? ip.conf : 0, stt: okStt ? is.conf : 0 };
      if (!rec.phach || rec.idConf.phach < 0.55 || rec.idConf.stt < 0.7) rec.idCheck = true;
      applyRoomPhach(rec, bb, ip && ip.text, ip ? ip.conf : 0);
    }
    const sig = resSig(rec, bb);
    const same = RES.find(x => x.batchId === batchId && sameSheet(x, rec)) || (sig && RES.find(x => x.batchId === batchId && resSig(x, bb) === sig));
    if (same) return { ok: true, dup: true, rec: same };
    if (stt) {
      if (!normSbd(rec.sbd)) rec.sbd = r.layout === 'std4p' ? nextStt(batchId, rec.phach) : nextStt(batchId);
      if (sbdRead) rec.sbdRead = sbdRead;
    }
    if (review) rec.graded = false;
    rec.synced = false;
    await resPut(rec);
    noteGraded(batchId, rec.time);
    if (S.cur === batchId && view === 'batch') RES.unshift(rec);
    syncRec(rec);
    return { ok: true, rec };
  }

  // lấy ảnh phiếu đã lưu trên kho (kho để Private nên phải kèm phiên đăng nhập)
  const imgCache = new Map();
  async function remoteImg(url) {
    if (imgCache.has(url)) return imgCache.get(url);
    let r;
    try { r = await fetch('/api/img?u=' + encodeURIComponent(url), { headers: CL.token ? { Authorization: 'Bearer ' + CL.token } : {} }); }
    catch (e) { throw new Error('Không tải được ảnh phiếu – kiểm tra mạng'); }
    if (!r.ok) { let m = ''; try { m = (await r.json()).error; } catch (_) { } throw new Error(m || 'Không tải được ảnh phiếu'); }
    const b = await r.blob(); if (imgCache.size > 60) imgCache.clear(); imgCache.set(url, b); return b;
  }

  // vẽ ảnh phiếu kèm vòng đánh dấu
  // Cắt ô Số phách | STT từ ảnh phiếu đã lưu: căn theo vị trí các ô tròn (phép biến đổi affine bình phương tối thiểu)
  async function drawIdCrop(canvas, rec) {
    const lay = layOfRec(rec), box = lay.idBoxes; if (!canvas || !box || !rec.marks) return;
    let bmp;
    if (rec.img) bmp = await createImageBitmap(rec.img);
    else if (rec.imgUrl) bmp = await createImageBitmap(await remoteImg(rec.imgUrl));
    else return;
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0];
    lay.bubbles.forEach((bb, i) => {
      const m = rec.marks[i]; if (!m) return; const v = [bb.x, bb.y, 1];
      for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) A[r][c] += v[r] * v[c]; bx[r] += v[r] * m[0]; by[r] += v[r] * m[1]; }
    });
    const solve = (M, y) => { const a = M.map((r, i) => [...r, y[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; for (let r = 0; r < 3; r++) if (r !== i) { const f = a[r][i] / a[i][i]; for (let c = i; c < 4; c++) a[r][c] -= f * a[i][c]; } } return a.map((r, i) => r[3] / r[i]); };
    const [a, b2, c] = solve(A, bx), [d, e, f] = solve(A, by);   // ảnh = (a x + b y + c, d x + e y + f)
    const X0 = box.phach[0] - 0.8, Y0 = -4.6, X1 = box.stt[2] + 0.8, Y1 = 13.6, S = 9;
    canvas.width = Math.round((X1 - X0) * S); canvas.height = Math.round((Y1 - Y0) * S);
    const ctx = canvas.getContext('2d'), det = a * e - b2 * d;
    // nghịch đảo: bố cục = M⁻¹(ảnh); canvas = S·(bố cục − gốc)
    const ia = e / det, ib = -b2 / det, ic = -d / det, id = a / det;
    const tx = -(ia * c + ib * f), ty = -(ic * c + id * f);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(S * ia, S * ic, S * ib, S * id, S * (tx - X0), S * (ty - Y0));
    ctx.drawImage(bmp, 0, 0); bmp.close();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  async function drawSheet(canvas, rec, b = B()) {
    const g = grade(rec, b), kf = isGraded(rec) ? keyFor(b, rec.made) : null, N = nums(b);
    let bmp;
    if (rec.img) bmp = await createImageBitmap(rec.img);
    else if (rec.imgUrl) bmp = await createImageBitmap(await remoteImg(rec.imgUrl));
    else { const e = new Error('Phiếu này không có ảnh trên máy này'); e.noImg = true; throw e; }
    if (!bmp.width) { bmp.width = bmp.naturalWidth; }
    // chỉ hiện vùng tô (cắt theo khung các ô)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const m of rec.marks) { x0 = Math.min(x0, m[0]); y0 = Math.min(y0, m[1]); x1 = Math.max(x1, m[0]); y1 = Math.max(y1, m[1]); }
    const pad = Math.max(x1 - x0, y1 - y0) * 0.09;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(bmp.width, x1 + pad); y1 = Math.min(bmp.height, y1 + pad);
    canvas.width = Math.round(x1 - x0); canvas.height = Math.round(y1 - y0);
    const ctx = canvas.getContext('2d');
    ctx.translate(-x0, -y0);
    ctx.drawImage(bmp, 0, 0);
    bmp.close();
    const lw = Math.max(2, (x1 - x0) / 320);
    const circ = (m, color, dash) => {
      ctx.beginPath(); ctx.setLineDash(dash ? [lw * 1.6, lw * 1.4] : []);
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.arc(m[0], m[1], m[2] * 1.25, 0, 7); ctx.stroke();
    };
    layOfRec(rec).bubbles.forEach((bb, i) => {
      const m = rec.marks[i], id = bb.id, p = id.split('_'), on = m[3] === 1;
      if (p[0] === 'sbd' || p[0] === 'made') { if (on && !(p[0] === 'sbd' && isStt(b))) circ(m, '#2563eb'); return; }
      if (+p[1] >= N[{ p1: 'n1', p2: 'n2', p3: 'n3' }[p[0]]]) return;   // câu không dùng
      if (!kf) { if (on) circ(m, '#7c3aed'); return; }
      const k = kf.k;
      if (p[0] === 'p1') {
        const q = +p[1], L1 = 'ABCD'[+p[2]], key = k.p1[q] || '';
        if (!key) { if (on) circ(m, '#7c3aed'); return; }
        if (on) circ(m, g.c1[q] ? '#16a34a' : '#dc2626');
        else if (!g.c1[q] && key.includes(L1) && key.length < 4) circ(m, '#16a34a', true);
      } else if (p[0] === 'p2') {
        const q = +p[1], it = +p[2], v = p[3] === 'T' ? 'Đ' : 'S', key = (k.p2[q] || [])[it];
        if (!key) { if (on) circ(m, '#7c3aed'); return; }
        if (on) circ(m, key === v ? '#16a34a' : '#dc2626');
        else if (key === v && (rec.p2[q] || [])[it] !== v) circ(m, '#16a34a', true);
      } else if (p[0] === 'p3') {
        const q = +p[1];
        if (on) circ(m, g.c3[q] ? '#16a34a' : g.c3[q] === null ? '#7c3aed' : '#dc2626');
      }
    });
  }


  // ================= TÀI KHOẢN & ĐỒNG BỘ =================
  const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } } };
  let savedUser;
  try { savedUser = JSON.parse(LS.get('tn_user') || 'null'); } catch (e) { }
  const CL = { token: LS.get('tn_tok'), user: savedUser, v: 0, status: 'idle', pend: 0 };
  const cloudOn = () => !!(CL.token && CL.user);
  const hashStr = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const dbNameFor = email => 'cham-tn-pdl-u-' + hashStr(String(email).toLowerCase());

  async function api(path, method = 'GET', body) {
    let r;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ctl && setTimeout(() => ctl.abort(), path === 'upload' ? 90000 : 45000);
    try {
      r = await fetch('/api/' + path, { signal: ctl?.signal, method, headers: Object.assign({ 'Content-Type': 'application/json' }, CL.token ? { Authorization: 'Bearer ' + CL.token } : {}), body: body ? JSON.stringify(body) : undefined });
    } catch (e) { clearTimeout(tm); const er = new Error(e.name === 'AbortError' ? 'Máy chủ phản hồi quá lâu – sẽ thử lại sau' : 'Không kết nối được máy chủ – kiểm tra mạng'); er.offline = true; throw er; }
    clearTimeout(tm);
    let j; try { j = await r.json(); } catch (e) { j = { error: 'Máy chủ không phản hồi đúng (' + r.status + ')' }; }
    if (!r.ok) { const e = new Error(j.error || ('Lỗi ' + r.status)); e.status = r.status; throw e; }
    return j;
  }
  function setStatus(st) { CL.status = st; const el = $('#syncSt'); if (el) el.innerHTML = statusHTML(); }
  function statusHTML() {
    if (!cloudOn()) return '';
    if (openConflicts().length) return '⚠ Cần xử lý xung đột đồng bộ';
    const p = CL.pend;
    if (CL.status === 'busy') return '⟳ Đang đồng bộ…';
    if (CL.status === 'off') return '⚠ Mất kết nối' + (p ? ` · ${p} bài chờ` : '');
    if (CL.status === 'err') return '⚠ Lỗi đồng bộ';
    return p ? `⟳ ${p} bài chờ gửi` : '☁ Đã đồng bộ';
  }
  function authFail(e) {
    if (e && e.status === 401 && cloudOn()) { toast(e.message, 5000); doLogout(true); return true; }
    if (e && e.offline) setStatus('off'); else setStatus('err');
    return false;
  }

  // So sánh với bản máy chủ đã nhận gần nhất, kể cả sau khi tải lại trang.
  const UNKNOWN = Symbol('chưa có bản đồng bộ');
  function sameValue(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k) && sameValue(a[k], b[k]));
  }
  const fromEntries = Object.fromEntries;
  const entries = Object.entries;
  const prop = (obj, key) => obj && Object.hasOwn(obj, key) ? obj[key] : undefined;
  const byCode = code => /^[0-9]+$/.test(code) ? String(Number(code)) : code;
  function groupEntries(list, indexOf) {
    const groups = new Map();
    for (const item of list) {
      const id = indexOf(item);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(item);
    }
    return fromEntries(groups);
  }
  function indexState(data) {
    const { upd, ...set } = data?.set || {};
    const batches = fromEntries((data?.batches || []).map(b => [b.id, {
      name: b.name,
      created: b.created,
      keys: groupEntries(entries(b.keys || {}), ([code]) => byCode(code)),
      students: groupEntries(b.students || [], s => normSbd(s.sbd) || s.sbd),
      cfg: b.cfg || {},
      official: b.official || {},
      tl: b.tl || {},
    }]));
    return { batches, set, deleted: [...new Set(data?.deleted || [])].sort() };
  }
  function packState(index, ...sources) {
    const previous = new Map();
    for (const data of sources) for (const b of data?.batches || []) {
      previous.set(b.id, Math.max(previous.get(b.id) || 0, b.upd || b.created || 0));
    }
    const batches = entries(index.batches).map(([id, b]) => ({
      id, ...b, upd: previous.get(id) || b.created,
      keys: fromEntries(Object.values(b.keys).flat()),
      students: Object.values(b.students).flat().sort((a, c) => Number(normSbd(a.sbd) || Infinity) - Number(normSbd(c.sbd) || Infinity)),
    }));
    batches.sort((a, b) => b.created - a.created || a.id.localeCompare(b.id));
    return { batches, deleted: index.deleted, set: { ...index.set, upd: Math.max(0, ...sources.map(data => data?.set?.upd || 0)) } };
  }
  // Lần đồng bộ đầu tiên trên một thiết bị (chưa có mốc so sánh, ví dụ ngay sau khi nâng cấp app):
  // gộp như cách cũ – mỗi đợt lấy bản sửa sau cùng – để không bắt giáo viên chọn hàng loạt mục.
  function legacyMerge(loc, rem) {
    if (!rem) return structuredClone(loc);
    const del = new Set([...(loc.deleted || []), ...(rem.deleted || [])]);
    const m = new Map();
    for (const b of [...(rem.batches || []), ...(loc.batches || [])]) {
      if (del.has(b.id)) continue;
      const o = m.get(b.id);
      if (!o || (b.upd || b.created || 0) > (o.upd || o.created || 0)) m.set(b.id, b);
    }
    const set = ((loc.set?.upd || 0) >= (rem.set?.upd || 0)) ? { ...rem.set, ...loc.set } : { ...loc.set, ...rem.set };
    return structuredClone({ batches: [...m.values()].sort((a, b) => b.created - a.created), deleted: [...del].slice(-500), set });
  }
  function mergeState(local, remote, baseline = UNKNOWN) {
    if (baseline === UNKNOWN) return { data: legacyMerge(local, remote), conflicts: [] };
    const l = indexState(local), r = indexState(remote);
    const base = baseline === UNKNOWN ? null : indexState(baseline);
    const conflicts = [];
    function choose(a, b, old, path) {
      if (sameValue(a, b)) return a;
      if (old === UNKNOWN) {
        if (a === undefined || b === undefined) return a ?? b;
      } else {
        if (sameValue(a, old)) return b;
        if (sameValue(b, old)) return a;
      }
      conflicts.push({ path, local: a, remote: b });
      return a;
    }
    function mergeFields(a, b, old, path, resolve = choose) {
      const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
      return fromEntries(keys.map(key => [
        key, resolve(prop(a, key), prop(b, key), old === UNKNOWN ? UNKNOWN : prop(old, key), [...path, key]),
      ]).filter(([, value]) => value !== undefined));
    }
    const deleted = [...new Set([...l.deleted, ...r.deleted])].sort();
    const removed = new Set(deleted);
    const batches = mergeFields(l.batches, r.batches, base?.batches ?? UNKNOWN, ['batches'], (a, b, old, path) => {
      if (removed.has(path[1])) return undefined;
      if (!a || !b) return a ?? b;
      return mergeFields(a, b, old ?? UNKNOWN, path, (left, right, previous, field) => {
        if (field[2] === 'created') return Math.min(left, right);
        if (field[2] === 'name') return choose(left, right, previous, field);
        return mergeFields(left, right, previous, field);
      });
    });
    // Lần nâng cấp đầu tiên chưa có mốc cho các cài đặt. Giữ bản đã chỉnh gần nhất.
    const set = base ? mergeFields(l.set, r.set, base.set, ['set'])
      : (remote?.set?.upd > (local.set?.upd || 0) ? { ...l.set, ...r.set } : { ...r.set, ...l.set });
    return { data: structuredClone(packState({ batches, deleted, set }, local, remote)), conflicts: structuredClone(conflicts) };
  }
  const cloudPart = () => ({ batches: S.batches, deleted: S.deleted, set: S.set });
  function useCloudPart(data) {
    S.batches = data.batches; S.deleted = data.deleted; S.set = { ...freshState().set, ...data.set };
    if (S.cur && !B()) { S.cur = null; if (view === 'batch') view = 'home'; }
  }
  const openConflicts = () => S.sync?.conflicts || [];
  const hasBatchConflict = b => openConflicts().some(c => c.path[0] === 'batches' && c.path[1] === b.id);
  let pushT = null, pushing = false, syncRequests = Promise.resolve();
  function queueStateSync(run) {
    const store = db, token = CL.token;
    const current = () => cloudOn() && db === store && CL.token === token;
    const task = syncRequests.then(async () => {
      if (!current()) return;
      try { await run(current); }
      catch (e) { if (current()) authFail(e); }
    });
    syncRequests = task;
    return task;
  }
  function schedulePush() {
    if (!cloudOn() || openConflicts().length) return;
    clearTimeout(pushT);
    pushT = setTimeout(pushState, 1200);
  }
  async function refreshState(current) {
    if (openConflicts().length) return;
    const r = await api('data');
    if (!current()) return;
    const before = cloudPart();
    const baseline = S.sync ? S.sync.base : UNKNOWN;
    const { data, conflicts } = mergeState(before, r.data, baseline);
    const changed = !sameValue(indexState(before), indexState(data));
    if (changed) useCloudPart(data);
    S.sync = { v: r.v, base: r.data, conflicts };
    CL.v = r.v;
    await kvSet('state', S);
    if (!current()) return;
    setStatus('ok');
    const active = document.activeElement;
    if (view !== 'login' && !document.querySelector('.modal') && !$('#cam') &&
        (!active || !/INPUT|TEXTAREA|SELECT/.test(active.tagName)) &&
        (changed || conflicts.length)) render();
  }
  const localChanges = () => !S.sync || !sameValue(indexState(cloudPart()), indexState(S.sync.base));
  function pushState() {
    return queueStateSync(async current => {
      if (openConflicts().length) return;
      pushing = true; setStatus('busy');
      try {
        if (!S.sync) await refreshState(current);
        for (let attempt = 0; attempt < 3 && current() && !openConflicts().length && localChanges(); attempt++) {
          const data = structuredClone(cloudPart());
          try {
            const r = await api('data', 'PUT', { baseV: S.sync.v, data });
            if (!current()) return;
            S.sync = { v: r.v, base: data, conflicts: [] };
            CL.v = r.v;
            await kvSet('state', S);
            break;
          } catch (e) {
            if (e.status !== 409 || attempt === 2) throw e;
            if (!current()) return;
            await refreshState(current);
          }
        }
        if (!current()) return;
        if (!openConflicts().length && localChanges()) schedulePush();
        setStatus('ok');
      } finally { pushing = false; }
    });
  }
  function pullState(noPush) {
    return queueStateSync(async current => {
      await refreshState(current);
      if (current() && !noPush && !openConflicts().length && localChanges()) schedulePush();
    });
  }

  function atPath(obj, path) {
    return path.reduce((value, field) => prop(value, field), obj);
  }
  function conflictTitle(path) {
    if (path[0] === 'set' && String(path[1]).startsWith('lop:')) return 'Lớp cố định ' + String(path[1]).slice(4);
    if (path[0] === 'set') return 'Cài đặt — ' + ({ thr: 'độ nhạy', school: 'tên trường', prExam: 'kỳ kiểm tra in trên phiếu', prYear: 'năm học in trên phiếu', prSubj: 'môn thi in trên phiếu', autoNext: 'chấm liên tiếp', sound: 'âm báo' }[path[1]] || path[1]);
    const [, id, kind, key] = path;
    const label = { keys: 'Đáp án mã ' + key, students: 'Thí sinh SBD ' + key,
      cfg: ({ pts1: 'Điểm Phần I', pts2: 'Điểm Phần II', pts3: 'Điểm Phần III', p2mode: 'Cách tính Phần II', tlMax: 'Điểm tối đa tự luận', n1: 'Số câu Phần I', n2: 'Số câu Phần II', n3: 'Số câu Phần III', dp: 'Làm tròn tổng điểm' })[key],
      official: 'Phiếu chính thức của SBD ' + key, tl: 'Điểm tự luận SBD ' + key, name: 'Tên đợt chấm' };
    return (S.batches.find(b => b.id === id)?.name || id) + ' — ' + (label[kind] || kind);
  }
  function conflictValue(path, value) {
    if (value === undefined) return 'Đã xoá / chưa có';
    if (path[2] === 'keys') return value.map(([code, k]) => [
      'Mã đề ' + code,
      'I   ' + k.p1.map(v => v || '_').join(' · '),
      'II  ' + k.p2.map(row => row.map(v => v || '_').join('')).join(' · '),
      'III ' + k.p3.map(v => v || '_').join(' · '),
    ].join('\n')).join('\n\n');
    if (path[2] === 'students') return value.map(s => [s.sbd, s.name, s.cls].filter(Boolean).join(' · ')).join('\n');
    if (path[2] === 'official') {
      const rec = RES.find(r => r.id === value.id);
      return rec ? 'Đề ' + rec.made + ' · ' + new Date(rec.time).toLocaleString('vi-VN') : 'Phiếu ' + value.id;
    }
    if (typeof value === 'boolean') return value ? 'Bật' : 'Tắt';
    if (path[3] === 'p2mode') return value === 'even' ? 'Chia đều' : 'Theo quy chế';
    return String(value);
  }
  function showSyncConflicts() {
    const list = openConflicts();
    if (!list.length) return;
    const state = indexState(cloudPart());
    modal('Giải quyết xung đột đồng bộ', `<form id="syncChoices">
      <div class="warnbox">Hai thiết bị đã sửa cùng một mục. Chọn dữ liệu cần giữ ở từng mục để tiếp tục đồng bộ.</div>
      ${list.map((c, i) => `<fieldset class="card"><legend><b>${esc(conflictTitle(c.path))}</b></legend>
      ${[['local', 'Trên thiết bị này', atPath(state, c.path)], ['remote', 'Trên máy chủ', c.remote]].map(([side, label, value]) =>
        `<label class="toggle"><input type="radio" required name="choice${i}" value="${side}"><b>${label}</b></label>
        <div class="sync-value">${esc(conflictValue(c.path, value))}</div>`).join('')}</fieldset>`).join('')}
      <button type="submit" class="btn pri full">Lưu lựa chọn và đồng bộ</button></form>`, (mb, close) => {
      mb.querySelector('form').onsubmit = async e => {
        e.preventDefault();
        if (openConflicts() !== list) return;
        const form = e.currentTarget, store = db;
        const submit = form.querySelector('button[type=submit]');
        submit.disabled = true;
        const values = new FormData(form), next = indexState(cloudPart());
        list.forEach((c, i) => {
          if (values.get('choice' + i) !== 'remote') return;
          const parent = atPath(next, c.path.slice(0, -1)), key = c.path.at(-1);
          if (!parent) return;
          if (c.remote === undefined) delete parent[key];
          else Object.defineProperty(parent, key, { value: c.remote, writable: true, enumerable: true, configurable: true });
        });
        const data = packState(next, cloudPart(), S.sync.base), sync = { ...S.sync, conflicts: [] };
        try { await kvSet('state', { ...S, ...data, sync }); }
        catch (err) { submit.disabled = false; toast('Không lưu được lựa chọn: ' + err.message); return; }
        if (store !== db) return;
        useCloudPart(data);
        S.sync = sync;
        close(); render(); pushState();
      };
    });
  }

  // --- bài chấm ---
  const blobToB64 = b => new Promise((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result).split(',')[1]);
    fr.onerror = () => no(fr.error);
    fr.readAsDataURL(b);
  });
  const syncing = new Map();
  const deleting = new Set();
  async function syncRec(rec) {
    if (!cloudOn() || rec.synced || deleting.has(rec.id)) return;
    const active = syncing.get(rec.id);
    if (active) return active;
    const account = CL.user.email, store = db;
    const sameAccount = () => cloudOn() && CL.user.email === account && db === store;
    const pubData = ({ img, synced, ...pub }) => pub;
    const current = () => tx('res', 'readonly', s => s.get(rec.id));
    const task = (async () => {
      setStatus('busy');
      let url = rec.imgUrl;
      while (sameAccount() && !deleting.has(rec.id)) {
        const draft = await current();
        if (!draft || draft.synced || !sameAccount() || deleting.has(rec.id)) return;
        if (!url && draft.img && !S.set.noImg) {   // tuỳ chọn "chỉ đồng bộ điểm": ảnh giữ trên máy, không tốn lượt lưu ảnh (Blob)
          const b64 = await blobToB64(draft.img);
          if (!sameAccount() || deleting.has(rec.id)) return;
          const uploaded = await api('upload', 'POST', { id: draft.id, batch: draft.batchId, b64 });
          url = uploaded.url;
          if (!sameAccount()) return;
          draft.imgUrl = url;
          // ghi ngay đường dẫn ảnh vào máy: lần gửi điểm sau có lỗi thì lần thử lại không tải ảnh lên thêm lần nữa
          try {
            await new Promise((ok, no) => { const t = store.transaction('res', 'readwrite'), os = t.objectStore('res'), g = os.get(rec.id);
              g.onsuccess = () => { const v = g.result; if (v && !v.imgUrl) { v.imgUrl = url; os.put(v); } }; t.oncomplete = ok; t.onabort = () => no(t.error); });
            const vis = RES.find(r => r.id === rec.id); if (vis && !vis.imgUrl) vis.imgUrl = url;
          } catch (e) { }
        }
        const pub = pubData(draft);
        if (url) pub.imgUrl = url;
        await api('results', 'POST', { batch: draft.batchId, rec: pub });
        if (!sameAccount() || deleting.has(rec.id)) return;
        const unchanged = await new Promise((resolve, reject) => {
          const t = store.transaction('res', 'readwrite'), res = t.objectStore('res');
          const get = res.get(rec.id);
          let done = false;
          get.onsuccess = () => {
            const latest = get.result;
            if (!latest || deleting.has(rec.id)) return;
            done = JSON.stringify(pubData(latest)) === JSON.stringify(pubData(draft));
            if (url) latest.imgUrl = url;
            latest.synced = done;
            res.put(latest);
          };
          t.oncomplete = () => resolve(done);
          t.onabort = () => reject(t.error);
        });
        if (unchanged) {
          const visible = RES.find(r => r.id === rec.id);
          if (visible && JSON.stringify(pubData(visible)) === JSON.stringify(pubData(draft))) {
            visible.synced = true;
            if (url) visible.imgUrl = url;
          }
          setStatus('ok');
          return;
        }
      }
    })();
    syncing.set(rec.id, task);
    try { await task; }
    catch (e) { if (sameAccount()) authFail(e); }
    finally { syncing.delete(rec.id); if (sameAccount()) countPend(); }
  }
  // Chấm lại các bài đã lưu bằng bộ đọc hiện tại (dùng ảnh đã lưu – ảnh nguyên trang có đủ ô neo)
  let regrading = false;
  async function regradeAll() {
    if (regrading) return;
    const bid = S.cur, list = RES.filter(r => r.batchId === bid);
    if (!list.length) return toast('Đợt này chưa có bài nào');
    const nEd = list.filter(r => r.edited).length;
    if (!confirm(`Đọc lại ${list.length - nEd} bài từ ảnh đã lưu bằng bộ đọc mới nhất?` + (nEd ? `\n${nEd} bài thầy cô đã sửa tay sẽ được giữ nguyên.` : '') + '\nĐiểm tự luận đã nhập vẫn giữ nguyên.')) return;
    regrading = true;
    let changed = 0, fail = 0, done = 0;
    for (const rec of list) {
      if (rec.edited) continue;
      if (S.cur !== bid) break;
      done++; progBox('Đang đọc lại ảnh…', done - 1, list.length - nEd); if (done % 3 === 1) await nextFrame();
      try {
        const blob = rec.img || (rec.imgUrl ? await remoteImg(rec.imgUrl) : null);
        if (!blob) { fail++; continue; }
        const bmp = await createImageBitmap(blob), c = document.createElement('canvas');
        c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); bmp.close();
        const bb = B(), r = OMR.readSheet(c.getContext('2d').getImageData(0, 0, c.width, c.height), Object.assign({ thr: S.set.thr }, readOpts(bb)));
        if (!r.ok) { fail++; continue; }
        if (isStt(bb) || r.layout === 'std4p') { const sr = readSbdOf(r); if (sr) rec.sbdRead = sr; else delete rec.sbdRead; r.sbd = rec.sbd; if (r.hw) r.hw.sbd = r.hw.sbd.map(() => null); }
        if (r.layout === 'std4p' && r.ids) {
          // đọc lại Số phách / STT; giữ STT cũ nếu lần này không đọc được
          const ip = r.ids.phach, is = r.ids.stt, okStt = is && /^[0-9]{1,3}$/.test(is.text) && +is.text > 0;
          if (ip && ip.text && !rec.phachSet) rec.phach = ip.text;   // số phách đã nhập tay / theo phòng thì giữ
          if (okStt) r.sbd = is.text.padStart(2, '0');
          rec.idConf = { phach: ip ? ip.conf : 0, stt: okStt ? is.conf : 0 };
          if (rec.phachSet) rec.idConf.phach = 1;
          if (!rec.phach || rec.idConf.phach < 0.55 || rec.idConf.stt < 0.7) rec.idCheck = true; else delete rec.idCheck;
        }
        const lay = layOfRead(r);
        if (lay !== L) rec.lay = lay.name; else delete rec.lay;
        const marks = lay.bubbles.map(b => { const m = r.marks[b.id]; return [Math.round(m.x * 10) / 10, Math.round(m.y * 10) / 10, Math.round(m.r * 10) / 10, m.on ? 1 : 0]; });
        const before = JSON.stringify([rec.sbd, rec.made, rec.p1, rec.p2, rec.p3]);
        Object.assign(rec, { sbd: r.sbd, made: r.made, p1: r.p1, p2: r.p2, p3: r.p3, warn: r.warn, cancelled: r.cancelled || [], marks });
        delete rec.hwFix; delete rec.hw;
        if (r.hw) { rec.hw = compactHw(r.hw); try { hwFix(rec, B()); } catch (e) { } }
        if (JSON.stringify([rec.sbd, rec.made, rec.p1, rec.p2, rec.p3]) !== before) changed++;
        rec.synced = false; await resPut(rec); syncRec(rec);
      } catch (e) { fail++; }
      await new Promise(ok => setTimeout(ok, 10));
    }
    regrading = false; progClose();
    if (S.cur === bid) render();
    const left = S.cur === bid ? reviewList(B()).length : 0;
    alert(`Đã đọc lại ${done} ảnh: ${changed} bài thay đổi kết quả` + (fail ? `, ${fail} ảnh không đọc được (giữ kết quả cũ)` : '') + (nEd ? `, giữ nguyên ${nEd} bài đã sửa tay` : '') + '.' +
      (left ? `\n\nCòn ${left} phiếu cần rà soát. Đây là lỗi do học sinh tô (bỏ trống mã đề, tô mờ, tô 2 ô, SBD tô khác chữ viết…) – đọc lại bao nhiêu lần cũng vẫn vậy. Thầy cô mở từng phiếu, đối chiếu ảnh rồi sửa tay.` : ''));
  }
  async function commitResult(rec, edited = true) {
    if (edited) { rec.edited = true; if (rec.ai?.d?.length) rec.ai.d = []; }
    rec.synced = false;
    try { await resPut(rec); await syncRec(rec); }
    catch (e) { if (!edited) throw e; toast('Không lưu được bài: ' + e.message); }
  }
  async function countPend() {
    if (!cloudOn() || !db) return;
    try { CL.pend = (await resAll()).filter(r => !r.synced).length; } catch (e) { }
    setStatus(CL.status === 'busy' && !syncing.size && !pushing ? 'ok' : CL.status);
  }
  async function syncAll() {
    if (!cloudOn()) return;
    const q = JSON.parse(LS.get('tn_delq_' + CL.user.email) || '[]');
    if (q.length) {
      const left = [];
      for (const d of q) { try { await api('results', 'DELETE', d); } catch (e) { left.push(d); if (authFail(e)) return; } }
      LS.set('tn_delq_' + CL.user.email, JSON.stringify(left));
    }
    for (const r of await resAll()) if (!r.synced) await syncRec(r);
    countPend();
  }
  async function cloudDel(batch, ids) {
    if (!cloudOn() || !batch) return;
    const d = ids ? { batch, id: ids } : { batch, all: true };
    try { await api('results', 'DELETE', d); }
    catch (e) {
      if (authFail(e)) return;
      const k = 'tn_delq_' + CL.user.email, q = JSON.parse(LS.get(k) || '[]'); q.push(d); LS.set(k, JSON.stringify(q));
    }
  }
  async function loadResults(bid) {
    const mine = (await resOfBatch(bid)) || [];
    // mở đợt khác trong lúc đang đọc dữ liệu → bỏ, tránh hiện nhầm bài / ảnh của đợt trước dưới tên đợt mới
    if (S.cur !== bid) return;
    // giữ nguyên đối tượng bài đang hiện (phiếu đang mở để sửa, đang chấm…) – trước đây mỗi lần đồng bộ lại thay bằng
    // bản mới nên thao tác trên phiếu đang mở (sửa ô, chọn phiếu chính thức, giữ kết quả đọc) không thấy lưu
    const old = new Map(RES.map(r => [r.id, r]));
    RES = mine.filter(r => r.batchId === bid).map(m => {
      const o = old.get(m.id); if (!o) return m;
      if (o.synced !== false) { for (const k of Object.keys(o)) if (!(k in m)) delete o[k]; Object.assign(o, m); }
      return o;
    });
    RES.sort((a, c) => c.time - a.time);
    if (RES[0]) noteGraded(bid, RES[0].time);
    if (!cloudOn()) return;
    try {
      const store = db;
      const r = await api('results?batch=' + encodeURIComponent(bid));
      if (db !== store || S.cur !== bid || view !== 'batch') return;
      const srv = new Map(r.results.map(x => [x.id, x]));
      const loc = new Map(RES.map(x => [x.id, x]));
      const pending = JSON.parse(LS.get('tn_delq_' + CL.user.email) || '[]').filter(d => d.batch === bid);
      const pendingIds = new Set(pending.flatMap(d => d.id || []));
      for (const [id, x] of srv) {
        if (deleting.has(id) || pendingIds.has(id) || pending.some(d => d.all)) continue;
        const l = loc.get(id);
        if (x.batchId !== bid) continue;
        if (!l) { const n = Object.assign({}, x, { synced: true }); await resPut(n); RES.push(n); }
        else if (l.synced && JSON.stringify([l.sbd, l.made, l.p1, l.p2, l.p3, l.reviewedReading]) !== JSON.stringify([x.sbd, x.made, x.p1, x.p2, x.p3, x.reviewedReading])) { Object.assign(l, x, { img: l.img, synced: true }); await resPut(l); }
      }
      for (const l of RES.slice()) if (l.synced && !srv.has(l.id)) { await resDel(l.id); RES = RES.filter(z => z.id !== l.id); }
      RES.sort((a, c) => c.time - a.time);
      setStatus('ok');
    } catch (e) { authFail(e); }
  }

  // --- đăng nhập / đăng xuất ---
  async function loadLocal() {
    S = freshState();
    try { const st = await kvGet('state'); if (st) S = Object.assign(S, st, { set: Object.assign(freshState().set, st.set || {}), deleted: st.deleted || [] }); } catch (e) { }
    CL.v = S.sync?.v || 0;
  }
  async function enterCloud(token, user) {
    CL.token = token; CL.user = user; LS.set('tn_tok', token); LS.set('tn_user', JSON.stringify(user)); LS.set('tn_mode', 'cloud');
    CL.v = 0;
    await openDB(dbNameFor(user.email)); await loadLocal();
    view = 'home'; render();
    await migrateOld();
    await pullState();
    render(); syncAll();
  }
  async function migrateOld() {
    const flag = 'tn_mig_' + CL.user.email;
    if (LS.get(flag)) return;
    LS.set(flag, '1');
    const old = await readOtherDB('cham-tn-pdl');
    if (!old || !old.state || !(old.state.batches || []).length) return;
    const ids = new Set(S.batches.map(b => b.id));
    let nb = 0;
    for (const b of old.state.batches) if (!ids.has(b.id)) { b.upd = Date.now(); S.batches.push(b); nb++; }
    let nr = 0;
    for (const r of old.res) { r.synced = false; await resPut(r); nr++; }
    S.batches.sort((a, b) => b.created - a.created);
    await kvSet('state', S);
    if (nb || nr) toast(`Đã chuyển ${nb} đợt chấm và ${nr} bài cũ trên máy này vào tài khoản`, 5000);
  }
  async function doLogout(expired) {
    if (!expired && cloudOn()) {
      const pend = (await resAll().catch(() => [])).filter(r => !r.synced).length;
      if ((openConflicts().length || localChanges()) && !confirm('Còn thay đổi của đợt chấm chưa đồng bộ. Đăng xuất sẽ xoá bản dữ liệu trên thiết bị này. Vẫn đăng xuất?')) return;
      if (pend && !confirm(`Còn ${pend} bài chưa gửi lên tài khoản (do mất mạng). Đăng xuất bây giờ sẽ mất các bài này trên máy. Vẫn đăng xuất?`)) return;
      try { await api('auth', 'POST', { action: 'logout' }); } catch (e) { }
    }
    clearTimeout(pushT);
    const name = CL.user && dbNameFor(CL.user.email);
    CL.token = null; CL.user = null; CL.v = 0; LS.set('tn_tok', null); LS.set('tn_user', null); LS.set('tn_mode', null);
    imgCache.clear();
    if ($('#cam')) closeCam();
    if (db) { try { if (expired) await kvSet('state', S); } catch (e) { } db.close(); db = null; }
    if (name && !expired) try { indexedDB.deleteDatabase(name); } catch (e) { }
    S = freshState(); RES = []; lastResult = null; view = 'login'; render();
  }

  // --- màn hình đăng nhập ---
  let loginTab = 'start';   // 'start': màn hình bắt đầu cho giáo viên; 'login' / 'reg': đăng nhập bằng tài khoản
  const EYE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  const pwField = (id, ph, ac) => `<div class="pw"><input type="password" id="${id}" placeholder="${ph}" autocomplete="${ac}" autocapitalize="none" autocorrect="off" spellcheck="false"><button type="button" class="eye" data-eye="${id}" aria-label="Hiện mật khẩu" title="Hiện mật khẩu">${EYE}</button></div>`;
  function loginHTML() {
    const reg = loginTab === 'reg';
    const hero = `<div class="card" style="background:linear-gradient(135deg,#173f86,#2f6fe0);color:#fff;border:0"><div style="font-size:calc(12px * var(--fz));letter-spacing:1px;opacity:.85">TỔ TOÁN · THPT PHAN ĐĂNG LƯU</div>
      <h2 style="font-size:calc(20px * var(--fz));margin:4px 0">Chấm phiếu trắc nghiệm</h2><div style="font-size:calc(13.5px * var(--fz));opacity:.92">Chấm bằng camera điện thoại hoặc ảnh chụp phiếu. Đáp án, ảnh phiếu và bảng điểm được lưu ngay trên máy thầy cô đang dùng.</div></div>`;
    if (loginTab === 'start') return hero + `<div class="card">
      <button class="btn pri full big" data-act="localmode">▶ Bắt đầu chấm bài</button>
      <div class="mute" style="font-size:calc(13px * var(--fz));margin-top:10px">Không cần tài khoản. Dữ liệu lưu trên máy này – chấm xong mỗi phòng thi, nhớ <b>tải bảng điểm và ảnh phiếu</b> ở tab Kết quả.</div></div>
      <div style="text-align:center;margin:6px 0 20px"><a href="#" data-lt="login" class="mute" style="font-size:calc(12.5px * var(--fz))">Tổ trưởng / có tài khoản: đăng nhập</a></div>`;
    return hero + `<div class="card"><div class="row" style="margin-bottom:8px"><a href="#" data-lt="start">‹ Quay lại</a></div><div class="made-tabs"><button class="${reg ? '' : 'on'}" data-lt="login">Đăng nhập</button><button class="${reg ? 'on' : ''}" data-lt="reg">Đăng ký</button></div>
      <form id="lgForm" autocomplete="on">
        ${reg ? `<label class="f">Họ và tên</label><input type="text" id="lgName" autocomplete="name" placeholder="vd: Hồ Thuyết Dũng">` : ''}
        <label class="f">Email</label><input type="email" id="lgEmail" inputmode="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="ten@gmail.com" value="${esc(LS.get('tn_lastEmail') || '')}">
        <label class="f">Mật khẩu</label>${pwField('lgPw', reg ? 'Ít nhất 6 ký tự' : 'Mật khẩu', reg ? 'new-password' : 'current-password')}
        ${reg ? `<label class="f">Nhập lại mật khẩu</label>${pwField('lgPw2', 'Nhập lại mật khẩu', 'new-password')}
        <label class="f">Mã mời của tổ</label><input type="text" id="lgInvite" placeholder="Hỏi tổ trưởng để lấy mã" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">` : ''}
        <div id="lgErr"></div>
        <button class="btn pri full" type="submit" id="lgGo" style="margin-top:12px">${reg ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
      </form>
      ${reg ? '' : `<div class="qrbox"><b>Đăng nhập nhanh bằng mã QR</b><div class="mute" style="font-size:calc(12.5px * var(--fz))">Trên máy đã đăng nhập (ví dụ máy tính): bấm 👤 → Tài khoản → <b>Đăng nhập máy khác bằng QR</b>, rồi quét mã hoặc gõ mã 8 ký tự vào đây.</div>
        <button class="btn pri full" data-act="qrscan" style="margin-top:8px">📷 Quét mã QR</button>
        <div class="row" style="margin-top:8px"><input type="text" id="lgCode" placeholder="Mã 8 ký tự, vd: ABCD-2345" maxlength="9" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off" style="flex:1;min-width:150px;text-transform:uppercase"><button class="btn" data-act="qrcode">Đăng nhập bằng mã</button></div></div>`}
      <div class="row" style="justify-content:space-between;margin-top:10px">${reg ? '<a href="#" data-lt="login">Đã có tài khoản? Đăng nhập</a>' : '<a href="#" data-lt="reg">Chưa có tài khoản? Đăng ký</a>'}<a href="#" data-forgot>Quên mật khẩu</a></div>
      <div id="lgForgot" class="hidden mute" style="margin-top:8px">Nhắn tổ trưởng (tài khoản quản trị) để được đặt lại mật khẩu mới, rồi đăng nhập và đổi lại mật khẩu trong mục Tài khoản.</div>
      <hr style="border:0;border-top:1px solid var(--line);margin:14px 0 10px">
      <div class="mute" style="font-size:calc(12.5px * var(--fz))">Dữ liệu chấm cũ trên thiết bị này được chuyển vào tài khoản khi đăng nhập lần đầu.</div></div>`;
  }
  document.addEventListener('click', e => {
    const eye = e.target.closest('[data-eye]');
    if (eye) {
      e.preventDefault();
      const inp = document.getElementById(eye.dataset.eye), show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      eye.innerHTML = show ? EYE_OFF : EYE; eye.title = show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'; eye.setAttribute('aria-label', eye.title);
      return;
    }
    const lt = e.target.closest('[data-lt]');
    if (lt) { e.preventDefault(); loginTab = lt.dataset.lt; render(); return; }
    if (e.target.closest('[data-forgot]')) { e.preventDefault(); $('#lgForgot').classList.toggle('hidden'); }
  }, true);
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'lgForm') return;
    e.preventDefault();
    const err = $('#lgErr'), go = $('#lgGo'), reg = loginTab === 'reg';
    const email = $('#lgEmail').value.trim(), pw = $('#lgPw').value;
    const show = m => { err.innerHTML = `<div class="errbox">${esc(m)}</div>`; };
    if (!email || !pw) return show('Nhập email và mật khẩu');
    if (reg && pw !== $('#lgPw2').value) return show('Hai lần nhập mật khẩu chưa giống nhau');
    go.disabled = true; go.textContent = 'Đang xử lý…'; err.innerHTML = '';
    try {
      const body = reg ? { action: 'register', email, password: pw, name: $('#lgName').value, invite: $('#lgInvite').value } : { action: 'login', email, password: pw };
      const r = await api('auth', 'POST', body);
      LS.set('tn_lastEmail', email);
      await enterCloud(r.token, r.user);
      toast(reg ? 'Đã tạo tài khoản. Chào ' + r.user.name + '!' : 'Xin chào ' + r.user.name);
    } catch (ex) { show(ex.message); go.disabled = false; go.textContent = reg ? 'Tạo tài khoản' : 'Đăng nhập'; }
  });

  // --- đăng nhập bằng mã QR ---
  const scriptCache = {};
  function loadScript(src, test) {
    if (test()) return Promise.resolve();
    return scriptCache[src] ||= new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = src; s.crossOrigin = 'anonymous';
      s.onload = () => test() ? ok() : no(new Error('Thư viện chưa sẵn sàng'));
      s.onerror = () => { delete scriptCache[src]; no(new Error('Không tải được thư viện – kiểm tra mạng')); };
      document.head.appendChild(s);
    });
  }
  const QR_GEN = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
  const QR_READ = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
  const codeFromText = s => {
    const m = /[#?&]qr=([A-Za-z0-9-]{8,9})/.exec(String(s || '')) || /^\s*([A-Za-z0-9]{4}-?[A-Za-z0-9]{4})\s*$/.exec(String(s || ''));
    return m ? m[1].replace(/-/g, '').toUpperCase() : '';
  };
  let qrBusy = false;
  async function loginWithCode(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 8) return toast('Mã đăng nhập gồm 8 ký tự');
    if (qrBusy) return; qrBusy = true;
    try {
      const r = await api('auth', 'POST', { action: 'qrlogin', code });
      await enterCloud(r.token, r.user);
      toast('Xin chào ' + r.user.name);
    } catch (e) { toast(e.message, 5000); }
    finally { qrBusy = false; }
  }
  async function openQrLogin() {
    modal('Đăng nhập máy khác bằng mã QR', `<div class="card" style="text-align:center">
      <div class="mute">Trên điện thoại (hoặc máy khác): mở app Chấm TN → <b>📷 Quét mã QR</b> ở màn hình đăng nhập. Không quét được thì gõ mã bên dưới.</div>
      <div id="qrImg" style="margin:12px auto;width:240px;max-width:100%;min-height:240px;display:grid;place-items:center" class="mute">Đang tạo mã…</div>
      <div id="qrCode" style="font-size:calc(28px * var(--fz));font-weight:800;letter-spacing:4px;font-family:monospace"></div>
      <div id="qrLeft" class="mute" style="margin-top:4px"></div>
      <button class="btn sm" id="qrNew" style="margin-top:10px">Tạo mã mới</button>
      <div class="warnbox" style="margin-top:12px;text-align:left">Mã dùng <b>1 lần</b>, hết hạn sau <b>2 phút</b>. Ai có mã này sẽ vào được tài khoản của thầy cô – không gửi mã cho người khác.</div></div>`, (mb, close) => {
      let timer = null;
      const make = async () => {
        clearInterval(timer);
        mb.querySelector('#qrImg').textContent = 'Đang tạo mã…'; mb.querySelector('#qrCode').textContent = ''; mb.querySelector('#qrLeft').textContent = '';
        try {
          const [r] = await Promise.all([api('auth', 'POST', { action: 'qrcreate' }), loadScript(QR_GEN, () => window.qrcode)]);
          if (!mb.isConnected) return;
          const url = location.origin + '/#qr=' + r.code;
          const q = qrcode(0, 'M'); q.addData(url); q.make();
          mb.querySelector('#qrImg').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
          const svg = mb.querySelector('#qrImg svg'); if (svg) { svg.style.width = '240px'; svg.style.height = '240px'; }
          mb.querySelector('#qrCode').textContent = r.code.slice(0, 4) + '-' + r.code.slice(4);
          const end = Date.now() + r.ttl * 1000;
          const tick = () => {
            if (!mb.isConnected) return clearInterval(timer);
            const s = Math.max(0, Math.round((end - Date.now()) / 1000));
            mb.querySelector('#qrLeft').textContent = s ? `Còn ${s} giây` : 'Mã đã hết hạn – bấm “Tạo mã mới”';
            if (!s) { clearInterval(timer); mb.querySelector('#qrImg').style.opacity = .2; }
          };
          tick(); timer = setInterval(tick, 1000);
        } catch (e) { mb.querySelector('#qrImg').textContent = e.message; }
      };
      mb.querySelector('#qrNew').onclick = make;
      make();
    });
  }
  async function openQrScan() {
    if (!navigator.mediaDevices?.getUserMedia) return toast('Máy này không mở được camera – hãy gõ mã 8 ký tự.');
    const ov = document.createElement('div'); ov.id = 'qrscan';
    ov.innerHTML = `<div class="qs-top"><b>Quét mã QR đăng nhập</b><button class="btn sm" id="qsClose">Đóng ✕</button></div>
      <video playsinline muted></video><div class="qs-frame"></div><div class="qs-msg" id="qsMsg">Đang mở camera…</div>`;
    document.body.appendChild(ov);
    let stream = null, on = true, t = null;
    const stop = () => { on = false; clearTimeout(t); stream && stream.getTracks().forEach(x => x.stop()); ov.remove(); };
    ov.querySelector('#qsClose').onclick = stop;
    try {
      [stream] = await Promise.all([navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } }), loadScript(QR_READ, () => window.jsQR)]);
    } catch (e) { ov.querySelector('#qsMsg').textContent = 'Không mở được camera hoặc thư viện (' + (e.name || e.message) + '). Hãy gõ mã 8 ký tự.'; return; }
    if (!on) { stream.getTracks().forEach(x => x.stop()); return; }
    const v = ov.querySelector('video'); v.srcObject = stream; await v.play().catch(() => { });
    ov.querySelector('#qsMsg').textContent = 'Đưa mã QR trên máy tính vào khung';
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
    const loop = () => {
      if (!on) return;
      if (v.videoWidth) {
        const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
        cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
        ctx.drawImage(v, 0, 0, cv.width, cv.height);
        const res = jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
        const code = res && codeFromText(res.data);
        if (code) { beep(true); stop(); loginWithCode(code); return; }
        if (res) ov.querySelector('#qsMsg').textContent = 'Mã QR này không phải mã đăng nhập Chấm TN';
      }
      t = setTimeout(loop, 220);
    };
    loop();
  }

  // --- tài khoản ---
  function openAccount() {
    const u = CL.user;
    modal('Tài khoản', `<div class="card"><b style="font-size:calc(16px * var(--fz))">${esc(u.name)}</b><div class="mute">${esc(u.email)}${u.admin ? ' · quản trị' : ''}</div>
      <div class="mute" style="margin-top:6px" id="accSt">${statusHTML()}</div>
      <div class="mute" style="font-size:calc(12px * var(--fz));margin-top:4px">Phiên bản app: ${APP_BUILD}</div><button class="btn sm pri" id="accQr" style="margin-top:10px">📱 Đăng nhập máy khác bằng QR</button><div class="row" style="margin-top:10px"><button class="btn sm" id="accSync">⟳ Đồng bộ ngay</button><button class="btn sm danger" id="accOut">Đăng xuất</button></div></div>
      <div class="card"><h3 style="margin-top:0">Ảnh phiếu</h3>
        <label class="toggle" style="align-items:flex-start"><input type="checkbox" id="accNoImg" ${S.set.noImg ? 'checked' : ''} style="margin-top:4px"> <span><b>Chỉ đồng bộ điểm, không tải ảnh phiếu lên tài khoản</b></span></label>
        <div class="mute" style="margin-top:4px">Bật lên để tiết kiệm lượt lưu ảnh miễn phí trên Vercel. Điểm, đáp án, kết quả đọc vẫn đồng bộ giữa máy tính và điện thoại; <b>ảnh phiếu chỉ nằm trên máy đã chấm</b> – máy khác xem được điểm nhưng không xem được ảnh, không rà soát / đọc lại ảnh đó được. Ảnh đã tải lên trước đây vẫn giữ nguyên.</div></div>
      <div class="card"><h3 style="margin-top:0">Đổi mật khẩu</h3>
      <label class="f">Mật khẩu hiện tại</label>${pwField('cpOld', 'Mật khẩu hiện tại', 'current-password')}
      <label class="f">Mật khẩu mới</label>${pwField('cpNew', 'Ít nhất 6 ký tự', 'new-password')}
      <button class="btn pri sm" id="cpGo" style="margin-top:10px">Đổi mật khẩu</button><div id="cpMsg"></div></div>
      ${u.admin ? `<div class="card"><h3 style="margin-top:0">Quản trị: đặt lại mật khẩu giáo viên</h3><div id="admList" class="mute">Đang tải danh sách…</div>
      <label class="f">Email giáo viên</label><input type="text" id="rsEmail" list="admEmails" placeholder="email giáo viên">
      <label class="f">Mật khẩu mới</label>${pwField('rsPw', 'Ít nhất 6 ký tự', 'new-password')}
      <button class="btn pri sm" id="rsGo" style="margin-top:10px">Đặt lại mật khẩu</button><div id="rsMsg"></div></div>` : ''}`, async (mb, close) => {
      mb.querySelector('#accOut').onclick = () => { close(); doLogout(false); };
      mb.querySelector('#accNoImg').onchange = e => { S.set.noImg = e.target.checked; save('set'); toast(e.target.checked ? 'Từ giờ chỉ đồng bộ điểm, ảnh phiếu giữ trên máy này' : 'Đã bật lại tải ảnh phiếu lên tài khoản', 3500); if (!e.target.checked) (async () => { for (const r of await resAll()) if (r.img && !r.imgUrl && r.synced) { r.synced = false; await resPut(r); const v = RES.find(x => x.id === r.id); if (v) v.synced = false; } syncNow().catch(() => { }); })().catch(() => { }); };
      mb.querySelector('#accQr').onclick = () => { close(); openQrLogin(); };
      mb.querySelector('#accSync').onclick = async () => { if (openConflicts().length) { close(); showSyncConflicts(); return; } await syncNow(); mb.querySelector('#accSt').innerHTML = statusHTML(); };
      mb.querySelector('#cpGo').onclick = async () => {
        const m = mb.querySelector('#cpMsg');
        try { await api('auth', 'POST', { action: 'changepw', oldPassword: mb.querySelector('#cpOld').value, password: mb.querySelector('#cpNew').value }); m.innerHTML = '<div class="warnbox" style="background:#e8f7ee;border-color:#b7e4c7;color:#166534">Đã đổi mật khẩu.</div>'; }
        catch (e) { m.innerHTML = `<div class="errbox">${esc(e.message)}</div>`; }
      };
      if (u.admin) {
        try {
          const r = await api('auth', 'POST', { action: 'users' });
          mb.querySelector('#admList').innerHTML = `${r.users.length} tài khoản: ` + r.users.map(x => `<a href="#" data-pick="${esc(x.email)}">${esc(x.name)}</a>`).join(', ') +
            `<datalist id="admEmails">${r.users.map(x => `<option value="${esc(x.email)}">${esc(x.name)}</option>`).join('')}</datalist>`;
          mb.querySelectorAll('[data-pick]').forEach(a => a.onclick = ev => { ev.preventDefault(); mb.querySelector('#rsEmail').value = a.dataset.pick; });
        } catch (e) { mb.querySelector('#admList').textContent = e.message; }
        mb.querySelector('#rsGo').onclick = async () => {
          const m = mb.querySelector('#rsMsg');
          try { await api('auth', 'POST', { action: 'resetpw', target: mb.querySelector('#rsEmail').value, password: mb.querySelector('#rsPw').value }); m.innerHTML = '<div class="warnbox" style="background:#e8f7ee;border-color:#b7e4c7;color:#166534">Đã đặt lại. Báo mật khẩu mới cho giáo viên.</div>'; }
          catch (e) { m.innerHTML = `<div class="errbox">${esc(e.message)}</div>`; }
        };
      }
    });
  }

  // ---------------- giao diện chung ----------------
  // ---- hộp tiến độ lớn giữa màn hình: "Đang chấm 12 / 41" ----
  function progBox(title, done, total, onCancel) {
    let el = document.getElementById('progBox');
    if (!el) {
      el = document.createElement('div'); el.id = 'progBox';
      el.innerHTML = '<div class="pbin"><div class="pbt"></div><div class="pbn"></div><div class="pbbar"><i></i></div><div class="pbs mute" style="margin-top:8px"></div><button class="btn sm danger hidden" style="margin-top:10px">Dừng</button></div>';
      document.body.appendChild(el);
    }
    const cb = el.querySelector('button');
    if (onCancel) { cb.classList.remove('hidden'); cb.onclick = () => { cb.disabled = true; cb.textContent = 'Đang dừng…'; onCancel(); }; }
    el.querySelector('.pbt').textContent = title;
    el.querySelector('.pbn').textContent = `${done} / ${total}`;
    el.querySelector('.pbbar i').style.width = (total ? Math.round(done * 100 / total) : 0) + '%';
  }
  const progSub = t => { const e = document.querySelector('#progBox .pbs'); if (e) e.textContent = t || ''; };
  function progClose(ms = 0) { setTimeout(() => document.getElementById('progBox')?.remove(), ms); }
  const nextFrame = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 0)));
  function toast(msg, ms = 2600) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), ms);
  }
  function beep(ok = true) {
    if (!S.set.sound) return;
    try {
      const A = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
      const o = A.createOscillator(), gn = A.createGain();
      o.frequency.value = ok ? 1046 : 330; gn.gain.value = 0.15;
      o.connect(gn); gn.connect(A.destination); o.start(); o.stop(A.currentTime + (ok ? 0.13 : 0.3));
    } catch (e) { }
  }
  function modal(title, html, onMount) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="sheetm"><div class="mh"><h2>${esc(title)}</h2><button class="btn sm" data-close>Đóng ✕</button></div><div class="mb">${html}</div></div>`;
    document.body.appendChild(m);
    const close = () => { m.remove(); };
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
    onMount && onMount(m.querySelector('.mb'), close);
    return close;
  }

  function header() {
    const b = view === 'batch' ? B() : null;
    $('#hdr').innerHTML = `<div class="logo">TN</div><div style="min-width:0"><h1>Chấm trắc nghiệm</h1><div class="sub" id="syncSt"${cloudOn() ? ' data-act="syncnow" title="Bấm để đồng bộ ngay" style="cursor:pointer"' : ''}>${cloudOn() ? statusHTML() : 'Tổ Toán · THPT Phan Đăng Lưu'}</div></div><div class="sp"></div>` +
      `<button class="chip userchip hbtn" data-act="guide" title="Hướng dẫn sử dụng phần mềm">📖<span class="lbl"> Hướng dẫn</span></button>` +
      `<button class="chip userchip hbtn" data-act="fontsize" title="Đổi cỡ chữ">🔠<span class="lbl"> Chữ ${['vừa', 'lớn', 'rất lớn'][fzLevel() - 1]}</span></button>` +
      (fsSupported() ? `<button class="chip userchip hbtn" data-act="fullscreen" title="${fsOn() ? 'Thoát toàn màn hình' : 'Toàn màn hình'}">${fsOn() ? '🗗<span class="lbl"> Thoát toàn màn hình</span>' : '⛶<span class="lbl"> Toàn màn hình</span>'}</button>` : '') +
      (installEvt && !isStandalone() ? `<button class="chip userchip" data-act="install" title="Cài app vào máy tính / điện thoại">💻 Cài app</button>` : '') +
      (cloudOn() ? `<button class="chip userchip" data-act="account" title="Tài khoản">👤 ${esc(CL.user.name.split(' ').slice(-1)[0])}</button>` : (view === 'login' ? '' : `<button class="chip userchip" data-act="gologin">Đăng nhập</button>`));
  }

  function syncConflictNotice() {
    const count = openConflicts().length;
    return count ? `<div class="warnbox">Có <b>${count}</b> mục cần giáo viên chọn trước khi đồng bộ.
      <button class="btn sm" data-act="syncconflicts">Xem và chọn dữ liệu</button></div>` : '';
  }

  async function syncNow() {
    lastPull = Date.now();
    await pullState(true);
    if (!openConflicts().length && !['err', 'off'].includes(CL.status)) await pushState();
    const syncStatus = CL.status;
    await syncAll();
    if (S.cur && view === 'batch' && cloudOn()) await loadResults(S.cur);
    if (['err', 'off'].includes(syncStatus)) setStatus(syncStatus);
    if (!document.querySelector('.modal') && view !== 'login' && !$('#cam')) render();
    toast(openConflicts().length ? 'Cần chọn dữ liệu để tiếp tục đồng bộ' :
      !cloudOn() || ['err', 'off'].includes(CL.status) || CL.pend || localChanges() ? 'Đồng bộ chưa hoàn tất' : 'Đã đồng bộ');
  }

  function render() {
    if (RES.some(r => r.batchId !== S.cur)) RES = RES.filter(r => r.batchId === S.cur);   // mỗi đợt chỉ hiện bài / ảnh của chính nó
    header();
    const main = $('#main'), nav = $('#nav'), fab = $('#fab');
    if (view === 'login') { nav.classList.add('hidden'); fab.classList.add('hidden'); main.innerHTML = loginHTML(); return; }
    $('#fabTip')?.remove();
    if (view === 'home') { nav.classList.add('hidden'); fab.classList.remove('hidden'); main.innerHTML = syncConflictNotice() + homeHTML();
      if (!S.batches.length) { const tip = document.createElement('div'); tip.id = 'fabTip'; tip.textContent = 'Bấm vào đây để bắt đầu →'; document.body.appendChild(tip); }
      return; }
    nav.classList.remove('hidden'); fab.classList.add('hidden');
    nav.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.tab === tab));
    const b = B();
    let top = `<div class="card" style="background:var(--pri);color:#fff;padding:10px 12px;display:flex;align-items:center;gap:8px">
      <button class="btn sm" data-act="home" style="background:#ffffff22;color:#fff;border-color:#ffffff44">‹ Các đợt chấm</button>
      <b style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(b.name)}</b></div>`;
    if (tab === 'img') tab = 'rs';
    nav.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.tab === tab));
    const bd = $('#rsBadge'), nrs = reviewList(b).length + (FAILED.get(b.id) || []).length;
    if (bd) { bd.textContent = nrs; bd.classList.toggle('hidden', !nrs); }
    main.innerHTML = syncConflictNotice() + top + ({ quet: quetHTML, rs: rsHTML, cham: gradeHTML, key: keyHTML, stu: stuHTML, res: resHTML })[tab]();
    if (tab === 'rs') paintThumbs();
    if (tab === 'quet' && lastResult) paintLast();
  }

  // ---------------- màn hình: các đợt ----------------
  function homeHTML() {
    let h = `<div class="card" style="background:linear-gradient(135deg,#173f86,#2f6fe0);color:#fff;border:0">
      <h2>Các đợt chấm</h2><div style="font-size:calc(13px * var(--fz));opacity:.9">Mỗi đợt có đáp án, danh sách lớp và kết quả riêng. Nên tạo một đợt cho mỗi bài kiểm tra của mỗi lớp. Bấm <b>+</b> để tạo đợt mới.</div></div>`;
    if (!S.batches.length) h += `<div class="card" style="border:2px dashed var(--pri);background:#f5f8ff"><b style="color:var(--pri)">👉 Bấm vào dấu <span class="plusdot">+</span> màu xanh ở góc dưới bên phải để tạo đợt chấm và bắt đầu sử dụng.</b><div class="mute" style="margin-top:4px">Mỗi phòng thi / mỗi lớp nên tạo một đợt chấm riêng.</div></div>`;
    for (const b of S.batches) {
      h += `<div class="card"><div class="batch" data-act="open" data-id="${b.id}"><div class="ico">TN</div><div style="flex:1;min-width:0"><div class="nm">${esc(b.name)}</div>
        <div class="stats"><span><b>${Object.keys(b.keys).length}</b> mã đề</span><span><b>${b.students.length}</b> thí sinh</span><span>${new Date(b.created).toLocaleDateString('vi-VN')}</span></div>${needExport(b.id) ? '<div class="warnl">📥 Có bài chấm chưa tải bảng điểm / ảnh phiếu</div>' : ''}</div><div style="font-size:calc(22px * var(--fz));color:#98a2b3">›</div></div>
        <div class="row" style="margin-top:10px"><button class="btn sm" data-act="rename" data-id="${b.id}">Đổi tên</button><button class="btn sm" data-act="xferout" data-id="${b.id}">📤 Chuyển sang máy khác</button><button class="btn sm danger" data-act="delbatch" data-id="${b.id}">Xoá đợt</button></div></div>`;
    }
    h += `<div class="card"><h2>🔁 Chuyển đợt chấm giữa các máy</h2><div class="mute">Không cần tài khoản. Trên máy này bấm <b>📤 Chuyển sang máy khác</b> ở đợt cần chuyển → gửi tệp qua Zalo/email. Trên máy kia bấm nút dưới đây và chọn tệp vừa nhận.</div>
      <label class="btn pri full" style="margin-top:10px">📥 Nhận đợt chấm từ tệp<input type="file" accept=".json,application/json,.chamtn" class="hidden" data-imp="batch"></label></div>`;
    h += `<div class="card"><div class="row" style="align-items:center;justify-content:space-between"><h2 style="margin:0">Phiếu trả lời</h2><div class="row" style="gap:6px"><button class="btn sm" data-act="bgd25dl">⬇ Phiếu của Bộ mẫu 2025</button><button class="btn sm pri" data-act="sheets">📄 Tải tất cả mẫu phiếu chấm</button></div></div><div class="mute" style="margin-top:6px">App chấm được phiếu in từ chính app (12 · 4 · 6) và phiếu trả lời trắc nghiệm của Bộ GD&ĐT (40 · 8 · 6, mã đề 4 số, có cả mẫu có phách 2 mặt). Chọn loại phiếu ở tab Đáp án của mỗi đợt.</div>
      <div style="margin-top:10px"><button class="btn pri full" data-act="print">🖨 In / lưu PDF phiếu trả lời</button></div></div>
      ${installHTML()}
      <div class="card mute" style="font-size:calc(12.5px * var(--fz))">${cloudOn() ? 'Đợt chấm, đáp án, ảnh phiếu và điểm được lưu trong tài khoản – mở trên máy khác (đăng nhập cùng email) sẽ thấy như nhau. Ảnh được nhận diện ngay trên máy, sau đó mới gửi lên.' : 'Ảnh và điểm chỉ lưu trong trình duyệt của máy này, không gửi lên mạng. Đừng xoá dữ liệu duyệt web; nhớ xuất Excel sau mỗi đợt chấm.'}</div>`;
    return h;
  }

  // ---------------- tab: chấm bài ----------------
  function quetHTML() {
    const b = B(), nk = Object.keys(b.keys).length, ung = RES.filter(r => !isGraded(r)).length;
    return flowHTML(1) + `<div class="card">
      <h2>Bước 1 · Quét ảnh phiếu</h2>
      ${isPhach(b) || sheetOf(b) === 'pdlp' ? `<div class="card" style="margin:6px 0;padding:10px;border:2px solid #fca5a5;background:#fff5f5">
        <label class="f" style="margin:0"><b>Mã phách phòng đang chấm</b> <span class="mute">(số đóng mực đỏ, 24 bài chung một số)</span></label>
        <input type="text" inputmode="numeric" data-act-input="roomphach" value="${esc(b.roomPhach || '')}" placeholder="VD: 110112" style="font-size:1.3em;font-weight:700;color:#d00;max-width:220px;margin-top:4px">
        <div class="mute" style="margin-top:4px">Nhập trước khi quét mỗi xấp bài: app ghi số này cho mọi bài quét sau đó (dấu đỏ mờ hay số in dễ đọc nhầm). Chỉ đọc STT viết tay. Đổi phòng thì sửa lại số này.</div></div>` : ''}
      ${nk ? '' : `<div class="warnbox">Đợt này chưa có đáp án. Vẫn quét được, nhưng nên nhập đáp án (tab 📝 Đáp án) trước khi chấm.</div>`}
      <div class="grid2" style="margin-top:6px">
        <label class="btn pri big">🖼 Chọn ảnh có sẵn<input type="file" accept="image/*" multiple class="hidden" data-file="many"></label>
        <button class="btn big" data-act="camscan">📸 Chụp ảnh (tự căn, tự chụp)</button><input type="file" accept="image/*" capture="environment" class="hidden" data-file="one" id="camFallback">
      </div>
      <button class="btn full" data-act="gdrive" style="margin-top:8px">☁️ Lấy ảnh từ Google Drive</button>
      <div class="mute" style="margin-top:8px">Ở bước này app <b>chỉ đọc phiếu, chưa tính điểm</b>. Quét xong sang <b>2 · Rà soát</b> để sửa các phiếu đọc sai, rồi sang <b>3 · Chấm bài</b> bấm chấm một lần.</div>
      ${ung ? `<div class="row" style="margin-top:10px"><button class="btn sm pri" data-tab="rs">🔍 Rà soát ${ung} phiếu chưa chấm ›</button></div>` : ''}
    </div><div id="lastBox"></div>
    <div class="card"><h2>Chấm nhanh bằng camera</h2>
      <div class="mute" style="margin-bottom:8px">Đưa từng phiếu vào camera: app chấm và hiện điểm ngay, không qua bước rà soát.</div>
      <button class="btn big full" data-act="cam">📷 Chấm bằng camera</button></div>
    <div class="card"><div class="row" style="align-items:center"><button class="btn sm" data-act="print">🖨 In phiếu trả lời</button></div>
      <div class="mute" style="margin-top:8px">Đặt phiếu phẳng, đủ sáng, chụp thấy đủ <b>6 ô vuông đen</b> (4 góc + 2 giữa mép) của vùng tô. Không cần chụp phần tự luận.</div>
    </div>`;
  }

  // ================= TRỢ LÝ RÀ SOÁT (v83) =================
  // Gom bằng chứng từ nhiều nguồn để gợi ý đúng học sinh / mã đề cho phiếu lỗi:
  // ô tô (kể cả cột tô thiếu), chữ số viết tay (bộ đọc trong app), AI đọc họ tên + số viết tay, loại trừ (em duy nhất chưa có bài).
  // Ưu tiên HỌ TÊN viết tay: học sinh hay ghi nhầm SBD nhưng ít khi ghi nhầm tên mình.
  // Khớp từ 2 nguồn trở lên → "duyệt nhanh" cả loạt; còn lại giáo viên bấm xác nhận từng phiếu.
  const foldVi = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  function nameSim(a, c) {
    a = foldVi(a); c = foldVi(c); if (!a || !c) return 0; if (a === c) return 1;
    const bg = s => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; };
    const x = bg(a), y = bg(c); let inter = 0, n = 0;
    x.forEach((v, k) => { inter += Math.min(v, y.get(k) || 0); n += v; }); y.forEach(v => { n += v; });
    return n ? 2 * inter / n : 0;
  }
  function nameHit(b, name, isFree) {
    if (foldVi(name).length < 4) return null;
    const rk = b.students.filter(s => normSbd(s.sbd)).map(s => ({ s, v: nameSim(name, s.name) + (isFree(s) ? 0.02 : 0) })).sort((x, y) => y.v - x.v);
    if (!rk[0] || rk[0].v < 0.8 || (rk[1] && rk[1].v > rk[0].v - 0.08)) return null;
    return rk[0].s;
  }
  // chữ số viết tay đọc riêng (không trộn với ô tô), chỉ khi bộ đọc rất chắc từng chữ số
  function hwPure(r, kind) {
    const cells = r.hw && r.hw[kind];
    if (!cells || !cells.length || cells.some(p => !p)) return '';
    let out = '';
    for (const p of cells) { const m = Math.max(...p); if (m < 0.85) return ''; out += p.indexOf(m); }
    return out;
  }
  // phần tô đọc được ('_' trống, '?' tô 2 ô) khớp với mã nào trong danh sách
  const patMatch = (pat, code) => { const c = fitCode(code, pat.length); return c.length === pat.length && [...pat].every((ch, i) => !/[0-9]/.test(ch) || ch === c[i]); };
  function rsContext(b) {
    const cnt = new Map();
    RES.forEach(r => { const k = normSbd(r.sbd); if (k) cnt.set(k, (cnt.get(k) || 0) + 1); });
    const free = b.students.filter(s => normSbd(s.sbd) && !cnt.has(normSbd(s.sbd)));
    return { cnt, free, isFree: s => !cnt.has(normSbd(s.sbd)) };
  }
  const sbdTrouble = (b, r, iss) => !isStt(b) && r.lay !== 'std4p' && b.students.length > 0 && (iss.some(t => /báo danh|SBD|^Trùng/i.test(t)) || (normSbd(r.sbd) && !studentOf(b, r.sbd)));
  const madeTrouble = (b, r, iss) => Object.keys(b.keys).length > 0 && iss.some(t => /mã đề/i.test(t));
  function rsSuggest(b, r, iss, ctx) {
    const out = { sbd: null, made: null };
    if (sbdTrouble(b, r, iss)) {
      const srcs = [], len = layOfRec(r).structure.sbd, ai = r.aiId || {};
      const add = (s, by, txt) => { if (s) srcs.push({ k: normSbd(s.sbd), s, by, txt }); };
      add(nameHit(b, ai.ten, ctx.isFree), 'Họ tên viết tay (AI đọc)', ai.ten);
      const aiS = normSbd(String(ai.sbd || '').replace(/\D/g, ''));
      if (aiS) add(studentOf(b, aiS), 'SBD viết tay (AI đọc)', sbd8(ai.sbd));
      if (r.hwFix && r.hwFix.sbd) add(studentOf(b, r.sbd), 'SBD viết tay (máy đọc)', sbd8(r.sbd));
      else { const w = hwPure(r, 'sbd'); if (w) add(studentOf(b, w), 'SBD viết tay (máy đọc)', sbd8(w)); }
      const read = r.hwFix && r.hwFix.sbd ? String(r.hwFix.sbd.read) : String(r.sbd || '');
      if (/[_?]/.test(read) && /[0-9]/.test(read)) {
        const m = b.students.filter(s => normSbd(s.sbd) && patMatch(read, s.sbd)), mf = m.filter(ctx.isFree);
        const one = mf.length === 1 ? mf[0] : m.length === 1 ? m[0] : null;
        add(one, 'Ô tô (đoán cột tô thiếu)', read.replace(/\?/g, '×'));
      } else if (/^[0-9]+$/.test(read)) {
        const s = studentOf(b, read);
        srcs.push({ k: normSbd(read), s, by: 'Ô tô', txt: sbd8(read) + (s ? ' = ' + s.name : ' – không có trong danh sách'), bubble: true });
      }
      const real = srcs.filter(x => x.s);
      const named = real.find(x => /Họ tên/.test(x.by));
      const votes = new Map(); real.forEach(x => votes.set(x.k, (votes.get(x.k) || 0) + 1));
      const best = named || real.slice().sort((x, y) => votes.get(y.k) - votes.get(x.k))[0];
      if (best) {
        const own = (ctx.cnt.get(best.k) || 0) - (normSbd(r.sbd) === best.k ? 1 : 0);
        out.sbd = { k: best.k, s: best.s, agree: votes.get(best.k), srcs, taken: own > 0,
          same: normSbd(r.sbd) === best.k && !(r.hwFix && r.hwFix.sbd) };
      } else out.sbd = { k: '', s: null, agree: 0, srcs };
    }
    if (madeTrouble(b, r, iss)) {
      const codes = Object.keys(b.keys), srcs = [], ai = r.aiId || {};
      const aiM = String(ai.made || '').replace(/\D/g, '');
      if (aiM && keyFor(b, aiM)) srcs.push({ k: String(+aiM), c: aiM, by: 'Mã đề viết tay (AI đọc)' });
      if (r.hwFix && r.hwFix.made && keyFor(b, r.made)) srcs.push({ k: String(+r.made), c: r.made, by: 'Mã đề viết tay (máy đọc)' });
      const read = r.hwFix && r.hwFix.made ? String(r.hwFix.made.read) : String(r.made || '');
      if (/[_?]/.test(read) && /[0-9]/.test(read)) {
        const m = codes.filter(c => patMatch(read, c));
        if (m.length === 1) srcs.push({ k: String(+m[0]), c: m[0], by: 'Ô tô (chỉ 1 mã đề đã nhập đáp án khớp)' });
      }
      const ms = madeSuggest(r, b); if (ms.length === 1) srcs.push({ k: String(+ms[0]), c: ms[0], by: 'Gợi ý của bộ đọc' });
      const votes = new Map(); srcs.forEach(x => votes.set(x.k, (votes.get(x.k) || 0) + 1));
      const best = srcs.slice().sort((x, y) => votes.get(y.k) - votes.get(x.k))[0];
      out.made = best ? { c: best.c, agree: votes.get(best.k), srcs } : { c: '', agree: 0, srcs };
    }
    const parts = [out.sbd, out.made].filter(Boolean);
    out.any = parts.some(p => p.k || p.c);
    out.full = parts.length > 0 && parts.every(p => p.k || p.c);
    out.two = out.full && parts.every(p => p.agree >= 2) && !(out.sbd && out.sbd.taken);
    return out;
  }
  function rsRows(b) {
    const groups = paperGroups(b, RES), ctx = rsContext(b);
    const rows = RES.filter(r => !isGraded(r)).map(r => ({ r, iss: preIssues(b, r, groups) })).filter(x => x.iss.length)
      .map(x => Object.assign(x, { sg: rsSuggest(b, x.r, x.iss, ctx) }));
    // loại trừ: còn đúng 1 phiếu chưa rõ chủ và đúng 1 em chưa có bài
    const lost = rows.filter(x => x.sg.sbd && !x.sg.sbd.k);
    if (lost.length === 1 && ctx.free.length === 1) {
      const s = ctx.free[0], sb = lost[0].sg.sbd;
      sb.srcs.push({ k: normSbd(s.sbd), s, by: 'Loại trừ (em duy nhất chưa có bài)' });
      Object.assign(sb, { k: normSbd(s.sbd), s, agree: 1, taken: false });
      lost[0].sg.any = true; lost[0].sg.full = !lost[0].sg.made || !!lost[0].sg.made.c;
    }
    return { rows, ctx };
  }
  function rsApply(ids) {
    const b = B(), { rows } = rsRows(b);
    const pick = ids === 'two' ? rows.filter(x => x.sg.two) : rows.filter(x => ids.includes(x.r.id) && x.sg.any);
    let n = 0;
    for (const { r, sg } of pick) {
      const by = [];
      if (sg.sbd && sg.sbd.k) {
        r.sbd = fitCode(sg.sbd.s ? sg.sbd.s.sbd : sg.sbd.k, layOfRec(r).structure.sbd);
        if (r.hwFix) delete r.hwFix.sbd;
        by.push(...sg.sbd.srcs.filter(x => x.k === sg.sbd.k).map(x => x.by));
      }
      if (sg.made && sg.made.c) {
        r.made = sg.made.c; if (r.hwFix) delete r.hwFix.made;
        by.push(...sg.made.srcs.filter(x => String(+x.c) === String(+sg.made.c)).map(x => x.by));
      }
      // chữ viết tay khác số đã chọn (em ghi nhầm SBD) không còn là lỗi cần xem: giáo viên đã xác nhận
      const left = readingIssues(r, b);
      if (left.length && left.every(t => /^(Số báo danh|Mã đề|SBD)/.test(t))) r.reviewedReading = reviewSignature(r, left);
      r.idFix = { t: Date.now(), by: [...new Set(by)].join(' + ') };
      commitResult(r); n++;
    }
    render();
    if (n) toast(`Đã xác nhận ${n} phiếu`, 2500);
  }
  function rsAiPrompt() {
    return `Ảnh là phiếu trả lời trắc nghiệm của học sinh Việt Nam. Chỉ đọc CHỮ VIẾT TAY của học sinh, không đọc các ô tròn đã tô:
1) Họ tên thí sinh viết tay (phiếu đã rọc phách, không còn chỗ ghi tên thì để rỗng).
2) Các chữ số SỐ BÁO DANH viết tay trong các ô vuông phía trên cột tô số báo danh.
3) Các chữ số MÃ ĐỀ viết tay trong các ô phía trên cột tô mã đề.
Trả về DUY NHẤT một đối tượng JSON: {"ho_ten":"họ tên có dấu","sbd_viet":"chuỗi chữ số","made_viet":"chuỗi chữ số"}.
Chữ nào không đọc được thì để chuỗi rỗng, không đoán.`;
  }
  let rsAiBusy = false;
  async function rsAiRun() {
    if (rsAiBusy) return;
    const b = B(), bid = S.cur, key = aiKey();
    const list = rsRows(b).rows.filter(x => (x.sg.sbd || x.sg.made) && !x.r.aiId).map(x => x.r);
    if (!list.length) return toast('Các phiếu lỗi đã được AI đọc rồi');
    rsAiBusy = true;
    let stop = false, done = 0, fail = 0, fatal = '', next = 0;
    progBox('🤖 AI đang đọc họ tên, số viết tay…', 0, list.length, () => { stop = true; });
    // ảnh nhỏ lại (cạnh dài 1200px) là đủ đọc tên và chữ số – gửi nhanh hơn nhiều so với ảnh gốc
    const small = async blob => {
      try {
        const bm = await createImageBitmap(blob), k = Math.min(1, 1200 / Math.max(bm.width, bm.height));
        const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
        c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
        return await new Promise(ok => c.toBlob(x => ok(x || blob), 'image/jpeg', 0.82));
      } catch (e) { return blob; }
    };
    const worker = async () => {
      while (!stop && !fatal && S.cur === bid && next < list.length) {
        const rec = list[next++];
        try {
          const blob = rec.img || (rec.imgUrl ? await remoteImg(rec.imgUrl) : null);
          if (!blob) throw new Error('Không có ảnh');
          const ai = await aiCall(key, await blob64(await small(blob)), rsAiPrompt(), () => stop || !!fatal, true);
          rec.aiId = { t: Date.now(), ten: String(ai.ho_ten || '').trim().slice(0, 60), sbd: String(ai.sbd_viet || '').replace(/\D/g, '').slice(0, 8), made: String(ai.made_viet || '').replace(/\D/g, '').slice(0, 4) };
          await resPut(rec);
        } catch (e) {
          if (e.message === 'stop') return;
          if (e.fatal) { fatal = fatal || e.message; return; }
          fail++;
        }
        done++; progBox('🤖 AI đang đọc họ tên, số viết tay…', done, list.length, () => { stop = true; });
      }
    };
    try { await Promise.all([worker(), worker(), worker()]); }   // 3 phiếu cùng lúc
    finally { rsAiBusy = false; progClose(); }
    if (S.cur === bid) render();
    if (fatal) alert(fatal);
    else toast(`AI đã đọc ${done - fail} phiếu` + (fail ? `, ${fail} phiếu lỗi` : ''), 4000);
  }
  function rsAiStart() {
    if (aiKey()) return rsAiRun();
    modal('Nhờ AI đọc chữ viết tay', `<div class="card">
      <div class="mute">AI (Gemini của Google) đọc <b>họ tên và số báo danh, mã đề học sinh viết tay</b> trên các phiếu lỗi để app gợi ý đúng em. AI không tự sửa: thầy cô vẫn bấm xác nhận.</div>
      <label class="f" style="margin-top:10px">Khoá Gemini API của thầy cô</label>
      <input type="password" id="rsKey" placeholder="Dán khoá bắt đầu bằng AIza…" autocomplete="off">
      <div class="mute" style="margin-top:4px">Chưa có khoá: vào <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>, đăng nhập Gmail, bấm <b>Create API key</b> (miễn phí). Khoá chỉ lưu trên trình duyệt của máy này.</div>
      <div class="warnbox" style="margin-top:8px">Ảnh phiếu (có họ tên học sinh) sẽ được gửi tới Google để AI đọc.</div>
      <button class="btn pri big" id="rsGo" style="margin-top:10px">🤖 Đọc các phiếu lỗi</button></div>`, (mb, close) => {
      mb.querySelector('#rsGo').onclick = () => {
        const k = mb.querySelector('#rsKey').value.trim();
        if (!/^\S{20,}$/.test(k)) return toast('Dán khoá Gemini API trước đã');
        LS.set('tn_gemini_key', k); close(); rsAiRun();
      };
    });
  }
  function rsAssistHTML(b, needN, ungN) {
    if (!needN) return '';
    const { rows, ctx } = rsRows(b);
    const cards = rows.filter(x => x.sg.any), two = cards.filter(x => x.sg.two);
    const noAi = rows.filter(x => (x.sg.sbd || x.sg.made) && !x.r.aiId).length;
    const tile = (lbl, v, col, bg) => `<div style="flex:1 1 150px;background:${bg || '#fff'};border:1px solid ${bg ? '#fcd34d' : 'var(--line)'};border-radius:12px;padding:10px 14px"><div class="mute">${lbl}</div><div style="font-size:calc(30px * var(--fz));font-weight:800;color:${col}">${v}</div></div>`;
    let h = `<div class="card"><h2>Trợ lý rà soát</h2>
      <div style="display:flex;flex-wrap:wrap;gap:10px">${tile('Đã quét', RES.length, 'var(--ink)')}${tile('Đọc tốt, không cần xem', Math.max(0, ungN - needN), '#15803d')}${tile('Gợi ý khớp 2 nguồn', two.length, '#1d4ed8')}${tile('Cần thầy cô xác nhận', needN - two.length, '#b45309', '#fffbeb')}</div>
      ${two.length ? `<div class="row" style="margin-top:12px;align-items:center"><div style="flex:1 1 300px"><b>Duyệt nhanh:</b> <span class="mute">${two.length} phiếu có gợi ý khớp từ 2 nguồn trở lên (ô tô, số viết tay, họ tên viết tay).</span></div>
        <button class="btn pri" data-act="rs-okall" style="min-height:50px;font-size:calc(16px * var(--fz))">✔ Duyệt tất cả ${two.length} phiếu</button></div>` : ''}
      ${noAi ? `<div class="row" style="margin-top:10px;align-items:center"><div style="flex:1 1 300px" class="mute">${noAi} phiếu lỗi số báo danh / mã đề chưa được AI đọc họ tên, số viết tay.</div>
        <button class="btn" data-act="rs-ai" style="border-color:#7c3aed;color:#6d28d9;min-height:46px">🤖 Nhờ AI đọc ${noAi} phiếu</button></div>` : ''}</div>`;
    if (cards.length) h += `<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start"><div style="flex:999 1 560px;min-width:0">${cards.map(({ r, iss, sg }) => {
      const col = sg.two ? '#93c5fd' : '#fcd34d', bg = sg.two ? '#eff6ff' : '#fffbeb';
      const ev = [];
      if (sg.sbd) sg.sbd.srcs.forEach(x => ev.push([x.k && x.k === sg.sbd.k, x.by, (x.txt != null ? x.txt : '') + (x.s && !x.bubble && foldVi(x.txt) !== foldVi(x.s.name) ? ' → ' + x.s.name : '')]));
      if (sg.made) sg.made.srcs.forEach(x => ev.push([String(+x.c) === String(+sg.made.c), x.by, x.c]));
      const want = [sg.sbd && (sg.sbd.s ? `${esc(sg.sbd.s.name)} <span class="mute">· ${esc(sbd8(sg.sbd.s.sbd))}</span>` : '<span class="mute">Chưa rõ em nào</span>'),
        sg.made && (sg.made.c ? `Mã đề ${esc(sg.made.c)}` : '<span class="mute">Chưa rõ mã đề</span>')].filter(Boolean).join('<br>');
      return `<div style="background:#fff;border:2px solid ${col};border-radius:14px;margin:0 0 12px;overflow:hidden">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;padding:10px 14px;background:${bg}"><b>${esc(idText(b, r))} · ${esc(shortIssues(iss, 60))}</b>
        <span class="chip" style="background:#fff;color:${sg.two ? '#1d4ed8' : '#b45309'};border:1px solid ${col}">${sg.two ? 'Khớp 2 nguồn – chờ duyệt' : 'Cần xác nhận'}</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 14px">
          <div data-act="openres" data-id="${r.id}" title="Chạm để xem cả phiếu" style="flex:1 1 260px;max-width:420px;max-height:320px;overflow:hidden;border-radius:8px;cursor:zoom-in"><canvas data-th="${r.id}" style="width:100%;border:1px solid var(--line);border-radius:8px"></canvas></div>
          <div style="flex:1 1 260px;min-width:0;display:flex;flex-direction:column;gap:8px">
            <div>${ev.map(([ok, by, v]) => `<div style="display:flex;gap:8px;align-items:baseline"><b style="color:${ok ? '#15803d' : '#b91c1c'};min-width:18px">${ok ? '✓' : '✗'}</b><span class="mute" style="min-width:150px">${esc(by)}</span><b>${esc(v || '—')}</b></div>`).join('')}
              ${r.aiId && r.aiId.ten && !(sg.sbd && sg.sbd.srcs.some(x => /Họ tên/.test(x.by))) ? `<div class="mute">AI đọc tên: “${esc(r.aiId.ten)}” – không khớp ai trong danh sách</div>` : ''}</div>
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:8px 12px"><div class="mute">Máy gợi ý</div><div style="font-size:calc(20px * var(--fz));font-weight:800">${want}</div>
              ${sg.sbd && sg.sbd.taken ? '<div style="color:#b45309">⚠ Em này đã có một bài khác trong đợt – mở phiếu để kiểm tra</div>' : ''}</div>
            <div class="row">${sg.full ? `<button class="btn" data-act="rs-ok" data-id="${r.id}" style="background:#15803d;border-color:#15803d;color:#fff;min-height:48px;font-size:calc(16px * var(--fz))">✔ Đúng</button>` : ''}
              <button class="btn" data-act="openres" data-id="${r.id}" style="min-height:48px">Mở phiếu, chọn em khác</button></div>
          </div></div></div>`;
    }).join('')}</div>
      ${ctx.free.length && ctx.free.length <= 15 ? `<div class="card" style="flex:1 1 240px;margin:0"><h2>Chưa có bài (${ctx.free.length})</h2><div class="mute">Học sinh trong danh sách chưa có phiếu nào trong đợt.</div>
        ${ctx.free.map(s => `<div style="padding:6px 0;border-top:1px solid var(--line)"><span class="mute">${esc(sbd8(s.sbd))}</span> ${esc(s.name)}</div>`).join('')}</div>` : ''}</div>`;
    return h;
  }

  // ---------------- bước 2: rà soát ảnh phiếu ----------------
  function rsHTML() {
    const b = B(), groups = paperGroups(b, RES), fails = FAILED.get(b.id) || [];
    const items = RES.map(r => ({ r, iss: isGraded(r) ? [] : preIssues(b, r, groups), note: isGraded(r) ? [] : preNotes(b, r) }));
    const need = items.filter(x => x.iss.length), ung = items.filter(x => !isGraded(x.r)).length;
    let h = flowHTML(2) + `<div class="card"><h2>Bước 2 · Rà soát ảnh phiếu</h2>
      <div class="stats" style="font-size:calc(14px * var(--fz))"><span>Đã quét <b>${RES.length}</b></span><span>Chưa chấm <b>${ung}</b></span><span style="color:#b42318">Cần rà soát <b>${need.length}</b></span>${fails.length ? `<span style="color:#b42318">Ảnh không đọc được <b>${fails.length}</b></span>` : ''}</div>
      ${need.length ? `<div class="warnbox">Chạm vào từng phiếu có ghi lỗi màu đỏ, đối chiếu với ảnh rồi sửa (số báo danh, mã đề, ô tô…). Sửa xong, phiếu tự ra khỏi danh sách. Nếu app đọc đúng (học sinh tô 2 ô thật) thì bấm <b>Đã đối chiếu, giữ kết quả đọc</b>.</div>`
        : ung ? `<div class="okbox">✔ Không còn phiếu cần rà soát. <button class="btn sm pri" data-tab="cham" style="margin-left:6px">Sang bước 3: Chấm bài ›</button></div>`
        : `<div class="mute">Không có phiếu nào đang chờ chấm.${RES.length ? '' : ' Sang bước 1 để quét ảnh phiếu.'}</div>`}
      ${(nd => nd ? `<div class="errbox" style="margin-top:10px"><b>${nd} ảnh là phiếu đã quét trước đó</b> (cùng tệp ảnh hoặc cùng một phiếu chụp lại). <button class="btn sm pri" data-act="dedupres" style="margin-left:6px">🗑 Xoá ${nd} bản quét trùng</button></div>` : '')(dupIds(RES, b).length)}
      ${need.length || fails.length ? `<div class="row" style="margin-top:10px"><button class="btn pri" data-act="zipreview" title="Tải về máy các ảnh cần rà soát; tên mỗi ảnh ghi rõ lỗi">⬇ Tải ${need.length + fails.length} ảnh cần rà soát (tên ảnh ghi lỗi)</button></div>` : ''}
      <div class="row" style="margin-top:10px;align-items:center"><label class="toggle"><input type="checkbox" data-rsall ${rsAll ? 'checked' : ''}> Hiện tất cả ảnh (${RES.length})</label>
        ${RES.length ? `<button class="btn sm" data-act="regrade" title="Đọc lại tất cả ảnh đã lưu bằng bộ đọc mới nhất">🔄 Đọc lại tất cả ảnh</button><button class="btn sm" data-act="zipmarked">⬇ Tải tất cả ảnh</button><button class="btn sm" data-act="movepapers">↪ Chuyển phiếu sang đợt khác</button><button class="btn sm danger" data-act="clearres">🗑 Xoá tất cả ảnh</button>` : ''}</div>
      <div class="mute" style="margin-top:6px">Bấm <b>🗑</b> ở góc ảnh để xoá ảnh đó (ảnh chụp hỏng, chụp trùng, nhầm lớp…). Phiếu chưa chấm: vòng <b style="color:#7c3aed">tím</b> là ô app đọc được là đã tô, vòng <b style="color:#2563eb">xanh dương</b> là SBD, mã đề. Phiếu đã chấm: <b style="color:#16a34a">xanh</b> đúng, <b style="color:#dc2626">đỏ</b> sai. Chạm vào ảnh để xem lớn và sửa.</div></div>`;
    h += rsAssistHTML(b, need.length, ung);
    if (fails.length) h += `<div class="card"><h2>Ảnh không đọc được (${fails.length})</h2>
      <div class="mute">Các ảnh này không thấy đủ 6 ô vuông đen hoặc bị mờ, nghiêng. Chụp lại phiếu rồi quét lại ở bước 1.</div>
      ${fails.map((f, i) => `<div class="failrow">${f.url ? `<img src="${f.url}" alt="">` : ''}<div style="flex:1;min-width:0"><b>${esc(f.name)}</b><span class="tissue">${esc(f.reason)}</span></div><button class="btn sm" data-act="dropfail" data-i="${i}">Bỏ qua</button></div>`).join('')}
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="dropfail" data-i="all">Bỏ qua tất cả</button><button class="btn sm pri" data-tab="quet">📷 Quét lại ở bước 1</button></div></div>`;
    const key = r => (+normSbd(r.sbd) || 1e12);
    const inCards = new Set(rsAll ? [] : rsRows(b).rows.filter(x => x.sg.any).map(x => x.r.id));
    const show = (rsAll ? items : need.filter(x => !inCards.has(x.r.id))).slice().sort((x, y) => (y.iss.length > 0) - (x.iss.length > 0) || key(x.r) - key(y.r));
    if (show.length) h += `<div class="card"><div class="thumbs">${show.map(({ r, iss, note }) => {
      const g = grade(r, b), s = studentOf(b, realSbd(b, r));
      const sc = !isGraded(r) ? '<b style="color:var(--mute)">Chưa chấm</b>' : `<b>${g.has ? fmt(g.total) + (g.missing.length ? ' · Tạm tính' : '') : '—'}</b>`;
      return `<div class="thumb" data-act="openres" data-id="${r.id}" ${iss.length ? 'style="border:2px solid #f04438"' : ''}><button class="tdel" data-act="delres" data-id="${r.id}" title="Xoá ảnh này">🗑</button><canvas data-th="${r.id}"></canvas><div class="tcap">${sc} <span>${s ? esc(s.name) : esc(idText(b, r))}</span>
        <small>${esc(idText(b, r))} · Mã đề ${esc(r.made || '—')}</small>${iss.map(t => `<span class="tissue">⚠ ${esc(t)}</span>`).join('')}${note.map(t => `<span class="tissue" style="color:#b54708">ℹ ${esc(t)}</span>`).join('')}</div></div>`;
    }).join('')}</div></div>`;
    if (need.length) h += `<div class="card"><button class="btn full" data-tab="cham">Bỏ qua, sang bước 3: Chấm bài ›</button><div class="mute" style="margin-top:6px">Phiếu còn lỗi sẽ chưa được chấm cho tới khi rà soát xong.</div></div>`;
    return h;
  }

  // ---------------- bước 3: chấm một lần ----------------
  function gradeHTML() {
    const b = B(), fails = FAILED.get(b.id) || [], groups = paperGroups(b, RES);
    const ung = RES.filter(r => !isGraded(r)), bad = ung.filter(r => preIssues(b, r, groups).length), ready = ung.length - bad.length;
    const done = RES.length - ung.length, codes = Object.keys(b.keys).sort(), miss = codes.filter(c => missingKey(b, b.keys[c]).length);
    const chk = (ok, t) => `<div class="chk"><span class="ic">${ok === true ? '✅' : ok === false ? '⚠️' : 'ℹ️'}</span><div style="flex:1">${t}</div></div>`;
    let h = flowHTML(3) + `<div class="card"><h2>Bước 3 · Chấm bài</h2>
      <div class="mute" style="margin-bottom:4px">Kiểm tra lần cuối rồi bấm chấm. App tính điểm <b>một lần</b> cho tất cả phiếu đã rà soát xong.</div>
      ${chk(codes.length > 0 && !miss.length, codes.length ? `Đáp án: <b>${codes.length}</b> mã đề (${codes.map(esc).join(', ')})${miss.length ? ` – mã đề <b>${miss.map(esc).join(', ')}</b> còn thiếu đáp án <button class="btn sm" data-tab="key">Sửa đáp án</button>` : ''}` : `<b>Chưa nhập đáp án</b> <button class="btn sm" data-tab="key">Nhập đáp án</button>`)}
      ${chk(b.students.length ? true : null, b.students.length ? `Danh sách: <b>${b.students.length}</b> thí sinh` : 'Chưa nhập danh sách thí sinh (không bắt buộc – bảng điểm sẽ không có họ tên)')}
      ${chk(ung.length ? true : null, `Phiếu chờ chấm: <b>${ung.length}</b>${done ? ` · đã chấm trước đó: <b>${done}</b>` : ''}`)}
      ${chk(!bad.length, bad.length ? `Còn <b>${bad.length}</b> phiếu cần rà soát (chưa được chấm) <button class="btn sm" data-tab="rs">Rà soát</button>` : 'Không còn phiếu cần rà soát')}
      ${fails.length ? chk(false, `<b>${fails.length}</b> ảnh không đọc được – chụp lại và quét lại <button class="btn sm" data-tab="rs">Xem</button>`) : ''}
      ${tlOn(b) ? chk(null, 'Đề có tự luận: chấm xong thì nhập điểm tự luận ở tab 📊 Kết quả hoặc 👥 Thí sinh.') : ''}
    </div>`;
    if (!codes.length) h += `<div class="card"><div class="warnbox">Nhập đáp án trước khi chấm.</div></div>`;
    else if (!ung.length) h += `<div class="card">${RES.length ? `<div class="okbox">✔ Tất cả phiếu đã được chấm.</div><button class="btn pri full" data-tab="res" style="margin-top:8px">📊 Xem kết quả ›</button>`
      : `<div class="mute">Chưa có phiếu nào.</div><button class="btn pri full" data-tab="quet" style="margin-top:8px">📷 Sang bước 1: Quét ảnh</button>`}</div>`;
    else h += `<div class="card"><button class="btn pri big full" data-act="gradeall" ${ready ? '' : 'disabled'}>✅ Chấm ${ready} phiếu</button>
      ${bad.length ? `<div class="mute" style="margin-top:6px">${bad.length} phiếu còn lỗi để lại, rà soát xong quay lại bấm chấm tiếp.</div>` : ''}</div>`;
    return h;
  }
  let gradingAll = false;
  async function gradeAll() {
    if (gradingAll) return;
    const b = B();
    if (!b || !Object.keys(b.keys).length) { toast('Nhập đáp án trước khi chấm.'); return; }
    if (hasBatchConflict(b)) { toast('Cần xử lý xung đột đồng bộ trước khi chấm.'); return; }
    const groups = paperGroups(b, RES);
    const list = RES.filter(r => !isGraded(r) && !preIssues(b, r, groups).length);
    if (!list.length) return;
    const miss = Object.keys(b.keys).filter(c => missingKey(b, b.keys[c]).length);
    if (miss.length && !confirm(`Đáp án mã đề ${miss.join(', ')} còn thiếu. Bài của các mã đề này sẽ chỉ có điểm tạm tính. Vẫn chấm?`)) return;
    gradingAll = true;
    const now = Date.now();
    let saved = 0, fail = 0;
    try {
      const n = list.length;
      let done = 0, next = 0;
      progBox('Đang chấm bài…', 0, n); await nextFrame();
      const step = async () => {
        while (next < n) {
          const r = list[next++];
          const updated = { ...r, graded: true, gradedAt: now, synced: false };
          // Chỉ đổi trạng thái trên giao diện sau khi giao dịch IndexedDB hoàn tất.
          try {
            await resPut(updated);
          } catch (e) {
            fail++;
            done++;
            progBox(`Đã lưu ${saved}/${n} · lỗi lưu ${fail}`, done, n);
            if (done % 3 === 0) await nextFrame();
            continue;
          }
          Object.assign(r, { graded: updated.graded, gradedAt: updated.gradedAt, synced: updated.synced });
          saved++;
          // Đồng bộ là bước riêng: lỗi mạng không làm mất kết quả đã lưu cục bộ.
          syncRec(r).catch(() => { });
          done++;
          progBox(`Đã lưu ${saved}/${n} · lỗi lưu ${fail}`, done, n);
          if (done % 3 === 0) await nextFrame();
        }
      };
      await Promise.all([step(), step(), step()]);
      progBox(fail ? `⚠ Đã lưu ${saved}/${n}, còn ${fail} phiếu chưa lưu` : '✔ Đã chấm xong', n, n);
      if (saved) noteGraded(b.id, now);
    } finally { gradingAll = false; progClose(900); }
    beep(!fail);
    if (S.cur !== b.id || view !== 'batch') return;
    tab = fail ? 'cham' : 'res';
    window.scrollTo(0, 0); render();
    toast(fail
      ? `Đã lưu ${saved}/${list.length} phiếu. ${fail} phiếu vẫn chờ chấm. Kiểm tra bộ nhớ rồi bấm Chấm bài lại.`
      : `Đã chấm và lưu ${saved} phiếu`, fail ? 6500 : 4000);
  }


  // ---------- gợi ý sửa SBD / mã đề khi phiếu tô thiếu, tô 2 ô hoặc tô mã đề không có ----------
  // Các chữ số đang được tô ở từng cột (lấy từ vết tô đã lưu – dùng được cả cho phiếu chấm trước đây)
  function colDigits(rec, pre, ncol) {
    const BIDX = bidx(layOfRec(rec));
    return [...Array(ncol).keys()].map(c => [...Array(10).keys()].filter(d => {
      const m = rec.marks?.[BIDX[`${pre}_${c}_${d}`]]; return m && m[3] === 1;
    }).map(String));
  }
  // so khớp chuỗi đã đọc (chữ số / '?' / '_') với một mã; trả về số vị trí lệch
  function mismatch(read, alt, code) {
    if (read.length !== code.length) return 99;
    let n = 0;
    for (let i = 0; i < read.length; i++) {
      const ch = read[i], d = code[i];
      if (/[0-9]/.test(ch)) { if (ch !== d) n++; }
      else if (ch === '?') { if (!(alt[i] || []).includes(d)) n++; }
      else n += 0.5;   // cột bỏ trống: chưa biết
    }
    return n;
  }
  // ---------- chữ số viết tay ở ô SBD / mã đề (bộ đọc trả về xác suất 0–9 cho từng ô có chữ) ----------
  const compactHw = hw => hw ? { sbd: hw.sbd.map(c => c && c.p ? c.p : null), made: hw.made.map(c => c && c.p ? c.p : null) } : null;
  // điểm (log) của một mã theo cả vết tô lẫn chữ viết tay
  function hwScore(read, alt, cells, code) {
    let sc = 0;
    for (let i = 0; i < read.length; i++) {
      const ch = read[i], d = +code[i], p = cells && cells[i];
      const bub = /[0-9]/.test(ch) ? (ch === code[i] ? 0.9 : 0.011) : ch === '?' ? ((alt[i] || []).includes(code[i]) ? 0.45 : 0.01) : 0.1;
      const hw = p ? 0.9 * p[d] + 0.01 : 0.1;
      sc += Math.log(bub) + Math.log(hw);
    }
    return sc;
  }
  // xếp hạng các mã ứng viên; trả về [{code, conf}] (conf = xác suất tương đối giữa các ứng viên)
  function hwRank(rec, kind, codes) {
    const read = String(rec[kind] || ''), n = layOfRec(rec).structure[kind];
    if (read.length !== n || !codes.length) return [];
    const cells = rec.hw && rec.hw[kind], alt = colDigits(rec, kind, n);
    const sc = codes.map(c => ({ code: c, s: hwScore(read, alt, cells, fitCode(c, n)) })).sort((a, c) => c.s - a.s);
    const m = sc[0].s, z = sc.reduce((t, x) => t + Math.exp(x.s - m), 0);
    return sc.map(x => ({ code: x.code, conf: Math.exp(x.s - m) / z }));
  }
  // khi không có danh sách / chưa nhập mã đề: đọc từng cột lỗi theo chữ viết tay (chỉ khi rất chắc)
  function hwDigits(rec, kind) {
    const read = String(rec[kind] || ''), cells = rec.hw && rec.hw[kind]; if (!cells) return null;
    const alt = colDigits(rec, kind, read.length); let out = '', conf = 1;
    for (let i = 0; i < read.length; i++) {
      if (/[0-9]/.test(read[i])) { out += read[i]; continue; }
      const p = cells[i]; if (!p) return null;
      let d = 0; for (let k = 1; k < 10; k++) if (p[k] > p[d]) d = k;
      if (p[d] < (read[i] === '?' && !(alt[i] || []).includes(String(d)) ? 0.98 : 0.9)) return null;
      out += d; conf *= p[d];
    }
    return { code: out, conf };
  }
  const hwLabel = { sbd: 'Số báo danh', made: 'Mã đề' };
  // Phiếu tô trống / tô 2 ô ở SBD hoặc mã đề: lấy theo chữ viết tay (đánh dấu cần xác nhận)
  function hwFix(rec, b) {
    if (!rec.hw) return;
    for (const kind of ['sbd', 'made']) {
      const read = String(rec[kind] || '');
      if (!/[_?]/.test(read)) continue;                         // phần tô đọc rõ → giữ nguyên
      let pick = null;
      if (kind === 'sbd' && isStt(b)) continue;
      const codes = kind === 'sbd' ? b.students.map(s => String(s.sbd)).filter(c => /^[0-9]{1,8}$/.test(c)) : Object.keys(b.keys).filter(c => /^[0-9]{1,4}$/.test(c));
      if (codes.length) {
        const taken = kind === 'sbd' ? paperGroups(b, RES.filter(r => r.id !== rec.id)) : null;
        const free = taken ? codes.filter(c => !taken.has(normSbd(c))) : codes;
        const rk = hwRank(rec, kind, free.length ? free : codes);
        // đủ chắc: hơn hẳn ứng viên thứ hai (vẫn đánh dấu cần xác nhận)
        if (rk[0] && rk[0].conf >= 0.6 && (!rk[1] || rk[0].conf >= 8 * rk[1].conf)) pick = rk[0];
      } else pick = hwDigits(rec, kind);
      if (!pick) continue;
      rec.hwFix = Object.assign({}, rec.hwFix, { [kind]: { read, conf: Math.round(pick.conf * 100) / 100 } });
      rec[kind] = kind === 'sbd' ? fitCode(pick.code, read.length) : String(pick.code);
    }
  }
  // chữ viết tay khác hẳn số đã tô rõ ràng → nhắc giáo viên đối chiếu
  function hwConflict(rec, kind) {
    const cells = rec.hw && rec.hw[kind];
    let read = String(rec[kind] || '');
    if (cells && /^[0-9]+$/.test(read) && read.length > cells.length) read = fitCode(read, cells.length);
    if (!cells || !/^[0-9]+$/.test(read) || (rec.hwFix && rec.hwFix[kind])) return false;
    for (let i = 0; i < read.length; i++) {
      const p = cells[i]; if (!p) continue;
      const mx = Math.max(...p); if (mx >= 0.97 && p[+read[i]] < 0.005) return true;
    }
    return false;
  }
  function madeSuggest(rec, b) {
    if (keyFor(b, rec.made)) return [];
    const read = String(rec.made || ''), codes = Object.keys(b.keys);
    if (!codes.length) return [];
    if (rec.hw && rec.hw.made && rec.hw.made.some(Boolean) && read.length === layOfRec(rec).structure.made) {
      const rk = hwRank(rec, 'made', codes).filter(x => x.conf >= 0.05).slice(0, 4);
      if (rk.length) return rk.map(x => x.code);
    }
    if (!/[0-9]/.test(read)) return [];
    const alt = colDigits(rec, 'made', read.length);
    const sc = codes.map(c => ({ c, m: mismatch(read, alt, c.padStart(read.length, '0')) }));
    const best = Math.min(...sc.map(x => x.m));
    return best <= 1 ? sc.filter(x => x.m === best).map(x => x.c).slice(0, 4) : [];
  }
  function sbdSuggest(rec, b) {
    const sbd = normSbd(rec.sbd);
    if (sbd && studentOf(b, sbd)) return null;
    const groups = paperGroups(b, RES), read = String(rec.sbd || '');
    if (!b.students.length) return null;
    const free = b.students.filter(s => !groups.has(normSbd(s.sbd)));
    let near = [], hwTop = [];
    if (rec.hw && rec.hw.sbd && rec.hw.sbd.some(Boolean) && read.length === layOfRec(rec).structure.sbd) {
      const pool = free.length ? free : b.students;
      const rk = hwRank(rec, 'sbd', pool.map(s => String(s.sbd)));
      hwTop = rk.filter(x => x.conf >= 0.05).slice(0, 3).map(x => Object.assign({ conf: x.conf }, pool.find(s => String(s.sbd) === x.code)));
    }
    if (/[0-9]/.test(read)) {
      const alt = colDigits(rec, 'sbd', read.length);
      const sc = b.students.map(s => ({ s, m: mismatch(read, alt, fitCode(s.sbd, read.length)) }));
      const best = Math.min(...sc.map(x => x.m));
      if (best <= 1) near = sc.filter(x => x.m === best).map(x => x.s).slice(0, 5);
    }
    return { near, free, hwTop };
  }
  function suggestHTML(rec, b) {
    let h = '';
    if (!/[0-9]/.test(String(rec.made || '')) && Object.keys(b.keys).length) h += `<div class="warnbox">Học sinh <b>không tô mã đề</b>. Xem mã đề viết tay ở đầu phiếu rồi gõ vào ô <b>Mã đề</b> bên dưới.</div>`;
    const ms = madeSuggest(rec, b);
    const clean = /^[0-9]+$/.test(String(rec.made || ''));
    if (ms.length) h += `<div class="warnbox">${clean ? `Nếu đề <b>${esc(rec.made)}</b> có thật thì vào tab <b>Đáp án</b> thêm mã đề này. Nếu học sinh <b>tô nhầm</b>, mã đề gần nhất là:` : `<b>Gợi ý mã đề:</b> phiếu đọc được “${esc(rec.made)}” (có cột tô 2 ô), khớp với mã đề đã nhập:`}
      <select data-pick="made" style="width:auto;margin-left:6px"><option value="">— chọn —</option>${ms.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
      <div class="mute">Đối chiếu mã đề học sinh viết tay ở đầu phiếu trước khi chọn.</div></div>`;
    const ss = sbdSuggest(rec, b);
    if (ss && (ss.near.length || ss.free.length || ss.hwTop.length)) {
      const opt = s => `<option value="${esc(s.sbd)}">${esc(sbd8(s.sbd))} – ${esc(s.name)}${s.cls ? ' (' + esc(s.cls) + ')' : ''}</option>`;
      h += `<div class="warnbox"><b>Chọn học sinh cho phiếu này:</b>
        <select data-pick="sbd" style="margin-top:6px"><option value="">— chọn theo số báo danh / họ tên —</option>
        ${ss.hwTop.length ? `<optgroup label="Theo chữ viết tay">${ss.hwTop.map(x => `<option value="${esc(x.sbd)}">${esc(sbd8(x.sbd))} – ${esc(x.name)} (${Math.round(x.conf * 100)}%)</option>`).join('')}</optgroup>` : ''}
        ${ss.near.length ? `<optgroup label="Gần với số đã tô">${ss.near.map(opt).join('')}</optgroup>` : ''}
        ${ss.free.length ? `<optgroup label="Chưa có bài (${ss.free.length})">${ss.free.map(opt).join('')}</optgroup>` : ''}</select>
        <div class="mute">Xem số báo danh / họ tên học sinh viết tay ở đầu phiếu (phần phách) rồi chọn.</div></div>`;
    }
    return h;
  }

  // phiếu hoàn toàn không có SBD: không tô ô nào, không viết chữ số nào
  const noSbd = rec => !/[0-9?]/.test(String(rec.sbd || '')) && !(rec.hw && rec.hw.sbd && rec.hw.sbd.some(Boolean));
  function resultCardHTML(rec, compact) {
    const b = B(), g0 = grade(rec, b), st = studentOf(b, realSbd(b, rec)), ungr = !isGraded(rec);
    const g = ungr ? Object.assign({}, g0, { has: false }) : g0;
    const sc = ungr ? `<div class="score-big" style="color:var(--mute);font-size:calc(26px * var(--fz))">Chưa chấm</div>` : g.has ? `<div class="score-big">${fmt(g.total)}<small>/${fmt(g.max)}</small></div>` : `<div class="score-big" style="color:var(--mute);font-size:calc(28px * var(--fz))">Chưa có đáp án</div>`;
    let h = `<div class="row" style="align-items:flex-start;gap:14px">${sc}<div style="flex:1;min-width:170px">
      ${g.has ? `${nums(b).n1 ? `<span class="pill">Phần I: ${fmt(g.p1)}</span>` : ''}${nums(b).n2 ? `<span class="pill">Phần II: ${fmt(g.p2)}</span>` : ''}${nums(b).n3 ? `<span class="pill">Phần III: ${fmt(g.p3)}</span>` : ''}${tlOn(b) ? `<span class="pill">Tự luận: ${g.tl != null ? fmt(g.tl) : '—'}</span>` : ''}
      <div class="mute">${[nums(b).n1 ? `Phần I đúng ${g.n1}/${g.c1.filter(x => x !== null).length}` : '', nums(b).n3 ? `Phần III đúng ${g.n3}/${g.c3.filter(x => x !== null).length}` : ''].filter(Boolean).join(' · ')}</div>` : ''}
      <div style="margin-top:4px"><b>${st ? esc(st.name) : !b.students.length && normSbd(rec.sbd) ? esc(idText(b, rec)) : '<span class="mute">(không có trong danh sách)</span>'}</b> ${st && st.cls ? '· ' + esc(st.cls) : ''}</div>
      </div></div>`;
    if (ungr) { const iss = preIssues(b, rec, paperGroups(b, RES)); h += iss.length ? `<div class="errbox"><b>Cần rà soát trước khi chấm:</b> ${iss.map(esc).join(' · ')}</div>` : `<div class="okbox">✔ Phiếu đọc ổn – sẽ được tính điểm khi bấm <b>Chấm bài</b> (bước 3).</div>`; }
    if (g.missing.length && !ungr) h += incompleteNotice(g.code, g.missing);
    if (!keyFor(b, rec.made) && Object.keys(b.keys).length) h += `<div class="warnbox">Mã đề “${esc(rec.made)}” không khớp đề nào đã nhập.</div>`;
    const issues = readingIssues(rec, b);
    if (pendingReading(rec, issues)) h += `<div class="warnbox"><b>Cần đối chiếu ảnh phiếu. Điểm chỉ là tạm tính.</b><br>${issues.map(esc).join(' · ')}</div>`;
    if (rec.cancelled && rec.cancelled.length && !rec.edited) h += `<div class="mute" style="margin-top:6px;padding:6px 10px;border-left:4px solid #0ea5e9;background:#f0f9ff;border-radius:6px">✂ Học sinh gạch bỏ ô đã tô và chọn ô khác – máy đã bỏ ô bị gạch: ${rec.cancelled.map(esc).join(' · ')}</div>`;
    if (tlOn(b) && g.has) h += `<div class="warnbox" data-tl-notice ${g.tlMissing ? '' : 'hidden'}>Chưa nhập điểm tự luận. Tổng đang hiển thị là điểm tạm tính.</div>`;
    if (!normSbd(rec.sbd) && isStt(b)) h += `<div class="warnbox">Bài chưa có số thứ tự – nhập STT của bài trong phòng vào ô <b>Số thứ tự</b> bên dưới.</div>`;
    else if (!normSbd(rec.sbd)) h += noSbd(rec) ? `<div class="errbox" style="font-size:1.1em"><b>⚠ Phiếu KHÔNG có số báo danh</b> (học sinh không tô, không viết).<br>Để riêng bài này, đối chiếu với phách xem là bài của ai rồi nhập số báo danh vào ô <b>Số báo danh</b> bên dưới.</div>` : `<div class="warnbox">Số báo danh có cột chưa tô hoặc tô 2 ô – kiểm tra lại.</div>`;
    if (!compact && tlOn(b) && normSbd(rec.sbd)) h += `<div style="margin-top:8px"><label class="f">Điểm tự luận (Phần IV, tối đa ${fmt(tlMax(b))})</label><input type="text" inputmode="decimal" class="tlin" data-tl="${esc(gkey(rec))}" value="${tlOfRec(b, rec) != null ? fmt(tlOfRec(b, rec)) : ''}" placeholder="vd: 0,75" style="max-width:140px"></div>`;
    if (!compact) h += suggestHTML(rec, b);
    if (rec.lay === 'std4p') {
      if (rec.idCheck) h += `<div class="warnbox"><b>Kiểm tra Số phách / STT:</b> ${rec.phachRead ? `số phách đọc trên phiếu là <b style="color:#d00">${esc(rec.phachRead)}</b>, khác mã phòng đang chấm <b style="color:#d00">${esc(rec.phach)}</b> – có thể bài phòng khác lẫn vào.` : 'app đọc chưa chắc (dấu đỏ mờ, chữ viết khó đọc…).'} Đối chiếu ảnh ô bên dưới, sửa nếu sai rồi bấm <b>✔ Đúng</b>.</div>`;
      if (!compact) h += `<div class="card" style="margin-top:8px;padding:8px"><div class="mute" style="margin-bottom:4px">Ô Số phách | STT trên phiếu</div><canvas data-idcrop="${esc(rec.id)}" style="width:100%;max-width:420px;border:1px solid var(--line);border-radius:6px;background:#fff"></canvas>
        <div class="grid2" style="margin-top:6px"><div><label class="f">Số phách</label><input type="text" inputmode="numeric" data-edit="phach" value="${esc(rec.phach || '')}"></div>
        <div><label class="f">STT</label><input type="text" inputmode="numeric" data-edit="sbd" value="${esc(rec.sbd)}"></div></div>
        ${(() => {
          // số phách chung của các bài khác cùng đợt: nếu chỉ lệch 1 chữ số thì gợi ý sửa nhanh
          const cnt = new Map(); RES.forEach(x => { if (x.batchId === rec.batchId && x.id !== rec.id && x.lay === 'std4p' && x.phach) cnt.set(x.phach, (cnt.get(x.phach) || 0) + 1); });
          const top = [...cnt].sort((x, y) => y[1] - x[1])[0], cur = String(rec.phach || '');
          const diff = top && top[0].length === cur.length ? [...cur].filter((ch, i) => ch !== top[0][i]).length : 9;
          return top && top[1] >= 2 && diff === 1 ? `<button type="button" class="btn sm" data-act="idphach" data-v="${esc(top[0])}" style="margin-top:6px">Đổi thành số phách ${esc(top[0])} (giống ${top[1]} bài khác trong đợt)</button>` : '';
        })()}
        ${rec.idCheck ? `<button type="button" class="btn sm pri" data-act="idok" data-id="${esc(rec.id)}" style="margin-top:6px">✔ Đúng, Số phách và STT đã khớp với phiếu</button>` : ''}</div>`;
    }
    if (!compact && rec.lay !== 'std4p') h += `<div class="grid2" style="margin-top:8px"><div><label class="f">${idName(b)}</label><input type="text" inputmode="numeric" data-edit="sbd" value="${esc(rec.sbd)}"></div>${isStt(b) ? `<div><label class="f">Số báo danh (tô trên phiếu)</label><input type="text" inputmode="numeric" data-edit="sbdRead" value="${esc(rec.sbdRead || '')}"></div>` : ''}
      <div><label class="f">Mã đề</label><input type="text" inputmode="numeric" data-edit="made" value="${esc(rec.made)}"></div></div>`;
    // tên trên danh sách không khớp họ tên viết trên phiếu (học sinh tô nhầm SBD của bạn) → chọn đúng em theo tên
    if (!compact && rec.lay !== 'std4p' && !isStt(b) && b.students.length) {
      const has = new Set(RES.filter(r => r.id !== rec.id).map(r => normSbd(r.sbd)).filter(Boolean)), cur = normSbd(rec.sbd);
      const list = b.students.filter(s2 => normSbd(s2.sbd)).map(s2 => ({ s2, free: !has.has(normSbd(s2.sbd)) && normSbd(s2.sbd) !== cur }))
        .sort((x, y) => (y.free - x.free) || String(x.s2.name).split(' ').pop().localeCompare(String(y.s2.name).split(' ').pop(), 'vi') || String(x.s2.name).localeCompare(String(y.s2.name), 'vi'));
      const nFree = list.filter(x => x.free).length;
      h += `<div style="margin-top:8px"><label class="f">Họ tên viết trên phiếu không khớp? Chọn đúng học sinh để sửa số báo danh</label>
        <select data-pick="sbd"><option value="">— Chọn học sinh (${nFree} em chưa có bài ở trên cùng) —</option>${list.map(({ s2, free }) =>
          `<option value="${esc(s2.sbd)}" ${normSbd(s2.sbd) === cur ? 'disabled' : ''}>${esc(s2.name)} – ${esc(s2.sbd)}${s2.cls ? ' – ' + esc(s2.cls) : ''}${free ? ' (chưa có bài)' : normSbd(s2.sbd) === cur ? ' (đang gán)' : ''}</option>`).join('')}</select></div>`;
    }
    if (!compact && rec.lay === 'std4p') h += `<div style="margin-top:8px;max-width:200px"><label class="f">Mã đề</label><input type="text" inputmode="numeric" data-edit="made" value="${esc(rec.made)}"></div>`;
    return h;
  }

  async function paintLast() {
    const box = $('#lastBox'); if (!box || !lastResult) return;
    let sumH = '';
    if (lastResult.sum) {
      const m = lastResult.sum;
      sumH = `<div class="card"><h2>Đã quét ${m.n} ảnh</h2><div class="stats" style="font-size:calc(14px * var(--fz))"><span>Phiếu mới <b>${m.okN}</b></span>${m.dupN ? `<span>Đã có từ trước <b>${m.dupN}</b></span>` : ''}${m.bad ? `<span style="color:#b42318">Không đọc được <b>${m.bad}</b></span>` : ''}</div>
        ${m.review || m.bad ? `<div class="warnbox" style="margin-top:8px">Có <b>${m.review}</b> phiếu cần rà soát${m.bad ? ` và <b>${m.bad}</b> ảnh không đọc được` : ''}.</div><button class="btn pri full" data-tab="rs" style="margin-top:8px">Sang bước 2: Rà soát ›</button>`
          : `<div class="okbox" style="margin-top:8px">✔ Các phiếu đều đọc ổn.</div><button class="btn pri full" data-tab="cham" style="margin-top:8px">Sang bước 3: Chấm bài ›</button>`}
        <div class="mute" style="margin-top:6px">Còn phiếu thì bấm <b>Chọn ảnh có sẵn</b> / <b>Chụp ảnh</b> ở trên để quét tiếp.</div></div>`;
      if (m.multi || !lastResult.ok) { box.innerHTML = sumH; return; }
    }
    if (!lastResult.ok) { box.innerHTML = `<div class="card"><div class="errbox">${esc(lastResult.reason || 'Không đọc được phiếu')}</div><div class="mute">Mẹo: chụp thẳng từ trên xuống, đủ sáng, không bị che ô vuông đen; phiếu không quăn gập.</div></div>`; return; }
    const rec = lastResult.rec;
    box.innerHTML = sumH + (lastResult.errs && !sumH ? `<div class="card"><div class="errbox">Không đọc được: ${esc(lastResult.errs.join(' · '))}</div></div>` : '') + `<div class="card" data-rec="${rec.id}">${resultCardHTML(rec)}
      <div class="row" style="margin-top:10px"><button class="btn pri" data-act="nextsheet" style="flex:1">${isGraded(rec) ? 'Chấm phiếu tiếp' : 'Quét phiếu tiếp'}</button><button class="btn" data-act="openres" data-id="${rec.id}">Xem & sửa</button></div>
      <h3>Ảnh đã nhận diện</h3><canvas class="sheet" id="lastCanvas"></canvas>
      <div class="mute" style="margin-top:6px">Xanh lá = đúng · Đỏ = sai · Nét đứt = đáp án đúng ở câu làm sai/bỏ trống · Xanh dương = SBD, mã đề · Tím = câu chưa có đáp án.</div></div>`;
    drawSheet($('#lastCanvas'), rec).catch(e => toast(e.noImg ? e.message : 'Chưa tải được ảnh phiếu'));
  }

  async function handleFiles(files) {
    const box = $('#lastBox'), batchId = S.cur;
    let okN = 0, dupN = 0, bad = 0, last = null, lastOk = null; const errs = [], fails = FAILED.get(batchId) || [];
    for (let i = 0; i < files.length; i++) {
      if (box) box.innerHTML = `<div class="card mute">Đang quét ${i + 1}/${files.length}…</div>`;
      await new Promise(r => setTimeout(r, 30));
      let f = null;
      try {
        f = files[i].get ? await files[i].get() : files[i];
        const fh = await fileHash(f), twin = fh && RES.find(x => x.batchId === batchId && x.fh === fh);
        if (twin) { dupN++; lastOk = { ok: true, dup: true, rec: twin }; last = lastOk; if (files[i].done) files[i].done(); continue; }
        const im = await loadImage(f);
        const r = await gradeSource(im, im.naturalWidth, im.naturalHeight, batchId, true, fh);
        if (r.ok && files[i].done) files[i].done();
        if (r.ok && r.dup) { dupN++; lastOk = r; } else if (r.ok) { okN++; lastOk = r; }
        else { bad++; errs.push(`${files[i].name}: ${r.reason}`); fails.push({ name: files[i].name, reason: r.reason || 'Không đọc được phiếu', url: f ? URL.createObjectURL(f) : '' }); }
        last = r;
      } catch (e) {
        bad++; errs.push(files[i].name + ': ' + e.message); last = { ok: false };
        if (!/Đợt chấm đã thay đổi/.test(e.message)) fails.push({ name: files[i].name, reason: e.message, url: f instanceof Blob ? URL.createObjectURL(f) : '' });
      }
    }
    FAILED.set(batchId, fails);
    if (S.cur !== batchId || view !== 'batch') return;
    const review = reviewList(B()).length;
    lastResult = { ok: !!lastOk, rec: lastOk && lastOk.rec, reason: errs.join(' · '), errs: errs.length ? errs : null,
      sum: { n: files.length, okN, dupN, bad, review, multi: files.length > 1 } };
    if (files.length > 1 || dupN) toast(`Đã quét ${okN} phiếu` + (dupN ? `, bỏ qua ${dupN} phiếu đã có` : '') + (bad ? `, ${bad} ảnh không đọc được` : ''), 4000);
    beep(!!(last && last.ok));
    render();
    if (lastOk && lastOk.rec && noSbd(lastOk.rec) && files.length === 1) toast('⚠ Phiếu không có số báo danh – để riêng bài này', 5000);
  }

  // ---------------- camera ----------------
  const CAM = { stream: null, on: false, busy: false, stable: 0, prev: null, armed: true, timer: null, showing: false };
  // mode 'scan' (nút Chụp ảnh): khung căn chỉnh + tự chụp khi app đọc được phiếu, chỉ quét (chưa tính điểm) như chọn ảnh;
  // mode mặc định (Chấm bằng camera): chấm và hiện điểm ngay
  async function openCam(mode) {
    const scan = mode === 'scan';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (scan && $('#camFallback')) { toast('Máy này không mở được camera trực tiếp – mở máy ảnh để chụp', 3000); $('#camFallback').click(); return; }
      toast('Trình duyệt không hỗ trợ camera trực tiếp – dùng "Chụp và chấm".', 4000); return;
    }
    CAM.scan = scan; CAM.nScan = 0;
    const el = document.createElement('div'); el.id = 'cam';
    el.innerHTML = `<div class="vbox"><video playsinline muted></video><canvas id="camOv"></canvas><div class="msg" id="camMsg">Đang mở camera…</div>
      ${scan ? '<div class="camcount" id="camCount">Đã chụp: 0 phiếu</div>' : ''}
      <div class="opts">${scan ? '' : `<label><input type="checkbox" id="optAuto" ${S.set.autoNext ? 'checked' : ''}> Chấm liên tiếp</label>`}<label><input type="checkbox" id="optSnd" ${S.set.sound ? 'checked' : ''}> Âm báo</label></div>
      <div class="prog" id="camProg"></div><div id="camCard" class="rescard hidden"></div></div>
      <div class="bar"><button class="btn" id="camShot">Chụp ngay</button><button class="btn danger" id="camClose">Đóng</button></div>`;
    document.body.appendChild(el);
    const video = el.querySelector('video');
    el.querySelector('#camClose').onclick = closeCam;
    const shot = el.querySelector('#camShot');
    shot.disabled = true;
    shot.onclick = capture;
    el.querySelector('#optAuto')?.addEventListener('change', e => { S.set.autoNext = e.target.checked; save('set'); });
    el.querySelector('#optSnd').onchange = e => { S.set.sound = e.target.checked; save('set'); };
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: scan ? 2560 : 1920 }, height: { ideal: scan ? 1440 : 1080 } } });
    } catch (e) {
      el.querySelector('#camMsg').textContent = 'Không mở được camera (' + e.name + '). Hãy cho phép camera hoặc dùng "Chụp và chấm".';
      return;
    }
    if (!el.isConnected) { stream.getTracks().forEach(t => t.stop()); return; }
    CAM.stream = stream;
    video.srcObject = stream;
    await video.play().catch(() => { });
    let wake;
    try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { }
    if (!el.isConnected) { await wake?.release().catch(() => {}); return; }
    CAM.wake = wake;
    CAM.on = true; CAM.video = video; CAM.armed = true; CAM.stable = 0; CAM.prev = null; CAM.showing = false;
    shot.disabled = false;
    el.querySelector('#camMsg').textContent = 'Đưa phiếu vào khung, thấy đủ 6 ô vuông đen';
    loop();
  }
  // khung căn chỉnh khi chưa thấy phiếu: khung tỉ lệ vùng tô, 6 ô vuông mẫu ở 4 góc + 2 giữa mép
  function drawGuide(ctx, X, Y, W, H, color) {
    const b = B(), Lx = (sheetOf(b) === 'pdlp' || isPhach(b)) ? L.std4p : isBgd(b) ? (L.bgd25 || L) : L, M = (Lx && Lx.markers) || L.markers;
    const zw = (M.tr[0] - M.tl[0]), zh = (M.bl[1] - M.tl[1]), asp = zw / zh;
    let gh = H * 0.82, gw = gh * asp; if (gw > W * 0.9) { gw = W * 0.9; gh = gw / asp; }
    const x0 = X + (W - gw) / 2, y0 = Y + (H - gh) / 2, s = Math.max(14, gw * 0.04);
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.strokeRect(x0, y0, gw, gh); ctx.setLineDash([]);
    ctx.fillStyle = color + '55';
    const mk = [[0, 0], [1, 0], [0, (M.ml[1] - M.tl[1]) / zh], [1, (M.mr[1] - M.tr[1]) / zh], [0, 1], [1, 1]];
    for (const [u, v] of mk) { const cx = x0 + u * gw, cy = y0 + v * gh; ctx.fillRect(cx - s / 2, cy - s / 2, s, s); ctx.strokeRect(cx - s / 2, cy - s / 2, s, s); }
    ctx.restore();
  }
  // đánh giá khung đã thấy: đủ lớn, không nghiêng quá, đủ sáng → mới tự chụp
  function camQuality(F, small) {
    const P = ['tl', 'tr', 'br', 'bl'].map(k => F[k]);
    let area = 0; for (let i = 0; i < 4; i++) { const a = P[i], c = P[(i + 1) % 4]; area += a[0] * c[1] - c[0] * a[1]; } area = Math.abs(area) / 2;
    const frac = area / (small.width * small.height);
    const d = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]);
    const t = d(P[0], P[1]), b = d(P[3], P[2]), l = d(P[0], P[3]), r = d(P[1], P[2]);
    const skew = Math.max(t / b, b / t, l / r, r / l);
    const g = small.getContext('2d').getImageData(Math.round(small.width * 0.3), Math.round(small.height * 0.3), Math.round(small.width * 0.4), Math.round(small.height * 0.4)).data;
    let sum = 0; for (let i = 0; i < g.length; i += 16) sum += g[i] + g[i + 1] + g[i + 2]; const lum = sum / (g.length / 16) / 3;
    // phiếu dọc trong khung hình ngang (hoặc ngược lại) không thể lấp kín: xét theo chiều phiếu chiếm nhiều nhất
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), fill = Math.max((Math.max(...xs) - Math.min(...xs)) / small.width, (Math.max(...ys) - Math.min(...ys)) / small.height);
    if (fill < 0.5 || frac < 0.12) return 'Đưa camera lại gần hơn – phiếu chiếm gần kín khung';
    if (skew > 1.18) return 'Cầm máy song song với mặt giấy (đang nghiêng)';
    if (lum < 80) return 'Hơi tối – ra chỗ sáng hơn hoặc bật đèn';
    return '';
  }
  function closeCam() {
    if (S.cur && needExport(S.cur)) setTimeout(() => toast('Chấm xong phòng này? Nhớ tải bảng điểm và ảnh phiếu ở tab Kết quả.', 5000), 300);
    CAM.on = false; clearTimeout(CAM.timer); clearTimeout(CAM.nextT);
    CAM.stream && CAM.stream.getTracks().forEach(t => t.stop()); CAM.stream = null;
    try { CAM.wake && CAM.wake.release(); } catch (e) { }
    $('#cam') && $('#cam').remove();
    render();
  }
  function fitRect(vw, vh, cw, ch) { const k = Math.min(cw / vw, ch / vh); return { k, ox: (cw - vw * k) / 2, oy: (ch - vh * k) / 2 }; }
  function loop() {
    if (!CAM.on) return;
    CAM.timer = setTimeout(loop, 160);
    const v = CAM.video; if (!v.videoWidth || CAM.busy) return;
    const ov = $('#camOv'); if (!ov) return;
    const rect = ov.getBoundingClientRect();
    if (ov.width !== Math.round(rect.width)) { ov.width = Math.round(rect.width); ov.height = Math.round(rect.height); }
    const ctx = ov.getContext('2d'); ctx.clearRect(0, 0, ov.width, ov.height);
    const small = toCanvas(v, v.videoWidth, v.videoHeight, 720);
    const F = OMR.findSheet(small.getContext('2d').getImageData(0, 0, small.width, small.height), Object.assign({ detectSide: 720 }, readOpts(B())));
    const fr = fitRect(small.width, small.height, ov.width, ov.height);
    const prog = $('#camProg');
    if (!F.ok) {
      if (CAM.scan) drawGuide(ctx, fr.ox, fr.oy, small.width * fr.k, small.height * fr.k, '#facc15');
      CAM.stable = 0; CAM.prev = null; prog.style.width = '0'; CAM.lost = (CAM.lost || 0) + 1;
      // chỉ sẵn sàng chấm phiếu mới khi phiếu cũ đã ra khỏi khung đủ lâu (tránh chấm lại 1 phiếu nhiều lần)
      if (!CAM.showing && CAM.lost >= 4) { CAM.armed = true; $('#camMsg').textContent = CAM.scan ? 'Đặt phiếu phẳng, đưa 6 ô vuông đen vào 6 ô vàng' : 'Đưa phiếu vào khung, thấy đủ 6 ô vuông đen'; }
      return;
    }
    CAM.lost = 0;
    const hint = CAM.scan ? camQuality(F, small) : '';
    const P = ['tl', 'tr', 'br', 'bl'].map(k => [F[k][0] * fr.k + fr.ox, F[k][1] * fr.k + fr.oy]);
    ctx.strokeStyle = hint ? '#f97316' : '#22c55e'; ctx.lineWidth = 3; ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke();
    for (const k of ['tl', 'tr', 'br', 'bl', 'ml', 'mr']) { ctx.beginPath(); ctx.arc(F[k][0] * fr.k + fr.ox, F[k][1] * fr.k + fr.oy, 9, 0, 7); ctx.stroke(); }
    const diag = Math.hypot(small.width, small.height);
    const shift = CAM.prev ? Math.max(...['tl', 'tr', 'br', 'bl'].map(k => Math.hypot(F[k][0] - CAM.prev[k][0], F[k][1] - CAM.prev[k][1]))) : 1e9;
    CAM.stable = shift < diag * 0.012 ? CAM.stable + 1 : 1; CAM.prev = F;
    if (CAM.showing || !CAM.armed) { prog.style.width = '0'; return; }
    if (hint) { CAM.stable = 0; prog.style.width = '0'; $('#camMsg').textContent = hint; return; }
    $('#camMsg').textContent = CAM.scan ? 'Đã căn đúng – giữ yên, app tự chụp…' : 'Đã thấy phiếu – giữ yên…';
    prog.style.width = Math.min(100, CAM.stable / 4 * 100) + '%';
    if (CAM.stable >= 4) capture();
  }
  async function capture() {
    const v = CAM.video, msg = $('#camMsg');
    if (!CAM.on || CAM.busy || !v?.videoWidth || !msg) return;
    CAM.busy = true;
    msg.textContent = CAM.scan ? 'Đang chụp và đọc phiếu…' : 'Đang chấm…';
    try {
      const r = await gradeSource(v, v.videoWidth, v.videoHeight, S.cur, !!CAM.scan);
      if (!msg.isConnected) return;
      // chế độ chụp tự động: chưa đọc được thì im lặng chờ khung sau (không lưu ảnh hỏng)
      if (!r.ok) { if (CAM.scan) { CAM.stable = 0; msg.textContent = 'Chưa đọc rõ – giữ yên, đặt phiếu phẳng…'; return; } beep(false); msg.textContent = r.reason; return; }
      if (CAM.scan) {
        CAM.armed = false; lastResult = r; beep(true);
        if (!r.dup) CAM.nScan++;
        const cnt = $('#camCount'); if (cnt) cnt.textContent = 'Đã chụp: ' + CAM.nScan + ' phiếu';
        const card = $('#camCard'); card.classList.remove('hidden');
        const rec = r.rec, who = rec.lay === 'std4p' ? `<b style="color:#d00">Phách ${esc(rec.phach || '?')}</b> · STT ${esc(rec.sbd || '?')}` : esc(idText(B(), rec));
        card.innerHTML = `<div style="font-size:1.15em">✔ ${r.dup ? 'Phiếu này đã có – không lưu thêm' : 'Đã chụp'}: ${who} · Mã đề ${esc(rec.made || '?')}</div>
          ${(rec.warn || []).length || rec.idCheck ? '<div class="mute" style="margin-top:4px">Có chỗ cần rà soát – xem ở bước 2 · Rà soát</div>' : ''}
          <div class="mute" style="margin-top:4px">Bỏ phiếu này ra, đưa phiếu tiếp theo vào khung.</div>`;
        clearTimeout(CAM.nextT); CAM.nextT = setTimeout(() => card.classList.add('hidden'), 1800);
        msg.textContent = 'Bỏ phiếu này ra, đưa phiếu tiếp theo vào';
        return;
      }
      CAM.armed = false; CAM.showing = true; lastResult = r;
      beep(true);
      const card = $('#camCard'); card.classList.remove('hidden');
      card.innerHTML = resultCardHTML(r.rec, true) + (r.dup ? '<div class="warnbox" style="margin-top:6px">Phiếu này đã chấm rồi – không lưu thêm.</div>' : '') +
        `<div class="row" style="margin-top:8px"><button class="btn pri" id="camNext" style="flex:1">Chấm phiếu tiếp</button><button class="btn" id="camView">Xem ảnh</button></div>`;
      const next = () => { card.classList.add('hidden'); CAM.showing = false; CAM.stable = 0; clearTimeout(CAM.nextT); };
      card.querySelector('#camNext').onclick = () => { next(); CAM.armed = true; };
      card.querySelector('#camView').onclick = () => { closeCam(); tab = 'quet'; render(); };
      if (S.set.autoNext) CAM.nextT = setTimeout(next, 2000);   // ẩn kết quả; chỉ chấm tiếp khi phiếu cũ đã rời khỏi khung
      $('#camMsg').textContent = S.set.autoNext ? 'Bỏ phiếu này ra, đưa phiếu tiếp theo vào' : 'Bấm "Chấm phiếu tiếp"';
    } catch (e) { msg.textContent = 'Lỗi: ' + e.message; }
    finally { CAM.busy = false; }
  }

  // ---------------- tab: đáp án ----------------
  function keyHTML() {
    const b = B(), codes = Object.keys(b.keys).sort();
    if (keyIdx >= codes.length) keyIdx = Math.max(0, codes.length - 1);
    const cfg = b.cfg, N = nums(b), NM = nmaxOf(b);
    Object.values(b.keys).forEach(k => padKey(b, k));
    const used = RES.some(r => r.batchId === b.id);
    let h = `<div class="card"><h2>Loại phiếu</h2>
      <select data-sheet ${used ? 'disabled' : ''}>${['pdl', 'pdlp', 'bgd', 'bgdp'].map(v => `<option value="${v}" ${sheetOf(b) === v ? 'selected' : ''}>${esc(SHEET_NAME[v])}</option>`).join('')}</select>
      <div class="mute" style="margin-top:6px">${used ? 'Đợt đã có bài chấm nên không đổi loại phiếu được. Muốn chấm loại phiếu khác thì tạo đợt mới.' :
        sheetOf(b) === 'pdlp' ? 'Phiếu có phách in từ app, phần làm bài KHÔNG có số báo danh: mỗi đợt chấm là <b>một phòng thi</b>. Xếp bài theo STT (ghi ở ô Số phách | STT) rồi chấm lần lượt – app tự đánh STT 01, 02, 03… theo thứ tự chấm; sửa được STT khi mở từng bài. Phiếu A3 chỉ cần chụp nửa trái (phần trắc nghiệm).' :
        isStt(b) ? 'Mẫu có phách không có ô tô số báo danh: mỗi đợt chấm là <b>một phòng thi (một số phách)</b>. Xếp bài theo số thứ tự rồi chấm lần lượt – app tự đánh STT 01, 02, 03… theo thứ tự chấm; sửa được STT khi mở từng bài.' :
        isBgd(b) ? 'Phiếu của Bộ có số báo danh 8 chữ số và mã đề 4 chữ số. Số báo danh app tạo có 8 chữ số (ví dụ 00121101) – học sinh tô đủ 8 số, kể cả hai số 0 ở đầu. Danh sách cũ có SBD 6 số (121101) vẫn khớp. App tự nhận mẫu 2025 hay mẫu cũ.' + bgd25Box('margin-top:8px') :
        'Phiếu in từ app hoặc tải ở mục “Tải tất cả mẫu phiếu chấm”.'}</div></div>
      <div class="card"><h2>Nhập đáp án</h2>
      <div class="mute">File Excel: hàng đầu là các mã đề, cột đầu là số câu (${N.n1 + N.n2 + N.n3} dòng: ${N.n1} câu Phần I → ${N.n2} câu Phần II → ${N.n3} câu Phần III, theo số câu đặt ở mục “Số câu mỗi phần”). Phần I ghi A–D; Phần II ghi 4 chữ Đ/S, ví dụ ĐSSĐ; Phần III ghi số, ví dụ -1,5.</div>
      <div class="grid2" style="margin-top:10px"><label class="btn pri">📥 Nhập từ file Excel<input type="file" accept=".xlsx,.xls,.csv" class="hidden" data-file="key"></label>
      <button class="btn" data-act="keytpl">⬇ Tải file mẫu</button></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="addkey">+ Thêm mã đề</button>${codes.length ? `<button class="btn sm danger" data-act="clearkeys">Xoá tất cả mã đề</button>` : ''}</div></div>`;
    const nSel = (p, label) => `<div><label class="f">${label}</label><select data-cfg="${p}">${Array.from({ length: NM[p] + 1 }, (_, i) => `<option value="${i}" ${i === N[p] ? 'selected' : ''}>${i} câu${i === NM[p] ? ' (đủ phiếu)' : ''}</option>`).join('')}</select></div>`;
    h += `<div class="card"><h2>Số câu mỗi phần</h2>
      <div class="mute">Phiếu ${isBgd(b) ? 'của Bộ' : 'in'} có tối đa ${NM.n1} · ${NM.n2} · ${NM.n3} câu. Đề ít câu hơn thì chọn số câu ở đây; học sinh để trống các câu thừa trên phiếu, máy không chấm các câu đó.</div>
      <div class="grid3">${nSel('n1', 'Phần I')}${nSel('n2', 'Phần II')}${nSel('n3', 'Phần III')}</div></div>`;
    h += `<div class="card"><h2>Điểm từng phần</h2><div class="grid3">
      <div><label class="f">Phần I / câu</label><input type="number" step="0.05" min="0" data-cfg="pts1" value="${cfg.pts1}"></div>
      <div><label class="f">Phần II / câu</label><input type="number" step="0.05" min="0" data-cfg="pts2" value="${cfg.pts2}"></div>
      <div><label class="f">Phần III / câu</label><input type="number" step="0.05" min="0" data-cfg="pts3" value="${cfg.pts3}"></div></div>
      <label class="f">Phần IV – tự luận (điểm tối đa, chấm tay)</label><input type="number" step="0.25" min="0" max="10" data-cfg="tlMax" value="${tlMax(b) || ''}" placeholder="0 = không có tự luận" style="max-width:220px">
      <div class="mute" style="margin-top:6px">Tổng tối đa phần trắc nghiệm: <b>${fmt(keyMax(b))}</b> (theo số câu đang đặt)${tlOn(b) ? ` · Tự luận: <b>${fmt(tlMax(b))}</b> · Cả bài: <b>${fmt(keyMax(b) + tlMax(b))}</b>. Nhập điểm tự luận ở tab <b>Thí sinh</b> hoặc khi mở từng bài.` : ''}</div>
      <label class="f">Làm tròn tổng điểm</label><select data-cfg="dp">
        <option value="2" ${dpOf(b) === 2 ? 'selected' : ''}>2 chữ số thập phân (ví dụ 9,125 → 9,13)</option>
        <option value="1" ${dpOf(b) === 1 ? 'selected' : ''}>1 chữ số thập phân (ví dụ 9,25 → 9,3)</option></select>
      <label class="f">Cách tính Phần II</label><select data-cfg="p2mode">
        <option value="qc" ${cfg.p2mode === 'qc' ? 'selected' : ''}>Theo quy chế: đúng 1 ý 10%, 2 ý 25%, 3 ý 50%, 4 ý 100%</option>
        <option value="even" ${cfg.p2mode === 'even' ? 'selected' : ''}>Chia đều: mỗi ý đúng 1/4 điểm câu</option></select>
      <label class="f">Độ nhạy đọc ô tô: <b id="thrv">${Math.round(S.set.thr * 100)}%</b> <span class="mute">(nhỏ = nhận cả nét mờ, lớn = chỉ nhận ô tô đậm)</span></label>
      <input type="range" class="slider" min="0.12" max="0.4" step="0.01" value="${S.set.thr}" data-set="thr"></div>`;
    if (!codes.length) return h + `<div class="card mute">Chưa có mã đề nào. Nhập từ Excel hoặc bấm “+ Thêm mã đề”.</div>`;
    const code = codes[keyIdx], k = b.keys[code];
    h += `<div id="keyNotices">${keyNotices(b)}</div>`;
    h += `<div class="card"><h2>Đáp án từng đề</h2><div class="made-tabs">${codes.map((c, i) => `<button class="${i === keyIdx ? 'on' : ''}" data-act="keytab" data-i="${i}">Đề ${esc(c)}</button>`).join('')}</div>
      <div class="row"><div style="flex:1"><label class="f">Mã đề (1–4 chữ số)</label><input type="text" inputmode="numeric" maxlength="4" data-kcode value="${esc(code)}"></div>
      <button class="btn sm danger" data-act="delkey" style="margin-top:22px">Xoá đề này</button></div>
      ${N.n1 ? `<h3>Phần I <span class="mute">– chạm để chọn; chọn nhiều ô nếu câu có nhiều đáp án đúng; chọn cả 4 ô = câu lỗi, ai cũng được điểm</span></h3>
      <input type="text" placeholder="Dán nhanh, ví dụ: ABCDDCBAABCD" data-quick="p1" style="margin-bottom:8px">
      <div class="qgrid">${k.p1.slice(0, N.n1).map((v, q) => `<div class="q"><span class="n">${q + 1}</span>${'ABCD'.split('').map(L1 => `<button class="op ${v.includes(L1) ? 'on' : ''}" data-k1="${q}" data-v="${L1}">${L1}</button>`).join('')}</div>`).join('')}</div>` : ''}
      ${N.n2 ? `<h3>Phần II</h3><div class="mute">Nhập đủ bốn ý cho mỗi câu sử dụng. Chỉnh số câu ở trên nếu đề có ít câu hơn.</div><input type="text" placeholder="Dán nhanh, ví dụ: ĐSSĐ ĐĐSS SSĐĐ ĐSĐS" data-quick="p2" style="margin-bottom:8px">
      <div class="p2grid">${k.p2.slice(0, N.n2).map((row, q) => `<div class="p2box"><b>Câu ${q + 1}</b>${row.map((v, i) => `<div class="q" style="margin-top:4px"><span class="n">${'abcd'[i]})</span>
        <button class="op ${v === 'Đ' ? 'on' : ''}" data-k2="${q}_${i}" data-v="Đ">Đ</button><button class="op ${v === 'S' ? 'on' : ''}" data-k2="${q}_${i}" data-v="S">S</button></div>`).join('')}</div>`).join('')}</div>` : ''}
      ${N.n3 ? `<h3>Phần III</h3><div class="p3grid">${k.p3.slice(0, N.n3).map((v, q) => `<div><label class="f">Câu ${q + 1}</label><input type="text" data-k3="${q}" value="${esc(v)}" placeholder="vd 2,5"></div>`).join('')}</div>` : ''}
    </div>`;
    return h;
  }
  function normP2(s) {
    const val = String(s ?? '').toUpperCase().replace(/\s/g, '');
    if (!/^[ĐDT1SF0_]{0,4}$/.test(val)) throw new Error('Phần II cần tối đa 4 ký hiệu Đ/S, dùng _ cho ý trống');
    const a = [...val].map(c => /[ĐDT1]/.test(c) ? 'Đ' : /[SF0]/.test(c) ? 'S' : '');
    return [0, 1, 2, 3].map(i => a[i] || '');
  }
  function p3Val(v) {
    return n2(v).replace('.', ',');
  }
  // Dòng thứ i của file đáp án → [phần, số câu]; N = số câu từng phần
  const keyRowAt = (i, N) => i < N.n1 ? [1, i] : i < N.n1 + N.n2 ? [2, i - N.n1] : [3, i - N.n1 - N.n2];
  const keyRowLabel = (i, N) => { const [p, q] = keyRowAt(i, N); return ['', 'I', 'II', 'III'][p] + '.' + (q + 1); };
  function parseKeyRows(rows) {
    const hi = rows.findIndex(r => r && (String(r[0] ?? '').trim().toLowerCase() === 'câu' ||
      r.slice(1).some(c => cleanMade(c))));
    if (hi < 0) throw new Error('Không thấy hàng mã đề');
    const head = rows[hi], data = rows.slice(hi + 1).filter(r => r?.some(v => String(v ?? '').trim()));
    const NB = nums(B()), nb = NB.n1 + NB.n2 + NB.n3;
    // chấp nhận file theo số câu đang đặt, hoặc file đủ 22 dòng (12 + 4 + 6) như mẫu cũ
    const NM = nmaxOf(B()), nm = NM.n1 + NM.n2 + NM.n3;
    const N = data.length === nb ? NB : data.length === nm ? NM : null;
    if (!N) throw new Error(`File có ${data.length} dòng câu hỏi, cần ${nb} dòng (${NB.n1} + ${NB.n2} + ${NB.n3})${nb !== nm ? ` hoặc đủ ${nm} dòng (${NM.n1} + ${NM.n2} + ${NM.n3})` : ''}`);
    const labels = data.map(r => String(r[0] ?? '').trim().toUpperCase());
    const numberOnly = labels.every((v, i) => v === String(i + 1)) ||
      labels.every((v, i) => v === keyRowLabel(i, N).split('.')[1]);
    if (!numberOnly && labels.some((v, i) => v !== keyRowLabel(i, N))) {
      throw new Error(`Thứ tự câu hỏi không khớp tệp mẫu (${keyRowLabel(0, N)} đến ${keyRowLabel(data.length - 1, N)})`);
    }
    const out = {}, numericCodes = new Set();
    for (let ci = 1; ci < Math.max(head.length, ...data.map(r => r.length)); ci++) {
      const rawCode = String(head[ci] ?? '').trim();
      if (!rawCode && !data.some(r => String(r[ci] ?? '').trim())) continue;
      const code = cleanMade(rawCode);
      if (!code) throw new Error(`Cột ${ci + 1}: mã đề phải có từ 1 đến 4 chữ số`);
      if (numericCodes.has(Number(code))) throw new Error(`Trùng mã đề ${code}`);
      numericCodes.add(Number(code));
      const k = emptyKey();
      for (let i = 0; i < data.length; i++) {
        const v = String(data[i][ci] ?? '').trim(), [part, q] = keyRowAt(i, N);
        try {
          if (part === 1) {
            const a = v.toUpperCase().replace(/[\s,;/]+/g, '');
            if (!/^[ABCD]*$/.test(a) || (v && !a)) throw new Error('chỉ dùng chữ A, B, C, D');
            k.p1[q] = [...new Set(a)].sort().join('');
          } else if (part === 2) {
            k.p2[q] = normP2(v);
          } else {
            if (v && (!DECIMAL.test(n2(v)) || !Number.isFinite(+n2(v)))) throw new Error('cần nhập số thập phân');
            k.p3[q] = p3Val(v);
          }
        } catch (e) {
          throw new Error(`Đề ${code}, câu ${keyRowLabel(i, N)}: ${e.message}`);
        }
      }
      out[code] = k;
    }
    return out;
  }
  async function readTable(file) {
    if (!window.XLSX) throw new Error('Chưa tải được thư viện Excel – kiểm tra kết nối mạng rồi tải lại trang');
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  }
  function download(wb, name) {
    if (!window.XLSX) { toast('Chưa tải được thư viện Excel – kiểm tra mạng'); return; }
    XLSX.writeFile(wb, name);
  }
  function keyTemplate() {
    const b = B(), codes = Object.keys(b.keys).sort();
    const cs = codes.length ? codes : isBgd(b) ? ['0101', '0102', '0103', '0104'] : ['101', '102'];
    Object.values(b.keys).forEach(k => padKey(b, k));
    const rows = [['Câu', ...cs]], N = nums(b);
    for (let i = 0; i < N.n1 + N.n2 + N.n3; i++) {
      const lab = keyRowLabel(i, N), [part, q] = keyRowAt(i, N);
      rows.push([lab, ...cs.map(c => {
        const k = b.keys[c];
        if (!k) return '';
        return part === 1 ? k.p1[q] : part === 2 ? k.p2[q].map(v => v || '_').join('') : k.p3[q];
      })]);
    }
    const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 8 }, ...cs.map(() => ({ wch: 9 }))];
    // ép kiểu chữ để Excel không đổi 2,5 thành ngày tháng
    for (const a in ws) if (a[0] !== '!' && ws[a].t === 'n') { ws[a].t = 's'; ws[a].v = String(ws[a].v); }
    XLSX.utils.book_append_sheet(wb, ws, 'Dap an');
    download(wb, `mau_dap_an_${N.n1}-${N.n2}-${N.n3}.xlsx`);
  }

  // ---------------- tab: thí sinh ----------------
  function paperGroups(b, papers) {
    const bySbd = new Map();
    for (const paper of papers) {
      const sbd = gkey(paper);
      if (!sbd) continue;
      if (!bySbd.has(sbd)) bySbd.set(sbd, []);
      bySbd.get(sbd).push(paper);
    }
    return new Map([...bySbd].map(([sbd, records]) => {
      const outcomes = new Set(records.map(r => resSig(r) ?? r.id));
      const selection = prop(b.official, sbd);
      const selected = selection && records.find(r => r.id === selection.id && resSig(r) === selection.signature);
      const paper = selection ? selected : outcomes.size === 1
        ? records.reduce((first, r) => r.time < first.time || (r.time === first.time && r.id < first.id) ? r : first) : undefined;
      return [sbd, { records, paper, needsChoice: !paper, selected: !!selected }];
    }));
  }

  function showPaperChoices(sbd) {
    const b = B(), group = paperGroups(b, RES).get(sbd);
    if (!group) return;
    modal('Chọn phiếu cho SBD ' + sbd, `<div class="mute">Mở ảnh và bài làm để đối chiếu trước khi chọn phiếu chính thức.</div>
      ${group.records.map(r => {
        const g = grade(r, b);
        const score = g.has ? (g.missing.length ? 'Tạm tính ' : '') + fmt(g.total) + '/' + fmt(g.max) : 'Chưa có điểm';
        return `<button type="button" class="btn full" data-review-paper="${esc(r.id)}" style="margin-top:8px">
          Mã đề ${esc(r.made)} · ${score} · ${esc(new Date(r.time).toLocaleString('vi-VN'))}
          ${group.selected && group.paper.id === r.id ? ' · Đã chọn' : ''}</button>`;
      }).join('')}`, (mb, close) => {
      mb.onclick = e => {
        const button = e.target.closest('[data-review-paper]');
        if (button) { close(); openResult(button.dataset.reviewPaper, sbd); }
      };
    });
  }

  // Lý do viết cho người đọc bảng điểm (giáo viên giải thích được với học sinh)
  function plainIssue(t) {
    let m;
    if ((m = t.match(/^(Số báo danh|Số phách|STT|Số thứ tự|Mã đề) (\S+) lấy theo chữ viết tay \(phần tô: ([^)]*)\)/)))
      return `${m[1]} tô không rõ / sai (ô tô đọc được ${m[3].replace(/_/g, '·')}, chữ viết ${m[2]})`;
    if (t === 'Không tô mã đề') return 'Không tô (hoặc tô thiếu) mã đề';
    if (t === 'Số báo danh đọc chưa đủ') return 'Số báo danh tô thiếu';
    return t;
  }
  const plainIssues = iss => [...new Set(iss.map(plainIssue))].join('; ');
  function scoreStatus(b, paper, group) {
    if (hasBatchConflict(b)) return 'Cần xử lý xung đột đồng bộ';
    if (group?.needsChoice) return 'Cần xác nhận: có ' + (group.records?.length || 2) + ' bài cùng ' + idName(b).toLowerCase() + (group.records?.[0]?.sbd ? ' ' + group.records[0].sbd : '') + ' – nếu là 2 học sinh khác nhau thì sửa lại SBD đúng cho từng em, nếu cùng 1 em chấm 2 lần thì chọn bài chính thức';
    if (!paper) return 'Chưa chấm';
    if (!isGraded(paper)) {
      const iss = preIssues(b, paper, { get: () => group });
      return iss.length ? 'Chưa chấm – ' + plainIssues(iss) : 'Chưa chấm (chưa bấm Chấm bài)';
    }
    if (!normSbd(paper.sbd)) return noSbd(paper) ? 'Không có số báo danh – đối chiếu phách' : 'Cần kiểm tra số báo danh';
    if (paper.idCheck) return 'Cần kiểm tra Số phách / STT';
    if (group?.paper && group.paper.id !== paper.id)
      return resSig(paper) && resSig(paper) !== resSig(group.paper) ? 'Trùng ' + idName(b).toLowerCase() + ' với bài khác (bài làm khác nhau – có thể là 2 học sinh) – xem họ tên trên ảnh, sửa lại ' + idName(b).toLowerCase() + ' đúng cho em này để có điểm' : 'Phiếu đối chiếu';
    const g = grade(paper, b);
    if (g.missing.length) return 'Đáp án chưa hoàn tất';
    if (!g.has) return 'Chưa có đáp án khớp';
    const rIss = readingIssues(paper, b);
    if (pendingReading(paper, rIss)) return 'Cần đối chiếu ảnh phiếu' + (rIss.length ? ': ' + plainIssues(rIss) : '');
    return g.tlMissing ? 'Chưa nhập điểm tự luận' : '';
  }

  // ================= LỚP CỐ ĐỊNH (v84) =================
  // Danh sách lớp + số báo danh nhập MỘT LẦN, lưu trong cài đặt của tài khoản (S.set['lop:12A11']),
  // đồng bộ giữa các máy và dùng lại cho mọi đợt chấm: đợt mới chỉ cần chọn lớp.
  const LOP = 'lop:';
  // tên lớp hợp lệ: 12A11, 11B12, 10CT, 12A… (không phải họ tên học sinh)
  const isClassName = c => /^(1[0-2]|[6-9])\s*[A-ZĐ]{1,3}\s*\d{0,2}$/i.test(String(c || '').trim());
  const savedClasses = () => Object.keys(S.set).filter(k => k.startsWith(LOP) && S.set[k] && Array.isArray(S.set[k].students))
    .map(k => Object.assign({ key: k }, S.set[k])).sort((a, c) => String(a.name).localeCompare(String(c.name), 'vi', { numeric: true }));
  function saveClassesFrom(students) {
    const g = new Map();
    students.forEach(s => { const c = String(s.cls || '').trim().toUpperCase(); if (c && isClassName(c) && normSbd(s.sbd) && s.name) { if (!g.has(c)) g.set(c, []); g.get(c).push({ sbd: sbd8(s.sbd), name: s.name, cls: c }); } });
    g.forEach((list, c) => {
      list.sort((a, d) => (+normSbd(a.sbd) || 0) - (+normSbd(d.sbd) || 0));
      S.set[LOP + c] = { name: c, students: list, upd: Date.now() };
    });
    if (g.size) save('set');
    return [...g.keys()];
  }
  function addClassTo(b, cl) {
    let n = 0;
    for (const s of cl.students) {
      const old = b.students.find(x => normSbd(x.sbd) === normSbd(s.sbd));
      if (old) { old.name = s.name; old.cls = s.cls; } else { b.students.push({ sbd: s.sbd, name: s.name, cls: s.cls }); n++; }
    }
    b.students.sort((a, c) => (+normSbd(a.sbd) || 0) - (+normSbd(c.sbd) || 0));
    b.upd = Date.now();
    return n;
  }
  const classIn = (b, cl) => cl.students.length > 0 && cl.students.every(s => b.students.some(x => normSbd(x.sbd) === normSbd(s.sbd)));
  function lopHTML(b) {
    const all = savedClasses(), bad = all.filter(c => !isClassName(c.name)), cls = all.filter(c => isClassName(c.name));
    return `<div class="card" style="border:2px solid #bfdbfe"><h2>🏫 Lớp cố định <span class="chip">${cls.length} lớp</span></h2>
      ${bad.length ? `<div class="errbox" style="margin-bottom:8px">Có <b>${bad.length}</b> lớp cố định bị lưu nhầm (tên lớp là họ tên học sinh, ví dụ “${esc(bad[0].name)}”). <button class="btn sm danger" data-act="lop-clean" style="margin-left:6px">🗑 Xoá ${bad.length} lớp lưu nhầm</button></div>` : ''}
      <div class="mute">Nhập danh sách lớp <b>một lần</b>: app giữ số báo danh của lớp và dùng lại cho <b>mọi đợt chấm</b> (đồng bộ theo tài khoản). Tạo đợt mới chỉ cần chọn lớp, không phải nhập lại.</div>
      ${cls.length ? `<div style="margin-top:8px">${cls.map(c => `<div class="row" style="align-items:center;padding:8px 0;border-top:1px solid var(--line)">
        <b style="font-size:calc(17px * var(--fz));min-width:80px">${esc(c.name)}</b><span class="mute" style="flex:1">${c.students.length} học sinh · SBD ${esc(sbd8(c.students[0]?.sbd || ''))} → ${esc(sbd8(c.students[c.students.length - 1]?.sbd || ''))}</span>
        ${classIn(b, c) ? '<span class="chip" style="background:#e8f7ee;color:var(--ok)">✓ Đã có trong đợt này</span>' : `<button class="btn sm pri" data-act="lop-add" data-k="${esc(c.key)}">➕ Gán vào đợt này</button>`}
        <button class="btn sm danger" data-act="lop-del" data-k="${esc(c.key)}" title="Xoá lớp cố định (không ảnh hưởng các đợt đã có)">🗑</button></div>`).join('')}</div>`
        : `<div class="warnbox" style="margin-top:8px">Chưa có lớp cố định. Dùng mục <b>🔢 Tạo số báo danh tự động</b> bên dưới (file STT, Họ tên, Lớp) hoặc nhập file có số báo danh – app <b>tự lưu thành lớp cố định</b>.</div>`}
      ${b.students.some(s => s.cls) ? `<div class="row" style="margin-top:8px"><button class="btn sm" data-act="lop-save">💾 Lưu danh sách của đợt này thành lớp cố định</button></div>` : ''}
    </div>`;
  }
  // tạo đợt mới: chọn lớp cố định (hoặc lấy danh sách của đợt trước)
  function openNewBatch() {
    const cls = savedClasses(), prev = S.batches.find(x => x.students && x.students.length);
    const go = (pick, fromPrev) => {
      const last = S.batches[0], b = newBatch(); S.cur = b.id; view = 'batch'; tab = 'key'; reviewOnly = false; RES = []; lastResult = null;
      if (last && last.cfg && last.cfg.sheet) b.cfg.sheet = last.cfg.sheet;   // giữ loại phiếu của đợt gần nhất
      let n = 0;
      pick.forEach(c => { n += addClassTo(b, c); });
      if (fromPrev && prev) { b.students = structuredClone(prev.students); n = b.students.length; }
      if (pick.length === 1) b.name = b.name + ' · ' + pick[0].name;
      save(); render();
      toast('Đã tạo ' + b.name + (n ? ` với ${n} thí sinh` : '') + ' – nhập đáp án trước nhé', 4000);
    };
    if (!cls.length && !prev) return go([], false);
    modal('Tạo đợt chấm mới', `<div class="card">
      ${cls.length ? `<div><b>Chọn lớp cho đợt này</b> <span class="mute">(lấy danh sách + số báo danh đã lưu)</span></div>
        ${cls.map(c => `<label class="row" style="align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);font-size:calc(17px * var(--fz));cursor:pointer"><input type="checkbox" value="${esc(c.key)}" style="width:22px;height:22px"> <b>${esc(c.name)}</b> <span class="mute">${c.students.length} học sinh</span></label>`).join('')}` : ''}
      ${prev ? `<label class="row" style="align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);cursor:pointer"><input type="checkbox" id="nbPrev" style="width:22px;height:22px" ${cls.length ? '' : 'checked'}> Lấy danh sách thí sinh của đợt trước <b>${esc(prev.name)}</b> <span class="mute">(${prev.students.length} em)</span></label>` : ''}
      <div class="row" style="margin-top:12px"><button class="btn pri big" id="nbGo">Tạo đợt chấm</button><button class="btn" id="nbNone">Tạo đợt trống (không có danh sách)</button></div></div>`, (mb, close) => {
      mb.querySelector('#nbGo').onclick = () => {
        const keys = [...mb.querySelectorAll('input[type=checkbox][value]')].filter(x => x.checked).map(x => x.value);
        const fromPrev = !!mb.querySelector('#nbPrev')?.checked;
        close(); go(cls.filter(c => keys.includes(c.key)), fromPrev && !keys.length);
      };
      mb.querySelector('#nbNone').onclick = () => { close(); go([], false); };
    });
  }

  function stuHTML() {
    const b = B(), real = groupsByReal(b), rank = sttRank(b);
    const map = new Map([...real].map(([k, a]) => [k, a[0]]));
    const done = b.students.filter(s => map.has(normSbd(s.sbd))).length;
    let h = lopHTML(b) + `<div class="card"><h2>Danh sách thí sinh <span class="chip">${b.students.length}</span></h2>
      <div class="okbox" style="margin:6px 0">Không bắt buộc. Không nhập danh sách thì app vẫn chấm và xuất bảng điểm theo <b>số báo danh</b> học sinh đã tô (xếp tăng dần), chỉ thiếu cột họ tên.</div>
      <div class="mute">File Excel/CSV 3 cột: Số báo danh, Họ và tên, Lớp. Khi chấm, app đối chiếu số báo danh trên phiếu để hiện tên (bỏ qua số 0 đứng đầu: “01” khớp “1”).</div>
      <div class="grid2" style="margin-top:10px"><label class="btn pri">📥 Chọn file Excel / CSV<input type="file" accept=".xlsx,.xls,.csv" class="hidden" data-file="stu"></label><button class="btn" data-act="stutpl">⬇ Tải file mẫu</button></div>
      <details style="margin-top:8px"><summary class="mute" style="cursor:pointer">Hoặc dán danh sách từ Excel</summary><textarea id="stuPaste" placeholder="Dán các dòng: SBD [tab] Họ tên [tab] Lớp"></textarea><button class="btn sm" data-act="stupaste" style="margin-top:6px">Thêm các dòng đã dán</button></details>
    </div>`;
    h += `<div class="card"><h2>🔢 Tạo số báo danh tự động</h2>
      <div class="mute">Chưa có số báo danh? Chỉ cần file Excel 3 cột: <b>STT, Họ và tên, Lớp</b>. App tự tạo số báo danh <b>8 chữ số</b> (khớp 8 cột SBD của phiếu Bộ GD&ĐT 2025) theo thứ tự trong file, rồi thầy cô in hoặc gửi danh sách cho học sinh <b>trước khi kiểm tra</b> để các em tô đúng số báo danh.</div>
      <div class="mute" style="margin-top:6px">Cách đánh mặc định <b>theo lớp</b>: <b>khối + số lớp + STT</b>. Ví dụ lớp <b>12A11</b>: học sinh STT 1 → <b>00121101</b>, STT 25 → <b>00121125</b>; lớp 11B2, STT 7 → <b>00110207</b>. Phiếu in từ app chỉ có 6 cột SBD: học sinh tô 6 số cuối (121101), app vẫn nhận đúng.</div>
      <div class="row" style="margin-top:10px;align-items:flex-end"><div><label class="f">Cách đánh số</label><select id="sbdMode" style="width:auto"><option value="class">Theo lớp (12A11 → 001211xx)</option><option value="seq">Liên tục từ một số</option></select></div>
        <div id="sbdStartBox" class="hidden"><label class="f">Bắt đầu từ</label><input type="number" id="sbdStart" min="1" max="999999" value="${nextSbd(b)}" style="width:120px"></div>
        <label class="btn pri" style="flex:1">📥 Chọn file (STT, Họ tên, Lớp)<input type="file" accept=".xlsx,.xls,.csv" class="hidden" data-file="stugen"></label><button class="btn" data-act="stugentpl">⬇ File mẫu</button></div>
      ${b.students.length ? `<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="sbdpdf">📄 In / lưu PDF danh sách SBD</button><button class="btn sm" data-act="sbdxlsx">⬇ Excel danh sách SBD</button></div>` : ''}
    </div>`;
    if (b.students.length) {
      const f = stuFilter.toLowerCase();
      const list = b.students.filter(s => !f || (sbd8(s.sbd) + ' ' + s.sbd + ' ' + s.name + ' ' + s.cls).toLowerCase().includes(f));
      h += `<div class="card"><div class="row"><span class="chip" style="background:#e8f7ee;color:var(--ok)">Đã chấm ${done}</span><span class="chip" style="background:#fdecec;color:var(--bad)">Chưa chấm ${b.students.length - done}</span><span style="flex:1"></span>
        <button class="btn sm pri" data-act="exportlist">⬇ Xuất Excel danh sách có điểm</button><button class="btn sm pri" data-act="printlist">👁 Xem · In bảng điểm theo danh sách</button></div>
        ${(() => {
          const cs = [...new Set(b.students.map(s2 => String(s2.cls || '').trim()).filter(Boolean))].sort((a, c) => a.localeCompare(c, 'vi', { numeric: true }));
          if (!cs.length) return '';
          const badC = cs.filter(c => !isClassName(c)), nBad = b.students.filter(s2 => badC.includes(String(s2.cls || '').trim())).length;
          return `${badC.length ? `<div class="errbox" style="margin-top:10px"><b>Cột Lớp bị nhầm:</b> ${nBad} học sinh có “lớp” là họ tên (ví dụ “${esc(badC[0])}”) – có thể file danh sách để nhầm cột Họ tên vào cột Lớp.
            <div class="row" style="margin-top:6px"><button class="btn sm pri" data-act="cls-fixbad">✏️ Gộp ${nBad} em này vào đúng một lớp…</button><button class="btn sm danger" data-act="cls-delbad">🗑 Xoá ${nBad} em này khỏi danh sách đợt</button></div></div>` : ''}
          <div style="margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:12px;background:#f8fafc"><b>Bảng điểm theo lớp</b>
            ${cs.map(c => { const ss = b.students.filter(s2 => String(s2.cls || '').trim() === c), nd = ss.filter(s2 => map.has(normSbd(s2.sbd))).length;
              return `<div class="row" style="align-items:center;padding:6px 0;border-top:1px solid var(--line)"><b style="min-width:80px;font-size:calc(16px * var(--fz))">${esc(c)}</b><span class="mute" style="flex:1">${nd}/${ss.length} em có bài</span>
                <button class="btn sm pri" data-act="printlist" data-cls="${esc(c)}">🖨 Xem · In · PDF</button><button class="btn sm" data-act="exportlist" data-cls="${esc(c)}">⬇ Excel</button>
                <button class="btn sm" data-act="cls-ren" data-cls="${esc(c)}" title="Đổi tên lớp">✏️ Đổi tên</button><button class="btn sm danger" data-act="cls-del" data-cls="${esc(c)}" title="Xoá các học sinh lớp này khỏi danh sách đợt">🗑 Xoá</button></div>`; }).join('')}</div>`;
        })()}
        <input type="search" placeholder="Tìm theo tên, lớp, số báo danh" data-filter value="${esc(stuFilter)}" style="margin:10px 0">
        ${tlOn(b) ? `<div class="mute" style="font-size:calc(12.5px * var(--fz));margin-bottom:6px">Ô <b>TL</b>: gõ điểm tự luận (tối đa ${fmt(tlMax(b))}), bấm <b>Enter</b> để sang em tiếp theo. Cột điểm bên phải là điểm cả bài.</div>` : ''}
        <div>${list.map(s => {
          const grs = real.get(normSbd(s.sbd)) || [], dup = grs.length > 1;
          const group = dup ? undefined : grs[0], r = dup ? (grs[0].paper || grs[0].records[0]) : group?.paper;
          const status = dup ? dupNote(b, grs, rank) : scoreStatus(b, r, group);
          return `<div class="stu"><span class="sbd">${esc(sbd8(s.sbd))}</span><span class="nm">${esc(s.name)} <span class="mute">${esc(s.cls)}</span>
            ${group?.needsChoice ? `<button class="btn sm" data-act="choosepaper" data-sbd="${esc(s.sbd)}">Cần xác nhận</button>` :
              group?.records.length > 1 ? `<button class="btn sm" data-act="choosepaper" data-sbd="${esc(s.sbd)}">Xem các phiếu</button>` : ''}
            ${r ? `<small class="warnl" data-stu-status ${status ? '' : 'hidden'}>${esc(status)}</small>` : ''}</span>
            ${tlOn(b) ? `<input type="text" inputmode="decimal" class="tlin" data-tl="${esc(s.sbd)}" value="${tlOf(b, s.sbd) != null ? fmt(tlOf(b, s.sbd)) : ''}" placeholder="TL" title="Điểm tự luận">` : ''}
            <span class="pt">${r && !status ? fmt(grade(r, b).total) : '—'}</span><button class="x" data-act="delstu" data-sbd="${esc(s.sbd)}">×</button></div>`;
        }).join('')}</div>
        <div class="row" style="margin-top:10px"><input type="text" id="nsSbd" placeholder="SBD" style="width:90px"><input type="text" id="nsName" placeholder="Họ và tên" style="flex:1;min-width:120px"><input type="text" id="nsCls" placeholder="Lớp" style="width:80px"><button class="btn sm" data-act="addstu">Thêm</button></div>
        <button class="btn sm danger" data-act="clearstu" style="margin-top:10px">Xoá cả danh sách</button></div>`;
    } else {
      h += `<div class="card"><h3 style="margin-top:0">Thêm một thí sinh</h3><div class="row"><input type="text" id="nsSbd" placeholder="SBD" style="width:90px"><input type="text" id="nsName" placeholder="Họ và tên" style="flex:1;min-width:120px"><input type="text" id="nsCls" placeholder="Lớp" style="width:80px"><button class="btn sm" data-act="addstu">Thêm</button></div></div>`;
    }
    return h;
  }
  function addStudents(rows) {
    const b = B(); let n = 0;
    for (const r of rows) {
      if (!r || r.length < 2) continue;
      const sbd = String(r[0] ?? '').trim(), name = String(r[1] ?? '').trim(), cls = String(r[2] ?? '').trim();
      if (!normSbd(sbd) || !name) continue;
      const old = b.students.find(s => normSbd(s.sbd) === normSbd(sbd));
      if (old) { old.name = name; old.cls = cls; } else b.students.push({ sbd, name, cls });
      n++;
    }
    b.students.sort((a, c) => (+normSbd(a.sbd) || 0) - (+normSbd(c.sbd) || 0));
    save(); return n;
  }

  // ---- tạo số báo danh từ danh sách STT, Họ tên, Lớp ----
  function nextSbd(b) { return Math.min(999999, Math.max(0, ...b.students.map(s => +normSbd(s.sbd) || 0)) + 1); }
  // Lớp "12A11" → "1211"; "11B2" → "1102"; "10A1" → "1001"
  function classCode(cls) {
    const m = /^\s*(\d{1,2})\s*[^\d\s]*\s*(\d{1,2})\s*$/.exec(String(cls || '').replace(/[-_.]/g, ''));
    return m ? m[1].padStart(2, '0') + m[2].padStart(2, '0') : '';
  }
  function genSbdFromRows(rows, start, mode = 'class') {
    const b = B(), clean = v => String(v ?? '').trim();
    const norm = v => clean(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    let hi = rows.findIndex(r => r && r.some(c => /ho.*ten|^ten$|ho va ten/.test(norm(c))));
    let iName = 1, iCls = 2, iStt = 0;
    if (hi >= 0) {
      const head = rows[hi].map(norm);
      iName = head.findIndex(c => /ten/.test(c)); iCls = head.findIndex(c => /^lop/.test(c)); iStt = head.findIndex(c => /^stt|^so tt|thu tu/.test(c));
      if (iName < 0) throw new Error('Không thấy cột Họ và tên');
    }
    const data = rows.slice(hi + 1).filter(r => r && clean(r[iName]));
    if (!data.length) throw new Error('File không có học sinh nào');
    const used = new Map(b.students.map(s => [+normSbd(s.sbd), s]));
    const same = (s, name, cls) => s.name.toLowerCase() === name.toLowerCase() && String(s.cls).toLowerCase() === cls.toLowerCase();
    const items = data.map(r => ({ name: clean(r[iName]).replace(/\s+/g, ' '), cls: iCls >= 0 ? clean(r[iCls]) : '', stt: iStt >= 0 ? clean(r[iStt]) : '' }));
    const plan = [];
    if (mode === 'class') {
      // kiểm tra trước toàn bộ file, có lỗi thì báo và không thêm em nào
      const order = new Map(), errs = [];
      for (const it of items) {
        const code = classCode(it.cls);
        if (!code) { errs.push(`“${it.name}”: lớp “${it.cls || 'trống'}” không đọc được khối và số lớp`); continue; }
        const k = (order.get(code) || 0) + 1; order.set(code, k);
        const stt = /^\d+$/.test(it.stt) ? +it.stt : k;
        if (stt < 1 || stt > 99) { errs.push(`“${it.name}” (${it.cls}): STT ${stt} phải từ 1 đến 99`); continue; }
        plan.push({ ...it, n: +(code + String(stt).padStart(2, '0')) });
      }
      const seen = new Map();
      for (const x of plan) {
        const o = seen.get(x.n) || used.get(x.n);
        if (o && !same(o, x.name, x.cls)) errs.push(`SBD ${String(x.n).padStart(8, '0')} bị trùng: “${o.name}” (${o.cls}) và “${x.name}” (${x.cls})`);
        seen.set(x.n, x);
      }
      if (errs.length) throw new Error(errs.slice(0, 4).join(' · ') + (errs.length > 4 ? ` · và ${errs.length - 4} lỗi khác` : ''));
    } else {
      let next = Math.max(1, Math.floor(+start || 1));
      for (const it of items) {
        if (b.students.some(s => same(s, it.name, it.cls))) { plan.push({ ...it, keep: true }); continue; }
        while (used.has(next) || plan.some(x => x.n === next)) next++;
        if (next > 999999) throw new Error('Hết dải số báo danh (tối đa 999999)');
        plan.push({ ...it, n: next++ });
      }
    }
    let added = 0, kept = 0; const nums = [];
    for (const x of plan) {
      if (x.keep || b.students.some(s => same(s, x.name, x.cls))) { kept++; continue; }
      b.students.push({ sbd: String(x.n).padStart(8, '0'), name: x.name, cls: x.cls, stt: x.stt });
      nums.push(x.n); added++;
    }
    b.students.sort((a, c) => (+normSbd(a.sbd) || 0) - (+normSbd(c.sbd) || 0));
    save();
    const f = n => String(n).padStart(8, '0');
    return { added, kept, first: nums.length ? f(Math.min(...nums)) : '', last: nums.length ? f(Math.max(...nums)) : '' };
  }
  const byClass = b => {
    const m = new Map();
    for (const s of b.students) { const k = s.cls || '(Chưa ghi lớp)'; if (!m.has(k)) m.set(k, []); m.get(k).push(s); }
    return m;
  };
  function exportSbdXlsx() {
    const b = B(); if (!window.XLSX) return toast('Chưa tải được thư viện Excel');
    const wb = XLSX.utils.book_new();
    const all = [['STT', 'Số báo danh', 'Họ và tên', 'Lớp']];
    b.students.forEach((s, i) => all.push([i + 1, sbd8(s.sbd), s.name, s.cls]));
    const ws = XLSX.utils.aoa_to_sheet(all); ws['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 28 }, { wch: 9 }];
    for (let i = 2; i <= all.length; i++) { const c = ws['B' + i]; if (c) { c.t = 's'; c.v = String(c.v); } }
    XLSX.utils.book_append_sheet(wb, ws, 'Danh sach SBD');
    download(wb, `danh_sach_SBD_${b.name.replace(/[^\p{L}\p{N}]+/gu, '_')}.xlsx`);
  }
  function printSbdList() {
    const b = B(); if (!b.students.length) return toast('Chưa có danh sách thí sinh');
    const secs = [...byClass(b)].map(([cls, list]) => ({
      title: 'DANH SÁCH SỐ BÁO DANH', subtitle: `Lớp ${cls} · ${list.length} học sinh`, right: b.name,
      info: 'Học sinh ghi và tô đủ 8 chữ số số báo danh vào phiếu trả lời của Bộ (kể cả các số 0 ở đầu). Phiếu in từ app có 6 cột: tô 6 số cuối.',
      head: ['STT', 'Số báo danh', 'Họ và tên', 'Lớp'], widths: [8, 18, 52, 14], left: new Set([2]), bold: 1,
      rows: list.map((s, i) => [String(i + 1), sbd8(s.sbd), s.name, s.cls]),
    }));
    makePdf(secs, 'danh_sach_SBD_' + b.name);
  }
  function printDoc(html, title) {
    $('#printArea').innerHTML = html;
    let st = document.getElementById('printPage');
    if (!st) { st = document.createElement('style'); st.id = 'printPage'; document.head.appendChild(st); }
    st.textContent = '@media print{@page{size:A4;margin:12mm 12mm 14mm}}';
    document.body.classList.add('printdoc');
    const done = () => { st.textContent = ''; document.body.classList.remove('printdoc'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    const old = document.title; document.title = String(title).replace(/[^\p{L}\p{N}]+/gu, '_');
    setTimeout(() => { window.print(); setTimeout(() => { document.title = old; }, 1000); }, 120);
  }

  // ---------------- tab: kết quả ----------------
  // ---------------- tab: ảnh phiếu ----------------
  let thumbObs = null;
  function paintThumbs() {
    if (thumbObs) thumbObs.disconnect();
    const draw = async cv => {
      const rec = RES.find(r => r.id === cv.dataset.th); if (!rec || cv.dataset.done) return;
      cv.dataset.done = 1;
      try { await drawSheet(cv, rec); } catch (e) { const p = document.createElement('div'); p.className = 'tnone'; p.textContent = e.noImg ? 'Không có ảnh trên máy này' : 'Chưa tải được ảnh'; cv.replaceWith(p); }
    };
    const cvs = [...document.querySelectorAll('canvas[data-th]')];
    if (!('IntersectionObserver' in window)) { cvs.forEach(draw); return; }
    thumbObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { thumbObs.unobserve(e.target); draw(e.target); } }), { rootMargin: '300px' });
    cvs.forEach(c => thumbObs.observe(c));
  }

  function sortedRes() {
    const b = B(), a = RES.slice();
    if (resSort === 'sbd') a.sort((x, y) => (+normSbd(x.sbd) || 1e12) - (+normSbd(y.sbd) || 1e12));
    else if (resSort === 'score') a.sort((x, y) => grade(y, b).total - grade(x, b).total);
    else a.sort((x, y) => y.time - x.time);
    return a;
  }
  function resHTML() {
    const b = B(), nUng = RES.filter(r => !isGraded(r)).length;
    const ungH = nUng ? `<div class="warnbox">Còn <b>${nUng}</b> phiếu chưa chấm (chờ rà soát / chưa bấm Chấm bài) – chưa có trong kết quả. <button class="btn sm pri" data-tab="cham" style="margin-left:6px">Sang Chấm bài ›</button></div>` : '';
    if (RES.length && nUng === RES.length) return flowHTML(4) + `<div class="card"><h2>Kết quả đã lưu</h2>${ungH}</div>`;
    if (!RES.length) return `<div class="card"><h2>Kết quả đã lưu</h2><div class="mute">Đợt này chưa có bài nào. Chấm một phiếu, điểm sẽ tự lưu vào đợt “${esc(b.name)}”.</div></div>`;
    const groups = paperGroups(b, RES);
    const gs = [...groups.values()].filter(group => !scoreStatus(b, group.paper, group))
      .map(group => grade(group.paper, b)).filter(g => g.max > 0);
    const sc = gs.map(g => g.total / g.max * 10);
    let st = '';
    if (sc.length) {
      const avg = sc.reduce((a, c) => a + c, 0) / sc.length, bins = Array(11).fill(0);
      sc.forEach(x => bins[Math.min(10, Math.floor(x + 1e-9))]++);
      const mx = Math.max(...bins);
      st = `<div class="stats" style="font-size:calc(14px * var(--fz))"><span>Có điểm chính thức <b>${gs.length}</b></span><span>TB (/10) <b>${fmt(avg)}</b></span><span>Cao nhất <b>${fmt(Math.max(...sc))}</b></span><span>Thấp nhất <b>${fmt(Math.min(...sc))}</b></span><span>≥ 5: <b>${sc.filter(x => x >= 5).length}</b></span></div>
      <div class="bars">${bins.map(c => `<div style="height:${mx ? c / mx * 100 : 0}%"><span>${c || ''}</span></div>`).join('')}</div><div class="barsx">${bins.map((c, i) => `<span>${i}</span>`).join('')}</div><div class="mute" style="font-size:calc(12px * var(--fz))">Phân bố điểm (quy về thang 10)</div>`;
    }
    const toReview = [...groups.values()].filter(group => group.needsChoice).length;
    const statuses = new Map(RES.map(r => [r.id, scoreStatus(b, r, groups.get(gkey(r)))]));
    const needsReview = status => status && status !== 'Phiếu đối chiếu' && !status.startsWith('Chưa chấm');
    const pending = [...statuses.values()].filter(needsReview).length;
    const nDup = dupIds(RES, b).length;
    let h = flowHTML(4) + exportReminderHTML(b) + `<div class="card"><h2>Kết quả đã lưu</h2>${ungH}${st}
      ${toReview ? `<div class="warnbox">Có <b>${toReview}</b> số báo danh cần xác nhận phiếu chính thức.</div>` : ''}
      ${nDup ? `<div class="warnbox" style="margin-top:8px">Có <b>${nDup}</b> bài bị chấm trùng (cùng một phiếu / cùng một ảnh quét nhiều lần). <button class="btn sm" data-act="dedupres" style="margin-left:6px">Xoá bài trùng</button></div>` : ''}
      <div class="row" style="margin-top:10px;align-items:center;${isPhach(b) ? 'display:none' : ''}"><span class="mute">Bảng điểm ghi theo:</span><select data-idcols style="width:auto">${Object.entries(ID_MODES).map(([k, t]) => `<option value="${k}" ${idMode(b) === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="mute" style="margin-top:4px">Họ tên, lớp lấy theo số báo danh trong danh sách học sinh (tab Thí sinh) nếu đã nhập.${isStt(b) ? ' Đợt đánh STT: app vẫn đọc số báo danh học sinh tô trên phiếu (nếu phiếu có ô SBD).' : ''}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="stats" style="background:#7c3aed;border-color:#7c3aed">📈 Thống kê đề (phổ điểm, tỉ lệ đúng từng câu)</button><button class="btn sm pri" data-act="exportres">⬇ Tải bảng điểm Excel</button><button class="btn sm pri" data-act="printscores">👁 Xem · 🖨 In · ⬇ Tải bảng điểm PDF</button>${idMode(b) === 'phach' ? '<button class="btn sm pri" data-act="phieucham" style="background:#b91c1c;border-color:#b91c1c">📋 Phiếu chấm theo phòng (2 loại)</button><button class="btn sm" data-act="bulkphach" style="border-color:#b91c1c;color:#b91c1c">✏ Sửa số phách hàng loạt</button>' : ''}<button class="btn sm pri" data-act="zipmarked" title="Ảnh có đánh dấu đúng/sai, họ tên, điểm – gửi cho học sinh xem">🖍 Tải ảnh ĐÃ CHẤM (đánh dấu đúng/sai)</button><button class="btn sm" data-act="zipimg" title="Ảnh chụp gốc, không có đánh dấu">🗂 Tải ảnh gốc (ZIP)</button><button class="btn sm" data-act="regrade" title="Đọc lại tất cả ảnh đã lưu bằng bộ đọc mới nhất">🔄 Chấm lại từ ảnh đã lưu</button><button class="btn sm" data-act="aireview" style="border-color:#7c3aed;color:#6d28d9">🤖 Rà soát lại bằng AI</button><button class="btn sm" data-act="xferout" data-id="${b.id}">📤 Chuyển sang máy khác</button><button class="btn sm danger" data-act="clearres">Xoá tất cả</button></div></div>
      <div class="card"><div class="row"><span class="mute">Sắp xếp:</span><select data-sort style="width:auto"><option value="new" ${resSort === 'new' ? 'selected' : ''}>Mới chấm trước</option><option value="sbd" ${resSort === 'sbd' ? 'selected' : ''}>Theo số báo danh</option><option value="score" ${resSort === 'score' ? 'selected' : ''}>Điểm cao trước</option></select>
      <label class="toggle"><input type="checkbox" data-review-only ${reviewOnly ? 'checked' : ''}> Cần xử lý (${pending})</label></div>
      <div style="margin-top:6px">${reviewOnly && !pending ? '<div class="mute">Không có phiếu cần xử lý.</div>' : ''}${sortedRes().filter(r => isGraded(r) && (!reviewOnly || needsReview(statuses.get(r.id)))).map(r => {
        const g = grade(r, b), s = studentOf(b, realSbd(b, r)), group = groups.get(gkey(r));
        const status = statuses.get(r.id);
        return `<div class="res" data-act="openres" data-id="${r.id}"><div class="sc">${g.has && !status ? fmt(g.total) : '—'}</div><div class="who"><b>${s ? esc(s.name) : esc(idText(b, r))}</b>
          <span class="mute">${esc(idText(b, r))} · Mã đề ${esc(r.made)}${g.has ? ` · I: ${fmt(g.p1)} · II: ${fmt(g.p2)} · III: ${fmt(g.p3)}` : ''}${r.edited ? ' · đã sửa' : ''}</span>
          ${status ? `<div class="warnl">${esc(status)}${g.missing.length && status === 'Đáp án chưa hoàn tất' ? ' · Tạm tính' : ''}</div>` :
            group?.selected ? '<div class="mute">Phiếu chính thức</div>' : ''}${r.ai ? (r.ai.d.length ? `<div class="warnl" style="color:#6d28d9">🤖 AI thấy lệch ${r.ai.d.length} chỗ: ${esc(r.ai.d.slice(0, 2).join('; '))}${r.ai.d.length > 2 ? '…' : ''}</div>` : '<div class="mute" style="color:#16a34a">🤖 AI: khớp</div>') : ''}</div><button class="x" data-act="delres" data-id="${r.id}">×</button></div>`;
      }).join('')}</div></div>`;
    return h;
  }

  function openResult(id, returnToSbd) {
    let rec = RES.find(r => r.id === id); if (!rec) return;
    const fresh = () => { const f = RES.find(r => r.id === id); if (f && f !== rec) rec = f; return !!f; };
    const b = B();
    const body = () => {
      const g = grade(rec, b), kf = keyFor(b, rec.made), k = kf && kf.k, N = nums(b);
      const cls1 = (q, L1) => {
        const on = (rec.p1[q] || '').includes(L1), key = k ? k.p1[q] || '' : '';
        if (on) return key ? (g.c1[q] ? 'okk' : 'bad') : 'on';
        return key && !g.c1[q] && key.includes(L1) && key.length < 4 ? 'miss' : '';
      };
      const cls2 = (q, i, v) => {
        const on = (rec.p2[q] || [])[i] === v, key = k ? (k.p2[q] || [])[i] : '';
        if (on) return key ? (key === v ? 'okk' : 'bad') : 'on';
        return key === v ? 'miss' : '';
      };
      const sbd = gkey(rec), group = paperGroups(b, RES).get(sbd);
      const selected = group?.selected && group.paper.id === id;
      const issues = readingIssues(rec, b);
      return `${rec.ai?.d?.length ? `<div class="card" style="border-color:#c4b5fd;background:#f5f3ff"><b>🤖 AI đọc lại ảnh và thấy khác app ở ${rec.ai.d.length} chỗ</b> – nhìn ảnh bên dưới, nếu app đọc sai thì chạm ô để sửa:<ul style="margin:6px 0 0 18px;padding:0">${rec.ai.d.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${rec.ai.note ? `<div class="mute">AI ghi chú: ${esc(rec.ai.note)}</div>` : ''}<button class="btn sm" data-act="ai-ok" style="margin-top:6px">App đọc đúng, bỏ cảnh báo AI</button></div>` : ''}<div class="card">${resultCardHTML(rec)}
        ${pendingReading(rec, issues) ? '<button type="button" class="btn sm" data-act="confirm-reading">Đã đối chiếu, giữ kết quả đọc</button>' : ''}
        ${group && (group.records.length > 1 || group.needsChoice) ?
          `${new Set(group.records.map(r => resSig(r) || r.id)).size > 1 ? `<div class="warnbox" style="margin:6px 0">Có <b>${group.records.length} phiếu</b> cùng ${esc(idName(b).toLowerCase())} này nhưng bài làm khác nhau. <b>Nếu là 2 học sinh khác nhau</b> (xem họ tên viết tay trên ảnh): sửa ô ${esc(idName(b))} ở trên cho đúng em tô nhầm – mỗi em sẽ có điểm riêng. Chỉ bấm “Chọn làm phiếu chính thức” khi cùng một em bị chụp/chấm 2 lần.</div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin:8px 0">${group.records.slice().sort((x, y) => x.time - y.time).map((r2, i) => {
            const g2 = grade(r2, b), me = r2.id === rec.id;
            return `<div style="flex:1 1 300px;min-width:0;border:2px solid ${me ? '#2563eb' : 'var(--line)'};border-radius:12px;overflow:hidden;background:#fff">
              <div style="padding:8px 10px;background:${me ? '#eff6ff' : '#f8fafc'};display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><b>Phiếu ${i + 1}${me ? ' · đang mở' : ''}</b><span>Mã đề <b>${esc(r2.made || '—')}</b> · ${g2.has ? '<b>' + fmt(g2.total) + '</b> điểm' : 'chưa có điểm'}</span></div>
              <div style="aspect-ratio:16/9;overflow:hidden;border-bottom:1px solid var(--line)"><canvas data-dupth="${esc(r2.id)}" style="width:100%;display:block"></canvas></div>
              <div style="padding:8px 10px" class="mute">Chấm lúc ${esc(new Date(r2.time).toLocaleString('vi-VN'))}${r2.aiId && r2.aiId.ten ? ` · AI đọc tên: <b style="color:var(--ink)">${esc(r2.aiId.ten)}</b>` : ''}${r2.idFix ? ' · đã sửa SBD' : ''}</div>
              ${!me && sameSheet(rec, r2) ? `<div class="errbox" style="margin:0 10px 8px">⚠ <b>Cùng một phiếu với phiếu đang mở</b> (quét 2 lần) – không phải 2 học sinh.<br><button type="button" class="btn sm danger" data-act="del-twin" data-id="${esc((r2.time > rec.time ? r2 : rec).id)}" style="margin-top:6px">🗑 Xoá bản quét sau (${esc(new Date(Math.max(r2.time, rec.time)).toLocaleString('vi-VN'))})</button></div>` : ''}
              ${me ? '' : `<div style="padding:0 10px 10px"><button type="button" class="btn sm" data-act="open-other" data-id="${esc(r2.id)}">Mở phiếu ${i + 1} để xem / sửa SBD</button></div>`}</div>`;
          }).join('')}</div>
          <div class="mute">Ảnh trên là phần đầu mỗi phiếu (họ tên, số báo danh viết tay). Phiếu nào không phải của em ${esc(studentOf(b, rec.sbd)?.name || 'có SBD này')} thì mở phiếu đó, chọn đúng học sinh ở ô “Họ tên viết trên phiếu không khớp?”.</div>` : ''}
          <button type="button" class="btn pri sm" data-act="official-paper" ${selected || !resSig(rec) ? 'disabled' : ''}>
            ${selected ? 'Đã chọn làm phiếu chính thức' : 'Chọn làm phiếu chính thức'}</button>
           ${!resSig(rec) ? '<div class="mute">Kiểm tra và sửa mã đề trước khi chọn.</div>' : ''}` : ''}
        ${returnToSbd ? '<button type="button" class="btn sm" data-act="back-papers">Xem các phiếu cùng ' + idLabel(b) + '</button>' : ''}</div>
        <div class="card"><h3 style="margin-top:0">Sửa bài làm <span class="mute">– chạm ô để đổi, điểm tự tính lại</span></h3>
        ${N.n1 ? `<h3>Phần I</h3><div class="qgrid">${rec.p1.slice(0, N.n1).map((v, q) => `<div class="q"><span class="n">${q + 1}</span>${'ABCD'.split('').map(L1 => `<button class="op ${cls1(q, L1)}" data-r1="${q}" data-v="${L1}">${L1}</button>`).join('')}</div>`).join('')}</div>` : ''}
        ${N.n2 ? `<h3>Phần II</h3><div class="p2grid">${rec.p2.slice(0, N.n2).map((row, q) => `<div class="p2box"><b>Câu ${q + 1}</b>${[0, 1, 2, 3].map(i => `<div class="q" style="margin-top:4px"><span class="n">${'abcd'[i]})</span>
          <button class="op ${cls2(q, i, 'Đ')}" data-r2="${q}_${i}" data-v="Đ">Đ</button><button class="op ${cls2(q, i, 'S')}" data-r2="${q}_${i}" data-v="S">S</button></div>`).join('')}</div>`).join('')}</div>` : ''}
        ${N.n3 ? `<h3>Phần III</h3><div class="p3grid">${rec.p3.slice(0, N.n3).map((v, q) => `<div><label class="f">Câu ${q + 1} ${g.c3[q] === true ? '✅' : g.c3[q] === false ? '❌ <span class="mute">(đáp án ' + esc(k.p3[q]) + ')</span>' : ''}</label><input type="text" data-r3="${q}" value="${esc(v)}"></div>`).join('')}</div>` : ''}
        <div class="mute" style="margin-top:8px">Màu: xanh = đúng, đỏ = sai, viền nét đứt = đáp án đúng. ${new Date(rec.time).toLocaleString('vi-VN')}</div>
        <button class="btn danger sm" data-act="delres" data-id="${rec.id}" style="margin-top:10px">Xoá bài này</button></div>
        <div class="card"><h3 style="margin-top:0">Ảnh phiếu</h3>${!rec.img && !rec.imgUrl ? '<div class="mute">Ảnh phiếu chỉ lưu trên máy đã chấm bài này (đang bật “Chỉ đồng bộ điểm”). Mở trên máy đó để xem ảnh.</div>' : ''}<canvas class="sheet" id="detCanvas"></canvas>${rec.img || rec.imgUrl ? '<button type="button" class="btn sm pri" data-act="dl-marked" style="margin-top:8px">⬇ Tải ảnh đã chấm của bài này (gửi học sinh)</button>' : ''}</div>`;
    };
    modal('Xem và sửa bài', `<div id="detBody" data-rec="${rec.id}"></div>${!isGraded(rec) ? `<div class="row" style="margin-top:12px"><button class="btn pri full" data-act="nextreview">Phiếu cần rà soát tiếp theo ›</button></div>` : ''}`, (mb, close) => {
      const paint = () => { mb.querySelector('#detBody').innerHTML = body(); drawSheet(mb.querySelector('#detCanvas'), rec).catch(e => { const cv = mb.querySelector('#detCanvas'); if (e.noImg && cv) cv.replaceWith(Object.assign(document.createElement('div'), { className: 'mute', textContent: 'Phiếu này không có ảnh trên máy này (ảnh nằm ở máy đã chấm bài, đang bật "chỉ đồng bộ điểm").', style: 'padding:10px' })); else toast('Chưa tải được ảnh phiếu'); }); drawIdCrop(mb.querySelector('[data-idcrop]'), rec).catch(() => { });
        mb.querySelectorAll('canvas[data-dupth]').forEach(cv => { const r2 = RES.find(x => x.id === cv.dataset.dupth); if (r2) drawSheet(cv, r2).catch(() => { cv.replaceWith(Object.assign(document.createElement('div'), { className: 'mute', textContent: 'Chưa tải được ảnh', style: 'padding:10px' })); }); }); };
      const commit = () => commitResult(rec);
      paint();
      mb.addEventListener('click', async e => {
        const t = e.target.closest('button'); if (!t) return; fresh();
        if (t.dataset.act === 'nextreview') {
          const nx = reviewList(b).map(x => x.r).filter(x => x.id !== rec.id).sort((x, y) => (+normSbd(x.sbd) || 1e12) - (+normSbd(y.sbd) || 1e12))[0];
          close();
          if (nx) setTimeout(() => openResult(nx.id), 50); else toast('Đã rà soát xong – sang bước 3: Chấm bài', 3500);
          return;
        }
        if (t.dataset.act === 'dl-marked') {
          try {
            const bl = await markedBlob(rec, b); if (!bl) throw new Error('chưa có ảnh');
            const st = studentOf(b, realSbd(b, rec)), a = document.createElement('a'), u = URL.createObjectURL(bl);
            a.href = u; a.download = [idText(b, rec), st?.name, 'Đề ' + (rec.made || '_')].filter(Boolean).map(filePart).join(' - ') + '.jpg';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
          } catch (e) { toast('Không tạo được ảnh: ' + e.message); }
          return;
        }
        if (t.dataset.act === 'del-twin') {
          const did = t.dataset.id; if (!confirm('Xoá bản quét sau của phiếu này? Bản quét trước được giữ lại.')) return;
          await delRes(did); if (did === rec.id || !RES.some(x => x.id === rec.id)) close(); else paint(); toast('Đã xoá bản quét trùng'); return;
        }
        if (t.dataset.act === 'open-other') { const oid = t.dataset.id; close(); setTimeout(() => openResult(oid, returnToSbd), 50); return; }
        if (t.dataset.act === 'ai-ok') { if (rec.ai) rec.ai.d = []; resPut(rec).catch(() => { }); paint(); render(); return; }
        if (t.dataset.act === 'idok') { delete rec.idCheck; commit(); paint(); return; }
        if (t.dataset.act === 'idphach') { rec.phach = t.dataset.v; rec.phachSet = true; delete rec.phachRead; delete rec.idCheck; commit(); paint(); return; }
        if (t.dataset.r1 !== undefined) {
          const q = +t.dataset.r1, v = t.dataset.v; let s = rec.p1[q] || '';
          s = s.includes(v) ? s.replace(v, '') : (s + v).split('').sort().join('');
          rec.p1[q] = s; commit(); paint();
        } else if (t.dataset.r2 !== undefined) {
          const [q, i] = t.dataset.r2.split('_').map(Number), v = t.dataset.v;
          rec.p2[q][i] = rec.p2[q][i] === v ? '' : v; commit(); paint();
        } else if (t.dataset.act === 'confirm-reading') {
          if (!fresh() || B()?.id !== rec.batchId) return;
          const issues = readingIssues(rec, b);
          if (!pendingReading(rec, issues)) return;
          const previous = rec.reviewedReading;
          rec.reviewedReading = reviewSignature(rec, issues);
          t.disabled = true;
          try {
            // lưu trên máy là xong ngay; đồng bộ lên tài khoản chạy nền (trước đây chờ đồng bộ nên mạng chậm thì nút như không chạy)
            rec.synced = false; await resPut(rec); syncRec(rec).catch(() => { });
            paint(); render(); toast('Đã giữ kết quả đọc của phiếu này', 2500);
          } catch (e) {
            rec.reviewedReading = previous;
            t.disabled = false;
            toast('Lỗi lưu: ' + e.message);
          }
        } else if (t.dataset.act === 'official-paper') {
          if (!fresh() || B()?.id !== rec.batchId) return toast('Phiếu đã thay đổi. Mở lại phiếu để chọn.');
          const signature = resSig(rec);
          if (!signature) return;
          const current = B(), sbd = gkey(rec);
          const official = current.official ||= {}, previous = official[sbd];
          official[sbd] = { id: rec.id, signature };
          t.disabled = true;
          try { await save(); }
          catch (e) {
            if (previous) official[sbd] = previous;
            else delete official[sbd];
            t.disabled = false;
            return;
          }
          close(); render(); toast('Đã chọn phiếu chính thức cho SBD ' + sbd);
        } else if (t.dataset.act === 'back-papers') { close(); showPaperChoices(returnToSbd); }
        else if (t.dataset.act === 'delres') { if (confirm('Xoá bài này? Không hoàn tác được.')) { delRes(rec.id); close(); } }
      });
      mb.addEventListener('change', e => {
        const t = e.target; fresh();
        if (t.dataset.r3 !== undefined) { rec.p3[+t.dataset.r3] = t.value.trim().replace(/−/g, '-').replace('.', ','); commit(); paint(); }
        else if (t.dataset.edit) { rec[t.dataset.edit] = t.value.trim(); if (rec.hwFix) delete rec.hwFix[t.dataset.edit]; if (t.dataset.edit === 'phach') { rec.phachSet = true; delete rec.phachRead; } if (t.dataset.edit === 'phach' || (t.dataset.edit === 'sbd' && rec.lay === 'std4p')) delete rec.idCheck; commit(); paint(); }
        else if (t.dataset.pick && t.value) { rec[t.dataset.pick] = t.dataset.pick === 'sbd' ? fitCode(t.value, layOfRec(rec).structure.sbd) : t.value; if (rec.hwFix) delete rec.hwFix[t.dataset.pick]; commit(); paint(); }
      });
      const obs = new MutationObserver(() => { if (!document.body.contains(mb)) { obs.disconnect(); render(); } });
      obs.observe(document.body, { childList: true });
    });
  }
  async function deleteResults(batch, ids, all = false) {
    const store = db;
    ids.forEach(id => deleting.add(id));
    try {
      await Promise.allSettled(ids.map(id => syncing.get(id)));
      if (db !== store) return;
      for (const id of ids) await resDel(id);
      if (S.cur === batch) {
        const removed = new Set(ids);
        RES = RES.filter(r => !removed.has(r.id));
        if (removed.has(lastResult?.rec?.id)) lastResult = null;
      }
      await cloudDel(batch, all ? null : ids);
    } finally {
      ids.forEach(id => deleting.delete(id));
    }
  }
  async function delRes(id) {
    const r = RES.find(x => x.id === id);
    if (!r) return;
    try { await deleteResults(r.batchId, [id]); render(); }
    catch (e) { toast('Không xoá được bài: ' + e.message); }
  }

  const scoreHead = b => [idMode(b) === 'phach' ? 'TT' : 'STT', ...idHead(b), 'Họ và tên', 'Lớp', 'Mã đề', 'Phần I', 'Phần II', 'Phần III', ...(tlOn(b) ? ['Tự luận'] : []), 'Tổng điểm'];
  const resHead = b => [...scoreHead(b), 'Điểm tối đa',
    ...[...Array(nmaxOf(b).n1)].map((_, i) => 'I.' + (i + 1)), ...[...Array(nmaxOf(b).n2)].map((_, i) => 'II.' + (i + 1)), ...[...Array(nmaxOf(b).n3)].map((_, i) => 'III.' + (i + 1)), 'Trạng thái'];
  function scoreRow(i, ids, student, paper, g, status, b) {
    const show = paper && !status;
    return [i + 1, ...ids, student?.name || '', student?.cls || '', paper?.made || '',
      show ? g.p1 : '', show ? g.p2 : '', show ? g.p3 : '', ...(b && tlOn(b) ? [show && g.tl != null ? g.tl : ''] : []), show ? g.total : '', show ? g.max : ''];
  }
  function resRow(r, b, i, group, rank) {
    const g = grade(r, b), s = studentOf(b, realSbd(b, r)), status = scoreStatus(b, r, group);
    return [...scoreRow(i, idVals(b, r, rank), s, r, g, status, b),
      ...r.p1, ...r.p2.map(x => x.map(v => v || '_').join('')), ...r.p3, status];
  }
  function resultWorkbook(b, papers) {
    const wb = XLSX.utils.book_new(), groups = paperGroups(b, papers);
    const summary = summaryRows(b, papers, groups);
    const ws1 = XLSX.utils.aoa_to_sheet([[...scoreHead(b), 'Trạng thái'], ...summary]);
    ws1['!cols'] = [{ wch: 5 }, { wch: 11 }, { wch: 24 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 8 }, { wch: 10 }, { wch: 32 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Bang diem');
    const rank = sttRank(b);
    const ws = XLSX.utils.aoa_to_sheet([resHead(b), ...papers.map((r, i) => resRow(r, b, i, groups.get(gkey(r)), rank))]);
    ws['!cols'] = [{ wch: 5 }, { wch: 11 }, { wch: 24 }, { wch: 7 }, { wch: 7 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Chi tiet bai lam');
    return wb;
  }
  // Mỗi số báo danh một dòng (lấy phiếu chính thức), dùng chung cho Excel và PDF
  function summaryRows(b, papers, groups = paperGroups(b, papers)) {
    const summary = [], rank = sttRank(b);
    for (const group of groups.values()) {
      const paper = group.paper;
      const reference = paper || group.records[0], student = studentOf(b, realSbd(b, reference));
      const status = scoreStatus(b, paper, group);
      const g = paper && grade(paper, b), H = scoreHead(b).length;
      summary.push([
        ...scoreRow(summary.length, idVals(b, reference, rank), student, paper, g, status, b).slice(0, H),
        status,
      ]);
    }
    for (const r of papers.filter(r => !normSbd(r.sbd))) {
      const status = scoreStatus(b, r);
      summary.push([...scoreRow(summary.length, idVals(b, r, rank), studentOf(b, realSbd(b, r)), r, null, status, b).slice(0, scoreHead(b).length), status]);
    }
    return summary;
  }


  // ================= PHIẾU CHẤM THEO PHÒNG (mẫu phiếu chấm bài kiểm tra cuối kỳ của trường) =================
  // Mỗi số phách (mã phòng, 24 bài) một trang A4: STT · Điểm TN · Điểm TL · Điểm tổng · Điểm viết bằng chữ · Ghi chú.
  // Mã phòng in chữ đỏ như dấu phách. Điểm TL để trống cho giám khảo ghi tay nếu chưa nhập trong app.
  const DIGW = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  function scoreWords(x) {
    const c = Math.round(round2(x) * 100), ip = Math.floor(c / 100);
    let d = String(c % 100).padStart(2, '0').replace(/0+$/, '');
    const head = ip === 10 ? 'Mười' : ip > 10 ? String(ip) : DIGW[ip][0].toUpperCase() + DIGW[ip].slice(1);
    if (!d) return head;
    let tail;
    if (d.length === 1) tail = DIGW[+d];
    else if (d[0] === '0') tail = 'không ' + DIGW[+d[1]];
    else if (d[0] === '1') tail = 'mười ' + (d[1] === '5' ? 'lăm' : DIGW[+d[1]]);
    else tail = DIGW[+d[0]] + ' ' + (d[1] === '5' ? 'lăm' : d[1] === '1' ? 'mốt' : d[1] === '4' ? 'tư' : DIGW[+d[1]]);
    return head + ' phẩy ' + tail;
  }
  // ghi chú ngắn cho ô Ghi chú (lý do đầy đủ vẫn có trong bảng điểm thường)
  const shortNote = st => !st ? '' : /^Chưa chấm/.test(st) ? 'Chưa chấm' : /^Trùng|^Cần xác nhận/.test(st) ? 'Trùng STT – kiểm tra' : /^Đáp án|^Chưa có đáp án/.test(st) ? 'Chưa có đáp án' : /^Phiếu đối chiếu/.test(st) ? '' : 'Cần kiểm tra';
  function phieuChamRooms(b) {
    const groups = paperGroups(b, RES), rooms = new Map(), loose = [];
    for (const group of groups.values()) {
      const ref = group.paper || group.records[0], ph = normPhach(ref.phach), stt = +normSbd(ref.sbd) || 0;
      if (!ph || !stt) { loose.push({ ref, group }); continue; }
      if (!rooms.has(ph)) rooms.set(ph, new Map());
      rooms.get(ph).set(stt, { paper: group.paper, group });
    }
    for (const r of RES.filter(r => !normSbd(r.sbd))) loose.push({ ref: r, group: null });
    return { rooms: [...rooms].sort((a, c) => (+a[0] || 0) - (+c[0] || 0)), loose };
  }
  function phieuChamRow(b, stt, e) {
    const out = { stt, tn: '', tl: '', tot: '', words: '', note: '' };
    if (!e) return out;
    const st = scoreStatus(b, e.paper, e.group);
    if (st && st !== 'Chưa nhập điểm tự luận') { out.note = shortNote(st); return out; }
    const g = grade(e.paper, b);
    out.tn = fmt(g.tn ?? g.total);
    if (tlOn(b) && g.tl == null) return out;                 // chưa nhập tự luận: giám khảo ghi tay TL, tổng, chữ
    if (tlOn(b)) out.tl = fmt(g.tl);
    out.tot = fmt(g.total); out.words = scoreWords(g.total);
    return out;
  }
  // o.phach = true: loại 2 – thêm cột MÃ PHÁCH (chữ đỏ) ở từng bài để khi gộp giấy các phòng không nhầm phòng
  function renderPhieuCham(b, o) {
    const W = 1240, Hh = 1754, FONT = '"Times New Roman", Times, "Noto Serif", serif', pages = [];
    const { rooms, loose } = phieuChamRooms(b);
    const list = rooms.map(([ph, m]) => ({ ph, n: Math.max(25, ...m.keys()), get: k => m.get(k) }));
    for (const room of list) {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#000'; x.textBaseline = 'middle';
      const font = (sz, bold) => { x.font = `${bold ? 'bold ' : ''}${sz}px ${FONT}`; };
      const L = 150, Rr = W - 90, tw = Rr - L;
      // tiêu đề + dòng thông tin (có chấm chấm như mẫu, điền sẵn nếu đã nhập)
      font(34, true); x.textAlign = 'center'; x.fillText(o.title, W / 2, 110);
      const dots = (x0, x1, y, val, red) => {
        font(26); x.textAlign = 'left'; x.fillStyle = '#000';
        const dw = x.measureText('.').width; let s = ''; while (x.measureText(s + '.').width < x1 - x0) s += '.';
        if (!val) { x.fillText(s, x0, y + 4); return; }
        x.fillStyle = '#9ca3af'; x.fillText(s, x0, y + 6); x.fillStyle = red ? '#d00' : '#000';
        font(30, true); x.fillText(val, x0 + 12, y - 2); x.fillStyle = '#000';
      };
      const lab = (t, x0, y) => { font(26, true); x.textAlign = 'left'; x.fillStyle = '#000'; x.fillText(t, x0, y); return x0 + x.measureText(t).width + 8; };
      let y = 175;
      dots(lab('Môn:', L, y), L + 420, y, o.mon); dots(lab('Khối:', L + 640, y), Rr, y, o.khoi); y += 50;
      dots(lab('Họ và tên giám khảo:', L, y), Rr, y, o.gk); y += 50;
      const mx = lab('Mã phòng:', W / 2 - 170, y); dots(mx, W / 2 + 220, y, room.ph, true); y += 40;
      // bảng điểm
      const cols = o.phach
        ? [['STT', 0.07], ['MÃ PHÁCH', 0.13], ['ĐIỂM TN', 0.115], ['ĐIỂM TL', 0.115], ['ĐIỂM TỔNG\nBÀI THI', 0.145], ['ĐIỂM VIẾT\nBẰNG CHỮ', 0.255], ['GHI CHÚ', 0.17]]
        : [['STT', 0.085], ['ĐIỂM TN', 0.145], ['ĐIỂM TL', 0.145], ['ĐIỂM TỔNG\nBÀI THI', 0.17], ['ĐIỂM VIẾT\nBẰNG CHỮ', 0.27], ['GHI CHÚ', 0.185]];
      const kind = cols.map(c => ({ 'STT': 'stt', 'MÃ PHÁCH': 'ph', 'ĐIỂM TN': 'tn', 'ĐIỂM TL': 'tl', 'GHI CHÚ': 'note' }[c[0]] || (/TỔNG/.test(c[0]) ? 'tot' : 'words')));
      const cw = cols.map(c => c[1] * tw), hh = 74, rh = Math.min(50, (Hh - 120 - y - hh - 70) / room.n);
      x.lineWidth = 2.2; x.strokeStyle = '#000';
      let cx = L;
      cols.forEach(([h], i) => { x.strokeRect(cx, y, cw[i], hh); x.textAlign = 'center'; const ls = h.split('\n'); let fz = 24; font(fz, true); while (fz > 15 && Math.max(...ls.map(l => x.measureText(l).width)) > cw[i] - 10) font(--fz, true); ls.forEach((l, k) => x.fillText(l, cx + cw[i] / 2, y + hh / 2 + (k - (ls.length - 1) / 2) * 28)); cx += cw[i]; });
      y += hh;
      for (let k = 1; k <= room.n; k++) {
        const e = room.get(k), r = phieuChamRow(b, k, e), V = { stt: String(k), ph: e ? room.ph : '', tn: r.tn, tl: r.tl, tot: r.tot, words: r.words, note: r.note };
        cx = L;
        kind.forEach((kd, i) => {
          const v = V[kd], bold = kd === 'tot' || kd === 'ph';
          x.lineWidth = 1.6; x.strokeRect(cx, y, cw[i], rh);
          if (v) {
            let sz = { stt: 24, ph: 25, tot: 27, words: 23, note: 19 }[kd] || 25; font(sz, bold);
            while (sz > 14 && x.measureText(v).width > cw[i] - 12) { sz--; font(sz, bold); }
            x.fillStyle = kd === 'ph' ? '#d00' : '#000'; x.textAlign = 'center'; x.fillText(v, cx + cw[i] / 2, y + rh / 2 + 1); x.fillStyle = '#000';
          }
          cx += cw[i];
        });
        y += rh;
      }
      x.lineWidth = 2.4; x.strokeRect(L, y - room.n * rh - hh, tw, room.n * rh + hh);
      font(27, true); x.textAlign = 'center'; x.fillText('Ký và ghi rõ họ và tên', L + tw * 0.72, y + 42);
      pages.push(cv);
    }
    return { pages, loose };
  }
  // kind: '1' | '2' | '12' (cả 2 loại, xen kẽ theo từng phòng)
  function phieuChamPages(b, o, kind) {
    const r1 = kind.includes('1') ? renderPhieuCham(b, o) : null, r2 = kind.includes('2') ? renderPhieuCham(b, Object.assign({}, o, { phach: true })) : null;
    const pages = r1 && r2 ? r1.pages.flatMap((p, i) => [p, r2.pages[i]]) : (r1 || r2).pages;
    return { pages, loose: (r1 || r2).loose };
  }
  const pcOpts = b => { const pc = b.pc || {}; return { title: S.set.pcTitle || 'PHIẾU CHẤM BÀI KIỂM TRA CUỐI HK I NĂM HỌC 2026 - 2027', mon: pc.mon ?? 'Toán', khoi: pc.khoi ?? ((String(b.name).match(/\b(1[0-2])\b|(?:khối|lớp)\s*(1[0-2])/i) || []).slice(1).find(Boolean) || ''), gk: pc.gk || '' }; };
  // Sửa số phách hàng loạt: app đọc nhầm dấu mực đỏ (VD 110112 → 110117) thì cả phòng cùng sai một kiểu
  function bulkPhach() {
    const b = B(), list = RES.filter(r => r.lay === 'std4p');
    if (!list.length) return toast('Đợt này chưa có bài phiếu có phách');
    const cnt = new Map(); list.forEach(r => { const k = normPhach(r.phach) || ''; cnt.set(k, (cnt.get(k) || 0) + 1); });
    const rows = [...cnt].sort((a, c) => c[1] - a[1]);
    modal('Sửa số phách hàng loạt', `<div class="mute">Mỗi dòng là một số phách app đã ghi cho các bài trong đợt. Số nào sai (so với số đóng mực đỏ trên phiếu) thì gõ số đúng rồi bấm <b>Lưu</b> – mọi bài mang số đó được sửa cùng lúc.</div>
      ${rows.map(([k, n], i) => `<div class="row" style="align-items:center;margin-top:8px;gap:8px"><div style="min-width:150px"><b style="color:#d00;font-size:1.2em">${k ? esc(k) : '(chưa có)'}</b> <span class="mute">· ${n} bài</span></div>
        <span>→</span><input type="text" inputmode="numeric" data-bp="${i}" placeholder="số đúng" style="max-width:160px;color:#d00;font-weight:700"></div>`).join('')}
      <button class="btn pri full" id="bpGo" style="margin-top:12px">Lưu</button>`, (mb, close) => {
      mb.querySelector('#bpGo').onclick = async () => {
        let n = 0;
        for (const inp of mb.querySelectorAll('[data-bp]')) {
          const to = normPhach(inp.value); if (!to) continue;
          const from = rows[+inp.dataset.bp][0];
          for (const r of list.filter(r => (normPhach(r.phach) || '') === from)) {
            r.phach = to; r.phachSet = true; delete r.phachRead; r.idConf = Object.assign({}, r.idConf, { phach: 1 });
            if ((r.idConf.stt ?? 0) >= 0.7 && normSbd(r.sbd)) delete r.idCheck;
            r.synced = false; await resPut(r); syncRec(r); n++;
          }
        }
        close(); toast(n ? `Đã sửa số phách cho ${n} bài` : 'Chưa nhập số nào', 4000); render();
      };
    });
  }
  function phieuCham() {
    const b = B(); if (!b) return;
    if (!RES.length) return toast('Đợt này chưa có bài nào');
    if (!phieuChamRooms(b).rooms.length) return toast('Phiếu chấm theo phòng dùng cho phiếu có Số phách + STT – đợt này chưa có bài nào đọc được Số phách');
    const pc = b.pc || {}, kh = (String(b.name).match(/(?:khối|lớp|K)\s*(1[0-2])|\b(1[0-2])[A-Za-z]/i) || [])[1] || (String(b.name).match(/\b(1[0-2])\b/) || [])[1] || '';
    const title = S.set.pcTitle || 'PHIẾU CHẤM BÀI KIỂM TRA CUỐI HK I NĂM HỌC 2026 - 2027';
    modal('Phiếu chấm theo phòng', `<div class="mute">Mỗi mã phòng (số phách) in một trang theo mẫu phiếu chấm của trường; <b style="color:#d00">mã phòng in chữ đỏ</b>. Ô nào để trống sẽ in dòng chấm chấm để ghi tay.</div>
      <label class="fl">Tiêu đề<input type="text" id="pcT" value="${esc(title)}"></label>
      <div class="row"><label class="fl" style="flex:2">Môn<input type="text" id="pcM" value="${esc(pc.mon ?? 'Toán')}"></label><label class="fl" style="flex:1">Khối<input type="text" id="pcK" value="${esc(pc.khoi ?? kh)}"></label></div>
      <label class="fl">Họ và tên giám khảo (để trống nếu ghi tay)<input type="text" id="pcG" value="${esc(pc.gk || '')}"></label>
      <label class="fl">Loại phiếu</label>
      <label class="toggle"><input type="radio" name="pcKind" value="1"> <span><b>Loại 1 – giống mẫu của trường</b> (STT · Điểm TN · TL · Tổng · Chữ · Ghi chú)</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="pcKind" value="2"> <span><b>Loại 2 – có cột MÃ PHÁCH</b> (chữ đỏ) ở từng bài, để không nhầm phòng</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="pcKind" value="12" checked> <span><b>Cả 2 loại</b> (mỗi phòng: trang loại 1 rồi trang loại 2)</span></label>
      <button class="btn pri full" id="pcGo" style="margin-top:12px">👁 Xem phiếu chấm</button>`, (mb, close) => {
      const sel = S.set.pcKind; if (sel) { const r = mb.querySelector(`input[name=pcKind][value="${sel}"]`); if (r) r.checked = true; }
      mb.querySelector('#pcGo').onclick = async () => {
        const o = { title: mb.querySelector('#pcT').value.trim() || title, mon: mb.querySelector('#pcM').value.trim(), khoi: mb.querySelector('#pcK').value.trim(), gk: mb.querySelector('#pcG').value.trim() };
        const kindSel = mb.querySelector('input[name=pcKind]:checked')?.value || '12'; S.set.pcKind = kindSel;
        S.set.pcTitle = o.title; b.pc = { mon: o.mon, khoi: o.khoi, gk: o.gk }; save('set'); save();
        close(); progBox('Đang tạo phiếu chấm…', 0, 1); await nextFrame();
        let res; try { res = phieuChamPages(b, o, kindSel); } finally { progClose(); }
        if (res.loose.length) toast(`${res.loose.length} bài chưa đọc được Số phách / STT nên chưa có trong phiếu chấm – sửa ở tab Kết quả rồi in lại`, 7000);
        previewPages(res.pages, 'phieu_cham_' + b.name, b.id, 'Phiếu chấm theo phòng');
      };
    });
  }

  // ---- Bảng điểm PDF: in ra hoặc chọn “Lưu dưới dạng PDF” ----
  function printScores() {
    const b = B(); if (!b) return;
    const rows = summaryRows(b, sortForExport(b, RES));
    if (!rows.length) return toast('Đợt này chưa có bài nào');
    previewPdf([scoreSection(b, rows)], 'bang_diem_' + b.name, b.id);
  }
  // Bảng điểm PDF theo thứ tự danh sách học sinh (đủ cả em chưa chấm), kèm trang các bài chưa khớp / trùng SBD
  // tách các dòng của bảng điểm theo danh sách (cùng thứ tự b.students) thành từng lớp, đánh lại STT
  function classParts(b, rows, iTotal) {
    const cl = i => String(b.students[i]?.cls || '').trim() || '(chưa ghi lớp)';
    const names = [...new Set(b.students.map((_, i) => cl(i)))];
    return names.map(c => {
      const rs = rows.filter((_, i) => cl(i) === c).map((r, k) => { const n = r.slice(); n[0] = k + 1; return n; });
      return { c, rows: rs, n: rs.filter(r => r[iTotal] !== '' && r[iTotal] != null).length };
    });
  }
  function printList(onlyCls) {
    const b = B(); if (!b) return;
    if (!b.students.length) return toast('Chưa có danh sách học sinh (tab Thí sinh)');
    const H = scoreHead(b).length, cut = r => [...r.slice(0, H), r[r.length - 1]];   // bỏ cột "Điểm tối đa"
    const lr = listRows(b), rows = lr.rows.map(cut), extraRows = lr.extraRows.map(cut);
    let secs = [scoreSection(b, rows, { sub: 'Theo danh sách lớp – ' + b.students.length + ' học sinh' })];
    // danh sách có nhiều lớp: mỗi lớp một bảng riêng (trang mới, STT từ 1, thống kê riêng); bỏ lớp chưa có bài nào
    const parts = classParts(b, rows, H - 1);
    if (onlyCls) {
      const x = parts.find(p2 => p2.c === onlyCls); if (!x) return toast('Không có lớp ' + onlyCls);
      return previewPdf([scoreSection(b, x.rows, { sub: 'Lớp ' + x.c + ' – ' + x.rows.length + ' học sinh' })], 'bang_diem_' + x.c + '_' + b.name, b.id);
    }
    if (parts.length > 1) {
      const has = parts.filter(x => x.n), use = has.length ? has : parts;
      secs = use.map(x => scoreSection(b, x.rows, { sub: 'Lớp ' + x.c + ' – ' + x.rows.length + ' học sinh' }));
      if (use.length < parts.length) toast('Không in lớp chưa có bài nào: ' + parts.filter(x => !x.n).map(x => x.c).join(', '), 4500);
    }
    if (extraRows.length) secs.push(scoreSection(b, extraRows, { title: 'BÀI CẦN ĐỐI CHIẾU', sub: 'Bài trùng số báo danh hoặc không có trong danh sách', noStat: true }));
    previewPdf(secs, 'bang_diem_theo_danh_sach_' + b.name, b.id);
  }
  function scoreSection(b, rows, o = {}) {
    const H = scoreHead(b).length, iT = H - 1, iS = H, TL = tlOn(b);
    const ok = rows.filter(r => r[iT] !== '' && r[iT] !== undefined);
    const tot = ok.map(r => +r[iT]), mx = Math.max(0, ...RES.map(r => grade(r, b).max));
    const avg = tot.length ? tot.reduce((a, c) => a + c, 0) / tot.length : 0;
    const v = x => x === '' || x === undefined || x === null ? '' : typeof x === 'number' ? fmt(x) : String(x);
    const anyStatus = rows.some(r => r[iS]);
    const SHORT = { 'Số báo danh': 'SBD', 'STT bài': 'STT bài', 'Tổng điểm': 'Tổng' };
    const WID = { TT: 4.5, STT: 4.5, SBD: 8.5, 'Số phách': 8.5, 'STT bài': 6, 'Họ và tên': 20, 'Ghi chú': 34 };
    const head = [...scoreHead(b).map(h => SHORT[h] || h), ...(anyStatus ? ['Ghi chú'] : [])];
    const widths = head.map(h => WID[h] || 6.5);
    const left = new Set([head.indexOf('Họ và tên'), ...(anyStatus ? [head.length - 1] : [])]);
    const body = rows.map(r => [...r.slice(0, H).map((x, i) => i === 0 ? String(x) : v(x)), ...(anyStatus ? [v(r[iS])] : [])]);
    const info = `Số bài có điểm: ${ok.length}` + (mx ? ` · Điểm tối đa${TL ? '' : ' phần trắc nghiệm'}: ${fmt(mx)}` : '') +
      (tot.length ? ` · Trung bình: ${fmt(Math.round(avg * 100) / 100)} · Cao nhất: ${fmt(Math.max(...tot))} · Thấp nhất: ${fmt(Math.min(...tot))}` : '');
    return { title: o.title || (TL ? 'BẢNG ĐIỂM' : 'BẢNG ĐIỂM TRẮC NGHIỆM'), subtitle: b.name + (o.sub ? ' · ' + o.sub : ''), info: o.noStat ? `Số bài: ${rows.length}` : info, head, widths, left, bold: head.indexOf('Tổng'), rows: body, sign: !o.noStat, wrapCol: anyStatus ? head.length - 1 : -1 };
  }

  // ---- Tạo tệp PDF thật (vẽ bằng canvas, ghép thành PDF) – chạy được cả trong app cài trên iPhone ----
  // Xem trước bảng điểm (đúng như bản PDF) rồi chọn In ngay hoặc Tải PDF
  async function previewPdf(sections, name, bid) {
    progBox('Đang tạo bảng điểm…', 0, 1); await nextFrame();
    let pages;
    try { pages = renderPdfPages(sections); } finally { progClose(); }
    previewPages(pages, name, bid);
  }
  function previewPages(pages, name, bid, title = 'Xem trước bảng điểm') {
    const urls = pages.map(c => c.toDataURL('image/jpeg', 0.92));
    const done = () => { if (bid) { markExported(bid); render(); } };
    modal(title + ' (' + pages.length + ' trang)', `<div class="row" style="position:sticky;top:44px;z-index:1;background:var(--bg);padding:6px 0">
        <button class="btn pri" data-pv="print">🖨 In ngay</button><button class="btn pri" data-pv="pdf">⬇ Tải PDF</button></div>
      <div style="display:flex;flex-direction:column;gap:12px;align-items:center;margin-top:8px">${urls.map((u, i) =>
        `<img src="${u}" alt="Trang ${i + 1}" style="width:100%;max-width:820px;border:1px solid var(--line);box-shadow:0 2px 10px #0002;background:#fff">`).join('')}</div>`, (mb, close) => {
      mb.addEventListener('click', async e => {
        const a = e.target.closest('[data-pv]')?.dataset.pv; if (!a) return;
        if (a === 'pdf') { if (await pdfFromPages(pages, name)) { done(); } }
        else { printPages(urls); done(); }
      });
    });
  }
  // In thẳng ra máy in: mỗi trang là một ảnh khổ A4
  function printPages(urls) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    const d = f.contentDocument;
    d.open();
    d.write(`<!doctype html><html><head><meta charset="utf-8"><title>Bảng điểm</title><style>@page{size:A4;margin:0}html,body{margin:0;padding:0}
      img{display:block;width:210mm;height:297mm;page-break-after:always;break-after:page}img:last-child{page-break-after:auto;break-after:auto}</style></head>
      <body>${urls.map(u => `<img src="${u}">`).join('')}</body></html>`);
    d.close();
    const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('Không mở được hộp in: ' + e.message); } setTimeout(() => f.remove(), 60000); };
    const imgs = [...d.images];
    Promise.all(imgs.map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; }))).then(() => setTimeout(go, 150));
  }
  async function makePdf(sections, name) {
    return pdfFromPages(renderPdfPages(sections), name);
  }
  async function pagesPdfBlob(pages) {
    const jpgs = [];
    for (const c of pages) jpgs.push(new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92))).arrayBuffer()));
    return jpegsToPdf(jpgs, pages[0].width, pages[0].height);
  }
  async function pdfFromPages(pages, name) {
    const W = pages[0].width, Hh = pages[0].height;
    const jpgs = [];
    for (const c of pages) jpgs.push(new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92))).arrayBuffer()));
    const pdf = jpegsToPdf(jpgs, W, Hh);
    const file = new File([pdf], String(name).replace(/[^\p{L}\p{N}]+/gu, '_') + '.pdf', { type: 'application/pdf' });
    return deliverFile(file, 'PDF');
  }
  function renderPdfPages(sections) {
    const W = 1240, Hh = 1754, M = 72, FONT = '"Times New Roman", Times, "Noto Serif", serif';
    const pages = []; let cv, ctx, y;
    const newPage = () => {
      cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, Hh); ctx.fillStyle = '#000'; ctx.textBaseline = 'middle';
      pages.push(cv); y = M;
    };
    const font = (sz, bold, it) => { ctx.font = `${it ? 'italic ' : ''}${bold ? 'bold ' : ''}${sz}px ${FONT}`; };
    const fit = (s, w) => { s = String(s ?? ''); if (ctx.measureText(s).width <= w) return s; while (s.length > 1 && ctx.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
    const cell = (s, w, sz, bold) => { s = String(s ?? ''); for (let z = sz; z >= 15; z--) { font(z, bold); if (ctx.measureText(s).width <= w) return s; } return fit(s, w); };
    const wrap = (s, w) => { const out = []; let line = ''; for (const word of String(s).split(' ')) { const tr = line ? line + ' ' + word : word; if (ctx.measureText(tr).width > w && line) { out.push(line); line = word; } else line = tr; } if (line) out.push(line); return out; };
    const today = new Date().toLocaleDateString('vi-VN');
    sections.forEach((sec, si) => {
      newPage();
      const tw = W - 2 * M, sum = sec.widths.reduce((a, c) => a + c, 0), cw = sec.widths.map(x => x / sum * tw);
      const header = () => {
        font(22); ctx.textAlign = 'left'; ctx.fillText(fit(S.set.school || '', tw / 2), M, y + 10);
        ctx.textAlign = 'right'; ctx.fillText(sec.right || ('Ngày in: ' + today), W - M, y + 10); y += 50;
      };
      const thead = () => {
        const rh = 46; ctx.fillStyle = '#eee'; ctx.fillRect(M, y, tw, rh); ctx.fillStyle = '#000';
        let x = M;
        sec.head.forEach((h, i) => { ctx.strokeRect(x, y, cw[i], rh); ctx.textAlign = sec.left.has(i) ? 'left' : 'center'; ctx.fillText(cell(h, cw[i] - 10, 22, true), sec.left.has(i) ? x + 8 : x + cw[i] / 2, y + rh / 2); x += cw[i]; });
        y += rh;
      };
      ctx.lineWidth = 1.4; ctx.strokeStyle = '#000';
      header();
      font(34, true); ctx.textAlign = 'center'; ctx.fillText(sec.title, W / 2, y); y += 46;
      if (sec.subtitle) { font(27, true); ctx.fillText(fit(sec.subtitle, tw), W / 2, y); y += 40; }
      if (sec.info) { font(22); for (const l of wrap(sec.info, tw)) { ctx.fillText(l, W / 2, y); y += 32; } y += 8; }
      thead();
      for (const row of sec.rows) {
        // cột Ghi chú: xuống dòng cho đủ lý do (không cắt bớt), hàng cao theo số dòng
        let lines = null;
        if (sec.wrapCol >= 0 && row[sec.wrapCol]) {
          const txt = String(row[sec.wrapCol]), cwn = cw[sec.wrapCol] - 14;
          font(20); if (ctx.measureText(txt).width > cwn) { lines = wrap(txt, cwn).slice(0, 6); }
        }
        const rh = lines ? Math.max(42, lines.length * 25 + 14) : 42;
        if (y + rh > Hh - M) { newPage(); ctx.lineWidth = 1.4; header(); thead(); }
        let x = M;
        row.forEach((c, i) => {
          ctx.strokeRect(x, y, cw[i], rh); ctx.textAlign = sec.left.has(i) ? 'left' : 'center';
          if (i === sec.wrapCol && lines) { font(20); lines.forEach((l, k) => ctx.fillText(l, x + 8, y + rh / 2 + (k - (lines.length - 1) / 2) * 25)); }
          else ctx.fillText(cell(c, cw[i] - 10, i === sec.wrapCol ? 20 : 22, i === sec.bold), sec.left.has(i) ? x + 8 : x + cw[i] / 2, y + rh / 2);
          x += cw[i];
        });
        y += rh;
      }
      if (sec.sign) {
        if (y + 220 > Hh - M) { newPage(); ctx.lineWidth = 1.4; header(); }
        y += 50; ctx.textAlign = 'center';
        [['Giáo viên chấm', W * 0.28], ['Tổ trưởng chuyên môn', W * 0.72]].forEach(([s, x]) => { font(24, true); ctx.fillText(s, x, y); font(21, false, true); ctx.fillText('(ký, ghi rõ họ tên)', x, y + 32); });
      }
    });
    pages.forEach((c, i) => { const g = c.getContext('2d'); g.font = `18px ${FONT}`; g.fillStyle = '#555'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`Trang ${i + 1}/${pages.length}`, W / 2, Hh - 36); });
    return pages;
  }
  // Ghép các ảnh JPEG thành tệp PDF khổ A4 (mỗi ảnh một trang)
  function jpegsToPdf(jpgs, w, h) {
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const push = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
    const PW = 595.28, PH = 841.89, n = jpgs.length;
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push(`<< /Type /Pages /Count ${n} /Kids [${jpgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
    jpgs.forEach((j, i) => {
      const pg = 3 + i * 3, ct = pg + 1, im = pg + 2, cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
      obj(pg, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
      obj(ct, () => push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
      obj(im, () => { push(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`); push(j); push('\nendstream'); });
    });
    const total = 3 + n * 3, xref = len;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    push(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  // Gửi tệp: điện thoại → bảng chia sẻ (Lưu vào Tệp, Zalo…); máy tính → tải về
  async function deliverFile(file, label) {
    const mobile = /iphone|ipad|ipod|android/i.test(navigator.userAgent);
    if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: file.name }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    const url = URL.createObjectURL(file), a = document.createElement('a');
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(`Đã tạo tệp ${label} ${file.name}`, 4000);
    return true;
  }

  // ---- Lấy ảnh phiếu từ Google Drive (thư mục chia sẻ "Bất kỳ ai có đường liên kết") ----
  const gdKey = id => 'tn_gdd_' + id, gdLinkKey = id => 'tn_gdl_' + id;
  function gdDone(bid) { try { return new Set(JSON.parse(localStorage.getItem(gdKey(bid)) || '[]')); } catch (_) { return new Set(); } }
  function gdMark(bid, fid) { const s = gdDone(bid); s.add(fid); try { localStorage.setItem(gdKey(bid), JSON.stringify([...s].slice(-3000))); } catch (_) { } }
  function parseDriveLinks(txt) {
    const folders = [], files = [];
    for (const raw of String(txt || '').split(/[\s,;]+/)) {
      const t = raw.trim(); if (!t) continue;
      let m = t.match(/\/folders\/([A-Za-z0-9_-]{10,})/) || (/folderview|\/drive\/(u\/\d+\/)?folders|open\?id=/.test(t) && t.match(/[?&]id=([A-Za-z0-9_-]{10,})/));
      if (m) { folders.push(m[m.length - 1]); continue; }
      m = t.match(/\/file\/d\/([A-Za-z0-9_-]{10,})/) || t.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
      if (m) { files.push(m[1]); continue; }
      if (/^[A-Za-z0-9_-]{25,}$/.test(t)) folders.push(t);
    }
    return { folders, files };
  }
  async function gdJson(url) {
    const r = await fetch(url, { cache: 'no-store' });
    let j = {}; try { j = await r.json(); } catch (_) { }
    if (!r.ok) throw new Error(j.error || 'Không kết nối được máy chủ (' + r.status + ')');
    return j;
  }
  function openDrive() {
    const bid = S.cur;
    let last = ''; try { last = localStorage.getItem(gdLinkKey(bid)) || ''; } catch (_) { }
    modal('☁️ Lấy ảnh phiếu từ Google Drive', `
      <div class="mute" style="font-size:13.5px;line-height:1.55">
        <b>Bước 1.</b> Trên Google Drive, bấm chuột phải vào <b>thư mục chứa ảnh phiếu</b> → <b>Chia sẻ</b> → mục "Quyền truy cập chung" chọn <b>Bất kỳ ai có đường liên kết</b> (Người xem) → <b>Sao chép đường liên kết</b>.<br>
        <b>Bước 2.</b> Dán link vào ô dưới đây rồi bấm <b>Mở thư mục</b>. Có thể dán link từng ảnh (mỗi dòng một link).</div>
      <textarea id="gdLink" rows="3" style="width:100%;margin-top:10px;box-sizing:border-box;font:inherit;padding:10px;border:1px solid var(--line,#d0d5dd);border-radius:10px" placeholder="https://drive.google.com/drive/folders/...">${esc(last)}</textarea>
      <button class="btn pri full" id="gdOpen" style="margin-top:8px">📂 Mở thư mục</button>
      <div id="gdOut" style="margin-top:12px"></div>
      <div class="mute" style="font-size:12.5px;margin-top:10px">Ảnh được tải về và chấm ngay trên máy này. App nhớ những ảnh đã chấm trong đợt, lần sau chỉ cần bấm lại để chấm ảnh mới thêm vào thư mục.</div>`, (mb, close) => {
      const out = mb.querySelector('#gdOut');
      let cur = null;   // { name, files, folders, stack }
      const show = () => {
        const done = gdDone(bid), news = cur.files.filter(f => !done.has(f.id));
        out.innerHTML = `<div class="card" style="margin:0;padding:12px">
          ${cur.stack.length > 1 ? '<a href="#" id="gdUp">‹ Thư mục trước</a> · ' : ''}<b>📁 ${esc(cur.name || 'Thư mục')}</b>
          ${cur.folders.length ? `<div class="row" style="margin-top:8px;flex-wrap:wrap">${cur.folders.map(f => `<button class="btn sm" data-gdf="${esc(f.id)}">📁 ${esc(f.name)}</button>`).join('')}</div>` : ''}
          <div style="margin-top:8px">Có <b>${cur.files.length}</b> ảnh · <b style="color:var(--pri)">${news.length}</b> ảnh chưa chấm trong đợt này</div>
          ${cur.files.length ? `<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="gdNew" ${news.length ? 'checked' : ''}> Chỉ chấm ảnh chưa chấm</label>
          <button class="btn pri full" id="gdGo" style="margin-top:8px">✅ Chấm ảnh</button>` : '<div class="mute" style="margin-top:6px">Thư mục này không có ảnh (JPG/PNG/HEIC).</div>'}</div>`;
        const chk = out.querySelector('#gdNew'), go = out.querySelector('#gdGo');
        const lab = () => { if (go) go.textContent = `✅ Chấm ${chk && chk.checked ? news.length : cur.files.length} ảnh`; };
        lab(); chk && chk.addEventListener('change', lab);
        out.querySelector('#gdUp')?.addEventListener('click', e => { e.preventDefault(); cur.stack.pop(); openFolder(cur.stack.pop()); });
        out.querySelectorAll('[data-gdf]').forEach(x => x.addEventListener('click', () => openFolder(x.dataset.gdf)));
        go && go.addEventListener('click', () => {
          const list = chk && chk.checked ? news : cur.files;
          if (!list.length) return toast('Không còn ảnh mới để chấm');
          close(); gradeDrive(list, bid);
        });
      };
      const openFolder = async (id) => {
        out.innerHTML = '<div class="mute">Đang mở thư mục…</div>';
        try {
          const j = await gdJson('/api/gdrive?folder=' + encodeURIComponent(id));
          const stack = cur ? cur.stack : [];
          cur = Object.assign(j, { stack: stack.concat(id) }); show();
        } catch (e) { out.innerHTML = `<div class="warnbox">${esc(e.message)}</div>`; }
      };
      mb.querySelector('#gdOpen').addEventListener('click', () => {
        const txt = mb.querySelector('#gdLink').value, L = parseDriveLinks(txt);
        try { localStorage.setItem(gdLinkKey(bid), txt.trim()); } catch (_) { }
        if (L.folders.length) { cur = null; return openFolder(L.folders[0]); }
        if (L.files.length) {
          const done = gdDone(bid);
          cur = { name: 'Các ảnh đã dán', files: L.files.map((id, i) => ({ id, name: 'Ảnh ' + (i + 1) })), folders: [], stack: [] };
          return show();
        }
        out.innerHTML = '<div class="warnbox">Chưa nhận ra link Google Drive. Link thư mục có dạng <b>drive.google.com/drive/folders/…</b></div>';
      });
      if (last && parseDriveLinks(last).folders.length) mb.querySelector('#gdOpen').click();
    });
  }
  function gradeDrive(list, bid) {
    if (S.cur !== bid) return;
    toast(`Đang lấy ${list.length} ảnh từ Drive…`);
    handleFiles(list.map(f => ({
      name: f.name,
      get: async () => {
        const r = await fetch('/api/gdrive?file=' + encodeURIComponent(f.id), { cache: 'no-store' });
        if (!r.ok) { let j = {}; try { j = await r.json(); } catch (_) { } throw new Error(j.error || 'không tải được ảnh'); }
        const blob = await r.blob();
        return new File([blob], f.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: blob.type || 'image/jpeg' });
      },
      done: () => gdMark(bid, f.id),
    })));
  }

  // ---- Cỡ chữ (lưu trên máy) ----
  function fzLevel() { const v = +(localStorage.getItem('tn_fz') || 2); return v >= 1 && v <= 3 ? v : 2; }
  function setFz(n) { try { localStorage.setItem('tn_fz', n); } catch (_) { } const h = document.documentElement; h.classList.remove('fz1', 'fz2', 'fz3'); h.classList.add('fz' + n); }
  setFz(fzLevel());

  // ---- Toàn màn hình ----
  function fsSupported() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen) && !/iphone|ipod/i.test(navigator.userAgent); }
  function fsOn() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  async function toggleFs() {
    try {
      if (fsOn()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { const d = document.documentElement; await (d.requestFullscreen || d.webkitRequestFullscreen).call(d); }
    } catch (e) { toast('Trình duyệt không cho bật toàn màn hình – thử bấm phím F11'); }
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => header()));

  // ---- Tải các mẫu phiếu (PDF có sẵn trên máy chủ) ----
  const SHEETS = [
    ['Phieu_TLTN_BGD_2025_40-8-6_SBD_8_so_ma_de_4_so.pdf', '★ Phiếu của Bộ GD&ĐT – MẪU 2025 (năm nay trường dùng) · 40·8·6, SBD 8 số, mã đề 4 số, không phách', 'Mẫu M.2025.40.8.6 của Bộ, 2 trang: mặt trước phiếu, mặt sau hướng dẫn tô. Photo 2 mặt khổ A4, giữ đúng tỉ lệ 100%. Khi chấm: đợt chấm chọn loại “Phiếu của Bộ GD&ĐT” ở tab Đáp án'],
    ['Phieu_TN_kho_lon_12-4-6_co_phach.pdf', 'Khổ lớn 12·4·6 – ô tô to, kín trang A4 (khuyên dùng)', 'Trang 1: phiếu trắc nghiệm có đầu phách · Trang 2: giấy tự luận'],
    ['Phieu_TN_kho_lon_12-4-4_tu_luan_co_phach.pdf', 'Khổ lớn 12·4·4 + tự luận 2 câu', 'Có dòng ghi chú cơ cấu điểm · Trang 2: phần tự luận có đầu phách'],
    ['Phieu_TN_12-4-6_co_phach.pdf', 'Mẫu thường 12·4·6 có đầu phách', 'Ô tô nhỏ hơn, còn chỗ trống phía dưới'],
    ['Phieu_TN_co_phach_khong_SBD_ma_de_4_so.pdf', 'Có phách, phần làm bài KHÔNG có SBD – mã đề 4 số (A4, mặt sau in lưu ý)', 'Mẫu tổ dùng cho kiểm tra có rọc phách. App tự đánh STT theo thứ tự chấm'],
    ['Phieu_TN_TL_A3_co_phach_khong_SBD.pdf', 'Tờ A3: trắc nghiệm (không SBD) + giấy làm Phần IV tự luận', 'In khổ A3 ngang. Khi chấm chỉ cần chụp nửa trái'],
    ['Phieu_TN_12-4-6_ma_de_4_so_co_phach.pdf', 'Mẫu thường 12·4·6 có đầu phách – MÃ ĐỀ 4 CHỮ SỐ', 'Dùng khi đề có mã 4 số (ví dụ 0101). App tự nhận ra mẫu 3 số hay 4 số'],
    ['Phieu_TN_12-4-4_tu_luan_2cau_co_phach.pdf', 'Mẫu thường 12·4·4 + tự luận 2 câu', 'Có đầu phách, trang tự luận riêng'],
    ['Phieu_TN_12-4-6_2phieu_A4.pdf', 'Mẫu tiết kiệm: 2 phiếu trên 1 tờ A4', 'Không có đầu phách – dùng cho kiểm tra thường xuyên, cắt đôi tờ giấy'],
    ['Phieu_TLTN_BGD_40-8-6_ma_de_4_so.pdf', 'Phiếu của Bộ GD&ĐT 40·8·6 (SBD 8 số, mã đề 4 số)', 'Đợt chấm chọn loại phiếu “Phiếu của Bộ GD&ĐT” ở tab Đáp án'],
    ['Phieu_TN_co_phach_2_mat_40-8-6.pdf', 'Mẫu có phách 2 mặt 40·8·6 (mã đề 4 số)', 'Mặt trước: phách + trắc nghiệm · Mặt sau: tự luận. Mỗi phòng thi một đợt, chọn loại “Phiếu có phách 2 mặt”'],
  ];
  function openSheets() {
    modal('Tải các mẫu phiếu chấm', `<div class="mute" style="margin-bottom:8px">Các mẫu dưới đây đều chấm được bằng app. Tải về rồi in hoặc photo (khổ A4, in 100% – không chọn "vừa trang").</div>` +
      SHEETS.map(([f, t, d], i) => `<div class="card" style="margin:0 0 8px;padding:10px 12px;display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b>${esc(t)}</b><div class="mute" style="font-size:calc(12.5px * var(--fz))">${esc(d)}</div></div><button class="btn sm pri" data-act="sheetdl" data-i="${i}">⬇ Tải PDF</button></div>`).join('') +
      `<button class="btn pri full" data-act="sheetzip" style="margin-top:4px">📦 Tải tất cả (1 tệp ZIP)</button>
      <div class="mute" style="font-size:calc(12.5px * var(--fz));margin-top:8px">Muốn đổi tên trường / tiêu đề trên phiếu: dùng nút <b>🖨 In / lưu PDF phiếu trả lời</b>.</div>`, mb => {
      mb.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t) return;
        if (t.dataset.act === 'sheetdl') dlSheet(+t.dataset.i); else if (t.dataset.act === 'sheetzip') zipSheets(); });
    });
  }
  const BGD25_SHEET = SHEETS.findIndex(s => s[0].startsWith('Phieu_TLTN_BGD_2025'));
  // ô tải nhanh phiếu Bộ mẫu 2025 (dùng ở hộp In phiếu, tab Đáp án, thẻ Phiếu trả lời)
  const bgd25Box = (extra = '') => `<div class="okbox" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;${extra}"><div style="flex:1;min-width:220px"><b>📄 Phiếu trả lời trắc nghiệm của Bộ GD&ĐT – mẫu 2025</b><div class="mute" style="font-size:calc(12.5px * var(--fz))">40 · 8 · 6, SBD 8 số, mã đề 4 số, không phách · tải PDF về photo 2 mặt A4, giữ tỉ lệ 100%</div></div><button class="btn pri" data-act="bgd25dl">⬇ Tải PDF phiếu của Bộ</button></div>`;
  // nút tải phiếu Bộ 2025 dùng được ở mọi nơi, kể cả trong hộp thoại (trình xử lý chung bỏ qua các cú bấm trong hộp thoại)
  document.addEventListener('click', e => { if (e.target.closest('[data-act="bgd25dl"]')) dlSheet(BGD25_SHEET); });
  async function getSheet(i) { const [f] = SHEETS[i], r = await fetch('/' + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); return new File([await r.blob()], f, { type: 'application/pdf' }); }
  async function dlSheet(i) {
    try { toast('Đang tải mẫu phiếu…'); await deliverFile(await getSheet(i), 'mẫu phiếu'); }
    catch (e) { toast('Không tải được mẫu phiếu – kiểm tra mạng'); }
  }
  let zippingSheets = false;
  async function zipSheets() {
    if (zippingSheets) return;
    zippingSheets = true; toast('Đang gom các mẫu phiếu…');
    try {
      await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', () => !!window.JSZip);
      const z = new JSZip();
      for (let i = 0; i < SHEETS.length; i++) { const f = await getSheet(i); z.file(f.name, f); }
      const blob = await z.generateAsync({ type: 'blob' });
      await deliverFile(new File([blob], 'Mau_phieu_cham_TN_To_Toan_PDL.zip', { type: 'application/zip' }), 'ZIP');
    } catch (e) { toast('Không tải được – kiểm tra mạng'); }
    zippingSheets = false;
  }

  // ---- Hướng dẫn sử dụng ----
  function openGuide() {
    const st = (n, t, body) => `<div class="gstep"><div class="gnum">${n}</div><div style="flex:1;min-width:0"><b>${t}</b><div class="gbody">${body}</div></div></div>`;
    modal('📖 Hướng dẫn sử dụng phần mềm', `
      <div class="mute" style="margin-bottom:10px">Chấm trắc nghiệm theo cấu trúc mới: Phần I (12 câu ABCD) · Phần II (4 câu Đúng/Sai) · Phần III (trả lời ngắn) · có thể thêm Phần IV tự luận.</div>
      ${st(1, 'In phiếu trả lời', 'Ở màn hình chính bấm <b>📄 Tải tất cả mẫu phiếu chấm</b> (có sẵn PDF) hoặc <b>🖨 In / lưu PDF phiếu trả lời</b> (đổi được tên trường, tiêu đề). Nên dùng mẫu <b>Khổ lớn</b>. In/photo khổ A4, tỉ lệ 100%. Học sinh <b>không viết, vẽ vào 6 ô vuông đen</b>.')}
      ${st(2, 'Tạo đợt chấm', 'Bấm dấu <span class="plusdot">+</span> màu xanh ở góc dưới bên phải, đặt tên (ví dụ: <i>KTTX đợt 2 – 12A11</i>). Mỗi lớp / mỗi phòng thi nên tạo một đợt riêng.')}
      ${st(3, 'Nhập đáp án (tab 📝 Đáp án)', 'Bấm <b>⬇ Tải file mẫu</b> → điền đáp án từng mã đề vào Excel → <b>📥 Nhập từ file Excel</b>. Hoặc bấm <b>+ Thêm mã đề</b> để gõ trực tiếp. Chọn số câu mỗi phần trước khi tải mẫu; có tự luận thì nhập điểm tối đa phần tự luận.')}
      ${st(4, 'Nhập danh sách thí sinh (tab 👥 Thí sinh)', 'Chọn file Excel có SBD, họ tên, lớp. Nếu chưa có SBD: chọn file gồm <b>STT, Họ tên, Lớp</b> – app tự tạo SBD 8 chữ số (ví dụ 12A11 STT 1 → 00121101), rồi in/xuất danh sách SBD gửi học sinh trước khi kiểm tra.')}
      ${st(5, 'Quét ảnh phiếu (tab 📷 Quét ảnh)', '<b>🖼 Chọn ảnh có sẵn</b>: chọn cùng lúc nhiều ảnh đã chụp/scan, hoặc <b>📸 Chụp ảnh</b>, <b>☁️ Lấy ảnh từ Google Drive</b>. Ở bước này app <b>chỉ đọc phiếu, chưa tính điểm</b>.<br><b>📷 Chấm bằng camera</b> (chấm nhanh): đưa từng phiếu vào khung, thấy đủ 6 ô vuông đen là app tự chụp, chấm và hiện điểm ngay – không qua bước rà soát.')}
      ${st(6, 'Rà soát (tab 🔍 Rà soát)', 'Tab hiện các phiếu cần xem lại (viền đỏ, ghi lỗi): thiếu số báo danh, mã đề chưa có đáp án, tô 2 ô, trùng bài… và các ảnh không đọc được. Chạm vào phiếu, đối chiếu ảnh rồi sửa; bấm <b>Phiếu cần rà soát tiếp theo ›</b> để sang phiếu sau. Sửa xong, phiếu tự ra khỏi danh sách. Bật <b>Hiện tất cả ảnh</b> để xem lại mọi phiếu.<br><b>Trợ lý rà soát</b> (đầu tab): với phiếu lỗi số báo danh / mã đề, app gom bằng chứng từ ô tô, số viết tay và <b>họ tên viết tay</b> (bấm 🤖 Nhờ AI đọc, cần khoá Gemini) để gợi ý đúng em. Phiếu khớp từ 2 nguồn trở lên bấm <b>Duyệt tất cả</b> một lần; phiếu còn lại bấm <b>✔ Đúng</b> hoặc mở phiếu chọn em khác. Cột bên phải là các em chưa có bài.')}
      ${st('6b', 'Chấm bài (tab ✅ Chấm bài)', 'Xem lại danh sách kiểm tra (đáp án đủ chưa, còn phiếu lỗi không) rồi bấm <b>✅ Chấm … phiếu</b>. App tính điểm một lần cho mọi phiếu đã rà soát và chuyển sang tab <b>📊 Kết quả</b>. Quét thêm phiếu thì lặp lại các bước trên.')}
      ${st(7, 'Nhập điểm tự luận (nếu có)', 'Gõ điểm tự luận ngay dưới kết quả vừa chấm, hoặc ở tab 👥 Thí sinh (ô bên cạnh từng em, bấm Enter để xuống em tiếp theo); tổng điểm tự cộng.')}
      ${st(8, 'Tải kết quả (tab 📊 Kết quả)', '<b>⬇ Bảng điểm Excel</b>, <b>📄 Bảng điểm PDF</b>, tải ZIP ảnh phiếu và ảnh đã chấm. <b style="color:#b42318">Chấm xong mỗi phòng thi nhớ tải bảng điểm ngay</b> – dữ liệu chỉ lưu trong trình duyệt của máy đang dùng.')}
      ${st(9, 'Chuyển sang máy khác', 'Ở màn hình chính bấm <b>📤 Chuyển sang máy khác</b> trên đợt chấm → gửi tệp qua Zalo/email → máy kia bấm <b>📥 Nhận đợt chấm từ tệp</b>.')}
      <div class="card" style="background:#fff8e6;border-color:#f5d48a;margin:10px 0 0"><b>💡 Mẹo</b><ul style="margin:6px 0 0 18px;padding:0;font-size:calc(13.5px * var(--fz))">
        <li>Chữ nhỏ khó đọc: bấm nút <b>🔠</b> trên thanh tiêu đề để đổi cỡ chữ <b>vừa → lớn → rất lớn</b> (máy nhớ lựa chọn cho lần sau).</li>
        <li>Bấm <b>⛶ Toàn màn hình</b> trên thanh tiêu đề để màn hình rộng hơn khi chấm (máy tính có thể bấm F11).</li>
        <li>Cài app vào máy (nút 💻 Cài app) để mở nhanh như phần mềm thường.</li>
        <li>Không xoá dữ liệu duyệt web / lịch sử trình duyệt khi chưa tải kết quả.</li>
        <li>Khi photo phiếu nên chọn chế độ <b>Văn bản (Text)</b>, độ đậm vừa phải.</li></ul></div>`);
  }

  // ================= RÀ SOÁT BÀI ĐÃ CHẤM BẰNG AI (Gemini, khoá riêng của từng giáo viên) =================
  // AI đọc lại ảnh phiếu một cách độc lập rồi so với kết quả app đã đọc. AI KHÔNG tự sửa điểm:
  // chỗ nào lệch thì ghi lại để thầy cô mở phiếu, nhìn ảnh và quyết định.
  const AI_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-2.5-flash'];
  const aiKey = () => LS.get('tn_gemini_key') || '';
  function aiShape(rec) {
    const lay = layOfRec(rec), cnt = pre => new Set(lay.bubbles.filter(x => x.id.startsWith(pre)).map(x => x.id.split('_')[1])).size;
    return { p1: cnt('p1_'), p2: cnt('p2_'), p3: cnt('p3_'), sbd: cnt('sbd_'), made: cnt('made_') };
  }
  function aiPrompt(b, rec) {
    const sh = aiShape(rec), N = nums(b);
    return `Đây là ảnh chụp một phiếu trả lời trắc nghiệm (môn Toán, Việt Nam). Hãy đọc THẬT CẨN THẬN các ô tròn học sinh đã TÔ ĐẬM (tô kín bằng bút chì/bút mực).
Bỏ qua chữ viết tay, chỉ dựa vào ô tô. Ô bị gạch chéo/gạch bỏ thì coi như không tô. Ô tô mờ nhưng rõ ràng khác ô trống thì vẫn tính là tô.
Cấu trúc phiếu:
${sh.sbd ? `- Số báo danh: ${sh.sbd} cột, mỗi cột tô 1 chữ số 0–9 (đọc từ trái sang phải).\n` : ''}- Mã đề: ${sh.made} cột chữ số.
- PHẦN I: câu 1 đến ${sh.p1}, mỗi câu chọn A/B/C/D. Chỉ cần trả lời ${N.n1} câu đầu.
- PHẦN II: câu 1 đến ${sh.p2}, mỗi câu 4 ý a) b) c) d), mỗi ý tô ô "Đúng" hoặc "Sai". Chỉ cần ${N.n2} câu đầu.
- PHẦN III: câu 1 đến ${sh.p3}, mỗi câu là một số: hàng "−" (dấu âm), hàng "," (dấu phẩy thập phân, nằm giữa các cột) và 4 cột chữ số 0–9 đọc từ trái sang phải. Chỉ cần ${N.n3} câu đầu.
Trả về DUY NHẤT một đối tượng JSON (không giải thích) dạng:
{"sbd":"chuỗi chữ số, cột không tô ghi _ , cột tô nhiều ô ghi ?","made":"tương tự","p1":["A","", ...] (${N.n1} phần tử; không tô ghi "", tô nhiều ô ghi các chữ, ví dụ "AC"),
"p2":[["Đ","S","",""], ...] (${N.n2} câu × 4 ý; không tô ghi "", tô cả Đúng và Sai ghi "?"),
"p3":["-1,5","12", ...] (${N.n3} phần tử; số học sinh tô, dùng dấu phẩy thập phân; không tô ghi ""),
"chac_chan":"cao|vua|thap","ghi_chu":"ô nào khó nhìn, tô mờ, tẩy xoá… (ngắn gọn, có thể rỗng)"}`;
  }
  const blob64 = blob => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = () => no(fr.error); fr.readAsDataURL(blob); });
  const sleep = ms => new Promise(ok => setTimeout(ok, ms));
  let aiNoThinkCfg = false;   // model không nhận thiết lập tắt "suy nghĩ" → gửi như cũ
  const thinkCfg = m => /2\.5/.test(m) ? { thinkingBudget: 0 } : /gemini-3|latest/.test(m) ? { thinkingLevel: 'low' } : null;
  async function aiCall(key, b64, prompt, stop, fast) {
    let models = [LS.get('tn_gemini_model'), ...AI_MODELS].filter((m, i, a) => m && a.indexOf(m) === i);
    for (let tries = 0; tries < 6 && models.length; tries++) {
      if (stop()) throw new Error('stop');
      const m = models[0];
      let res, js;
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: prompt }] }],
            generationConfig: Object.assign({ temperature: 0, responseMimeType: 'application/json' }, fast && !aiNoThinkCfg && thinkCfg(m) ? { thinkingConfig: thinkCfg(m) } : {}) }) });
        js = await res.json().catch(() => ({}));
      } catch (e) { await sleep(3000); continue; }   // mất mạng tạm thời
      if (res.ok) {
        LS.set('tn_gemini_model', m);
        const txt = (js.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('');
        const t = txt.replace(/^[^{]*/, '').replace(/[^}]*$/, '');
        return JSON.parse(t);
      }
      const msg = js.error?.message || ('HTTP ' + res.status);
      if (fast && !aiNoThinkCfg && res.status === 400 && /think/i.test(msg)) { aiNoThinkCfg = true; continue; }
      if (res.status === 404 || (res.status === 400 && /model/i.test(msg) && !/api key/i.test(msg))) { models.shift(); continue; }
      if (res.status === 400 || res.status === 401 || res.status === 403) { const e = new Error('Khoá Gemini không dùng được: ' + msg); e.fatal = true; throw e; }
      if (res.status === 429 || res.status >= 500) {
        const d = js.error?.details?.find(x => x.retryDelay)?.retryDelay, wait = Math.min(65, parseFloat(d) || 20 * (tries + 1));
        if (res.status === 429 && /per day|daily|quota.*day/i.test(msg)) { const e = new Error('Khoá Gemini đã hết lượt dùng trong ngày. Mai rà tiếp hoặc dùng khoá khác.'); e.fatal = true; throw e; }
        for (let s2 = Math.ceil(wait); s2 > 0 && !stop(); s2--) { progSub(`Gemini đang giới hạn tốc độ – chờ ${s2} giây…`); await sleep(1000); }
        progSub(''); continue;
      }
      throw new Error(msg);
    }
    throw new Error('Không gọi được Gemini');
  }
  // so kết quả AI với kết quả app đã đọc → danh sách chỗ lệch
  function aiDiffs(b, rec, ai) {
    const N = nums(b), out = [], norm1 = v => String(v || '').toUpperCase().replace(/[^ABCD?]/g, '').split('').sort().join('');
    const normId = v => String(v ?? '').replace(/\s/g, '');
    if (!isStt(b) && rec.lay !== 'std4p' && aiShape(rec).sbd) {
      const a = normId(ai.sbd), r = normId(rec.sbd);
      if (a && a !== r) out.push(`Số báo danh: app đọc ${r || '(trống)'} – AI đọc ${a}`);
    }
    { const a = normId(ai.made), r = normId(rec.made); if (a && a !== r) out.push(`Mã đề: app đọc ${r || '(trống)'} – AI đọc ${a}`); }
    for (let q = 0; q < N.n1; q++) {
      const a = norm1(ai.p1?.[q]), r = norm1(rec.p1[q]);
      if (a !== r) out.push(`Phần I câu ${q + 1}: app ${r || 'trống'} – AI ${a || 'trống'}`);
    }
    for (let q = 0; q < N.n2; q++) for (let i = 0; i < 4; i++) {
      const a = String(ai.p2?.[q]?.[i] || '').replace(/^D$/i, 'Đ').replace(/^(Đúng|Dung|T)$/i, 'Đ').replace(/^(Sai|F)$/i, 'S'), r = (rec.p2[q] || [])[i] || '';
      if (a !== r) out.push(`Phần II câu ${q + 1}${'abcd'[i]}: app ${r || 'trống'} – AI ${a || 'trống'}`);
    }
    for (let q = 0; q < N.n3; q++) {
      const a = String(ai.p3?.[q] ?? '').trim(), r = String(rec.p3[q] ?? '').trim();
      if ((a || r) && !(a && r && numEq(a, r)) && n2(a) !== n2(r)) out.push(`Phần III câu ${q + 1}: app ${r || 'trống'} – AI ${a || 'trống'}`);
    }
    return out;
  }
  function openAiReview() {
    const b = B(), list = RES.filter(isGraded);
    if (!list.length) return toast('Chưa có bài nào đã chấm');
    const nDone = list.filter(r => r.ai).length;
    modal('Rà soát bài đã chấm bằng AI', `<div class="card">
      <div class="mute">AI (Gemini của Google) xem lại từng ảnh phiếu <b>một cách độc lập</b> rồi so với kết quả app đã đọc. <b>AI không tự sửa điểm</b> – bài nào lệch sẽ được đánh dấu để thầy cô mở phiếu, nhìn ảnh và sửa nếu cần. AI cũng có thể nhìn nhầm.</div>
      <label class="f" style="margin-top:10px">Khoá Gemini API của thầy cô</label>
      <div class="row" style="align-items:center"><input type="password" id="aiKey" value="${esc(aiKey())}" placeholder="Dán khoá bắt đầu bằng AIza…" style="flex:1" autocomplete="off"><button class="btn sm" type="button" id="aiEye" title="Hiện/ẩn khoá">👁</button></div>
      <div class="mute" style="margin-top:4px">Chưa có khoá: vào <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>, đăng nhập Gmail, bấm <b>Create API key</b>, chép khoá dán vào đây (miễn phí). Khoá chỉ lưu trên trình duyệt của máy này.</div>
      <div class="warnbox" style="margin-top:8px">Ảnh phiếu (có họ tên học sinh) sẽ được gửi tới Google để AI đọc. Bản miễn phí của Gemini giới hạn số ảnh mỗi phút/ngày – app tự chờ khi bị giới hạn.</div>
      <div class="row" style="margin-top:10px"><button class="btn pri big" id="aiGo">🤖 Rà soát ${list.length} bài đã chấm</button>${nDone ? `<button class="btn" id="aiShow">Xem kết quả lần trước (${nDone} bài)</button>` : ''}</div></div>`, (mb, close) => {
      const inp = mb.querySelector('#aiKey');
      mb.querySelector('#aiEye').onclick = () => { inp.type = inp.type === 'password' ? 'text' : 'password'; };
      mb.querySelector('#aiShow')?.addEventListener('click', () => { close(); showAiSummary(); });
      mb.querySelector('#aiGo').onclick = () => {
        const k = inp.value.trim();
        if (!/^\S{20,}$/.test(k)) return toast('Dán khoá Gemini API trước đã');
        LS.set('tn_gemini_key', k); close(); runAiReview(list);
      };
    });
  }
  let aiRunning = false;
  async function runAiReview(list) {
    if (aiRunning) return;
    aiRunning = true;
    const bid = S.cur, key = aiKey();
    let stop = false, done = 0, nDiff = 0, fail = 0, fatal = '';
    const sorted = list.slice().sort(bySbd);
    progBox('🤖 AI đang rà soát…', 0, sorted.length, () => { stop = true; });
    try {
      for (const rec of sorted) {
        if (stop || S.cur !== bid) break;
        const b = B();
        try {
          const blob = rec.img || (rec.imgUrl ? await remoteImg(rec.imgUrl) : null);
          if (!blob) throw new Error('Không có ảnh');
          const ai = await aiCall(key, await blob64(blob), aiPrompt(b, rec), () => stop);
          const d = aiDiffs(b, rec, ai);
          rec.ai = { t: Date.now(), d, sure: ai.chac_chan || '', note: String(ai.ghi_chu || '').slice(0, 200) };
          if (d.length) nDiff++;
          await resPut(rec);
        } catch (e) {
          if (e.message === 'stop') break;
          if (e.fatal) { fatal = e.message; break; }
          fail++;
        }
        done++; progBox('🤖 AI đang rà soát…', done, sorted.length, () => { stop = true; });
      }
    } finally { aiRunning = false; progClose(); }
    if (S.cur === bid) render();
    if (fatal) alert(fatal + (done ? `\n\nĐã rà xong ${done} bài trước khi dừng.` : ''));
    else toast(`AI đã rà ${done} bài: ${nDiff} bài có chỗ lệch` + (fail ? `, ${fail} bài lỗi` : '') + (stop ? ' (đã dừng)' : ''), 6000);
    if (done && S.cur === bid) showAiSummary();
  }
  function showAiSummary() {
    const b = B(), rows = RES.filter(r => isGraded(r) && r.ai).sort(bySbd), bad = rows.filter(r => r.ai.d.length);
    modal('Kết quả rà soát bằng AI', `<div class="card"><div class="stats"><span>AI đã rà <b>${rows.length}</b> bài</span><span style="color:#16a34a">Khớp <b>${rows.length - bad.length}</b></span><span style="color:#b42318">Có chỗ lệch <b>${bad.length}</b></span></div>
      ${bad.length ? '<div class="mute" style="margin-top:6px">Bấm vào từng bài để mở phiếu, nhìn ảnh và sửa nếu app đọc sai. Sửa xong bài đó không còn bị đánh dấu.</div>' : '<div class="okbox" style="margin-top:6px">✔ Kết quả AI khớp với app ở tất cả các bài.</div>'}</div>
      ${bad.length ? `<div class="card">${bad.map(r => { const s = studentOf(b, realSbd(b, r)), g = grade(r, b);
        return `<div class="res" data-ai-open="${r.id}" style="cursor:pointer"><div class="sc">${g.has ? fmt(g.total) : '—'}</div><div class="who"><b>${s ? esc(s.name) : esc(idText(b, r))}</b>
          <span class="mute">${esc(idText(b, r))} · Mã đề ${esc(r.made)}</span>${r.ai.d.map(t => `<div class="warnl">🤖 ${esc(t)}</div>`).join('')}${r.ai.note ? `<div class="mute">AI ghi chú: ${esc(r.ai.note)}</div>` : ''}</div></div>`; }).join('')}</div>` : ''}`,
      (mb, close) => mb.addEventListener('click', e => { const id = e.target.closest('[data-ai-open]')?.dataset.aiOpen; if (id) { close(); openResult(id); } }));
  }

  // Lỗi viết gọn để đặt tên tệp (tên dài quá ~250 ký tự thì Windows/Zalo không giải nén được);
  // nội dung lỗi đầy đủ nằm trong tệp Excel kèm theo.
  function shortIssues(iss, max = 70) {
    const out = [];
    for (const t of iss) {
      let m, x = t;
      if (/lấy theo chữ viết tay/.test(t)) x = (/^Số phách|^STT|Số thứ tự/.test(t) ? 'STT' : 'SBD') + ' theo chữ viết tay';
      else if (/^Số báo danh đọc chưa đủ/.test(t)) x = 'SBD thiếu';
      else if (/^Không có số báo danh/.test(t)) x = 'Không có SBD';
      else if (/^Chưa có số thứ tự/.test(t)) x = 'Thiếu STT';
      else if (/^Không tô mã đề/.test(t)) x = 'Chưa tô mã đề';
      else if (/^Phiếu bị cong/.test(t)) x = 'Phiếu cong - kiểm tra lệch hàng';
      else if (/^Trùng/.test(t)) x = 'Trùng ' + (/thứ tự/.test(t) ? 'STT' : 'SBD');
      else if ((m = t.match(/^Mã đề (\S+) chưa có đáp án/))) x = 'Đề ' + m[1] + ' chưa có đáp án';
      else if ((m = t.match(/^(SBD|Mã đề|Câu \S+?)(?: cột \d+)?: .*tô rất mờ/))) x = m[1] + ' tô mờ';
      else if ((m = t.match(/^(Câu \S+?)(?: cột \d+)?: .*(kiểm tra|tô \d ô|tô 2|nhiều ô|gạch)/))) x = m[1] + ' kiểm tra';
      else if ((m = t.match(/^(Câu \S+?)[ :]/))) x = m[1] + ' kiểm tra';
      else x = t.length > 30 ? t.slice(0, 30).trim() + '…' : t;
      if (!out.includes(x)) out.push(x);
    }
    let txt = '', n = 0;
    for (const x of out) { const nx = txt ? txt + ', ' + x : x; if (nx.length > max) break; txt = nx; n++; }
    return txt + (n < out.length ? ` (+${out.length - n} lỗi)` : '');
  }
  // ---- Tải các ảnh cần rà soát, tên ảnh ghi lỗi (nguyên nhân) ----
  let zippingReview = false;
  async function zipReview() {
    if (zippingReview) return;
    if (!window.JSZip) return toast('Chưa tải được thư viện ZIP – kiểm tra mạng');
    const b0 = B(), b = structuredClone(b0), need = reviewList(b0), fails = (FAILED.get(b0.id) || []).slice();
    const total = need.length + fails.length;
    if (!total) return toast('Không có ảnh nào cần rà soát');
    zippingReview = true;
    const why = t => String(t ?? '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim();
    const rows = [['STT', 'Tên tệp ảnh', b0 && idName(b0) || 'SBD', 'Mã đề', 'Lỗi cần rà soát']];
    let k = 0, miss = 0;
    try {
      const zip = new JSZip(), used = new Set();
      const add = (name, blob) => { let n = name, j = 2; while (used.has(n)) n = name + ' (' + j++ + ')'; used.add(n); zip.file(n + '.jpg', blob); return n + '.jpg'; };
      progBox('Đang tạo ảnh cần rà soát…', 0, total); await nextFrame();
      for (const { r, iss } of need.sort((x, y) => bySbd(x.r, y.r))) {
        k++;
        const cv = document.createElement('canvas');
        let blob = null, noImg = false;
        try { await drawSheet(cv, r, b); blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.88)); } catch (e) { noImg = !!e.noImg; }
        const st = studentOf(b, realSbd(b, r));
        if (!blob) {
          // không có ảnh (phiếu chấm trên máy khác khi bật "chỉ đồng bộ điểm", hoặc chưa tải được ảnh): vẫn ghi vào danh sách Excel
          miss++;
          rows.push([k, '(không có ảnh – ' + (noImg ? 'ảnh phiếu nằm ở máy đã chấm bài này' : 'chưa tải được ảnh, kiểm tra mạng') + ')', idText(b, r) + (st ? ' · ' + st.name : ''), r.made || '', iss.join('; ')]);
          progBox('Đang tạo ảnh cần rà soát…', k, total); continue;
        }
        const base = [String(k).padStart(3, '0'), filePart(idText(b, r)), st ? filePart(st.name) : '', 'Đề ' + filePart(r.made || '_'), 'LỖI ' + why(shortIssues(iss))].filter(Boolean).join(' - ');
        rows.push([k, add(base, blob), idText(b, r), r.made || '', iss.join('; ')]);
        progBox('Đang tạo ảnh cần rà soát…', k, total);
        if (k % 3 === 0) await nextFrame();
      }
      for (const f of fails) {
        k++;
        let blob = null;
        try { if (f.url) blob = await (await fetch(f.url)).blob(); } catch (e) { }
        if (!blob) { miss++; progBox('Đang tạo ảnh cần rà soát…', k, total); continue; }
        const reason = 'KHÔNG ĐỌC ĐƯỢC ' + (/cong/.test(f.reason || '') ? 'Phiếu cong hoặc chụp nghiêng - chụp lại' : /4 góc|4 ô vuông/.test(f.reason || '') ? 'Không thấy 4 góc phiếu' : why(f.reason || '').slice(0, 40).trim());
        const base = [String(k).padStart(3, '0'), filePart(String(f.name || 'anh').replace(/\.[a-z0-9]+$/i, '')), reason].join(' - ');
        rows.push([k, add(base, blob), '', '', 'Ảnh không đọc được: ' + (f.reason || '') + ' (tệp gốc: ' + (f.name || '') + ')']);
        progBox('Đang tạo ảnh cần rà soát…', k, total);
      }
      if (window.XLSX) {
        const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!cols'] = [{ wch: 5 }, { wch: 70 }, { wch: 12 }, { wch: 8 }, { wch: 60 }];
        XLSX.utils.book_append_sheet(wb, ws, 'Can ra soat');
        zip.file('_danh_sach_anh_can_ra_soat.xlsx', XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
      }
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      const link = document.createElement('a');
      link.href = url; link.download = `anh_can_ra_soat_${filePart(b.name)}.zip`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      progBox('✔ Đã tạo xong', total, total);
      toast(`Đã tải ${total - miss} ảnh cần rà soát` + (miss ? ` (${miss} bài không có ảnh trên máy này – xem danh sách Excel trong tệp ZIP)` : ''), miss ? 8000 : 5000);
    } catch (e) { toast('Không tạo được ZIP: ' + e.message, 5000); }
    finally { zippingReview = false; progClose(900); }
  }

  // ---- Tải tất cả ảnh đã chấm (có vòng đánh dấu đúng/sai) ----
  let zippingMarked = false;
  // ảnh đã chấm để gửi học sinh: dải đầu ghi họ tên, SBD, mã đề, điểm và chú thích màu, bên dưới là phiếu có đánh dấu
  async function markedBlob(r, b, groups) {
    const cv = document.createElement('canvas');
    try { await drawSheet(cv, r, b); } catch (e) { return null; }
    const st = studentOf(b, realSbd(b, r)), g = grade(r, b), ok = isGraded(r) && g.has && !scoreStatus(b, r, (groups || paperGroups(b, RES)).get(gkey(r)));
    const W = cv.width, u = W / 800, band = Math.round(118 * u);
    const out = document.createElement('canvas'); out.width = W; out.height = cv.height + band;
    const x = out.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, band); x.drawImage(cv, 0, band);
    x.fillStyle = '#111827'; x.font = `bold ${Math.round(24 * u)}px system-ui, Arial`;
    if (r.lay === 'std4p') {
      // phiếu có phách (lớp 10, 11): mã phách in đỏ trên từng ảnh để không nhầm phòng
      const ph = 'Mã phách ' + (normPhach(r.phach) || '?');
      x.fillStyle = '#d00'; x.fillText(ph, 12 * u, 30 * u); const w0 = x.measureText(ph + '  ').width; x.fillStyle = '#111827';
      x.fillText(['STT ' + (r.sbd || '_'), st ? st.name : '', 'Mã đề ' + (r.made || '_')].filter(Boolean).join('  ·  '), 12 * u + w0, 30 * u);
    } else x.fillText([st ? st.name : '', idText(b, r), 'Mã đề ' + (r.made || '_')].filter(Boolean).join('  ·  '), 12 * u, 30 * u);
    const sc = ok ? `Điểm: ${fmt(g.total)} / ${fmt(g.max)}` : isGraded(r) ? 'Điểm tạm tính' : 'Chưa chấm';
    x.font = `bold ${Math.round(28 * u)}px system-ui, Arial`; x.fillStyle = ok ? '#1d4ed8' : '#b45309'; x.fillText(sc, 12 * u, 66 * u);
    x.font = `${Math.round(17 * u)}px system-ui, Arial`; x.fillStyle = '#6b7280'; x.textAlign = 'right'; x.fillText(b.name, W - 12 * u, 66 * u); x.textAlign = 'left';
    const leg = [['#16a34a', 'tô đúng'], ['#dc2626', 'tô sai'], ['#16a34a', 'đáp án đúng (vòng nét đứt)']];
    let lx = 12 * u; const ly = 102 * u;
    leg.forEach(([c, t], i) => {
      x.strokeStyle = c; x.lineWidth = 3 * u; if (i === 2) x.setLineDash([5 * u, 4 * u]);
      x.beginPath(); x.arc(lx + 9 * u, ly - 6 * u, 8 * u, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#374151'; x.fillText(t, lx + 24 * u, ly); lx += x.measureText(t).width + 50 * u;
    });
    return await new Promise(res => out.toBlob(res, 'image/jpeg', 0.88));
  }
  async function zipMarked() {
    if (zippingMarked) return;
    if (!window.JSZip) return toast('Chưa tải được thư viện ZIP – kiểm tra mạng');
    const b = structuredClone(B()), a = structuredClone(RES).sort(bySbd), groups = paperGroups(b, a);
    if (!a.length) return toast('Đợt này chưa có bài nào');
    zippingMarked = true;
    let miss = 0;
    try {
      const zip = new JSZip();
      for (const [i, r] of a.entries()) {
        if (i % 5 === 0) toast(`Đang tạo ảnh đã chấm ${i + 1}/${a.length}…`, 1500);
        let blob = null;
        try { blob = await markedBlob(r, b, groups); } catch (e) { blob = null; }
        if (!blob) { miss++; continue; }
        const student = studentOf(b, realSbd(b, r)), g = grade(r, b), sc = !scoreStatus(b, r, groups.get(gkey(r))) ? fmt(g.total) + 'đ' : '';
        if (r.lay === 'std4p') {
          // phiếu có phách: mỗi phòng (mã phách) một thư mục, tên ảnh bắt đầu bằng mã phách + STT
          const ph = normPhach(r.phach) || 'chua_ro';
          const name = ['Phach ' + ph, 'STT ' + (r.sbd || '_'), student?.name, 'Đề ' + (r.made || '_'), sc].filter(Boolean).map(filePart).join(' - ');
          zip.file('Phong ' + ph + '/' + name + '.jpg', blob);
        } else {
          const name = [String(i + 1).padStart(3, '0'), idText(b, r), student?.name, student?.cls, 'Đề ' + (r.made || '_'), sc].filter(Boolean).map(filePart).join(' - ');
          zip.file(name + '.jpg', blob);
        }
      }
      if (window.XLSX) zip.file('_bang_diem.xlsx', XLSX.write(resultWorkbook(b, a), { type: 'array', bookType: 'xlsx' }));
      // phiếu có phách: kèm 2 loại phiếu chấm (mẫu trường, và có mã phách từng bài)
      if (a.some(r => r.lay === 'std4p') && phieuChamRooms(B()).rooms.length) {
        try {
          const o = pcOpts(B());
          zip.file('_phieu_cham_loai_1_mau_truong.pdf', await pagesPdfBlob(renderPhieuCham(B(), o).pages));
          zip.file('_phieu_cham_loai_2_co_ma_phach.pdf', await pagesPdfBlob(renderPhieuCham(B(), Object.assign({}, o, { phach: true })).pages));
        } catch (e) { }
      }
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      const link = document.createElement('a');
      link.href = url; link.download = `anh_da_cham_${filePart(b.name)}.zip`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      markExported(b.id); render();
      toast(`Đã tải ${a.length - miss} ảnh đã chấm` + (miss ? ` (${miss} bài chưa tải được ảnh)` : ''), 5000);
    } catch (e) { toast('Không tạo được ZIP: ' + e.message, 5000); }
    finally { zippingMarked = false; }
  }

  // ---- chuyển phiếu đã chấm sang đợt khác (chấm nhầm đợt) – ảnh phiếu chuyển theo ----
  async function moveRec(rec, toId) {
    const from = rec.batchId;
    if (from === toId) return;
    if (!rec.img && rec.imgUrl) rec.img = await remoteImg(rec.imgUrl);      // giữ ảnh trên máy trước khi xoá khỏi đợt cũ
    const oldUrl = rec.imgUrl;
    rec.batchId = toId; rec.synced = false; delete rec.imgUrl;
    await resPut(rec);
    if (cloudOn() || oldUrl) { await cloudDel(from, [rec.id]); syncRec(rec); }   // máy chủ xoá ảnh cũ, tải lại vào thư mục đợt mới
    noteGraded(toId, rec.time);
  }
  function openMovePapers() {
    const b = B(), others = S.batches.filter(x => x.id !== b.id);
    if (!RES.length) return toast('Đợt này chưa có bài nào');
    if (!others.length) return toast('Chưa có đợt chấm nào khác. Tạo đợt mới (dấu +) rồi chuyển.');
    const a = RES.slice().sort(bySbd);
    modal('Chuyển phiếu sang đợt khác', `<div class="card">
      <label class="f">Chuyển sang đợt</label>
      <select id="mvTo">${others.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select>
      <div class="row" style="margin-top:10px;align-items:center"><label class="toggle"><input type="checkbox" id="mvAll"> Chọn tất cả (${a.length})</label>
      <span class="mute" id="mvCnt">Đã chọn 0 phiếu</span></div>
      <div style="max-height:50vh;overflow:auto;margin-top:8px">${a.map(r => {
        const st = studentOf(b, realSbd(b, r));
        return `<label class="toggle" style="display:flex;margin:4px 0"><input type="checkbox" class="mvR" value="${esc(r.id)}"> ${esc(idText(b, r))}${st ? ' – ' + esc(st.name) : ''} · Mã đề ${esc(r.made)}</label>`;
      }).join('')}</div>
      <div class="mute" style="margin-top:8px">Bài làm, điểm và ảnh phiếu được chuyển sang đợt đã chọn (không xoá). Đáp án và danh sách thí sinh dùng theo đợt mới.</div>
      <button class="btn pri full" id="mvGo" style="margin-top:10px">↪ Chuyển các phiếu đã chọn</button></div>`, (mb, close) => {
      const boxes = () => [...mb.querySelectorAll('.mvR')];
      const count = () => { mb.querySelector('#mvCnt').textContent = `Đã chọn ${boxes().filter(x => x.checked).length} phiếu`; };
      mb.querySelector('#mvAll').onchange = e => { boxes().forEach(x => { x.checked = e.target.checked; }); count(); };
      mb.addEventListener('change', e => { if (e.target.classList.contains('mvR')) count(); });
      mb.querySelector('#mvGo').onclick = async () => {
        const ids = boxes().filter(x => x.checked).map(x => x.value), to = mb.querySelector('#mvTo').value;
        const tb = S.batches.find(x => x.id === to);
        if (!ids.length) return toast('Chưa chọn phiếu nào');
        if (!confirm(`Chuyển ${ids.length} phiếu từ “${b.name}” sang “${tb.name}”?`)) return;
        const btn = mb.querySelector('#mvGo'); btn.disabled = true;
        let ok = 0, fail = 0;
        for (const id of ids) {
          const rec = RES.find(r => r.id === id); if (!rec) continue;
          btn.textContent = `Đang chuyển ${ok + fail + 1}/${ids.length}…`;
          try { await moveRec(rec, to); ok++; RES = RES.filter(r => r.id !== id); } catch (e) { fail++; }
        }
        close(); render();
        toast(`Đã chuyển ${ok} phiếu sang “${tb.name}”` + (fail ? `, ${fail} phiếu chưa chuyển được (kiểm tra mạng rồi thử lại)` : ''), 6000);
      };
    });
  }
  const bySbd = (x, y) => Number(normSbd(x.sbd) || Infinity) - Number(normSbd(y.sbd) || Infinity);
  // ================= THỐNG KÊ CHO TỔ CHUYÊN MÔN (v87) =================
  // Mỗi học sinh 1 bài (phiếu chính thức), chỉ bài đã chấm và có đáp án. Tỉ lệ đúng từng câu tính RIÊNG theo mã đề
  // (đề đã trộn thì câu cùng vị trí ở hai mã đề không cùng nội dung). Câu bất thường chỉ là gợi ý để xem lại đề / đáp án.
  function statData(b) {
    const groups = paperGroups(b, RES.filter(isGraded)), papers = [];
    groups.forEach(gr => { const r = gr.paper || gr.records[0]; if (r) { const g = grade(r, b); if (g.has) papers.push({ r, g }); } });
    const tot = papers.map(x => x.g.total).sort((a, c) => a - c), n = tot.length;
    const mean = n ? tot.reduce((a, c) => a + c, 0) / n : 0;
    const med = n ? (n % 2 ? tot[(n - 1) / 2] : (tot[n / 2 - 1] + tot[n / 2]) / 2) : 0;
    const sd = n > 1 ? Math.sqrt(tot.reduce((a, c) => a + (c - mean) ** 2, 0) / (n - 1)) : 0;
    const max = papers.length ? Math.max(...papers.map(x => x.g.max)) : 10, k = max > 0 ? 10 / max : 1;
    const bins = Array.from({ length: 10 }, () => 0);
    tot.forEach(t => { bins[Math.min(9, Math.floor(t * k + 1e-9))]++; });
    const byCode = new Map();
    papers.forEach(p => { const c = p.g.code || p.r.made; if (!byCode.has(c)) byCode.set(c, []); byCode.get(c).push(p); });
    const N = nums(b), codes = [...byCode.keys()].sort();
    const one = (code, ps) => {
      const m = ps.length, kOf = p => keyFor(b, p.r.made)?.k || { p1: [], p2: [], p3: [] };
      const same = arr => arr.every(x => x === arr[0]) ? arr[0] : '';
      const p1 = []; for (let q = 0; q < N.n1; q++) {
        const ks = ps.map(p => kOf(p).p1[q] || ''); if (!ks.some(Boolean)) continue;
        const cnt = { A: 0, B: 0, C: 0, D: 0, trong: 0, nhieu: 0 }; let ok = 0;
        ps.forEach(({ r, g }) => { const a = r.p1[q] || ''; if (!a) cnt.trong++; else if (a.length > 1) cnt.nhieu++; else cnt[a]++; if (g.c1[q]) ok++; });
        p1.push({ q, key: same(ks), ok, cnt, m });
      }
      const p2 = []; for (let q = 0; q < N.n2; q++) {
        if (!ps.some(p => (kOf(p).p2[q] || []).some(Boolean))) continue;
        const y = [0, 1, 2, 3].map(i => { const ks = ps.map(p => (kOf(p).p2[q] || [])[i] || ''); return ks.some(Boolean) ? { key: same(ks), ok: ps.filter(({ g }) => g.c2[q] && g.c2[q][i] === true).length, trong: ps.filter(({ r }) => !((r.p2[q] || [])[i])).length } : null; });
        p2.push({ q, y, m });
      }
      const p3 = []; for (let q = 0; q < N.n3; q++) {
        const ks = ps.map(p => String(kOf(p).p3[q] ?? '').trim()); if (!ks.some(Boolean)) continue;
        const wrong = new Map(); let ok = 0, trong = 0;
        ps.forEach(({ r, g }) => { const a = String(r.p3[q] ?? '').trim(); if (!a) trong++; if (g.c3[q]) ok++; else if (a) wrong.set(a, (wrong.get(a) || 0) + 1); });
        const top = same(ks) ? [...wrong].sort((x, y2) => y2[1] - x[1])[0] : null;
        p3.push({ q, key: same(ks), ok, trong, m, top });
      }
      return { code, m, mean: ps.reduce((t, p) => t + p.g.total, 0) / m, p1, p2, p3 };
    };
    const perCode = codes.map(code => one(code, byCode.get(code)));
    // gộp mọi mã đề theo VỊ TRÍ câu: chỉ đúng khi các mã đề không trộn thứ tự câu
    const all = codes.length > 1 ? Object.assign(one('Tất cả', papers), { all: true }) : null;
    // câu bất thường: rất ít em đúng, hoặc một phương án sai được chọn nhiều hơn đáp án
    const odd = [];
    perCode.forEach(pc => {
      if (pc.m < 5) return;
      pc.p1.forEach(x => {
        const r = x.ok / x.m, keyCnt = x.key.length === 1 ? x.cnt[x.key] : x.ok;
        const lure = 'ABCD'.split('').filter(c => !x.key.includes(c)).sort((a, c) => x.cnt[c] - x.cnt[a])[0];
        if (r < 0.2) odd.push(`Mã đề ${pc.code} · Phần I câu ${x.q + 1}: chỉ ${pct(r)} đúng`);
        else if (lure && x.cnt[lure] > keyCnt) odd.push(`Mã đề ${pc.code} · Phần I câu ${x.q + 1}: phương án ${lure} (${x.cnt[lure]} em) được chọn nhiều hơn đáp án ${x.key} (${keyCnt} em)`);
      });
      pc.p3.forEach(x => { if (x.ok / x.m < 0.2) odd.push(`Mã đề ${pc.code} · Phần III câu ${x.q + 1}: chỉ ${pct(x.ok / x.m)} đúng` + (x.top && x.top[1] >= 3 ? ` (${x.top[1]} em cùng ghi ${x.top[0]})` : '')); });
      pc.p2.forEach(x => x.y.forEach((y, i) => { if (y && y.ok / x.m < 0.2) odd.push(`Mã đề ${pc.code} · Phần II câu ${x.q + 1}${'abcd'[i]}: chỉ ${pct(y.ok / x.m)} đúng`); }));
    });
    const ge = t => papers.filter(p => p.g.total * k >= t - 1e-9).length;
    return { b, papers, n, mean, med, sd, min: n ? tot[0] : 0, maxScore: n ? tot[n - 1] : 0, max, k, bins, perCode, all, odd, ge5: ge(5), ge8: ge(8), lt35: n - ge(3.5), notGraded: RES.filter(r => !isGraded(r)).length };
  }
  const pct = x => Math.round((x || 0) * 100) + '%';
  const f1 = x => (Math.round(x * 100) / 100).toString().replace('.', ',');
  function statsHTML(d, codeIdx) {
    if (!d.n) return '<div class="card"><div class="mute">Chưa có bài nào đã chấm và có đáp án.</div></div>';
    const tile = (l, v, s) => `<div style="flex:1 1 130px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px"><div class="mute">${l}</div><div style="font-size:calc(24px * var(--fz));font-weight:800">${v}</div>${s ? `<div class="mute">${s}</div>` : ''}</div>`;
    const bmax = Math.max(1, ...d.bins);
    let h = `<div class="card"><div style="display:flex;flex-wrap:wrap;gap:8px">
      ${tile('Số bài', d.n, d.notGraded ? `còn ${d.notGraded} phiếu chưa chấm` : '')}${tile('Điểm trung bình', f1(d.mean), 'trên thang ' + fmt(d.max))}${tile('Trung vị', f1(d.med))}${tile('Độ lệch chuẩn', f1(d.sd))}
      ${tile('Cao nhất / thấp nhất', fmt(d.maxScore) + ' / ' + fmt(d.min))}${tile('Từ 5 điểm trở lên', pct(d.ge5 / d.n), d.ge5 + ' bài')}${tile('Từ 8 điểm trở lên', pct(d.ge8 / d.n), d.ge8 + ' bài')}${tile('Dưới 3,5', pct(d.lt35 / d.n), d.lt35 + ' bài')}</div>
      ${d.max !== 10 ? `<div class="mute" style="margin-top:6px">Thang điểm của đề là ${fmt(d.max)}: các ngưỡng 5 / 8 / 3,5 và phổ điểm đã quy về thang 10.</div>` : ''}</div>
      <div class="card"><h2>Phổ điểm (quy về thang 10)</h2>
      <div style="display:flex;align-items:flex-end;gap:6px;height:180px;padding-top:8px">${d.bins.map((v, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">
        <b style="font-size:calc(13px * var(--fz))">${v || ''}</b><div style="width:100%;background:${i < 5 ? '#f59e0b' : '#2563eb'};border-radius:6px 6px 0 0;height:${Math.round(v / bmax * 140)}px"></div></div>`).join('')}</div>
      <div style="display:flex;gap:6px;border-top:1px solid var(--line)">${d.bins.map((v, i) => `<div class="mute" style="flex:1;text-align:center">${i}–${i + 1}</div>`).join('')}</div>
      <div class="mute" style="margin-top:4px">Mỗi cột là số bài trong khoảng điểm (khoảng 9–10 gồm cả 10). Cam: dưới 5 · Xanh: từ 5 trở lên.</div></div>`;
    if (d.odd.length) h += `<div class="card"><h2>Câu nên xem lại (${d.odd.length})</h2><div class="mute">Gợi ý từ số liệu, không có nghĩa đáp án sai: thầy cô xem lại đề, đáp án đã nhập hoặc nội dung học sinh chưa nắm.</div>
      ${d.odd.slice(0, 40).map(t => `<div class="warnl" style="margin-top:4px">⚠ ${esc(t)}</div>`).join('')}</div>`;
    const pc = codeIdx < 0 && d.all ? d.all : d.perCode[Math.min(Math.max(0, codeIdx), d.perCode.length - 1)];
    const bar = (r, col) => `<div style="display:flex;align-items:center;gap:6px"><div style="flex:1;min-width:60px;height:12px;background:#eef2f7;border-radius:6px;overflow:hidden"><div style="width:${Math.round(r * 100)}%;height:100%;background:${col}"></div></div><b style="min-width:40px;text-align:right">${pct(r)}</b></div>`;
    const colOf = r => r < 0.3 ? '#dc2626' : r < 0.6 ? '#f59e0b' : '#16a34a';
    h += `<div class="card"><h2>Tỉ lệ đúng từng câu theo mã đề</h2>
      <div class="row" style="flex-wrap:wrap">${d.all ? `<button class="btn sm ${pc === d.all ? 'pri' : ''}" data-stcode="-1">Gộp tất cả ${d.perCode.length} mã đề · ${d.n} bài</button>` : ''}${d.perCode.map((x, i) => `<button class="btn sm ${x === pc ? 'pri' : ''}" data-stcode="${i}">Mã ${esc(x.code)} · ${x.m} bài · TB ${f1(x.mean)}</button>`).join('')}</div>
      ${pc === d.all ? '<div class="warnbox" style="margin-top:8px"><b>Gộp theo vị trí câu:</b> câu 1 của mọi mã đề tính chung. Chỉ dùng khi các mã đề <b>giữ nguyên thứ tự câu</b> (chỉ đảo phương án hoặc đổi số). Đề đã trộn thứ tự câu thì xem từng mã đề. Cột A–D là số em chọn từng chữ cái, không phải cùng một phương án.</div>' : d.perCode.length > 1 && pc.m < 5 ? '<div class="mute" style="margin-top:6px">Mã đề này ít bài nên tỉ lệ chưa có ý nghĩa thống kê.</div>' : ''}`;
    const th = 'style="text-align:left;padding:6px;border-bottom:1px solid var(--line);white-space:nowrap"', td = 'style="padding:6px;border-bottom:1px solid var(--line);white-space:nowrap"';
    if (pc.p1.length) h += `<h3>Phần I</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:calc(14px * var(--fz))">
      <tr><th ${th}>Câu</th><th ${th}>Đáp án</th><th style="text-align:left;padding:6px;border-bottom:1px solid var(--line);min-width:160px">Tỉ lệ đúng</th><th ${th}>A</th><th ${th}>B</th><th ${th}>C</th><th ${th}>D</th><th ${th}>Bỏ trống</th><th ${th}>Tô nhiều</th></tr>
      ${pc.p1.map(x => `<tr><td ${td}><b>${x.q + 1}</b></td><td ${td}><b>${esc(x.key || '—')}</b></td><td ${td}>${bar(x.ok / x.m, colOf(x.ok / x.m))}</td>
        ${'ABCD'.split('').map(c => `<td style="padding:6px;border-bottom:1px solid var(--line)${x.key.includes(c) ? ';font-weight:800;color:#15803d' : ''}">${x.cnt[c]}</td>`).join('')}<td ${td}>${x.cnt.trong}</td><td ${td}>${x.cnt.nhieu}</td></tr>`).join('')}</table></div>`;
    if (pc.p2.length) h += `<h3>Phần II (tỉ lệ đúng từng ý)</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:calc(14px * var(--fz))">
      <tr><th ${th}>Câu</th>${'abcd'.split('').map(c => `<th style="text-align:left;padding:6px;border-bottom:1px solid var(--line);min-width:120px">Ý ${c}</th>`).join('')}</tr>
      ${pc.p2.map(x => `<tr><td ${td}><b>${x.q + 1}</b></td>${x.y.map(y => `<td ${td}>${y ? `<span class="mute">${esc(y.key || '')}</span> ${bar(y.ok / x.m, colOf(y.ok / x.m))}` : '—'}</td>`).join('')}</tr>`).join('')}</table></div>`;
    if (pc.p3.length) h += `<h3>Phần III</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:calc(14px * var(--fz))">
      <tr><th ${th}>Câu</th><th ${th}>Đáp án</th><th style="text-align:left;padding:6px;border-bottom:1px solid var(--line);min-width:160px">Tỉ lệ đúng</th><th ${th}>Bỏ trống</th><th ${th}>Đáp số sai hay gặp</th></tr>
      ${pc.p3.map(x => `<tr><td ${td}><b>${x.q + 1}</b></td><td ${td}><b>${esc(x.key || '—')}</b></td><td ${td}>${bar(x.ok / x.m, colOf(x.ok / x.m))}</td><td ${td}>${x.trong}</td><td ${td}>${x.top ? esc(x.top[0]) + ` (${x.top[1]} em)` : '—'}</td></tr>`).join('')}</table></div>`;
    return h + '</div>';
  }
  function statsXlsx(d) {
    if (!window.XLSX) return toast('Chưa tải được thư viện Excel');
    const wb = XLSX.utils.book_new(), b = d.b;
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      ['THỐNG KÊ KẾT QUẢ – ' + b.name], [], ['Số bài', d.n], ['Điểm trung bình', round2(d.mean)], ['Trung vị', round2(d.med)], ['Độ lệch chuẩn', round2(d.sd)],
      ['Cao nhất', d.maxScore], ['Thấp nhất', d.min], ['Thang điểm', d.max], ['Từ 5 điểm trở lên', d.ge5, pct(d.ge5 / d.n)], ['Từ 8 điểm trở lên', d.ge8, pct(d.ge8 / d.n)], ['Dưới 3,5', d.lt35, pct(d.lt35 / d.n)],
      [], ['Phổ điểm (thang 10)', 'Số bài', 'Tỉ lệ'], ...d.bins.map((v, i) => [`${i}–${i + 1}`, v, pct(v / d.n)]),
      [], ['Mã đề', 'Số bài', 'Điểm TB'], ...d.perCode.map(x => [x.code, x.m, round2(x.mean)]),
      [], ['Câu nên xem lại'], ...d.odd.map(t => [t])]), 'Tong quan');
    const rows = [['Mã đề', 'Phần', 'Câu', 'Ý', 'Đáp án', 'Số bài', 'Số đúng', 'Tỉ lệ đúng', 'A', 'B', 'C', 'D', 'Bỏ trống', 'Tô nhiều', 'Đáp số sai hay gặp']];
    (d.all ? [d.all, ...d.perCode] : d.perCode).forEach(pc => {
      pc.p1.forEach(x => rows.push([pc.code, 'I', x.q + 1, '', x.key, x.m, x.ok, pct(x.ok / x.m), x.cnt.A, x.cnt.B, x.cnt.C, x.cnt.D, x.cnt.trong, x.cnt.nhieu, '']));
      pc.p2.forEach(x => x.y.forEach((y, i) => { if (y) rows.push([pc.code, 'II', x.q + 1, 'abcd'[i], y.key, x.m, y.ok, pct(y.ok / x.m), '', '', '', '', y.trong, '', '']); }));
      pc.p3.forEach(x => rows.push([pc.code, 'III', x.q + 1, '', x.key, x.m, x.ok, pct(x.ok / x.m), '', '', '', '', x.trong, '', x.top ? `${x.top[0]} (${x.top[1]} em)` : '']));
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Tung cau');
    download(wb, `thong_ke_${b.name.replace(/[^\p{L}\p{N}]+/gu, '_')}.xlsx`);
  }
  function openStats() {
    const d = statData(B());
    let idx = d.all ? -1 : 0;
    modal('📈 Thống kê – ' + B().name, `<div id="stBody"></div>${d.n ? '<div class="row" style="margin-top:10px"><button class="btn pri" id="stX">⬇ Tải Excel thống kê (mang đi sinh hoạt tổ)</button></div>' : ''}`, (mb) => {
      const paint = () => { mb.querySelector('#stBody').innerHTML = statsHTML(d, idx); };
      paint();
      mb.addEventListener('click', e => { const t = e.target.closest('[data-stcode]'); if (t) { idx = +t.dataset.stcode; paint(); } });
      mb.querySelector('#stX')?.addEventListener('click', () => statsXlsx(d));
    });
  }

  function exportRes() {
    if (!window.XLSX) return toast('Chưa tải được thư viện Excel');
    const b = B();
    download(resultWorkbook(b, sortForExport(b, RES)), `bang_diem_${b.name.replace(/[^\p{L}\p{N}]+/gu, '_')}.xlsx`);
    markExported(b.id); setTimeout(render, 300);
  }
  const filePart = value => String(value ?? '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim().slice(0, 60);
  let zipping = false;
  async function zipImages() {
    if (zipping) return;
    if (!window.XLSX || !window.JSZip) return toast('Chưa tải được thư viện Excel hoặc ZIP');
    const b = structuredClone(B()), a = structuredClone(RES).sort(bySbd);
    const groups = paperGroups(b, a);
    const workbook = resultWorkbook(b, a);
    zipping = true;
    toast(`Đang gom ${a.length} ảnh phiếu…`);
    try {
      const zip = new JSZip();
      for (const [i, r] of a.entries()) {
        const img = r.img || (r.imgUrl && await remoteImg(r.imgUrl));
        if (!img) throw new Error(`Không có ảnh phiếu của SBD ${r.sbd || 'chưa xác định'}`);
        const student = studentOf(b, realSbd(b, r)), g = grade(r, b);
        const name = [String(i + 1).padStart(3, '0'), idText(b, r), student?.name, student?.cls,
          'Đề ' + (r.made || '_'), !scoreStatus(b, r, groups.get(gkey(r))) ? fmt(g.total) + 'đ' : ''].filter(Boolean).map(filePart).join(' - ');
        zip.file(name + '.jpg', await img.arrayBuffer());
      }
      zip.file('_bang_diem.xlsx', XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }));
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `anh_phieu_${filePart(b.name)}.zip`;
      link.click();
      markExported(b.id);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { toast('Không tạo được ZIP: ' + e.message, 5000); }
    finally { zipping = false; }
  }
  // Bảng điểm theo đúng thứ tự danh sách học sinh (dùng cho Excel và PDF)
  function listRows(b) {
    const groups = paperGroups(b, RES), real = groupsByReal(b, groups), rank = sttRank(b), listed = new Set(), rows = [];
    b.students.forEach((s, i) => {
      const sbd = normSbd(s.sbd), grs = real.get(sbd) || [];
      listed.add(sbd);
      if (grs.length > 1) {   // không tự chọn bài khi trùng SBD
        const st = dupNote(b, grs, rank);
        rows.push([...scoreRow(i, idVals(b, null, rank, s.sbd), s, null, null, st, b), st]);
        return;
      }
      const group = grs[0], paper = group?.paper, status = scoreStatus(b, paper, group);
      rows.push([...scoreRow(i, idVals(b, paper || group?.records[0], rank, s.sbd), s, paper, paper && grade(paper, b), status, b), status]);
    });
    // bài không khớp danh sách hoặc trùng SBD: liệt kê riêng để giáo viên đối chiếu
    const extra = sortForExport(b, RES.filter(r => { const k = normSbd(realSbd(b, r)); return !listed.has(k) || (real.get(k) || []).length > 1; }));
    const extraRows = extra.map((r, i) => {
      const k = normSbd(realSbd(b, r)), dup = (real.get(k) || []).length > 1;
      const st0 = scoreStatus(b, r, groups.get(gkey(r)));
      const note = dup ? 'Trùng SBD' + (st0 ? ' · ' + st0 : '') : st0 || (k ? 'SBD không có trong danh sách' : 'Không đọc được SBD');
      return [...scoreRow(i, idVals(b, r, rank), studentOf(b, realSbd(b, r)), r, grade(r, b), st0, b), note];
    });
    return { rows, extra, extraRows, groups, listed, rank };
  }
  function exportList(onlyCls) {
    const b = B(); if (!window.XLSX) return toast('Chưa tải được thư viện Excel');
    markExported(b.id);
    const { rows: body, extra, groups, listed, rank } = listRows(b);
    if (onlyCls) {
      const x = classParts(b, body, scoreHead(b).length - 1).find(p2 => p2.c === onlyCls); if (!x) return toast('Không có lớp ' + onlyCls);
      const wb1 = XLSX.utils.book_new(), w1 = XLSX.utils.aoa_to_sheet([['BẢNG ĐIỂM LỚP ' + x.c + ' – ' + b.name], [], [...scoreHead(b), 'Điểm tối đa', 'Trạng thái'], ...x.rows]);
      w1['!cols'] = [{ wch: 5 }, { wch: 11 }, { wch: 26 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 8 }, { wch: 10 }, { wch: 10 }, { wch: 32 }];
      XLSX.utils.book_append_sheet(wb1, w1, ('Lop ' + x.c).replace(/[\\/?*\[\]:]/g, '').slice(0, 31));
      return download(wb1, `bang_diem_${x.c}_${b.name.replace(/[^\p{L}\p{N}]+/gu, '_')}.xlsx`);
    }
    const rows = [[...scoreHead(b), 'Điểm tối đa', 'Trạng thái'], ...body];
    const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 5 }, { wch: 11 }, { wch: 26 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 8 }, { wch: 10 }, { wch: 10 }, { wch: 32 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Danh sach co diem');
    const parts = classParts(b, body, scoreHead(b).length - 1);
    if (parts.length > 1) parts.filter(x => x.n).forEach(x => {
      const w2 = XLSX.utils.aoa_to_sheet([[...scoreHead(b), 'Điểm tối đa', 'Trạng thái'], ...x.rows]); w2['!cols'] = ws['!cols'];
      XLSX.utils.book_append_sheet(wb, w2, ('Lop ' + x.c).replace(/[\\/?*\[\]:]/g, '').slice(0, 31));
    });
    if (extra.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([resHead(b),
      ...extra.map((r, i) => resRow(r, b, i, groups.get(gkey(r)), rank))]), 'Chua khop - trung SBD');
    const reviews = RES.filter(r => {
      const group = groups.get(gkey(r));
      return group && listed.has(normSbd(realSbd(b, r))) && (group.records.length > 1 || group.needsChoice) && r.id !== group.paper?.id;
    });
    if (reviews.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([resHead(b),
      ...reviews.map((r, i) => resRow(r, b, i, groups.get(gkey(r)), rank))]), 'Phieu doi chieu');
    download(wb, `danh_sach_co_diem_${b.name.replace(/[^\p{L}\p{N}]+/gu, '_')}.xlsx`);
  }

  // ---------------- in phiếu ----------------
  const schoolYear = () => { const d = new Date(), y = d.getFullYear() - (d.getMonth() < 7 ? 1 : 0); return `${y} – ${y + 1}`; };
  function openPrint() {
    modal('In phiếu trả lời', `${bgd25Box('margin-bottom:10px')}<div class="card">
      <div class="mute" style="margin-bottom:6px">Hoặc in phiếu do app tạo (có phách, khổ lớn, A3…):</div>
      <label class="f">Tên trường in trên phiếu</label><input type="text" id="prSchool" value="${esc(S.set.school)}">
      <div class="grid2" style="grid-template-columns:2fr 1fr 1fr;margin-top:6px">
        <div><label class="f">Kỳ kiểm tra</label><input type="text" id="prExam" placeholder="VD: CUỐI HỌC KÌ I" value="${esc(S.set.prExam || '')}"></div>
        <div><label class="f">Năm học</label><input type="text" id="prYear" placeholder="2026 – 2027" value="${esc(S.set.prYear ?? schoolYear())}"></div>
        <div><label class="f">Môn thi</label><input type="text" id="prSubj" placeholder="VD: TOÁN" value="${esc(S.set.prSubj ?? 'TOÁN')}"></div>
      </div>
      <div class="mute" style="margin-top:2px">Để trống ô nào thì phiếu in dòng chấm để ghi tay ô đó.</div>
      <label class="f" style="margin-top:6px">Khối lớp <span class="mute">(in sẵn sau chữ “Lớp:”, tự chọn kiểu phiếu)</span></label>
      <div class="row" style="gap:6px;flex-wrap:wrap">${[['10', 'Lớp 10 – có tự luận'], ['11', 'Lớp 11 – có tự luận'], ['10,11', 'Lớp 10 và 11 – có tự luận'], ['12', 'Lớp 12 – không tự luận'], ['', 'Không ghi']].map(([v, t]) =>
        `<label class="toggle" style="margin:0"><input type="radio" name="prGrade" value="${v}" ${(S.set.prGrade ?? '') === v ? 'checked' : ''}> <span>${t}</span></label>`).join('')}</div>
      <label class="f">Kiểu trang</label>
      <label class="toggle"><input type="radio" name="prMode" value="phachP" checked> <span><b>Có phách, phần làm bài KHÔNG có SBD</b> – mã đề 4 số, ô tô to, in đậm (A4; mặt sau in lưu ý)</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="a3"> <span><b>Tờ A3 gấp đôi (4 trang): trang 1 phiếu trắc nghiệm, trang 2–4 giấy làm tự luận</b> – in 2 mặt khổ <b>A3 ngang</b>, lật theo <b>cạnh ngắn</b>, rồi gấp đôi</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="a4book"> <span>Cùng mẫu 4 trang nhưng in trên <b>giấy A4</b> (máy in không có A3): 2 tờ A4 in 2 mặt, ghim lại trước khi phát</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="phachL"> <span><b>Khổ lớn – ô tô to, kín trang A4</b>, có đầu phách (12 · 4 · 6) – <i>nên dùng khi photo</i></span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="phachL4"> <span><b>Khổ lớn 12 · 4 · 4 + tự luận 2 câu</b>, có đầu phách</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="phach"> <span>1 phiếu/A4 có đầu phách (cỡ thường)</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="phachD"> <span>1 phiếu/A4 có đầu phách (cỡ thường) – <b>mã đề 4 chữ số</b></span></label>
      <label class="toggle" style="margin-top:6px;margin-left:26px"><input type="checkbox" id="prEssay" ${S.set.prEssay ? 'checked' : ''}> <span>Đề có <b>Phần IV tự luận</b> làm trên giấy thi riêng (mẫu không SBD: thêm dòng 8 “ghi Số phách và STT như phiếu này” vào lưu ý)</span></label>
      <label class="toggle" style="margin-top:6px;margin-left:26px"><input type="checkbox" id="prBack" checked> <span>Kèm trang thứ 2 (mẫu không SBD: trang lưu ý in mặt sau; tờ A3: mặt trong gồm trang 2 và 3; mẫu khác: trang tự luận có phách riêng)</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="phach4"> <span><b>Mẫu 12 · 4 · 4 + tự luận 2 câu</b>, có đầu phách (Phần 1: 3,0đ · Phần 2: 4,0đ · Phần 3: 4 câu 2,0đ · Phần 4: 2 câu 1,0đ)</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="single"> <span>1 phiếu/A4, không phách, nửa dưới kẻ dòng tự luận</span></label>
      <label class="toggle" style="margin-top:6px"><input type="radio" name="prMode" value="double"> <span>2 phiếu/A4 (cắt đôi) – chỉ trắc nghiệm, tiết kiệm giấy</span></label>
      <div class="mute" style="margin-top:8px">Bấm nút dưới → chọn máy in, hoặc chọn “Lưu dưới dạng PDF” rồi photo. In màu hay đen trắng, phóng to/thu nhỏ đều được – chỉ cần không cắt mất 6 ô vuông đen.</div>
      <button class="btn pri full" id="prGo" style="margin-top:10px">🖨 In / Lưu PDF</button>
      <h3>Xem trước</h3><div id="prPrev" style="background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden"></div></div>`, (mb) => {
      const pages = (school) => {
        const gradeV = mb.querySelector('input[name=prGrade]:checked')?.value || '';
        // lớp 10, 11 (có tự luận): PHIẾU LÀM BÀI; lớp 12 (chỉ trắc nghiệm): PHIẾU TRẢ LỜI TRẮC NGHIỆM
        const kh = gradeV.replace(',', ' VÀ KHỐI ');
        const title = gradeV === '12' ? 'PHIẾU TRẢ LỜI TRẮC NGHIỆM KHỐI 12' : gradeV ? 'GIẤY LÀM BÀI THI KHỐI ' + kh : undefined;
        const info = { title, grade: gradeV.includes(',') ? '' : gradeV, essay4: mb.querySelector('#prEssay').checked, exam: mb.querySelector('#prExam').value, year: mb.querySelector('#prYear').value, subject: mb.querySelector('#prSubj').value };
        const mode = mb.querySelector('input[name=prMode]:checked').value; const ph = /^phach/.test(mode) || mode === 'a3' || mode === 'a4book', back = ph && mb.querySelector('#prBack').checked; mb.querySelector('#prBack').disabled = !ph;
        if (mode === 'a3') return [L.a3SVG({ school, ...info })].concat(back ? [L.a3BackSVG({ school, ...info })] : []);
        if (mode === 'a4book') return L.bookA4({ school, ...info });
        const d4 = mode === 'phachD' || mode === 'phachP', nosbd = mode === 'phachP';
        return [d4 ? 'phach' : mode].concat(back ? [/4$/.test(mode) ? 'back4' : 'back'] : []).map(m => L.pageSVG(m, { school, d4, nosbd, ...info }));
      };
      const prev = () => { mb.querySelector('#prPrev').innerHTML = pages(mb.querySelector('#prSchool').value).map(s => s.replace(/width="(210|420)mm" height="297mm"/, 'width="100%"')).join('<div style="border-top:2px dashed var(--line)"></div>'); };
      // lớp 12: phiếu trắc nghiệm không tự luận; lớp 10, 11: tờ A3 gấp đôi có giấy làm tự luận
      const byGrade = g => { if (!g) return; const m = g === '12' ? 'phachP' : 'a3'; mb.querySelector(`input[name=prMode][value=${m}]`).checked = true; mb.querySelector('#prEssay').checked = g !== '12'; mb.querySelector('#prBack').checked = true; };
      if (S.set.prGrade) byGrade(S.set.prGrade);
      prev();
      mb.addEventListener('change', e => { if (e.target.name === 'prGrade') byGrade(e.target.value); });
      mb.addEventListener('input', prev); mb.addEventListener('change', prev);
      mb.querySelector('#prGo').onclick = () => {
        S.set.school = mb.querySelector('#prSchool').value.trim() || S.set.school;
        S.set.prExam = mb.querySelector('#prExam').value.trim(); S.set.prYear = mb.querySelector('#prYear').value.trim(); S.set.prSubj = mb.querySelector('#prSubj').value.trim(); S.set.prEssay = mb.querySelector('#prEssay').checked; S.set.prGrade = mb.querySelector('input[name=prGrade]:checked')?.value || ''; save('set');
        const pg = pages(S.set.school), a3 = pg.some(x => /width="420mm"/.test(x));
        $('#printArea').innerHTML = pg.map(s => `<div class="pg${/width="420mm"/.test(s) ? ' a3' : ''}">${s}</div>`).join('');
        // khổ giấy đặt cho cả lượt in (trình duyệt bỏ qua khổ riêng từng trang với vùng in đặt tuyệt đối → tờ A3 bị in thành A4, mất nửa phải)
        let st = document.getElementById('pgSize'); if (!st) { st = document.createElement('style'); st.id = 'pgSize'; document.head.appendChild(st); }
        st.textContent = a3 ? '@media print{@page{size:A3 landscape;margin:0}}' : '@media print{@page{size:A4;margin:0}}';
        const done = () => { st.textContent = ''; window.removeEventListener('afterprint', done); }; window.addEventListener('afterprint', done);
        setTimeout(() => window.print(), 100);
      };
    });
  }

  // mã phách phòng đang chấm (phiếu có phách không SBD)
  document.addEventListener('input', e => {
    const t = e.target; if (!t.matches || !t.matches('[data-act-input="roomphach"]')) return;
    const b = B(); if (!b) return; b.roomPhach = normPhach(t.value); save();
  });
  // so 2 số phách: số chữ số khác nhau (khác độ dài thì coi như khác hẳn)
  const phachDiff = (a, c) => { a = String(a || ''); c = String(c || ''); return a.length !== c.length ? 9 : [...a].filter((ch, i) => ch !== c[i]).length; };
  // gán số phách cho bài vừa đọc: ưu tiên mã phách phòng đang chấm (nếu đã nhập)
  function applyRoomPhach(rec, b, readText, readConf) {
    const room = normPhach(b && b.roomPhach);
    if (!room) return;
    const d = phachDiff(readText, room);
    rec.phach = room; rec.phachSet = true; rec.idConf = Object.assign({}, rec.idConf, { phach: 1 });
    // đọc được rõ một số phách KHÁC hẳn (≥ 2 chữ số) → có thể bài phòng khác lẫn vào: để giáo viên kiểm tra
    if (readText && readText.length >= 4 && readConf >= 0.8 && d >= 2 && d < 9) { rec.idCheck = true; rec.phachRead = readText; }
    else { delete rec.phachRead; if ((rec.idConf.stt ?? 0) >= 0.7) delete rec.idCheck; }
  }
  // ---------------- sự kiện ----------------
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-act],[data-k1],[data-k2],[data-tab]');
    if (!t || t.closest('.modal')) return;
    const b = B();
    if (t.dataset.tab) { tab = t.dataset.tab; window.scrollTo(0, 0); render(); return; }
    if (t.dataset.k1 !== undefined) {
      const k = b.keys[Object.keys(b.keys).sort()[keyIdx]], q = +t.dataset.k1, v = t.dataset.v;
      let s = k.p1[q] || ''; s = s.includes(v) ? s.replace(v, '') : (s + v).split('').sort().join('');
      k.p1[q] = s; save(); render(); return;
    }
    if (t.dataset.k2 !== undefined) {
      const k = b.keys[Object.keys(b.keys).sort()[keyIdx]], [q, i] = t.dataset.k2.split('_').map(Number), v = t.dataset.v;
      k.p2[q][i] = k.p2[q][i] === v ? '' : v; save(); render(); return;
    }
    const act = t.dataset.act, id = t.dataset.id;
    if (act === 'open') { reviewOnly = false; S.cur = id; RES = []; view = 'batch'; tab = 'quet'; lastResult = null; await pullState(true); if (!B()) { view = 'home'; render(); return; } if (!Object.keys(B().keys).length) tab = 'key'; await loadResults(id); render(); }
    else if (act === 'home') { view = 'home'; lastResult = null; render(); pullState(); }
    else if (act === 'rename') { const x = S.batches.find(z => z.id === id); const n = prompt('Tên đợt chấm', x.name); if (n && n.trim()) { x.name = n.trim(); x.upd = Date.now(); save(); render(); } }
    else if (act === 'delbatch') {
      const x = S.batches.find(z => z.id === id);
      if (confirm(`Xoá đợt “${x.name}” cùng toàn bộ đáp án, danh sách và bài đã chấm? Không hoàn tác được.`)) {
        await deleteResults(id, (await resOfBatch(id)).map(r => r.id), true);
        S.batches = S.batches.filter(z => z.id !== id); S.deleted.push(id); save('del'); render();
      }
    }
    else if (act === 'print') openPrint();
    else if (act === 'account') openAccount();
    else if (act === 'syncconflicts') showSyncConflicts();
    else if (act === 'syncnow' && cloudOn()) { if (openConflicts().length) showSyncConflicts(); else await syncNow(); }
    else if (act === 'install') { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (_) { } installEvt = null; render(); }
    else if (act === 'gdrive') openDrive();
    else if (act === 'regrade') regradeAll();
    else if (act === 'guide') openGuide();
    else if (act === 'fullscreen') toggleFs();
    else if (act === 'fontsize') { const n = fzLevel() % 3 + 1; setFz(n); header(); toast('Cỡ chữ: ' + ['vừa', 'lớn', 'rất lớn'][n - 1]); }
    else if (act === 'sheets') openSheets();
    else if (act === 'gologin') { e.preventDefault(); view = 'login'; loginTab = 'login'; render(); }
    else if (act === 'qrscan') openQrScan();
    else if (act === 'qrcode') loginWithCode(($('#lgCode') || {}).value);
    else if (act === 'localmode') { LS.set('tn_mode', 'local'); await openDB('cham-tn-pdl'); await loadLocal(); view = 'home'; render(); }
    else if (act === 'cam') openCam();
    else if (act === 'camscan') openCam('scan');
    else if (act === 'nextsheet') { lastResult = null; render(); }
    else if (act === 'gradeall') gradeAll();
    else if (act === 'dropfail') { const a = FAILED.get(S.cur) || [], i = t.dataset.i; (i === 'all' ? a.splice(0) : a.splice(+i, 1)).forEach(f => f.url && URL.revokeObjectURL(f.url)); render(); }
    else if (act === 'choosepaper') showPaperChoices(normSbd(t.dataset.sbd));
    else if (act === 'openres') { if (e.target.closest('.x')) return; openResult(id); }
    else if (act === 'delres') { e.stopPropagation(); if (confirm('Xoá bài này? Không hoàn tác được.')) delRes(id); }
    else if (act === 'clearres') { if (confirm(`Xoá toàn bộ ${RES.length} ảnh / bài của đợt này? Không hoàn tác được.${RES.some(r => r.graded !== false) ? ' Nên tải bảng điểm trước.' : ''}`)) { await deleteResults(S.cur, RES.map(r => r.id)); render(); } }
    else if (act === 'dedupres') {
      const del = dupIds(RES, b);
      if (del.length && confirm(`Xoá ${del.length} bài chấm trùng (giữ lại 1 bài cho mỗi phiếu: ưu tiên phiếu chính thức, đã chấm, đã sửa tay, quét trước)?`)) {
        await deleteResults(S.cur, del);
        render(); toast(`Đã xoá ${del.length} bài trùng`);
      }
    }
    else if (act === 'exportres') exportRes();
    else if (act === 'stats') openStats();
    else if (act === 'zipimg') zipImages();
    else if (act === 'xferout') openTransferOut(id);
    else if (act === 'zipmarked') zipMarked();
    else if (act === 'zipreview') zipReview();
    else if (act === 'aireview') openAiReview();
    else if (act === 'rs-ai') rsAiStart();
    else if (act === 'lop-add') { const c = savedClasses().find(x => x.key === t.dataset.k); if (c) { const n = addClassTo(b, c); save(); render(); toast(`Đã gán lớp ${c.name}: thêm ${n} thí sinh`); } }
    else if (act === 'lop-del') { const c = S.set[t.dataset.k]; if (c && confirm(`Xoá lớp cố định ${c.name}? Các đợt chấm đã có danh sách lớp này không bị ảnh hưởng.`)) { delete S.set[t.dataset.k]; save('set'); render(); } }
    else if (act === 'lop-clean') {
      const bad = savedClasses().filter(c => !isClassName(c.name));
      if (bad.length && confirm(`Xoá ${bad.length} lớp cố định bị lưu nhầm (tên là họ tên học sinh)? Danh sách thí sinh trong các đợt chấm không bị ảnh hưởng.`)) { bad.forEach(c => delete S.set[c.key]); save('set'); render(); toast(`Đã xoá ${bad.length} lớp lưu nhầm`); }
    }
    else if (act === 'cls-fixbad' || act === 'cls-ren') {
      const from = act === 'cls-ren' ? [t.dataset.cls] : [...new Set(b.students.map(s2 => String(s2.cls || '').trim()))].filter(c => c && !isClassName(c));
      const ss = b.students.filter(s2 => from.includes(String(s2.cls || '').trim()));
      const guess = [...new Set(ss.map(s2 => { const m = normSbd(s2.sbd).padStart(6, '0'); return m.length === 6 ? m.slice(0, 4) : ''; }))];
      const hint = guess.length === 1 && /^1[0-2]\d\d$/.test(guess[0]) ? ` – số báo danh của các em là khối ${guess[0].slice(0, 2)}, lớp số ${+guess[0].slice(2)}` : '';
      const nw = (prompt(`Tên lớp đúng cho ${ss.length} học sinh này (ví dụ 11B12)${hint}:`, act === 'cls-ren' && isClassName(from[0]) ? from[0] : '') || '').trim().toUpperCase().replace(/\s+/g, '');
      if (!nw) return;
      if (!isClassName(nw)) return toast('Tên lớp chưa đúng dạng (ví dụ 11B12, 12A05)');
      ss.forEach(s2 => { s2.cls = nw; });
      for (const c of from) if (S.set[LOP + c.toUpperCase()]) delete S.set[LOP + c.toUpperCase()];
      save(); saveClassesFrom(b.students.filter(s2 => s2.cls === nw)); render(); toast(`Đã chuyển ${ss.length} học sinh sang lớp ${nw} và lưu lớp cố định ${nw}`, 4500);
    }
    else if (act === 'cls-delbad' || act === 'cls-del') {
      const from = act === 'cls-del' ? [t.dataset.cls] : [...new Set(b.students.map(s2 => String(s2.cls || '').trim()))].filter(c => c && !isClassName(c));
      const n = b.students.filter(s2 => from.includes(String(s2.cls || '').trim())).length;
      if (!n || !confirm(`Xoá ${n} học sinh ${act === 'cls-del' ? 'lớp ' + from[0] : 'có tên lớp bị nhầm'} khỏi danh sách của đợt này? Bài đã chấm không bị xoá.`)) return;
      b.students = b.students.filter(s2 => !from.includes(String(s2.cls || '').trim()));
      save(); render(); toast(`Đã xoá ${n} học sinh khỏi danh sách đợt`);
    }
    else if (act === 'lop-save') { const lops = saveClassesFrom(b.students); render(); toast(lops.length ? 'Đã lưu lớp cố định: ' + lops.join(', ') : 'Danh sách chưa ghi lớp – không lưu được'); }
    else if (act === 'rs-ok') rsApply([id]);
    else if (act === 'rs-okall') rsApply('two');
    else if (act === 'movepapers') openMovePapers();
    else if (act === 'printscores') printScores();
    else if (act === 'phieucham') phieuCham();
    else if (act === 'bulkphach') bulkPhach();
    else if (act === 'exportlist') exportList(t.dataset.cls);
    else if (act === 'printlist') printList(t.dataset.cls);
    else if (act === 'keytab') { keyIdx = +t.dataset.i; render(); }
    else if (act === 'addkey') {
      let c = 101;
      while (c <= 999 && keyFor(b, String(c))) c++;
      if (c > 999) return toast('Hãy nhập mã đề còn trống từ 000 đến 100 qua tệp Excel.');
      const code = isBgd(b) ? String(c).padStart(4, '0') : String(c);
      b.keys[code] = emptyKey(b); save(); keyIdx = Object.keys(b.keys).sort().indexOf(code); render();
    }
    else if (act === 'delkey') { const c = Object.keys(b.keys).sort()[keyIdx]; if (confirm(`Xoá đáp án đề ${c}?`)) { delete b.keys[c]; keyIdx = 0; save(); render(); } }
    else if (act === 'clearkeys') { if (confirm('Xoá tất cả mã đề và đáp án của đợt này?')) { b.keys = {}; keyIdx = 0; save(); render(); } }
    else if (act === 'keytpl') { if (!window.XLSX) return toast('Chưa tải được thư viện Excel'); keyTemplate(); }
    else if (act === 'stugentpl') {
      if (!window.XLSX) return toast('Chưa tải được thư viện Excel');
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['STT', 'Họ và tên', 'Lớp'], [1, 'Nguyễn Văn An', '12A11'], [2, 'Trần Thị Bình', '12A11'], [3, 'Lê Minh Châu', '12A11']]), 'Danh sach');
      download(wb, 'mau_danh_sach_tao_SBD.xlsx');
    }
    else if (act === 'sbdxlsx') exportSbdXlsx();
    else if (act === 'sbdpdf') printSbdList();
    else if (act === 'stutpl') {
      if (!window.XLSX) return toast('Chưa tải được thư viện Excel');
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Số báo danh', 'Họ và tên', 'Lớp'], ['1', 'Nguyễn Văn A', '12A05'], ['2', 'Trần Thị B', '12A05']]), 'Danh sach');
      download(wb, 'mau_danh_sach_thi_sinh.xlsx');
    }
    else if (act === 'stupaste') {
      const rows = $('#stuPaste').value.split(/\r?\n/).map(l => l.split(/\t|;/));
      const n = addStudents(rows), lops = saveClassesFrom(B().students); toast(`Đã thêm/cập nhật ${n} thí sinh` + (lops.length ? ` – đã lưu lớp cố định: ${lops.join(', ')}` : ''), 5000); render();
    }
    else if (act === 'addstu') {
      const n = addStudents([[$('#nsSbd').value, $('#nsName').value, $('#nsCls').value]]);
      if (!n) toast('Cần nhập SBD (số) và họ tên'); render();
    }
    else if (act === 'delstu') { b.students = b.students.filter(s => s.sbd !== t.dataset.sbd); save(); render(); }
    else if (act === 'clearstu') { if (confirm('Xoá cả danh sách thí sinh của đợt này?')) { b.students = []; save(); render(); } }
  });

  document.addEventListener('change', async e => {
    const t = e.target; if (t.closest('.modal')) return;
    const b = B();
    if (t.dataset.file) {
      const files = [...t.files]; t.value = ''; if (!files.length) return;
      if (t.dataset.file === 'one' || t.dataset.file === 'many') return handleFiles(files);
      try {
        const rows = await readTable(files[0]);
        if (b !== B() || view !== 'batch') return;
        if (t.dataset.file === 'key') {
          const ks = parseKeyRows(rows); const cs = Object.keys(ks);
          if (!cs.length) throw new Error('Không đọc được mã đề nào');
          for (const c of cs) {
            for (const old of Object.keys(b.keys)) if (old !== c && Number(old) === Number(c)) delete b.keys[old];
            b.keys[c] = ks[c];
          }
          save(); keyIdx = 0;
          toast(`Đã nhập ${cs.length} mã đề: ${cs.join(', ')}`, 4000);
        } else if (t.dataset.file === 'stugen') {
          const r = genSbdFromRows(rows, ($('#sbdStart') || {}).value, ($('#sbdMode') || {}).value || 'class');
          const lops = saveClassesFrom(B().students);
          toast((r.added ? `Đã tạo SBD cho ${r.added} học sinh (${r.first} → ${r.last})` + (r.kept ? `, giữ nguyên ${r.kept} em đã có` : '') + '. Bấm “In / lưu PDF danh sách SBD” để gửi cho học sinh.' : `Tất cả ${r.kept} học sinh đã có SBD`) + (lops.length ? ` Đã lưu lớp cố định: ${lops.join(', ')}.` : ''), 7000);
        } else if (t.dataset.file === 'stu') {
          const n = addStudents(rows), lops = saveClassesFrom(B().students);
          toast(`Đã nhập ${n} thí sinh` + (lops.length ? ` – đã lưu lớp cố định: ${lops.join(', ')}` : ''), 5000);
        }
        render();
      } catch (err) { toast('Lỗi: ' + err.message, 5000); }
      return;
    }
    if (t.id === 'sbdMode') { $('#sbdStartBox').classList.toggle('hidden', t.value !== 'seq'); return; }
    if (t.dataset.cfg in NMAX) { b.cfg[t.dataset.cfg] = Math.min(nmaxOf(b)[t.dataset.cfg], Math.max(0, parseInt(t.value, 10) || 0)); save(); render(); return; }
    if (t.dataset.idcols !== undefined) { b.cfg.idCols = t.value; save(); render(); toast('Bảng điểm ghi theo: ' + ID_MODES[t.value]); return; }
    if (t.dataset.sheet !== undefined) {
      if (RES.some(r => r.batchId === b.id)) { toast('Đợt đã có bài chấm – tạo đợt mới để dùng loại phiếu khác'); render(); return; }
      b.cfg.sheet = t.value;
      for (const p of ['n1', 'n2', 'n3']) b.cfg[p] = Math.min(nmaxOf(b)[p], nPart(b, p));
      Object.values(b.keys).forEach(k => padKey(b, k));
      save(); render(); toast('Đã đổi loại phiếu: ' + SHEET_NAME[sheetOf(b)]); return;
    }
    if (t.dataset.cfg) {
      const field = t.dataset.cfg;
      const points = Number(t.value);
      if (field !== 'p2mode' && (!Number.isFinite(points) || points < 0 || (field === 'tlMax' && points > 10))) {
        toast('Điểm tối đa phải nằm trong khoảng cho phép');
        t.value = b.cfg[field] ?? '';
        return;
      }
      b.cfg[field] = field === 'p2mode' ? t.value : points;
      save(); render(); return;
    }
    if (t.dataset.set === 'thr') { S.set.thr = +t.value; save('set'); return; }
    if (t.dataset.reviewOnly !== undefined) { reviewOnly = t.checked; render(); return; }
    if (t.dataset.rsall !== undefined) { rsAll = t.checked; render(); return; }
    if (t.dataset.sort !== undefined) { resSort = t.value; render(); return; }
    if (t.dataset.k3 !== undefined) {
      const k = b.keys[Object.keys(b.keys).sort()[keyIdx]], q = +t.dataset.k3, v = n2(t.value);
      if (v && (!DECIMAL.test(v) || !Number.isFinite(+v))) { toast('Đáp án Phần III phải là số'); t.value = k.p3[q]; return; }
      k.p3[q] = p3Val(v); t.value = k.p3[q]; save(); $('#keyNotices').innerHTML = keyNotices(b); return;
    }
    if (t.dataset.kcode !== undefined) {
      const codes = Object.keys(b.keys).sort(), old = codes[keyIdx], nw = cleanMade(t.value);
      if (!nw || nw === old) { if (!nw) toast('Mã đề phải có từ 1 đến 4 chữ số'); t.value = old; return; }
      if (Object.keys(b.keys).some(c => c !== old && Number(c) === Number(nw))) { toast('Mã đề này đã có'); t.value = old; return; }
      b.keys[nw] = b.keys[old]; delete b.keys[old]; keyIdx = Object.keys(b.keys).sort().indexOf(nw); save(); render(); return;
    }
    if (t.dataset.quick) {
      const k = b.keys[Object.keys(b.keys).sort()[keyIdx]], v = t.value;
      if (t.dataset.quick === 'p1') {
        const answers = v.toUpperCase().replace(/[\s,;]+/g, '');
        if (!/^[ABCD]*$/.test(answers) || answers.length > nums(b).n1) {
          toast(`Chỉ dùng A–D và nhập tối đa ${nums(b).n1} đáp án Phần I`);
          return;
        }
        [...answers].forEach((x, i) => k.p1[i] = x);
      }
      else {
        try {
          const parts = v.trim().split(/[\s,;]+/).filter(Boolean);
          if (parts.length > nums(b).n2) throw new Error(`Phần II chỉ có ${nums(b).n2} câu`);
          parts.map(normP2).forEach((row, i) => { k.p2[i] = row; });
        } catch (e) { toast(e.message); return; }
      }
      save(); render(); return;
    }
    if (t.dataset.edit && lastResult && lastResult.rec && t.closest('#lastBox')) { const r = lastResult.rec; r[t.dataset.edit] = t.value.trim(); if (r.hwFix) delete r.hwFix[t.dataset.edit]; commitResult(r); render(); }
    if (t.dataset.pick && t.value && lastResult && lastResult.rec && t.closest('#lastBox')) { const r = lastResult.rec; r[t.dataset.pick] = t.dataset.pick === 'sbd' ? fitCode(t.value, layOfRec(r).structure.sbd) : t.value; if (r.hwFix) delete r.hwFix[t.dataset.pick]; commitResult(r); render(); }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.set === 'thr') { const v = $('#thrv'); if (v) v.textContent = Math.round(t.value * 100) + '%'; }
    if (t.dataset.filter !== undefined) {
      stuFilter = t.value; const pos = t.selectionStart; render();
      const n = document.querySelector('[data-filter]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
    }
  });
  $('#fab').addEventListener('click', () => openNewBatch());

  // ---------------- cài app lên máy (Windows / Android / iPhone) ----------------
  let installEvt = null;
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function installHTML() {
    if (isStandalone() || location.protocol === 'file:') return '';
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const guide = ios
      ? 'Trên iPhone/iPad (Safari): bấm nút <b>Chia sẻ</b> ⬆ → <b>Thêm vào MH chính</b>.'
      : 'Mở link app bằng <b>Edge</b> hoặc <b>Chrome</b>, bấm biểu tượng cài đặt ⊕ ở cuối thanh địa chỉ; hoặc vào menu <b>⋯</b> → <b>Ứng dụng</b> → <b>Cài đặt trang này dưới dạng ứng dụng</b>.';
    return `<div class="card"><h2>💻 Cài app vào máy</h2><div class="mute">Cài một lần là có biểu tượng <b>Chấm TN</b> trên màn hình và menu Start, mở ra trong cửa sổ riêng như phần mềm bình thường. Dữ liệu và tài khoản vẫn giữ nguyên.</div>
      ${installEvt ? '<div style="margin-top:10px"><button class="btn pri full" data-act="install">💻 Cài app vào máy này</button></div>' : `<div class="mute" style="margin-top:8px;font-size:calc(13px * var(--fz))">${guide}</div>`}</div>`;
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; header(); if (view === 'home') render(); });
  window.addEventListener('appinstalled', () => { installEvt = null; header(); toast('Đã cài xong. Lần sau mở app từ biểu tượng “Chấm TN” trên màn hình hoặc menu Start.', 6000); if (view === 'home') render(); });
  // Tự cập nhật: kiểm tra bản mới mỗi khi mở lại app; có bản mới thì tải lại trang (khi không đang chấm/sửa)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadCtl = !!navigator.serviceWorker.controller;
    let reloading = false, pendingReload = false;
    const tryReload = () => {
      if (reloading) return;
      if ($('#cam') || document.querySelector('.modal')) { pendingReload = true; return; }
      reloading = true; location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl) tryReload(); });
    navigator.serviceWorker.register('/sw.js').then(reg => {
      const check = () => reg.update().catch(() => { });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { check(); if (pendingReload) tryReload(); } });
      setInterval(() => { if (pendingReload) tryReload(); }, 5000);
    }).catch(() => { });
  }

  // ---- nhập điểm tự luận ----
  function updateResultTotal(container, rec, batch) {
    if (!container || !rec) return;
    const card = container.querySelector('.score-big'), notice = container.querySelector('[data-tl-notice]');
    const gradeNow = grade(rec, batch);
    if (card && gradeNow.has) card.innerHTML = `${fmt(gradeNow.total)}<small>/${fmt(gradeNow.max)}</small>`;
    if (notice) notice.hidden = !gradeNow.tlMissing;
  }
  document.addEventListener('change', e => {
    const t = e.target; if (!t.matches || !t.matches('[data-tl]')) return;
    const b = B(); if (!b) return;
    const sbd = tlKey(t.dataset.tl); if (!sbd) return;
    const raw = t.value.trim().replace(',', '.');
    b.tl ||= {};
    if (raw === '') delete b.tl[sbd];
    else {
      const v = Number(raw);
      if (!DECIMAL.test(raw) || !Number.isFinite(v) || v < 0 || v > tlMax(b)) { toast(`Điểm tự luận phải từ 0 đến ${fmt(tlMax(b))}`); t.value = tlOf(b, sbd) != null ? fmt(tlOf(b, sbd)) : ''; return; }
      b.tl[sbd] = round2(v); t.value = fmt(b.tl[sbd]);
    }
    save();
    // cập nhật điểm cả bài trên dòng đó mà không vẽ lại cả trang (giữ con trỏ khi nhập liên tục)
    const row = t.closest('.stu');
    if (row) {
      const group = paperGroups(b, RES).get(sbd), r = group?.paper, status = scoreStatus(b, r, group);
      row.querySelector('.pt').textContent = r && !status ? fmt(grade(r, b).total) : '—';
      const label = row.querySelector('[data-stu-status]');
      if (label) { label.textContent = status; label.hidden = !status; }
    }
    const context = t.closest('#detBody, #lastBox');
    if (context) {
      const rec = context.dataset.rec ? RES.find(r => r.id === context.dataset.rec) : lastResult?.rec;
      updateResultTotal(context, rec, b);
    }
  });
  document.addEventListener('keydown', e => {
    const t = e.target; if (e.key !== 'Enter' || !t.matches || !t.matches('.tlin')) return;
    e.preventDefault(); t.blur();
    const all = [...document.querySelectorAll('.tlin')], i = all.indexOf(t);
    if (all[i + 1]) all[i + 1].focus();
  });

  // ---- chuyển đợt chấm giữa các máy bằng tệp (không cần tài khoản) ----
  const blobToDataUrl = b => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => no(fr.error); fr.readAsDataURL(b); });
  const dataUrlToBlob = async u => (await fetch(u)).blob();
  async function openTransferOut(id) {
    const b = S.batches.find(x => x.id === id); if (!b) return;
    const recs = (await resOfBatch(id)) || [];
    modal('Chuyển đợt chấm sang máy khác', `<div class="card"><b>${esc(b.name)}</b>
      <div class="mute" style="margin-top:4px">${Object.keys(b.keys).length} mã đề · ${b.students.length} thí sinh · ${recs.length} bài đã chấm</div>
      <label class="toggle" style="margin-top:10px"><input type="checkbox" id="xoRes" ${recs.length ? 'checked' : 'disabled'}> Kèm các bài đã chấm (điểm, bài làm)</label>
      <label class="toggle" style="margin-top:6px"><input type="checkbox" id="xoImg" ${recs.length ? '' : 'disabled'}> Kèm ảnh phiếu (tệp lớn hơn, khoảng 0,15 MB/bài)</label>
      <div class="mute" style="font-size:calc(12.5px * var(--fz));margin-top:8px">Thường dùng: <b>trước khi chấm</b> – soạn đáp án, danh sách trên máy tính rồi chuyển sang điện thoại (không cần kèm bài). <b>Sau khi chấm</b> – chuyển ngược về máy tính, chọn kèm bài đã chấm (và ảnh nếu cần).</div>
      <button class="btn pri full" id="xoGo" style="margin-top:12px">📤 Tạo tệp và gửi</button>
      <div class="mute" style="font-size:calc(12.5px * var(--fz));margin-top:8px">Trên điện thoại sẽ hiện bảng chia sẻ để gửi qua Zalo, Messenger, email… Trên máy tính tệp được tải về thư mục Tải xuống.</div></div>`, (mb, close) => {
      mb.querySelector('#xoGo').onclick = async () => {
        const btn = mb.querySelector('#xoGo'); btn.disabled = true; btn.textContent = 'Đang tạo tệp…';
        try {
          const withRes = mb.querySelector('#xoRes').checked, withImg = withRes && mb.querySelector('#xoImg').checked;
          const pack = { app: 'cham-tn-pdl', kind: 'batch', v: 1, exported: Date.now(), batch: structuredClone({ id: b.id, name: b.name, created: b.created, upd: b.upd, keys: b.keys, students: b.students, cfg: b.cfg, official: b.official || {}, tl: b.tl || {} }), results: [] };
          if (withRes) for (const r of recs) {
            const { img, imgUrl, synced, ...pub } = r;
            const o = structuredClone(pub);
            if (withImg && img) o.imgData = await blobToDataUrl(img);
            pack.results.push(o);
          }
          const name = `chuyen_${b.name.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 50)}.json`;
          const file = new File([JSON.stringify(pack)], name, { type: 'application/json' });
          let shared = false;
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file], title: 'Đợt chấm: ' + b.name }); shared = true; }
            catch (e) { if (e.name === 'AbortError') { btn.disabled = false; btn.textContent = '📤 Tạo tệp và gửi'; return; } }
          }
          if (!shared) {
            const url = URL.createObjectURL(file), a = document.createElement('a');
            a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
          }
          close(); toast(shared ? 'Đã gửi tệp đợt chấm' : `Đã tải tệp ${name}. Gửi tệp này sang máy kia rồi bấm “Nhận đợt chấm từ tệp”.`, 6000);
        } catch (e) { btn.disabled = false; btn.textContent = '📤 Tạo tệp và gửi'; toast('Không tạo được tệp: ' + e.message, 5000); }
      };
    });
  }
  async function importTransfer(file) {
    let pack;
    try { pack = JSON.parse(await file.text()); } catch (e) { return toast('Tệp không đúng định dạng đợt chấm', 5000); }
    if (!pack || pack.app !== 'cham-tn-pdl' || pack.kind !== 'batch' || !pack.batch?.id) return toast('Đây không phải tệp chuyển đợt chấm của app Chấm TN', 5000);
    const nb = pack.batch, recs = Array.isArray(pack.results) ? pack.results : [];
    let b = S.batches.find(x => x.id === nb.id);
    if (b) {
      if (!confirm(`Máy này đã có đợt “${b.name}”. Cập nhật đáp án, danh sách, cài đặt điểm theo tệp và thêm ${recs.length} bài đã chấm chưa có?`)) return;
      Object.assign(b.keys, nb.keys || {});
      const bySbd = new Map(b.students.map(s => [normSbd(s.sbd) || s.sbd, s]));
      for (const s of nb.students || []) bySbd.set(normSbd(s.sbd) || s.sbd, s);
      b.students = [...bySbd.values()].sort((a, c) => (+normSbd(a.sbd) || 0) - (+normSbd(c.sbd) || 0));
      b.cfg = Object.assign({}, b.cfg, nb.cfg || {});
      b.official = Object.assign({}, b.official || {}, nb.official || {});
      b.tl = Object.assign({}, b.tl || {}, nb.tl || {});
      b.upd = Date.now();
    } else {
      b = { id: nb.id, name: nb.name || 'Đợt nhận từ máy khác', created: nb.created || Date.now(), upd: Date.now(), keys: nb.keys || {}, students: nb.students || [], cfg: nb.cfg || { pts1: 0.25, pts2: 1, pts3: 0.5, p2mode: 'qc' }, official: nb.official || {}, tl: nb.tl || {} };
      S.deleted = (S.deleted || []).filter(x => x !== b.id);
      S.batches.unshift(b);
    }
    const have = new Set(((await resOfBatch(b.id)) || []).map(r => r.id));
    let added = 0;
    for (const o of recs) {
      if (!o || !o.id || have.has(o.id) || !Array.isArray(o.p1) || !Array.isArray(o.p2) || !Array.isArray(o.p3)) continue;
      const { imgData, ...r } = o;
      r.batchId = b.id; r.synced = false;
      if (typeof imgData === 'string' && imgData.startsWith('data:image/')) { try { r.img = await dataUrlToBlob(imgData); } catch (e) { } }
      await resPut(r); added++;
      if (cloudOn()) syncRec(r);
    }
    if (added) noteGraded(b.id, Date.now());
    await save();
    render();
    toast(`Đã nhận đợt “${b.name}”: ${Object.keys(b.keys).length} mã đề, ${b.students.length} thí sinh` + (recs.length ? `, thêm ${added} bài đã chấm` : '') + '.', 6000);
  }
  document.addEventListener('change', e => {
    const t = e.target; if (!t.matches || !t.matches('[data-imp="batch"]')) return;
    const f = t.files && t.files[0]; t.value = ''; if (f) importTransfer(f);
  });

  // ---------------- khởi động ----------------
  const hashCode = codeFromText(location.hash);
  if (hashCode) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
  (async () => {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    if (hashCode) setTimeout(() => { if (cloudOn()) toast('Máy này đã đăng nhập rồi.'); else loginWithCode(hashCode); }, 400);
    const fileMode = location.protocol === 'file:';
    try {
      if (cloudOn() && !fileMode) {
        await openDB(dbNameFor(CL.user.email)); await loadLocal(); view = 'home'; render();
        api('auth', 'POST', { action: 'me' }).then(r => { CL.user = r.user; LS.set('tn_user', JSON.stringify(r.user)); header(); }).catch(authFail);
        await pullState(); syncAll();
      } else if (LS.get('tn_mode') === 'local' || fileMode) {
        await openDB('cham-tn-pdl'); await loadLocal(); view = 'home'; render();
      } else { view = 'login'; render(); }
    } catch (e) { toast('Không mở được bộ nhớ trình duyệt: ' + e.message, 6000); render(); }
  })();
  window.addEventListener('online', () => { if (cloudOn()) { pullState(); syncAll(); } });
  // Đồng bộ tiết kiệm (gói Redis miễn phí 500.000 lệnh/tháng):
  // - tự kiểm tra thay đổi 5 phút/lần khi app đang mở trên màn hình (trước đây 30 giây/lần)
  // - khi quay lại app thì kiểm tra ngay, nhưng không quá 1 lần/phút
  // - bài vừa chấm vẫn gửi lên ngay; bấm dòng trạng thái dưới tên app để đồng bộ tức thì
  let lastPull = Date.now();
  const autoPull = (minGap) => {
    if (!cloudOn() || view === 'login' || document.visibilityState !== 'visible' || $('#cam')) return;
    if (Date.now() - lastPull < minGap) return;
    lastPull = Date.now(); pullState(); if (CL.pend) syncAll();
  };
  setInterval(() => autoPull(5 * 60000 - 5000), 60000);
  document.addEventListener('visibilitychange', () => autoPull(60000));
  window.__app = { grade, parseKeyRows, get S() { return S; }, get RES() { return RES; }, CL, mergeState };
})();
