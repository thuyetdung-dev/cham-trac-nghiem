// Đăng ký / đăng nhập / đổi mật khẩu / quản trị đặt lại mật khẩu
import { redis, handler, httpErr, normEmail, hashPw, checkPw, newSession, auth, isAdmin, readBody } from './_lib.js';

const okEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const pub = (email, u) => ({ email, name: u.name, admin: isAdmin(email) });
const getUser = async email => { const s = await redis('GET', 'user:' + email); return s ? JSON.parse(s) : null; };

export default handler(async (req) => {
  if (req.method !== 'POST') throw httpErr(405, 'Phương thức không hợp lệ');
  const b = await readBody(req);
  const act = b.action, email = normEmail(b.email);

  if (act === 'register') {
    const code = String(process.env.MA_MOI || '').trim();
    if (!code) throw httpErr(403, 'Tổ trưởng chưa đặt mã mời (MA_MOI) trên Vercel nên chưa đăng ký được.');
    if (String(b.invite || '').trim().toUpperCase() !== code.toUpperCase()) throw httpErr(403, 'Mã mời chưa đúng. Hỏi tổ trưởng để lấy mã.');
    if (!okEmail(email)) throw httpErr(400, 'Email chưa đúng định dạng');
    if (String(b.password || '').length < 6) throw httpErr(400, 'Mật khẩu cần ít nhất 6 ký tự');
    const name = String(b.name || '').trim().slice(0, 80);
    if (!name) throw httpErr(400, 'Nhập họ và tên');
    if (await getUser(email)) throw httpErr(409, 'Email này đã có tài khoản – hãy đăng nhập');
    const u = { name, ...hashPw(b.password), created: Date.now() };
    await redis('SET', 'user:' + email, JSON.stringify(u));
    await redis('HSET', 'users', email, name);
    return { token: await newSession(email), user: pub(email, u) };
  }

  if (act === 'login') {
    const rk = 'rl:' + email, n = await redis('INCR', rk);
    if (n === 1) await redis('EXPIRE', rk, 900);
    if (n > 10) throw httpErr(429, 'Sai mật khẩu quá nhiều lần. Thử lại sau 15 phút.');
    const u = await getUser(email);
    if (!u || !checkPw(b.password || '', u)) throw httpErr(401, 'Email hoặc mật khẩu chưa đúng.');
    await redis('DEL', rk);
    return { token: await newSession(email), user: pub(email, u) };
  }

  const me = await auth(req);
  const u = await getUser(me.email);
  if (!u) throw httpErr(401, 'Tài khoản không còn tồn tại');

  if (act === 'me') return { user: pub(me.email, u) };
  if (act === 'logout') { await redis('DEL', 'sess:' + me.tok); return { ok: true }; }
  if (act === 'changepw') {
    if (!checkPw(b.oldPassword || '', u)) throw httpErr(401, 'Mật khẩu hiện tại chưa đúng');
    if (String(b.password || '').length < 6) throw httpErr(400, 'Mật khẩu mới cần ít nhất 6 ký tự');
    Object.assign(u, hashPw(b.password)); await redis('SET', 'user:' + me.email, JSON.stringify(u));
    return { ok: true };
  }
  if (act === 'users' || act === 'resetpw') {
    if (!isAdmin(me.email)) throw httpErr(403, 'Chỉ tài khoản quản trị mới làm được việc này');
    if (act === 'users') {
      const a = await redis('HGETALL', 'users'); const list = [];
      for (let i = 0; i < a.length; i += 2) list.push({ email: a[i], name: a[i + 1] });
      return { users: list };
    }
    const t = normEmail(b.target), tu = await getUser(t);
    if (!tu) throw httpErr(404, 'Không có tài khoản ' + t);
    if (String(b.password || '').length < 6) throw httpErr(400, 'Mật khẩu mới cần ít nhất 6 ký tự');
    Object.assign(tu, hashPw(b.password)); await redis('SET', 'user:' + t, JSON.stringify(tu));
    return { ok: true };
  }
  throw httpErr(400, 'Yêu cầu không hợp lệ');
});
