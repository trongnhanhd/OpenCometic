/** Link mua Shopee, Lazada: đọc link, sửa danh sách, đường dẫn đếm lượt bấm: node scripts/check-buy-links.mts */
import { buyHref, dropLink, putLink, readShopUrl, setActive, shownLinks, type StoredLink } from '../lib/buy-links.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}
for (const [url, platform] of [
  ['https://s.shopee.vn/abc', 'shopee'], ['https://shopee.vn/product/1/2?x=1', 'shopee'], ['https://shope.ee/abc', 'shopee'], ['https://vn.shp.ee/abc', 'shopee'],
  ['https://s.lazada.vn/s.abc', 'lazada'], ['  https://www.lazada.vn/products/a.html ', 'lazada'],
]) eq(readShopUrl(url)?.platform, platform, url)
for (const url of [
  'http://shopee.vn/a', 'https://shopee.vn', 'https://shopee.vn.evil.com/a', 'https://evilshopee.vn/a', 'https://shopee.vn@evil.com/a', 'https://a:b@shopee.vn/a', 'https://shopee.vn:8443/a',
  'https://tiki.vn/a', 'javascript:alert(1)', 'shopee.vn/a', '', `https://shopee.vn/${'a'.repeat(500)}`,
]) eq(readShopUrl(url), null, `không nhận ${url.slice(0, 40) || 'ô trống'}`)
eq(readShopUrl('https://SHOPEE.vn/Kem dưỡng')?.url, 'https://shopee.vn/Kem%20d%C6%B0%E1%BB%A1ng', 'link có dấu và khoảng trắng được mã hoá')

const a: StoredLink = { platform: 'shopee', seller: 'Shop A', url: 'https://shopee.vn/1', active: true }
const b: StoredLink = { platform: 'lazada', seller: 'Shop A', url: 'https://lazada.vn/1' }
eq(putLink([a], b), [a, b], 'khác sàn thì thêm')
eq(putLink([a, b], { ...a, seller: 'SHOP A', url: 'https://shopee.vn/2' }), [{ ...a, seller: 'SHOP A', url: 'https://shopee.vn/2' }, b], 'cùng sàn và nhà bán thì thay')
eq(dropLink([a, b], a), [b], 'xoá đúng link')
eq(shownLinks(setActive([a, b], a, false)), [{ platform: 'lazada', seller: 'Shop A' }], 'link tắt không hiện, link đích không gửi xuống trình duyệt')
eq(buyHref('ingredient', 'ing_glycerin', { platform: 'shopee', seller: 'Shop & Bạn' }, 'lab'), '/mua?loai=ingredient&ma=ing_glycerin&san=shopee&shop=Shop+%26+B%E1%BA%A1n&tu=lab', 'đường dẫn nút mua')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
