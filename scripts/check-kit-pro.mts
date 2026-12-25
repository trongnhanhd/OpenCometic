// Kiểm tra quy cách gói lẻ, bộ mua kèm và hộp nâng cấp Pro. Chạy: node scripts/check-kit-pro.mts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { KIT_ADDONS, KIT_DEFAULT_G, KIT_MAX_G, KIT_MAX_LINES, KIT_SIZES, basketSource, batchesText, kitAddons, kitTotals, retailPack, shownPack, type KitItem, type KitQuote } from '../lib/kit-orders.ts'
import { formatVnd } from '../lib/labels.ts'
import { FORMULA_TEMPLATES } from '../lib/formula-templates.ts'
import { PLAN_ROWS, PRO_RECIPES, planDeal } from '../lib/plans.ts'
import { FEATURED_PRO, featuredWeek } from '../lib/featured-pro.ts'
import { SAMPLE, sampleOrder, sampleReport } from '../lib/sample-shop.ts'
import { total } from '../lib/shop-report.ts'
import { PRO_ASK, proAsk, proRows, type ProAsk } from '../lib/pro-upgrade.ts'

assert.equal(formatVnd(145000), '145.000 đ')
assert.deepEqual([KIT_SIZES, KIT_DEFAULT_G], [[50, 100, 200], 100])

const item = (o: Partial<KitItem>): KitItem => ({ kind: 'ingredient', id: 'x', name_vi: 'X', inci_name: null, needed_gram: 3, pack_gram: null, packs: 1, packed_gram: null, unit_price_vnd: null, line_total_vnd: null, sellable: false, in_stock: false, included: true, ...o })
for (const [need, pack, packs] of [[0, 10, 1], [0.2, 10, 1], [3, 10, 1], [10, 10, 1], [10.5, 20, 1], [45, 50, 1], [900, 1000, 1], [2100, 1000, 3]] as const)
  assert.deepEqual(retailPack(need), { pack_gram: pack, packs }, `cần ${need} g`)
assert.equal(batchesText(shownPack(item({}))), 'Đủ dùng cho 3 mẻ')
assert.equal(batchesText(shownPack(item({ needed_gram: 0.2 }))), 'Đủ dùng cho hơn 10 mẻ')
assert.equal(batchesText(shownPack(item({ needed_gram: 9 }))), null)
const own = item({ pack_gram: 25, packs: 2, packed_gram: 50 })
assert.equal(shownPack(own), own, 'món đã có quy cách trong kho thì giữ nguyên')

const tool = (id: string, price: number, in_stock = true) => item({ kind: 'equipment', id, name_vi: id, needed_gram: null, line_total_vnd: price, unit_price_vnd: price, sellable: true, in_stock })
const kit = (items: KitItem[]): KitQuote => ({ recipe_id: 'r', recipe_title: 'R', batch_size_gram: 100, items, self_prepared: [], goods_total_vnd: null, ship_fee_vnd: null, ship_fee_base_vnd: 30000, free_ship_from_vnd: null, vietqr_ship_discount_vnd: 10000, total_vnd: null, available: false })
const full = kit([tool('eq_jars', 15000), tool('eq_ph_meter', 10000), tool('eq_scale', 110000), tool('eq_beaker', 50000), tool('eq_spatula', 20000)])
assert.deepEqual(kitAddons(full).map((a) => [a.price, a.ok]), [[25000, true], [180000, true]])
assert.deepEqual(kitAddons(kit([tool('eq_jars', 15000), tool('eq_ph_meter', 10000, false)])).map((a) => [a.priced, a.ok]), [[true, false], [false, false]], 'thiếu hàng hoặc thiếu giá một món thì cả bộ chưa bán')
assert.equal(new Set(KIT_ADDONS.flatMap((a) => a.ids)).size, 5, 'một món chỉ thuộc một bộ')
assert.deepEqual(kitTotals(full, kitAddons(full)[0].items, 'VIETQR'), { goods: 25000, ship: 20000, total: 45000 })

// Giảm giá gói năm: luôn so với trả từng tháng theo đúng giá đang bán, không ghi mức giảm không có thật
const of = (price: number, months: number) => ({ list: price, price, months })
assert.deepEqual(planDeal(of(99000, 1), of(790000, 12)), { was: 1188000, saved: 398000, pct: 33, freeMonths: 0 })
assert.deepEqual(planDeal(of(199000, 1), of(1990000, 12)), { was: 2388000, saved: 398000, pct: 16, freeMonths: 2 })
assert.deepEqual(planDeal(of(499000, 1), of(4990000, 12)), { was: 5988000, saved: 998000, pct: 16, freeMonths: 2 })
assert.equal(planDeal(of(50000, 1), of(600000, 12)), null)
assert.equal(planDeal(undefined, of(600000, 12)), null)
assert.deepEqual([proAsk('compare'), proAsk('toString'), proAsk(null)], ['compare', 'pro', 'pro'])
for (const k of Object.keys(PRO_ASK) as ProAsk[]) {
  const rows = proRows(k)
  assert.equal(rows.length, 4, k)
  assert.equal(rows[0].label, PRO_ASK[k].first, k)
  assert.ok(rows.every((r) => PLAN_ROWS.includes(r)))
}
// Cùng điều kiện với isProTemplate ở lib/template-list.ts
assert.equal(PRO_RECIPES, FORMULA_TEMPLATES.filter((t) => t.idea && !t.notRecommended).length, 'số Công thức Pro ghi trên trang nâng cấp phải đúng')
// Gói cao hơn không bao giờ thiếu quyền của gói thấp hơn
for (const r of PLAN_ROWS) assert.ok((r.free === false || r.pro !== false) && (r.pro === false || r.business !== false), r.label)
// Công thức Pro giới thiệu ở trang chủ: đúng là Công thức Pro, không lặp, mỗi tuần bốn loại sản phẩm khác nhau
const proBySlug = new Map(FORMULA_TEMPLATES.filter((t) => t.idea && !t.notRecommended).map((t) => [t.slug, t]))
for (const week of FEATURED_PRO) {
  for (const slug of week) assert(proBySlug.has(slug), `${slug} không còn là Công thức Pro, hãy thay trong lib/featured-pro.ts`)
  assert.equal(new Set(week.map((slug) => proBySlug.get(slug)!.category)).size, week.length, week.join(', '))
}
assert.equal(new Set(FEATURED_PRO.flat()).size, FEATURED_PRO.flat().length)
// 23:59 Chủ nhật và 0:00 thứ Hai theo giờ Việt Nam
assert.notEqual(featuredWeek(Date.parse('2026-12-27T16:59:00Z')), featuredWeek(Date.parse('2026-12-27T17:00:00Z')))
assert.equal(featuredWeek(Date.parse('2026-12-27T17:00:00Z')), featuredWeek(Date.parse('2027-01-03T16:59:00Z')))

// Đặt mua cả giỏ: quy ngược ra đúng số gam, không nhỉnh hơn để khỏi thêm một gói
const order = basketSource([{ id: 'ing_a', g: 10 }, { id: 'ing_b', g: 33.3 }, { id: 'ing_c', g: 0.7 }, { id: 'ing_0', g: 0 }])!
assert.equal(order.grams, 44)
const back = (order.source as { formula: { id: string; pct: number }[] }).formula.map((x) => (x.pct * order.grams) / 100)
assert.deepEqual(back.map((g) => Math.round(g * 1000) / 1000), [10, 33.3, 0.7, 0])
assert.ok(back[0] <= 10 && Math.ceil(back[0] / 10) === 1)
assert.equal(basketSource([{ id: 'ing_a', g: 2 }])!.grams, 10) // đơn nhỏ hơn mức tối thiểu 10 g vẫn đặt được
assert.equal(basketSource([]), null)
assert.equal(basketSource([{ id: 'ing_a', g: KIT_MAX_G + 1 }]), null)
assert.equal(basketSource(Array.from({ length: KIT_MAX_LINES + 1 }, (_, i) => ({ id: `ing_${i}`, g: 1 }))), null)

// Cửa hàng mẫu: các con số trên trang khớp nhau
const sample = sampleOrder()
assert.deepEqual(sample, { discount: 48000, paid: 272000, commission: 27200, kept: 244800 })
assert.equal(SAMPLE.price - sample.discount - sample.commission, sample.kept)
assert.deepEqual([total(sampleReport()).orders, total(sampleReport()).revenue_vnd, total(sampleReport()).commission_vnd], [27, 27 * 272000, 13 * 27200])

// Mỗi tính năng Pro bấm được phải ghi được vào upgrade_asks, nếu không số liệu quản trị thiếu
const allowed = readFileSync(new URL('../supabase/migrations/20270209000000_upgrade_signals.sql', import.meta.url), 'utf8').match(/check \(ask in \(([^)]+)\)/)![1]
assert.deepEqual(allowed.match(/\w+/g)!.sort(), Object.keys(PRO_ASK).sort())

console.log('Bộ kit và hộp nâng cấp Pro: đạt.')
