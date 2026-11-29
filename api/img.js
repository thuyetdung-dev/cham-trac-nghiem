// Trả ảnh phiếu (kho Blob để Private) cho đúng giáo viên đã chấm bài đó
import { auth, httpErr, blobGet, uidOf } from './_lib.js';

export default async function (req, res) {
  try {
    if (req.method !== 'GET') throw httpErr(405, 'Phương thức không hợp lệ');
    const me = await auth(req);
    const u = String(new URL(req.url, 'http://x').searchParams.get('u') || '');
    let path = '';
    try { path = decodeURIComponent(new URL(u, 'http://x').pathname); } catch (e) { }
    // chỉ cho xem ảnh trong thư mục của chính tài khoản này
    const own = path.startsWith('/phieu/' + me.uid + '/') || path.includes('/mockblob/phieu/' + me.uid + '/');
    if (!own) throw httpErr(403, 'Không có quyền xem ảnh này');
    if (!u.startsWith('http') || (!/\.blob\.vercel-storage\.com$/.test(new URL(u).hostname) && !u.includes('/mockblob/'))) throw httpErr(400, 'Đường dẫn ảnh không hợp lệ');
    const r = await blobGet(u);
    if (!r) throw httpErr(404, 'Không tìm thấy ảnh');
    res.statusCode = 200;
    res.setHeader('Content-Type', r.type);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(r.buf);
  } catch (e) {
    res.statusCode = e.status || 500; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    if (!e.status) console.error(e);
    res.end(JSON.stringify({ error: e.status ? e.message : 'Lỗi máy chủ: ' + e.message }));
  }
}
