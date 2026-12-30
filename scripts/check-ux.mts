/** Đo hành vi: trang nào cũng nhận ra đúng tên, không lộ dữ liệu người dùng, số đếm thành đúng nút thắt: node scripts/check-ux.mts */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { CHANNELS, cleanUx, DYNAMIC, isPrivate, METRICS, NOT_FOUND, pagePattern, plainWords, POST_CODE, postCode, postLink, scrub, sourceOf, tracked, headingName, type Metric } from '../lib/ux-events.ts'
import { GOALS, goalHits } from '../lib/ux-goals.ts'
import { biggestDrop, buildUx, duration, feeders, middleSeconds, pageHref, pageName, type UxData, type UxRow } from '../lib/ux-insight.ts'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// ---- Danh sách sự kiện ở mã nguồn và ở cơ sở dữ liệu phải giống nhau, cả hai chỗ trong migration
const sql = read('supabase/migrations/20270216000000_growth.sql')
const lists = [...sql.matchAll(/metric in \(\s*('view'[^)]*)\)/g)].map((m) => [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]).sort())
assert.equal(lists.length, 2, 'migration khai danh sách sự kiện ở ràng buộc của bảng và ở note_ux')
for (const l of lists) assert.deepEqual(l, Object.keys(METRICS).sort(), 'danh sách sự kiện trong migration khớp lib/ux-events.ts')

// ---- Mọi trang có thật đều nhận ra và có tên gọi bằng tiếng Việt
const routes = (readdirSync(new URL('../app/', import.meta.url), { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /(^|\/)page\.tsx$/.test(f))
  .map((f) => `/${f.replace(/\/?page\.tsx$/, '')}`).filter((r) => tracked(r))
const fixed = routes.filter((r) => !r.includes('['))
const dynamic = routes.filter((r) => r.includes('[')).map((r) => r.replace(/\[[^\]]+\]/g, ':ma'))
assert.deepEqual([...DYNAMIC].sort(), dynamic.sort(), 'trang có phần thay đổi trong địa chỉ phải khai ở DYNAMIC (lib/ux-events.ts)')
for (const r of fixed) assert.equal(pagePattern(r), r, `${r}: trang cố định giữ nguyên tên (thêm vào FIXED nếu nằm cạnh trang có :ma)`)
for (const r of dynamic) {
  assert.equal(pagePattern(r.replaceAll(':ma', 'kem-duong-cua-lan-0912345678')), r, `${r}: phần thay đổi phải bị thay bằng :ma`)
  assert.equal(pagePattern(r), r, `${r}: tên trang đã rút gọn thì giữ nguyên`)
}
for (const r of [...fixed, ...dynamic]) assert.notEqual(pageName(r), r, `${r}: thiếu tên gọi trong lib/ux-insight.ts`)
assert.equal(pagePattern('/@lan.anh'), '/s/:ma')
assert.equal(pagePattern('/%40lan.anh?k=facebook'), '/s/:ma')
assert.equal(pagePattern('/lab/?da=dau#x'), '/lab')
assert.equal(pagePattern('/Người-dùng/abc'), NOT_FOUND)
assert.equal(pageHref('/lab'), '/lab')
assert.equal(pageHref('/recipes/:ma'), null)
assert.ok(!tracked('/admin/kho') && !tracked('/auth/callback') && tracked('/') && tracked('/administration'))

// ---- Không lộ dữ liệu người dùng
assert.equal(scrub('Không tìm thấy “kem của Lan” trong 12 mục, hỏi lan@example.com'), 'Không tìm thấy “…” trong # mục, hỏi …')
assert.equal(plainWords('Xoá hồ sơ Da của Lan'), 'Xoá hồ sơ')
assert.equal(plainWords('Xoá “da của lan”'), 'Xoá')
assert.equal(plainWords('Hiện mã VietQR, 99.000 đ'), 'Hiện mã')
assert.equal(plainWords('Lưu nháp'), 'Lưu nháp')
assert.equal(plainWords('+ Thêm nguyên liệu'), 'Thêm nguyên liệu')
assert.equal(plainWords('×'), '')
assert.equal(headingName('Đơn của Trần Lan', '/cua-toi/don-hang/:ma'), '', 'khu riêng không ghi tên mục')
assert.equal(headingName('Tìm hiểu Nước cất', '/ingredients/:ma'), 'Tìm hiểu')
assert.equal(headingName('Quy định EU 2026', '/legal'), 'Quy định EU #')
for (const p of ['/my', '/my/skin', '/cua-toi/don-hang/:ma', '/u/:ma', '/s/:ma', '/recipes/:ma/dat-lam', '/recipes/:ma/edit', '/exclusive/:ma', '/login']) assert.ok(isPrivate(p), `${p}: khu riêng`)
for (const p of ['/', '/lab', '/ingredients', '/recipes/:ma', '/mystery', '/skin-match']) assert.ok(!isPrivate(p), `${p}: khu công khai`)
// Phần ghi không được đọc nội dung ô nhập
for (const f of ['lib/ux-record.ts', 'lib/ux-label.ts']) assert.ok(!/\.value\b(?!s)/.test(read(f)), `${f}: không được đọc .value của ô nhập`)

// ---- Nơi nhận: bỏ mọi thứ sai định dạng
assert.equal(cleanUx(null), null)
assert.equal(cleanUx({ v: 'x', i: [['/', 'view', '', 1]] }), null)
assert.deepEqual(cleanUx({ v: 'm', i: [['/lab', 'view', '', 1], ['/recipes/kem-cua-lan', 'view', '', 1], ['/admin', 'view', '', 1], ['/', 'toString', '', 1], ['/', 'view', '', -5], ['/', 'view', '', 1.5], 'x', ['/', 'dwell', `  a   ${'b'.repeat(300)}`, 99999]] }),
  { device: 'm', items: [{ p: '/lab', m: 'view', d: '', n: 1 }, { p: '/', m: 'dwell', d: `a ${'b'.repeat(118)}`, n: 1800 }] })
assert.equal(cleanUx({ v: 'd', i: Array.from({ length: 500 }, () => ['/', 'view', '', 1]) })!.items.length, 100)

assert.equal(sourceOf('', 'opencometic.com'), 'Vào thẳng')
assert.equal(sourceOf('https://www.opencometic.com/lab', 'opencometic.com'), 'Vào thẳng')
assert.equal(sourceOf('https://www.google.com.vn/', 'opencometic.com'), 'Google')
assert.equal(sourceOf('https://gemini.google.com/app', 'opencometic.com'), 'Trợ lý AI')
assert.equal(sourceOf('https://l.facebook.com/l.php?u=x', 'opencometic.com'), 'Facebook')
assert.equal(sourceOf('https://notfacebook.com/', 'opencometic.com'), 'Trang khác')
assert.equal(sourceOf('https://mail.google.com/mail/u/0', 'opencometic.com'), 'Email', 'mở từ hộp thư Gmail không phải là tìm trên Google')
assert.equal(sourceOf('https://l.threads.com/', 'opencometic.com'), 'Threads')
assert.equal(sourceOf('', 'opencometic.com', '?utm_source=tiktok&utm_campaign=video-1'), 'TikTok · video-1')
// Ứng dụng Android, mã do ChatGPT tự gắn, trình duyệt nằm trong ứng dụng, rồi mã lượt bấm
const from = (ref: string, q = '', ua = '') => sourceOf(ref, 'opencometic.com', q, ua)
assert.deepEqual(['com.google.android.youtube', 'com.google.android.googlequicksearchbox', 'com.google.android.gm', 'com.zing.zalo', 'com.facebook.katana', 'com.openai.chatgpt', 'vn.ung-dung.la'].map((x) => from(`android-app://${x}/`)),
  ['YouTube', 'Google', 'Email', 'Zalo', 'Facebook', 'Trợ lý AI', 'Trang khác'])
assert.deepEqual(['chatgpt.com', 'perplexity', 'fb', 'YT', '__proto__'].map((x) => from('', `?utm_source=${x}`)), ['Trợ lý AI', 'Trợ lý AI', 'Facebook', 'YouTube', 'Vào thẳng'])
assert.deepEqual([
  'Mozilla/5.0 (Linux; Android 13; SM-A536E; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 Zalo android/23120677 ZaloTheme/light ZaloLanguage/vi',
  'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 Chrome/110 Mobile Safari/537.36 trill_320503 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/trill app_version/32.5.3 BytedanceWebview/d8a21c6',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/21A329 Instagram 302.0.0.23.113',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/21A329 [FBAN/FBIOS;FBAV/440.0.0;FBBV/1]',
  'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
].map((ua) => from('', '', ua)), ['Zalo', 'TikTok', 'Instagram', 'Facebook', 'Vào thẳng'])
assert.deepEqual([from('', '?ttclid=E.C.P.1'), from('', '?gclid=1'), from('', '?fbclid=1'), from('https://www.google.com/', '?fbclid=1'), from('https://www.opencometic.com/lab', '?ttclid=1')], ['TikTok', 'Google', 'Facebook', 'Google', 'TikTok'])
assert.equal(sourceOf('https://l.facebook.com/', 'opencometic.com', '?utm_source=TikTok'), 'TikTok', 'mã trong liên kết đứng trước trang giới thiệu')
assert.equal(sourceOf('', 'opencometic.com', '?utm_source=zalo&utm_campaign=Tên%20của%20Lan'), 'Zalo', 'mã bài có chữ lạ thì bỏ')
assert.equal(sourceOf('https://www.google.com/', 'opencometic.com', '?utm_source=la-gi-do'), 'Google', 'kênh lạ thì xét trang giới thiệu')
assert.equal(postCode('Video 1: Hiểu lầm về cồn, đọc kỹ!'), 'video-1-hieu-lam-ve-con-doc-ky')
for (const t of ['', '!!!', 'Đ'.repeat(90), 'a'.repeat(39) + ' b']) assert.ok(postCode(t) === '' || POST_CODE.test(postCode(t)), t)
for (const c of Object.keys(CHANNELS)) {
  const u = new URL(postLink('https://opencometic.com', '/giai-ma-nhan?mau=1#ket-qua', c, 'video-1'))
  assert.equal(sourceOf('', u.hostname, u.search), `${CHANNELS[c]} · video-1`, 'liên kết tạo ở trang quản trị phải đếm lại đúng kênh và bài')
  assert.deepEqual([u.searchParams.get('mau'), u.hash], ['1', '#ket-qua'], 'giữ nguyên phần còn lại của địa chỉ')
}

// ---- Các bước của việc chính
const goal = (key: string) => GOALS.find((g) => g.key === key)!
assert.equal(new Set(GOALS.map((g) => g.key)).size, GOALS.length)
for (const g of GOALS) {
  assert.ok(g.steps.length >= 3, `${g.key}: ít nhất ba bước`)
  assert.ok(fixed.includes(g.page) || dynamic.includes(g.page), `${g.key}: trang ${g.page} phải có thật`)
  for (const [i, s] of g.steps.entries()) {
    assert.equal(!!s.fix, i > 0, `${g.key} bước ${i + 1}: mọi bước sau bước đầu phải có hướng sửa`)
    for (const x of s.any) if (x.page) assert.ok([...fixed, ...dynamic].some((r) => x.page!.test(r)), `${g.key} bước ${i + 1}: ${x.page} không khớp trang nào`)
  }
}
// Phần tử dùng để nhận ra bước phải còn trong mã nguồn
const source = ['app', 'components'].flatMap((d) => (readdirSync(new URL(`../${d}/`, import.meta.url), { recursive: true }) as string[]).filter((f) => /\.tsx$/.test(f) && !/admin/.test(f)).map((f) => read(`${d}/${f}`))).join('\n')
for (const g of GOALS) for (const s of g.steps) for (const x of s.any) for (const sel of [x.seen, x.submit]) {
  for (const name of (sel ?? '').replace(/\[[^\]]*\]/g, '').matchAll(/[.#]([a-z][a-z-]*)/g)) assert.match(source, new RegExp(`["'\` ]${name[1]}["'\` $]`), `${g.key}: không còn phần tử ${name[0]} trên trang nào, sửa lib/ux-goals.ts`)
}
const none = () => false
const only = (...s: string[]) => (sel: string) => s.includes(sel)
{
  const done: Record<string, number> = {}
  assert.deepEqual(goalHits('/recipes/new', done, none), ['tao-cong-thuc:1'])
  assert.deepEqual(goalHits('/recipes/new', done, none), [], 'mỗi bước chỉ đếm một lần')
  assert.deepEqual(goalHits('/recipes/new', done, only('.editor-step:not(.off)[data-step="2"]')), ['tao-cong-thuc:2', 'tao-cong-thuc:3'], 'nhảy bước thì bước giữa cũng coi như đã qua')
  assert.deepEqual(goalHits('/recipes/:ma', done, only('#gui-duyet')).filter((x) => x.startsWith('tao')), ['tao-cong-thuc:4', 'tao-cong-thuc:5', 'tao-cong-thuc:6'])
}
assert.deepEqual(goalHits('/', {}, only('.nav-account')), [], 'đã đăng nhập sẵn thì không tính là một lượt đăng nhập')
{
  const done: Record<string, number> = {}
  goalHits('/login', done, only('.auth-form'))
  assert.deepEqual(goalHits('/login', done, only('.auth-form'), (s) => s.includes('.auth-form')), ['dang-nhap:2'])
  assert.deepEqual(goalHits('/', done, only('.nav-account')), ['dang-nhap:3'])
}

// ---- Tính toán
assert.equal(middleSeconds(0, () => 0), null)
assert.equal(middleSeconds(100, () => 0), 3, 'gần như ai cũng đi trước 5 giây')
assert.equal(middleSeconds(100, (t) => (t <= 60 ? 80 : 0)), 105)
assert.equal(middleSeconds(100, () => 100), 600)
assert.equal(duration(45), '45 giây'); assert.equal(duration(90), '1 phút 30 giây'); assert.equal(duration(600), 'trên 10 phút'); assert.equal(duration(null), 'chưa rõ')
assert.deepEqual(biggestDrop({ views: 100, sections: [{ name: 'A', n: 90 }, { name: 'B', n: 80 }, { name: 'C', n: 20 }, { name: 'D', n: 18 }] }), { at: 'B', next: 'C', lost: 0.75 })
assert.equal(biggestDrop({ views: 100, sections: [{ name: 'A', n: 90 }, { name: 'B', n: 80 }] }), null)

const row = (page: string, metric: Metric, detail: string, n: number, device: 'm' | 'd' = 'd'): UxRow => [page, device, metric, detail, n]
const data = (rows: UxRow[]): UxData => ({ first_day: '2027-01-01', days: [], rows })
{
  const r = buildUx(data([]))
  assert.deepEqual([r.visits, r.views, r.bounce, r.trouble, r.knots.length], [0, 0, 0, 0, 0], 'chưa có số liệu thì không chia cho không')
}
const sample = data([
  row('/', 'view', '', 200), row('/', 'enter', 'Google', 120), row('/', 'enter', 'Facebook', 30), row('/', 'stay', '', 90), row('/', 'next', '/lab', 100), row('/', 'next', '/recipes/:ma', 60),
  row('/lab', 'view', '', 100), row('/lab', 'next', '/', 10), row('/lab', 'trouble', '', 30), row('/lab', 'time', '5', 90), row('/lab', 'time', '15', 80), row('/lab', 'time', '30', 60), row('/lab', 'time', '60', 40),
  row('/lab', 'scroll', '50', 70), row('/lab', 'scroll', '95', 10), row('/lab', 'sec', 'Kết quả', 80), row('/lab', 'sec', 'Cảnh báo', 20),
  row('/lab', 'off', 'Nút “Nạp khung gợi ý theo”', 40, 'm'), row('/lab', 'dead', 'Ảnh ở mục Kết quả', 2), row('/lab', 'goal', 'phong-pha-che:1', 100), row('/lab', 'goal', 'phong-pha-che:2', 30), row('/lab', 'goal', 'phong-pha-che:3', 28),
  row('/recipes/new', 'wall', '', 25), row('/terms', 'view', '', 50), row('/my/skin', 'view', '', 30), row('/my/skin', 'next', '/lab', 28), row('/my/skin', 'form', 'Lưu hồ sơ', 20), row('/my/skin', 'quit', 'Lưu hồ sơ · Dị ứng', 9),
])
{
  const r = buildUx(sample)
  assert.equal(r.visits, 150)
  assert.equal(Math.round(r.bounce * 100), 40)
  assert.equal(Math.round(r.trouble * 100), 20)
  assert.deepEqual(r.sources.map((x) => x.name), ['Google', 'Facebook'])
  assert.deepEqual([r.posts, r.joins], [[], 0])
  const lab = r.pages.find((p) => p.page === '/lab')!
  assert.equal(lab.exits, 90)
  assert.equal(lab.sec, 45)
  const ids = r.knots.map((k) => k.id)
  assert.equal(r.knots[0].kind, 'off', 'nút khoá có 40 lượt bấm nặng hơn 70 lượt mở ra xem rồi thôi')
  assert.match(r.knots.find((k) => k.kind === 'goal')!.title, /Có nguyên liệu đầu tiên/)
  assert.ok(ids.includes('off-/lab-Nút “Nạp khung gợi ý theo”'))
  assert.ok(ids.includes('wall-/recipes/new-'), 'trang bị chặn đăng nhập nên không có lượt xem vẫn được nêu')
  assert.ok(ids.includes('exit-/lab-'))
  assert.ok(!ids.some((x) => x.startsWith('dead')), 'dưới ba lượt gặp thì chưa nêu')
  assert.ok(!ids.includes('exit-/terms-'), 'đọc điều khoản xong rồi đi là bình thường')
  assert.match(r.knots.find((k) => k.id === 'exit-/lab-')!.fix, /Kết quả.*Cảnh báo/)
  assert.match(r.knots.find((k) => k.kind === 'form')!.title, /Lưu hồ sơ.*Dị ứng/)
  for (const k of r.knots) {
    assert.ok(k.fix && k.proof && k.title && k.score > 0, `${k.id}: nút thắt nào cũng phải có bằng chứng và hướng sửa`)
    assert.ok(!/undefined|NaN|null/.test(k.title + k.proof + k.fix), k.id)
  }
  assert.deepEqual(r.knots.map((k) => k.score), r.knots.map((k) => k.score).toSorted((a, b) => b - a))
  assert.ok(buildUx(sample, 'm').knots.every((k) => k.kind === 'off'), 'lọc theo điện thoại')
  assert.ok(!buildUx(sample, 'd').knots.some((k) => k.kind === 'off'), 'lọc theo máy tính')
}
{
  const r = buildUx(data([row('/', 'enter', 'TikTok · video-1', 30, 'm'), row('/kq/:ma', 'enter', 'TikTok · video-1', 5, 'm'), row('/', 'enter', 'TikTok · video-2', 8), row('/', 'enter', 'TikTok', 2), row('/', 'enter', 'Google', 12), row('/', 'join', 'TikTok · video-1', 4), row('/blog', 'join', 'Zalo', 1)]))
  assert.deepEqual(r.sources, [{ name: 'TikTok', n: 45, joins: 4 }, { name: 'Google', n: 12, joins: 0 }, { name: 'Zalo', n: 0, joins: 1 }], 'cộng theo kênh, kể cả tài khoản tạo ở lượt ghé trước')
  assert.deepEqual(r.posts, [{ name: 'TikTok · video-1', n: 35, joins: 4 }, { name: 'TikTok · video-2', n: 8, joins: 0 }])
  assert.deepEqual([r.visits, r.joins], [57, 5])
}
{
  const done: Record<string, number> = {}
  assert.deepEqual(goalHits('/', done, none, (sel) => sel.includes('.label-paste')), ['phan-tich-nhan:1', 'phan-tich-nhan:2'], 'dán nhãn ở trang chủ tính luôn là đã bấm Phân tích')
  assert.deepEqual(goalHits('/giai-ma-nhan', done, only('#ket-qua.analyze-result')), ['phan-tich-nhan:3'])
}
{
  const f = feeders(data([row('/', 'view', '', 40), row('/', 'view', '', 60, 'm'), row('/', 'next', '/dat-cong-thuc-mien-phi', 5, 'm'), row('/', 'next', '/lab', 9), row('/blog/:ma', 'view', '', 10), row('/ingredients/:ma', 'next', '/dat-cong-thuc-mien-phi', 7)]), '/dat-cong-thuc-mien-phi')
  assert.deepEqual(f.map((x) => [x.page, x.n, x.views]), [['/ingredients/:ma', 7, 0], ['/', 5, 100]], 'trang nào đưa khách sang trang nhận công thức')
}
console.log(`ok: ${Object.keys(METRICS).length} loại sự kiện, ${routes.length} trang, ${GOALS.length} việc chính`)
