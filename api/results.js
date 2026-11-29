// Bài đã chấm, lưu theo từng đợt
import { redis, handler, httpErr, auth, readBody, blobDel, ownsBlob } from './_lib.js';

const textArray = (a, n) => Array.isArray(a) && a.length === n && a.every(v => typeof v === 'string');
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
        !textArray(r.p1, 12) || !textArray(r.p3, 6) ||
        !Array.isArray(r.p2) || r.p2.length !== 4 || !r.p2.every(row => textArray(row, 4)) ||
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
