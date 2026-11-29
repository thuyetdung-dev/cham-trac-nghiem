// Dữ liệu chung của tài khoản: các đợt chấm, đáp án, danh sách, cài đặt
import { redis, compareAndSet, handler, httpErr, auth, readBody } from './_lib.js';

export default handler(async (req) => {
  const me = await auth(req), key = 'st:' + me.uid;
  const raw = await redis('GET', key);
  const cur = JSON.parse(raw || '{"v":0,"data":null}');
  if (req.method === 'GET') return cur;
  if (req.method !== 'PUT') throw httpErr(405, 'Phương thức không hợp lệ');
  const b = await readBody(req);
  if (b.baseV !== cur.v) throw httpErr(409, 'Dữ liệu đã thay đổi ở thiết bị khác');
  if (!Array.isArray(b.data?.batches) || !Array.isArray(b.data?.deleted) || !b.data.set || typeof b.data.set !== 'object') {
    throw httpErr(400, 'Dữ liệu đồng bộ không hợp lệ');
  }
  const s = JSON.stringify({ v: cur.v + 1, data: b.data });
  if (Buffer.byteLength(s) > 900000) throw httpErr(413, 'Dữ liệu quá lớn – hãy xoá bớt các đợt chấm cũ');
  if (!await compareAndSet(key, raw, s)) throw httpErr(409, 'Dữ liệu đã thay đổi ở thiết bị khác');
  return { v: cur.v + 1 };
});
