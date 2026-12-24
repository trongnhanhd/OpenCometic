// Service worker của OpenCosmetic: xem lại công thức / nguyên liệu đã mở khi mất mạng.
// Chỉ lưu trang công khai đọc được (không lưu trang tài khoản, quản trị, form sửa), và tài nguyên tĩnh của Next.js.
const VERSION = 'oc-v1'
const PAGES = `${VERSION}-pages`
const STATIC = `${VERSION}-static`
const OFFLINE = '/offline'
const CACHEABLE = [/^\/$/, /^\/recipes\/[^/]+(\/print|\/label)?$/, /^\/ingredients(\/ing_[a-z0-9_]+)?$/, /^\/en(\/recipes\/[^/]+)?$/, /^\/guide$/, /^\/legal$/]
const MAX_PAGES = 60

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function trim(cache) {
  const keys = await cache.keys()
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PAGES))) await cache.delete(k)
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  // Đăng xuất: bỏ các trang đã lưu vì có tên và điểm hợp da của người vừa dùng máy
  if (new URL(req.url).pathname === '/auth/signout')
    e.waitUntil(caches.delete(PAGES).then(() => caches.open(PAGES)).then((c) => c.add(OFFLINE)))
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Tài nguyên tĩnh có hash trong tên: lấy từ bộ nhớ trước
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)) }
        return res
      })),
    )
    return
  }

  if (req.mode !== 'navigate') return
  const cacheable = CACHEABLE.some((re) => re.test(url.pathname))
  // Trang: lấy mạng trước, lưu bản sao nếu là trang công khai; mất mạng thì dùng bản đã lưu hoặc trang ngoại tuyến
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (cacheable && res.ok && res.type === 'basic') {
          const copy = res.clone()
          caches.open(PAGES).then((c) => c.put(url.pathname, copy).then(() => trim(c)))
        }
        return res
      })
      .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match(OFFLINE))),
  )
})
