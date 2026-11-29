// Trả ảnh phiếu (kho Blob để Private) cho đúng giáo viên đã chấm bài đó
import { auth, httpErr, blobGet, ownsBlob } from './_lib.js';

export default async function (req, res) {
  try {
    if (req.method !== 'GET') throw httpErr(405, 'Phương thức không hợp lệ');
    const me = await auth(req);
    const u = String(new URL(req.url, 'http://x').searchParams.get('u') || '');
    if (!ownsBlob(u, me.uid)) throw httpErr(403, 'Không có quyền xem ảnh này');
    const r = await blobGet(u);
    if (!r) throw httpErr(404, 'Không tìm thấy ảnh');
    res.statusCode = 200;
    res.setHeader('Content-Type', r.type);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(r.buf);
  } catch (e) {
    res.statusCode = e.status || 500; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    if (!e.status) console.error(e);
    res.end(JSON.stringify({ error: e.status ? e.message : 'Lỗi máy chủ' }));
  }
}
