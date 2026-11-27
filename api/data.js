// Dữ liệu chung của tài khoản: các đợt chấm, đáp án, danh sách, cài đặt
import { redis, handler, httpErr, auth, readBody } from './_lib.js';

export default handler(async (req) => {
  const me = await auth(req), key = 'st:' + me.uid;
  const cur = JSON.parse(await redis('GET', key) || '{"v":0,"data":null}');
  if (req.method === 'GET') return cur;
  if (req.method !== 'PUT') throw httpErr(405, 'Phương thức không hợp lệ');
  const b = await readBody(req);
  if (b.baseV !== cur.v) { const e = httpErr(409, 'Dữ liệu đã thay đổi ở thiết bị khác'); throw e; }
  const s = JSON.stringify({ v: cur.v + 1, data: b.data });
  if (s.length > 900000) throw httpErr(413, 'Dữ liệu quá lớn – hãy xoá bớt các đợt chấm cũ');
  await redis('SET', key, s);
  return { v: cur.v + 1 };
});
