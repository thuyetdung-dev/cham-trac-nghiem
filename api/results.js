// Bài đã chấm, lưu theo từng đợt
import { redis, handler, httpErr, auth, readBody, blobDel, ownsBlob } from './_lib.js';

const textArray = (a, n) => Array.isArray(a) && a.length === n && a.every(v => typeof v === 'string');
// phiếu in từ app: 12 · 4 · 6; phiếu của Bộ GD&ĐT (lay = 'bgd', mẫu 2025 'bgd25'): 40 · 8 · 6
// (trước đây thiếu 'bgd25' nên máy chủ từ chối mọi bài chấm trên phiếu Bộ 2025 → lỗi đồng bộ, ảnh bị tải lên lặp lại)
const BIG40 = new Set(['bgd', 'bgd25']), LAYS = new Set([undefined, 'bgd', 'bgd25', 'std4', 'std4p']);
const shapeOk = r => {
  const [n1, n2, n3] = BIG40.has(r.lay) ? [40, 8, 6] : [12, 4, 6];
  return LAYS.has(r.lay) && textArray(r.p1, n1) && textArray(r.p3, n3) &&
    Array.isArray(r.p2) && r.p2.length === n2 && r.p2.every(row => textArray(row, 4));
};
const okId = s => /^[a-z0-9]{4,40}$/i.test(String(s || ''));
export default handler(async (req) => {
  const me = await auth(req);
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET') {
    const batch = url.searchParams.get('batch');
    if (!okId(batch)) throw httpErr(400, 'Thiếu mã đợt');
    const a = await redis('HGETALL', `r:${me.uid}:${batch}`), list = [];
    for (let i = 0; i < a.length; i += 2) list.push(JSON.parse(a[i + 1]));
    return { results: list };
  }
  const b = await readBody(req);
  if (!okId(b.batch)) throw httpErr(400, 'Thiếu mã đợt');
  const key = `r:${me.uid}:${b.batch}`;
  if (req.method === 'POST') {
    const r = b.rec;
    if (!r || !okId(r.id) || r.batchId !== b.batch || !Number.isFinite(r.time) ||
        !shapeOk(r) ||
        typeof r.sbd !== 'string' || typeof r.made !== 'string') throw httpErr(400, 'Bài chấm không hợp lệ');
    if (r.imgUrl && !ownsBlob(r.imgUrl, me.uid)) throw httpErr(400, 'Đường dẫn ảnh phiếu không hợp lệ');
    const s = JSON.stringify(r);
    if (s.length > 60000) throw httpErr(413, 'Bài chấm quá lớn');
    await redis('HSET', key, r.id, s);
    return { ok: true };
  }
  if (req.method === 'DELETE') {
    const a = await redis('HGETALL', key), ids = b.all ? null : new Set([].concat(b.id || []));
    const del = [];
    for (let i = 0; i < a.length; i += 2) if (!ids || ids.has(a[i])) { del.push(a[i]); try { const u = JSON.parse(a[i + 1]).imgUrl; if (ownsBlob(u, me.uid)) await blobDel(u); } catch (e) { } }
    if (del.length) await redis('HDEL', key, ...del);
    return { deleted: del.length };
  }
  throw httpErr(405, 'Phương thức không hợp lệ');
});
