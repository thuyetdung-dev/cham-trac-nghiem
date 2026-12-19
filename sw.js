// Service worker – giúp cài app lên máy (Windows/Android) và mở được khi mất mạng.
// Khi sửa app, tăng số phiên bản dưới đây để máy giáo viên nhận bản mới.
const VER = 'cham-tn-v100';
const CORE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
const CDN_ORIGINS = new Set(['https://cdn.jsdelivr.net', 'https://cdn.sheetjs.com']);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('cham-tn-') && k !== VER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Không đụng tới API đồng bộ và ảnh phiếu trên Blob
  if (url.origin === location.origin && url.pathname.startsWith('/api/')) return;

  // Trang chính: lấy bản mới trên mạng trước, mất mạng thì dùng bản đã lưu
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put('/', cp)); }
      return r;
    }).catch(() => caches.match('/')));
    return;
  }

  // Thư viện Excel (CDN), biểu tượng: dùng bản đã lưu, chưa có thì tải về rồi lưu
  if (CDN_ORIGINS.has(url.origin) || (url.origin === location.origin && (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest'))) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); }
      return r;
    })));
  }
});
