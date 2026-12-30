/** Link mua Shopee, Lazada: đọc link, sửa danh sách, đường dẫn đếm lượt bấm: node scripts/check-buy-links.mts */
import { buyHref, dropLink, isAffiliateUrl, keepPrice, packsFor, planShops, priceIsOld, putLink, readShopUrl, setActive, shownLinks, sortLinks, type StoredLink } from '../lib/buy-links.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}
for (const [url, platform] of [
  ['https://s.shopee.vn/abc', 'shopee'], ['https://shopee.vn/product/1/2?x=1', 'shopee'], ['https://shope.ee/abc', 'shopee'], ['https://vn.shp.ee/abc', 'shopee'],
  ['https://s.lazada.vn/s.abc', 'lazada'], ['  https://www.lazada.vn/products/a.html ', 'lazada'],
  ['https://www.shop-a.vn/san-pham/glycerin', 'web'],
]) eq(readShopUrl(url)?.platform, platform, url)
for (const url of [
  'http://shopee.vn/a', 'https://shopee.vn', 'https://shopee.vn.evil.com/a', 'https://evilshopee.vn/a', 'https://shopee.vn@evil.com/a', 'https://a:b@shopee.vn/a', 'https://shopee.vn:8443/a',
  'https://10.0.0.1/a', 'https://localhost/a', 'https://shop-a.vn', 'javascript:alert(1)', 'shopee.vn/a', '', `https://shopee.vn/${'a'.repeat(500)}`,
]) eq(readShopUrl(url), null, `không nhận ${url.slice(0, 40) || 'ô trống'}`)
eq(readShopUrl('https://SHOPEE.vn/Kem dưỡng')?.url, 'https://shopee.vn/Kem%20d%C6%B0%E1%BB%A1ng', 'link có dấu và khoảng trắng được mã hoá')

const a: StoredLink = { platform: 'shopee', seller: 'Shop A', url: 'https://shopee.vn/1', active: true }
const b: StoredLink = { platform: 'lazada', seller: 'Shop A', url: 'https://lazada.vn/1' }
eq(putLink([a], b), [a, b], 'khác sàn thì thêm')
eq(putLink([a, b], { ...a, seller: 'SHOP A', url: 'https://shopee.vn/2' }), [{ ...a, seller: 'SHOP A', url: 'https://shopee.vn/2' }, b], 'cùng sàn và nhà bán thì thay')
eq(dropLink([a, b], a), [b], 'xoá đúng link')
eq(shownLinks(setActive([a, b], a, false)), [{ platform: 'lazada', seller: 'Shop A' }], 'link tắt không hiện, link đích không gửi xuống trình duyệt')
eq(buyHref('ingredient', 'ing_glycerin', { platform: 'shopee', seller: 'Shop & Bạn' }, 'lab'), '/mua?loai=ingredient&ma=ing_glycerin&san=shopee&shop=Shop+%26+B%E1%BA%A1n&tu=lab', 'đường dẫn nút mua')

const p = (seller: string, price_vnd?: number, pack_g?: number) => ({ platform: 'shopee' as const, seller, price_vnd, pack_g })
eq(shownLinks([{ ...a, price_vnd: 45000, pack_g: 100, priced_on: '2026-12-30' }]), [{ platform: 'shopee', seller: 'Shop A', price_vnd: 45000, pack_g: 100, priced_on: '2026-12-30' }], 'giá được gửi xuống, link đích thì không')
eq(packsFor(p('A', 45000, 100), 100), { packs: 1, cost: 45000 }, 'vừa đúng một gói')
eq(packsFor(p('A', 45000, 100), 101), { packs: 2, cost: 90000 }, 'quá một gam phải mua hai gói')
eq(packsFor(p('A', 45000), 10), null, 'chưa rõ cỡ gói thì không tính tiền')
eq(sortLinks([p('Chưa giá'), p('Đắt', 90000, 100), p('Rẻ', 100000, 500)]).map((x) => x.seller), ['Rẻ', 'Đắt', 'Chưa giá'], 'xếp theo giá mỗi gam')
eq([priceIsOld({ ...p('A'), priced_on: '2026-12-01' }, Date.parse('2027-01-05')), priceIsOld({ ...p('A'), priced_on: '2026-12-30' }, Date.parse('2027-01-05')), priceIsOld(p('A'))], [true, false, false], 'giá quá 30 ngày là cũ')
eq(['https://s.shopee.vn/a', 'https://vn.shp.ee/a', 'https://shopee.vn/a-i.1.2', 'https://www.lazada.vn/products/a.html', 'https://shop-a.vn/a'].map(isAffiliateUrl), [true, true, false, false, true], 'nhận ra link chưa phải link tiếp thị')
const need = (id: string, g = 10) => ({ id, name: id, g })
const plan = planShops([need('x'), need('y'), need('z'), need('w')], { x: [p('Rẻ', 1000, 10), p('Đủ', 5000, 10)], y: [p('Đủ', 5000, 10)], z: [p('Khác', 2000, 5)] })
eq(plan.groups.map((s) => [s.seller, s.lines.map((l) => l.id).join(), s.cost]), [['Đủ', 'x,y', 10000], ['Khác', 'z', 4000]], 'gom vào ít shop nhất')
eq(plan.left.map((n) => n.id), ['w'], 'món không shop nào có thì để riêng')
eq(planShops([need('x')], { x: [p('Đắt', 9000, 10), p('Rẻ', 1000, 10)] }).groups[0].seller, 'Rẻ', 'cùng số món thì chọn nơi rẻ hơn')
const old = { ...a, price_vnd: 45000, pack_g: 100, priced_on: '2026-12-30' }
eq([keepPrice(old, { ...a, seller: 'Tên mới' }).price_vnd, keepPrice(old, { ...a, url: 'https://shopee.vn/9' }).price_vnd], [45000, undefined], 'đổi tên shop thì giữ giá, đổi link thì bỏ giá')
eq(planShops([need('x')], {}).groups, [], 'chưa có link thì không có shop')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
