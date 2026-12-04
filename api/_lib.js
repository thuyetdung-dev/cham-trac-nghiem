// Thư viện dùng chung cho các API (chạy trên Vercel Functions, Node 20+)
import crypto from 'node:crypto';

// ---------- Redis (Upstash REST) ----------
const RURL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const RTOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const MOCK = process.env.MOCK_STORE === '1';
const mem = globalThis.__memRedis || (globalThis.__memRedis = { kv: new Map(), h: new Map(), exp: new Map() });

function mockCmd([c, k, ...a]) {
  c = c.toUpperCase();
  const now = Date.now();
  if (mem.exp.has(k) && mem.exp.get(k) < now) { mem.kv.delete(k); mem.h.delete(k); mem.exp.delete(k); }
  switch (c) {
    case 'GET': return mem.kv.get(k) ?? null;
    case 'GETDEL': { const v = mem.kv.get(k) ?? null; mem.kv.delete(k); mem.exp.delete(k); return v; }
    case 'SET':
      if (a.includes('NX', 1) && mem.kv.has(k)) return null;
      mem.kv.set(k, a[0]);
      if (a[1] === 'EX') mem.exp.set(k, now + a[2] * 1000);
      else mem.exp.delete(k);
      return 'OK';
    case 'DEL': { mem.exp.delete(k); return (mem.kv.delete(k) || mem.h.delete(k)) ? 1 : 0; }
    case 'INCR': { const v = (+mem.kv.get(k) || 0) + 1; mem.kv.set(k, String(v)); return v; }
    case 'EXPIRE': mem.exp.set(k, now + a[0] * 1000); return 1;
    case 'HSET': { const m = mem.h.get(k) || new Map(); for (let i = 0; i < a.length; i += 2) m.set(a[i], a[i + 1]); mem.h.set(k, m); return 1; }
    case 'HDEL': { const m = mem.h.get(k); if (m) for (const f of a) m.delete(f); return 1; }
    case 'HGET': return mem.h.get(k)?.get(a[0]) ?? null;
    case 'HGETALL': { const m = mem.h.get(k); const out = []; if (m) for (const [f, v] of m) out.push(f, v); return out; }
    case 'HKEYS': { const m = mem.h.get(k); return m ? [...m.keys()] : []; }
    default: throw new Error('mock: ' + c);
  }
}

export async function redis(...cmd) {
  cmd = cmd.map(x => typeof x === 'number' ? String(x) : x);
  if (MOCK) return mockCmd(cmd);
  if ((!RURL || !RTOK) && process.env.REDIS_URL) return tcpCmd(cmd);   // Redis Cloud (kết nối redis://)
  if (!RURL || !RTOK) throw httpErr(503, 'Máy chủ chưa kết nối kho dữ liệu (Redis). Vào Vercel → Storage để kết nối.');
  const r = await fetch(RURL, { method: 'POST', headers: { Authorization: 'Bearer ' + RTOK }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error('Redis: ' + j.error);
  return j.result;
}

const COMPARE_AND_SET = `
local current = redis.call('GET', KEYS[1]) or ''
if current ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
return 1
`;

export async function compareAndSet(key, expected, value) {
  if (MOCK) {
    if (mockCmd(['GET', key]) !== expected) return false;
    mockCmd(['SET', key, value]);
    return true;
  }
  return (await redis('EVAL', COMPARE_AND_SET, 1, key, expected ?? '', value)) === 1;
}

let tcpConnection;
async function tcpCmd(cmd) {
  tcpConnection ??= (async () => {
    const { createClient } = await import('redis');
    const client = createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: 8000, reconnectStrategy: n => n > 2 ? new Error('Không kết nối được Redis') : 300 } });
    client.on('error', () => { });
    client.on('end', () => { tcpConnection = undefined; });
    await client.connect();
    return client;
  })().catch(err => { tcpConnection = undefined; throw err; });
  const client = await tcpConnection;
  return client.sendCommand(cmd);
}

// ---------- Ảnh (Vercel Blob) ----------
const memBlob = globalThis.__memBlob || (globalThis.__memBlob = new Map());
// Kho ảnh kết nối bằng read-write token HOẶC bằng OIDC (BLOB_STORE_ID – cách project đang dùng)
const hasBlob = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export function ownsBlob(value, uid) {
  if (typeof value !== 'string') return false;
  const path = new RegExp('^/phieu/' + uid + '/(?:[a-z0-9]+/)?[a-z0-9_-]+\\.jpg$', 'i');
  try {
    if (MOCK) {
      const url = new URL(value, 'http://localhost');
      const match = /^\/mockblob\/([^/]+)$/.exec(url.pathname);
      return !!match && path.test('/' + decodeURIComponent(match[1]));
    }
    const url = new URL(value);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password && !url.search && !url.hash &&
      /^[a-z0-9-]+\.private\.blob\.vercel-storage\.com$/i.test(url.hostname) && path.test(url.pathname);
  } catch {
    return false;
  }
}
// Kho ảnh để chế độ Private: ảnh chỉ xem được qua /api/img sau khi đăng nhập
export async function blobPut(path, buf) {
  if (MOCK) { const id = path + '-' + crypto.randomBytes(6).toString('hex') + '.jpg'; memBlob.set(id, buf); return (process.env.MOCK_BASE || '') + '/mockblob/' + encodeURIComponent(id); }
  if (!hasBlob()) throw httpErr(503, 'Máy chủ chưa kết nối kho ảnh (Blob). Vào Vercel → Storage để kết nối.');
  const { put } = await import('@vercel/blob');
  const r = await put(path + '.jpg', buf, { access: 'private', addRandomSuffix: true, contentType: 'image/jpeg' });
  return r.url;
}
export async function blobGet(url) {
  if (MOCK) { const b = memBlob.get(decodeURIComponent(url.split('/mockblob/')[1] || '')); return b ? { buf: b, type: 'image/jpeg' } : null; }
  if (!hasBlob()) throw httpErr(503, 'Máy chủ chưa kết nối kho ảnh (Blob).');
  const { get } = await import('@vercel/blob');
  const r = await get(url, { access: 'private' });
  if (!r || r.statusCode !== 200) return null;
  const chunks = []; const rd = r.stream.getReader();
  for (; ;) { const { done, value } = await rd.read(); if (done) break; chunks.push(Buffer.from(value)); }
  return { buf: Buffer.concat(chunks), type: r.blob.contentType || 'image/jpeg' };
}
export async function blobDel(url) {
  if (!url) return;
  if (MOCK) { memBlob.delete(decodeURIComponent(url.split('/mockblob/')[1] || '')); return; }
  if (!hasBlob()) return;
  try { const { del } = await import('@vercel/blob'); await del(url); } catch (e) { }
}
export const mockBlobGet = id => memBlob.get(id);

// ---------- tiện ích ----------
export function httpErr(status, msg) { const e = new Error(msg); e.status = status; return e; }
export const normEmail = e => String(e || '').trim().toLowerCase();
export const uidOf = email => crypto.createHash('sha256').update(normEmail(email)).digest('hex').slice(0, 20);

export function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  const h = crypto.pbkdf2Sync(String(pw), salt, 120000, 32, 'sha256').toString('hex');
  return { salt, h };
}
export function checkPw(pw, rec) {
  const { h } = hashPw(pw, rec.salt);
  return crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(rec.h, 'hex'));
}

const SESSION_DAYS = 90;
export async function newSession(email) {
  const tok = crypto.randomBytes(32).toString('hex');
  await redis('SET', 'sess:' + tok, normEmail(email), 'EX', SESSION_DAYS * 86400);
  return tok;
}
export async function auth(req) {
  const m = /^Bearer\s+([a-f0-9]{64})$/i.exec(req.headers.authorization || '');
  if (!m) throw httpErr(401, 'Chưa đăng nhập');
  const email = await redis('GET', 'sess:' + m[1]);
  if (!email) throw httpErr(401, 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại');
  return { email, uid: uidOf(email), tok: m[1] };
}
export const isAdmin = email => !!process.env.ADMIN_EMAIL && normEmail(email) === normEmail(process.env.ADMIN_EMAIL);

export async function readBody(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  const s = Buffer.concat(chunks).toString('utf8');
  return s ? JSON.parse(s) : {};
}

export function handler(fn) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const out = await fn(req, res);
      res.statusCode = 200; res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(out ?? { ok: true }));
    } catch (e) {
      res.statusCode = e.status || 500; res.setHeader('Content-Type', 'application/json; charset=utf-8');
      if (!e.status) console.error(e);
      res.end(JSON.stringify({ error: e.status ? e.message : 'Lỗi máy chủ' }));
    }
  };
}
