/** Mọi trang của web thuộc đúng một bước nhỏ trên bản đồ, hoặc nằm trong danh sách ngoài luồng: node scripts/check-site-map.mts */
import { readdirSync } from 'node:fs'
import { MARKET_CLOSED } from '../lib/features.ts'
import { STOPS } from '../lib/journey.ts'
import { mapHidden, OFF_MAP, OFF_PARTS, placeOf, placesOf, recipeOf, SITE_MAP, subsOf } from '../lib/site-map.ts'

const ALL = Object.fromEntries(Object.keys(MARKET_CLOSED).map((k) => [k, true])) as typeof MARKET_CLOSED
let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  if (got === want) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}
const app = new URL('../app/', import.meta.url)
const routes = (readdirSync(app, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /(^|\/)page\.tsx$/.test(f))
  .map((f) => `/${f.replace(/\/?page\.tsx$/, '')}`.replace(/\[[^\]]+\]/g, 'x1'))
const bad = routes.map((r) => [r, placesOf(r).length + OFF_MAP.filter((x) => x.at.test(r)).length] as const).filter(([, n]) => n !== 1)
eq(bad.map(([r, n]) => `${r} (${n})`).join(', '), '', `${routes.length} trang, trang nào cũng ở đúng một nơi: trong bản đồ hoặc ngoài luồng`)

const links = STOPS.flatMap((_, i) => subsOf(i, ALL, 'x1', 'x1'))
const lost = links.filter(({ href }) => !routes.includes(href.split('#')[0]))
eq(lost.map((x) => x.href).join(', '), '', `${links.length} liên kết trong bản đồ đều tới trang có thật`)
eq(links.filter(({ sub, href }) => { const [p, h] = href.split('#'); return placeOf(p, h)?.sub !== sub }).map((x) => x.href).join(', '), '', 'bấm bước nhỏ nào thì bản đồ sáng đúng bước nhỏ đó')
const ids = [...Object.values(SITE_MAP).flat().flatMap((s) => s.ids ?? []), ...OFF_PARTS]
eq(new Set(ids).size, ids.length, 'không mục nào thuộc hai bước')
eq(placeOf('/recipes/gel', 'cach-lam')?.stop, 2, 'thẻ Cách làm: chặng 3')
eq(placeOf('/recipes/gel')?.stop, 1, 'trang công thức: chặng 2')
eq(subsOf(5, ALL, 'cua-nguoi-khac', 'cua-toi').some((x) => x.sub.own), false, 'công thức người khác: không mời gửi duyệt')
eq(subsOf(3, MARKET_CLOSED, 'x1').map((x) => x.href).join(' '), '/recipes/x1/mua /shopping /my/pantry /my/prices', 'chưa có dữ liệu mua bán: không dẫn tới khu trống')
eq(placeOf('/recipes/gel', 'cong-dong'), null, 'phần đánh giá của người khác: không thuộc chặng nào')
eq(['/community', '/', '/my'].some((x) => mapHidden(x) || placeOf(x)), false, 'trang xem và trao đổi: bản đồ còn đó, không thuộc chặng nào')
eq(['/recipes/gel/mua', '/recipes/gel/bo-kit', '/recipes/gel/dat-lam', '/shopping', '/my/pantry', '/my/prices', '/suppliers', '/kits/7', '/my/sources'].map((x) => placeOf(x)?.stop).join(''), '333333333', 'đi chợ, giỏ, tủ, bảng giá, đặt mua: đều ở chặng 4')
eq(['/recipes/gel', '/recipes/gel/mua', '/recipes/new', '/recipes/dong-gop', '/shopping'].map(recipeOf).join(), 'gel,gel,,,', 'biết trang đang mở thuộc công thức nào')
eq(['/admin/kho', '/my/cua-hang', '/nang-cap', '/terms', '/login'].every(mapHidden), true, 'quản trị, bán hàng, tài khoản, quy chế: ẩn bản đồ')
eq(routes.filter((r) => mapHidden(r) && placeOf(r)).join(), '', 'trang thuộc luồng thì không bị ẩn bản đồ')
eq(subsOf(6, ALL).length, 0, 'chưa có công thức: không có bước nhỏ cần công thức')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
