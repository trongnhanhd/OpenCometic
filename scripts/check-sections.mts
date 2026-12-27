/** Mỗi trang cố định thuộc đúng một khu (hàng tab đầu trang) hoặc nằm trong danh sách trang đứng riêng: node scripts/check-sections.mts */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { adminNav, adminPlace, ADMIN_NAV } from '../lib/admin-nav.ts'
import { MARKET_CLOSED, menuGroups, menuKeyOf, type MarketOpen } from '../lib/features.ts'
import { ALONE, SECTIONS, barTabOf, barTabs, sectionOf, tabsUnder, type Section } from '../lib/sections.ts'

const app = new URL('../app/', import.meta.url)
const file = (route: string) => new URL(`.${route === '/' ? '' : route}/page.tsx`, app)
const routes = (readdirSync(app, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /(^|\/)page\.tsx$/.test(f) && !f.includes('['))
  .map((f) => `/${f.replace(/\/?page\.tsx$/, '')}`)
const page = (href: string) => href.split('?')[0]
const tabs = (SECTIONS as readonly Section[]).flatMap((s) => s.tabs)

assert.equal(new Set(tabs.map((t) => t.href)).size, tabs.length, 'không tab nào nằm ở hai khu')
const placed = new Set([...tabs.map((t) => page(t.href)), ...ALONE])
const pub = routes.filter((r) => !r.startsWith('/admin'))
assert.deepEqual(pub.filter((r) => !placed.has(r)), [], 'trang mới phải thêm vào lib/sections.ts')
assert.deepEqual([...placed].filter((r) => !pub.includes(r)), [], 'mọi đường dẫn trong lib/sections.ts phải là trang có thật')
assert.deepEqual(tabs.filter((t) => ALONE.includes(page(t.href))), [], 'trang đứng riêng thì không thuộc khu nào')

// Hàng tab phải ngắn đủ để vừa một màn hình: tab con nằm trong trang cha chứ không hiện trên hàng
for (const s of SECTIONS as readonly Section[]) {
  const always = barTabs(s).filter((t) => !t.needs)
  assert.ok(always.length <= 7, `${s.key}: hàng tab lúc nào cũng hiện ${always.length} tab, quá dài cho một màn hình`)
  assert.ok(barTabs(s).length <= 8, `${s.key}: hàng tab có thể lên tới ${barTabs(s).length} tab, quá dài cho một màn hình`)
  for (const t of s.tabs.filter((x) => x.under)) {
    const parent = s.tabs.find((x) => x.href === t.under)
    assert.ok(parent, `${t.href}: tab cha ${t.under} phải nằm cùng khu`)
    assert.ok(!parent.under, `${t.href}: tab cha ${t.under} không được là tab con của tab khác`)
    assert.ok(t.hint, `${t.href}: tab con phải có một dòng mô tả để hiện trong trang cha`)
    assert.equal(barTabOf(s, t).href, parent.href, `${t.href}: mở trang con thì tab cha sáng`)
  }
}
assert.equal(tabsUnder('/nhom-nguyen-lieu').length, 9, 'trang Nhóm nguyên liệu gom đúng chín bảng tra')
assert.deepEqual(tabsUnder('/giai-ma-nhan').map((t) => t.href), ['/giai-ma-nhan/danh-muc', '/giai-ma-nhan/so-sanh', '/giai-ma-nhan/loi-quang-cao'], 'Danh mục INCI, So sánh hai nhãn và Soát lời quảng cáo nằm trong trang Phân tích nhãn')
assert.deepEqual(barTabs((SECTIONS as readonly Section[]).find((s) => s.key === 'tra-cuu')!).map((t) => t.label),
  ['Thư viện nguyên liệu', 'Phân tích nhãn', 'So sánh nguyên liệu', 'Quy định pháp lý', 'Nhóm nguyên liệu'],
  'khu Tra cứu thành phần: thứ tự tab trên hàng')
// Trang cha phải thật sự dẫn sang từng trang con
for (const parent of new Set((SECTIONS as readonly Section[]).flatMap((s) => s.tabs).map((t) => t.under).filter(Boolean) as string[])) {
  const src = readFileSync(file(parent), 'utf8')
  const linked = /tabsUnder\(/.test(src) || tabsUnder(parent).every((c) => src.includes(c.href))
  assert.ok(linked, `${parent}: phải có lối sang mọi trang con`)
}

const at = (url: string) => { const [p, q] = url.split('?'); return sectionOf(p, new URLSearchParams(q))?.tab.href }
for (const t of tabs) assert.equal(at(t.href), t.href, `${t.href}: mở trang nào sáng tab đó`)
assert.equal(at('/?q=serum&tab=pro'), '/?tab=pro')
assert.equal(at('/?q=serum'), '/')
assert.equal(at('/cua-toi/don-hang?tt=xong'), '/cua-toi/don-hang')
assert.equal(at('/ingredients/ing_aqua'), undefined, 'trang chi tiết không có hàng tab')

// Trang có hàng tab thì không lặp lại đường dẫn "Của tôi / …" ngay bên dưới
for (const r of new Set(tabs.map((t) => page(t.href)))) assert.ok(!readFileSync(file(r), 'utf8').includes('className="crumbs'), `${r}: bỏ đường dẫn, đã có hàng tab`)

const open = Object.fromEntries(Object.keys(MARKET_CLOSED).map((k) => [k, true])) as MarketOpen
for (const market of [open, MARKET_CLOSED]) {
  const items = menuGroups(market).flatMap((g) => g.items.map((i) => ({ ...i, group: g.key })))
  for (const i of items) {
    assert.ok(routes.includes(page(i.href)), `menu: ${i.href} là trang có thật`)
    assert.equal(menuKeyOf(page(i.href)), i.href.startsWith('/?') ? 'recipes' : i.group, `menu: ${i.href} sáng đúng nhóm`)
  }
}
assert.equal(menuKeyOf('/recipes/new'), 'make')
assert.equal(menuKeyOf('/recipes/gel-rua-mat'), 'recipes')
assert.equal(menuKeyOf('/my/pantry'), null)
assert.equal(menuKeyOf('/my/collections'), 'recipes')
assert.equal(menuKeyOf('/my/skin'), 'ingredients')
assert.equal(menuKeyOf('/my/kho-my-pham'), 'ingredients')

const adminItems = ADMIN_NAV.flatMap((g) => g.items.map((i) => page(i.href)))
assert.equal(new Set(adminItems).size, adminItems.length, 'không trang quản trị nào nằm ở hai mục')
for (const r of routes.filter((x) => x.startsWith('/admin'))) assert.ok(adminPlace(r, ADMIN_NAV), `${r}: thêm vào lib/admin-nav.ts`)
for (const i of adminItems) assert.ok(routes.includes(i), `${i} là trang có thật`)
assert.equal(adminNav('member').length, 0)
assert.ok(!adminNav('moderator').some((g) => g.items.some((i) => i.href === '/admin/kho')), 'điều hành viên không thấy trang chỉ dành cho quản trị viên')
console.log(`Khu và tab: ${pub.length} trang, ${SECTIONS.length} khu, ${tabs.length} tab (${tabs.filter((t) => t.under).length} tab con); ${adminItems.length} trang quản trị`)
