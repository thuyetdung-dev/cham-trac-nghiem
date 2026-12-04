// Tải ảnh phiếu đã chấm lên kho ảnh
import { handler, httpErr, auth, readBody, blobPut } from './_lib.js';

export default handler(async (req) => {
  if (req.method !== 'POST') throw httpErr(405, 'Phương thức không hợp lệ');
  const me = await auth(req), b = await readBody(req);
  const buf = Buffer.from(String(b.b64 || ''), 'base64');
  if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8) throw httpErr(400, 'Ảnh không hợp lệ');
  if (buf.length > 2_500_000) throw httpErr(413, 'Ảnh quá lớn');
  const id = String(b.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 40) || 'x';
  // mỗi đợt chấm một thư mục ảnh riêng: phieu/<tài khoản>/<đợt>/<bài>.jpg
  const batch = String(b.batch || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
  return { url: await blobPut(batch ? `phieu/${me.uid}/${batch}/${id}` : `phieu/${me.uid}/${id}`, buf) };
});
