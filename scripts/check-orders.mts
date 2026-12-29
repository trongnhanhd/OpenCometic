// Kiểm tra mã chuyển khoản, nhóm trạng thái đơn, hoa hồng và phiếu cân. Chạy: node scripts/check-orders.mts
import assert from 'node:assert/strict'
import { CARRIERS, SELF_SHIP, commissionOf, memberGroup, orderGroupOf, BUYER_GROUPS, SELLER_GROUPS, shopGroup, weighList } from '../lib/my-orders.ts'
import { groupShare, withMe, madeFrom, madeGrams, madePrice, madeSizes, madeTotals, nearestSize, type MadeGroup, type MadeQuote } from '../lib/made.ts'
import { orderTitle } from '../lib/kit-orders.ts'
import { TooSlow, inTime } from '../lib/in-time.ts'
import { isPayCode, payLeft, showCode, transferMemo } from '../lib/payment.ts'

assert.equal(showCode('OCKIT482917'), 'OC KIT 482917')
assert.equal(showCode('OCLAM482917'), 'OC LAM 482917')
assert.equal(showCode('OCPRO004821'), 'OC PRO 004821')
assert.equal(showCode('KTAB12CD34'), 'KTAB12CD34', 'mã kiểu cũ giữ nguyên')
assert.equal(transferMemo('OCPRO482917'), 'OC PRO 482917')
for (const ok of ['OCKIT482917', 'PRAB12CD34']) assert.ok(isPayCode(ok), ok)
for (const bad of ['', null, 'oc kit 1', 'OC KIT 482917', "OCKIT1'--"]) assert.ok(!isPayCode(bad), String(bad))
assert.equal(payLeft({ due: 199000, received: 150000 }), 49000)
assert.equal(payLeft({ due: 199000, received: 250000 }), 0, 'chuyển dư thì không còn thiếu')

// Chờ có hạn: xong sớm thì trả kết quả, quá hạn thì báo TooSlow chứ không treo mãi (bảng bộ kit từng kẹt ở khung chờ)
assert.equal(await inTime(Promise.resolve(7), 1000), 7)
await assert.rejects(inTime(new Promise(() => {}), 20), TooSlow)
await assert.rejects(inTime(Promise.reject(new Error('mất mạng')), 1000), /mất mạng/)

const shop = (status: string, payment_method: string) => shopGroup({ status, payment_method } as Parameters<typeof shopGroup>[0])
assert.equal(shop('PENDING_PAYMENT', 'VIETQR'), 'cho-tra')
assert.equal(shop('PENDING_PAYMENT', 'COD'), 'dong-goi', 'COD không chờ chuyển khoản')
assert.deepEqual(['PAID', 'SHIPPING', 'COMPLETED', 'CANCELLED'].map((s) => shop(s, 'VIETQR')), ['dong-goi', 'dang-giao', 'xong', 'huy'])
assert.deepEqual(['pending', 'accepted', 'shipped', 'received', 'declined', 'withdrawn', 'returned'].map(memberGroup), ['dong-goi', 'dong-goi', 'dang-giao', 'xong', 'huy', 'huy', 'huy'])
assert.equal(orderGroupOf('cho-tra', BUYER_GROUPS), 'cho-tra')
assert.equal(orderGroupOf('cho-tra', SELLER_GROUPS), null, 'tab người bán không có mục chờ thanh toán')
assert.equal(orderGroupOf('la', BUYER_GROUPS), null)
assert.ok(CARRIERS.includes(SELF_SHIP))

// Đơn đặt từ trang Đi chợ hiện đúng tên công thức thay vì tên chung
const titled = (note: string | null, recipe_title = 'Công thức tự phối') => orderTitle({ recipe_title, note })
assert.equal(titled('Đi chợ cho “Toner niacinamide 4%”'), 'Toner niacinamide 4%')
assert.equal(titled('Đi chợ cho “Toner “dịu” 4%”. Giao giờ hành chính'), 'Toner “dịu” 4%')
assert.equal(titled('Đặt từ Giỏ đi chợ. Gọi trước'), 'Giỏ đi chợ')
for (const note of [null, '', 'Giao buổi tối']) assert.equal(titled(note), 'Công thức tự phối')
assert.equal(titled('Đi chợ cho “A”', 'Kem B'), 'Kem B', 'đơn có tên riêng thì giữ nguyên')

assert.equal(commissionOf(300000, 30000, 10), 27000)
assert.equal(commissionOf(99999, 0, 7), 6999, 'bỏ phần lẻ')

const ing = (id: string) => ({ id, name_vi: id, inci_name: id.toUpperCase() })
const w = weighList([{ percentage: 70, ingredient: ing('nuoc') }, { percentage: 3, ingredient: ing('glycerin') }, { percentage: 2, ingredient: ing('glycerin') }, { percentage: 25, ingredient: ing('dau') }], 100, 2, ['nuoc'])
assert.deepEqual(w.left, ['nuoc'])
assert.equal(w.items.length, 2, 'glycerin ở hai pha gộp một dòng')
const g = w.items[0]
assert.equal(g.needed_gram, 5)
assert.equal(g.pack_gram, 5)
assert.equal(g.packs, 2, 'mỗi bộ một gói')
assert.equal(weighList([{ percentage: 0.12, ingredient: ing('mui') }], 100, 1, []).items[0].pack_gram, 0.2, 'làm tròn lên 0,1 g')

// Đặt làm: cùng cách tính với create_made_order() trong CSDL
const price = { base_vnd: 100000, step_vnd: 40000 }
assert.deepEqual([50, 100, 200].map((x) => madePrice(price, x)), [100000, 140000, 220000])
assert.deepEqual([57, 119, 125].map((pct) => madePrice({ base_vnd: 105500, step_vnd: 0 }, 50, pct)), [60000, 126000, 132000], 'nơi làm có mức giá riêng: làm tròn tới nghìn đồng, như made_unit_price()')
const quote = { ...price, self: true, makers: [{ price_pct: 125 }], ship_fee_vnd: 30000, free_ship_from_vnd: null, vietqr_ship_discount_vnd: 0 } as unknown as MadeQuote
assert.equal(madeTotals(quote, 150, 2, 'VIETQR', 125).total, 480000)
assert.equal(madeFrom(quote), 100000)
assert.equal(madeFrom({ ...quote, self: false }), 125000, 'OpenCosmetic không làm thì lấy giá nơi làm rẻ nhất')
assert.deepEqual(madeSizes(500), [50, 100, 200, 300, 500])
assert.deepEqual(madeSizes(250), [50, 100, 200, 250], 'cỡ lớn nhất do quản trị viên đặt luôn có mặt')
assert.deepEqual(madeSizes(50), [50])
assert.deepEqual([10, 120, 9000].map((x) => nearestSize(x, 500)), [50, 200, 500], 'làm tròn lên, không quá cỡ lớn nhất')
assert.equal(madeGrams(81.1, { batch_size_gram: 200, quantity: 2 }), 324.4)
// Đặt chung: cùng cách chia với made_group_share() trong CSDL
const base = { base_vnd: 150000, step_vnd: 50000 }
assert.deepEqual([[1, 50, 50, 1], [1, 200, 50, 4], [3, 500, 50, 1], [3, 500, 100, 2]].map(([people, total_gram, g, n]) => groupShare(base, 100, { people, total_gram }, g, n)), [150000, 600000, 60000, 240000], 'một mình thì như đặt riêng, đông người thì chia theo khối lượng')
assert.equal(groupShare(base, 110, { people: 3, total_gram: 500 }, 50, 1), 66000)
assert.equal(groupShare({ base_vnd: 50000, step_vnd: 90000 }, 100, { people: 2, total_gram: 200 }, 50, 1), 50000, 'không bao giờ cao hơn đặt riêng')
const group = { people: 3, total_gram: 500, mine: { gram: 100, quantity: 2 } } as unknown as MadeGroup
assert.deepEqual(withMe(group, 50, 1), { people: 3, total_gram: 350 }, 'đổi phần của mình thì bỏ phần cũ')
assert.deepEqual(withMe({ ...group, mine: null }, 50, 1), { people: 4, total_gram: 550 })
assert.deepEqual(withMe(null, 100, 2), { people: 1, total_gram: 200 })
console.log('Đơn hàng Bộ Kit: mọi kiểm tra đều đạt')
