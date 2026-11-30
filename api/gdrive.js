// Lấy ảnh phiếu từ Google Drive (thư mục / tệp đã chia sẻ "Bất kỳ ai có đường liên kết").
// Trình duyệt không đọc trực tiếp được ảnh Drive (Google không cho phép CORS) nên đi qua đây.
//   GET /api/gdrive?folder=ID  → { name, files:[{id,name}], folders:[{id,name}] }
//   GET /api/gdrive?file=ID    → nội dung ảnh (JPEG, cạnh dài ~2400px)
import { redis, httpErr } from './_lib.js';

const BASE = process.env.GDRIVE_TEST_BASE || 'https://drive.google.com';
const ID = /^[A-Za-z0-9_-]{10,120}$/;
const MAX = 4 * 1024 * 1024;  // Vercel giới hạn phản hồi ~4,5 MB
const IMG_EXT = /\.(jpe?g|png|heic|heif|webp|bmp|gif|tiff?)$/i;

const unesc = s => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).trim();

async function limit(req) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  try {
    const k = 'rlgd:' + ip, n = await redis('INCR', k);
    if (n === 1) await redis('EXPIRE', k, 600);
    if (n > 1500) throw httpErr(429, 'Lấy quá nhiều ảnh trong thời gian ngắn. Đợi 10 phút rồi thử lại.');
  } catch (e) { if (e.status) throw e; }   // không có Redis thì bỏ qua giới hạn
}

export function parseFolder(html) {
  const files = [], folders = [], seen = new Set();
  const parts = html.split(/class="flip-entry"/).slice(1);
  for (const p of parts) {
    const id = (p.match(/id="entry-([A-Za-z0-9_-]+)"/) || [])[1];
    if (!id || seen.has(id)) continue; seen.add(id);
    const name = unesc((p.match(/class="flip-entry-title"[^>]*>([^<]*)</) || [])[1]) || id;
    if (/\/drive\/(u\/\d+\/)?folders\//.test(p) && !/\/file\/d\//.test(p)) folders.push({ id, name });
    else if (IMG_EXT.test(name) || !/\.[a-z0-9]{2,5}$/i.test(name)) files.push({ id, name });
  }
  const title = unesc((html.match(/<title>([^<]*)<\/title>/) || [])[1]);
  const coll = new Intl.Collator('vi', { numeric: true });
  files.sort((a, b) => coll.compare(a.name, b.name)); folders.sort((a, b) => coll.compare(a.name, b.name));
  return { name: title, files, folders };
}

async function getImage(id) {
  const tries = [`${BASE}/thumbnail?id=${id}&sz=w2400`, `${BASE.replace('drive.google.com', 'drive.usercontent.google.com')}/download?id=${id}&export=download`];
  for (const u of tries) {
    try {
      const r = await fetch(u, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 ChamTN' } });
      const type = (r.headers.get('content-type') || '').split(';')[0];
      if (!r.ok || !/^image\/(jpeg|png|webp|gif|bmp|heic|heif)$/.test(type)) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX || buf.length < 1000) continue;
      return { buf, type };
    } catch (_) { }
  }
  return null;
}

export default async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, msg) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify({ error: msg })); };
  try {
    if (req.method !== 'GET') return fail(405, 'Phương thức không hợp lệ');
    const q = new URL(req.url, 'http://x').searchParams;
    const folder = q.get('folder'), file = q.get('file');
    await limit(req);
    if (folder) {
      if (!ID.test(folder)) return fail(400, 'Link thư mục không hợp lệ');
      const r = await fetch(`${BASE}/embeddedfolderview?id=${folder}`, { headers: { 'User-Agent': 'Mozilla/5.0 ChamTN', 'Accept-Language': 'vi' } });
      const html = r.ok ? await r.text() : '';
      if (!r.ok || !/flip-entry|flip-list/.test(html))
        return fail(403, 'Không mở được thư mục. Thầy cô kiểm tra lại link, và trong Drive chọn Chia sẻ → "Bất kỳ ai có đường liên kết" → Người xem.');
      res.statusCode = 200; res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(JSON.stringify(parseFolder(html)));
    }
    if (file) {
      if (!ID.test(file)) return fail(400, 'Link ảnh không hợp lệ');
      const im = await getImage(file);
      if (!im) return fail(404, 'Không tải được ảnh – ảnh chưa chia sẻ công khai, không phải ảnh, hoặc quá lớn.');
      res.statusCode = 200; res.setHeader('Content-Type', im.type); res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');
      return res.end(im.buf);
    }
    return fail(400, 'Thiếu link Drive');
  } catch (e) {
    if (!e.status) console.error(e);
    return fail(e.status || 500, e.status ? e.message : 'Lỗi máy chủ');
  }
}
