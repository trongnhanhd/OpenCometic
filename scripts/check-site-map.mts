/** Mọi trang của web thuộc đúng một bước nhỏ trên bản đồ, hoặc nằm trong danh sách ngoài luồng: node scripts/check-site-map.mts */
import { readdirSync, readFileSync } from 'node:fs'
import { MARKET_CLOSED } from '../lib/features.ts'
import { draftJourney, editorJourney, openJourney, savedJourney, startJourney, STOPS, type Journey } from '../lib/journey.ts'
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
const lost = links.filter(({ href }) => !routes.includes(href.split(/[?#]/)[0]))
eq(lost.map((x) => x.href).join(', '), '', `${links.length} liên kết trong bản đồ đều tới trang có thật`)
eq(links.filter(({ sub, href }) => { const [p, h] = href.split('#'); return placeOf(p.split('?')[0], h)?.sub !== sub }).map((x) => x.href).join(', '), '', 'bấm bước nhỏ nào thì bản đồ sáng đúng bước nhỏ đó')
const ids = [...Object.values(SITE_MAP).flat().flatMap((s) => s.ids ?? []), ...OFF_PARTS]
eq(new Set(ids).size, ids.length, 'không mục nào thuộc hai bước')
eq(placeOf('/recipes/gel', 'cach-lam')?.stop, 2, 'thẻ Cách làm: chặng 3')
eq(placeOf('/recipes/gel')?.stop, 1, 'trang công thức: chặng 2')
eq(subsOf(5, ALL, 'cua-nguoi-khac', 'cua-toi').some((x) => x.sub.own), false, 'công thức người khác: không mời gửi duyệt')
eq(subsOf(3, MARKET_CLOSED, 'x1').map((x) => x.href).join(' '), '/recipes/x1/mua /shopping /my/pantry /my/prices?recipe=x1', 'chưa có dữ liệu mua bán: không dẫn tới khu trống')
eq(placeOf('/recipes/gel', 'cong-dong'), null, 'phần đánh giá của người khác: không thuộc chặng nào')
eq(['/community', '/', '/my'].some((x) => mapHidden(x) || placeOf(x)), false, 'trang xem và trao đổi: bản đồ còn đó, không thuộc chặng nào')
eq(['/recipes/gel/mua', '/recipes/gel/bo-kit', '/recipes/gel/dat-lam', '/shopping', '/my/pantry', '/my/prices', '/suppliers', '/kits/7', '/my/sources'].map((x) => placeOf(x)?.stop).join(''), '333333333', 'đi chợ, giỏ, tủ, bảng giá, đặt mua: đều ở chặng 4')
eq(['/recipes/gel', '/recipes/gel/mua', '/recipes/new', '/recipes/dong-gop', '/shopping'].map(recipeOf).join(), 'gel,gel,,,', 'biết trang đang mở thuộc công thức nào')
eq(['/admin/kho', '/my/cua-hang', '/nang-cap', '/terms', '/login'].every(mapHidden), true, 'quản trị, bán hàng, tài khoản, quy chế: ẩn bản đồ')
eq(routes.filter((r) => mapHidden(r) && placeOf(r)).join(), '', 'trang thuộc luồng thì không bị ẩn bản đồ')
eq(subsOf(6, ALL).length, 0, 'chưa có công thức: không có bước nhỏ cần công thức')
eq(subsOf(3, ALL).map((x) => x.href).includes('/my/prices'), true, 'chưa theo công thức nào: mở bảng giá chung')

// Bấm một bước thì phải tới trang của đúng bước đó, với mọi trạng thái công thức
const make = { id: 7, made_on: '2026-12-01', weeks: [], stabDue: 0, stabDay: 0 }
const saved = ['draft', 'rejected', 'pending_review', 'published'].flatMap((status) => [false, true].flatMap((foreign) => [[], [make]].flatMap((makes) => [null, { id: 'x', status: 'draft' }].map((dossier) =>
  [`${status}${foreign ? ', của người khác' : ''}${makes.length ? ', có mẻ' : ''}${dossier ? ', có hồ sơ' : ''}`, savedJourney({ slug: 'x1', status, foreign, errors: null, makes, dossier, unpriced: 2 })!] as const))))
  .filter(([what]) => !what.includes('của người khác') || what.startsWith('published'))
const stray = saved.flatMap(([what, j]) => j.stops.flatMap((s, i) => {
  const [p, h] = (s.href ?? '').split('#')
  // Trang sửa chia bước bằng #ed-..., không có mục riêng trong SITE_MAP
  return p.endsWith('/edit') || placeOf(p.split('?')[0], h)?.stop === i ? [] : [`${what}: bước ${i + 1} mở ${s.href}`]
}))
eq(stray.join('; '), '', `${saved.length} trạng thái công thức: bấm bước nào tới đúng bước đó`)
const price = saved.find(([what]) => what === 'published, của người khác')![1]
eq(price.stops[3].guide?.href, '/my/prices?recipe=x1', 'nút Điền giá mở đúng công thức đang theo')
const dead = (j: Journey) => j.stops.filter((s) => !s.href && !s.lock).map((s) => s.key).join()
eq([startJourney(), draftJourney([]), openJourney('x1')].map(dead).join(), ',,', 'bước nào chưa mở được cũng nói rõ cần làm gì trước')
const blank = { step: 0, title: '', skinTypes: 0, items: 0, noPct: 0, total: 0, filler: null, hazards: 0, legal: 0, missing: [], steps: 0, suggesting: false, needsPh: false, noEquip: 0, processIssues: 0, unpriced: 0, badClaims: 0 }
eq(editorJourney(blank).stops.slice(5).every((s) => !!s.lock), true, 'trình soạn chưa lưu: bước 6 tới 9 nói rõ phải lưu trước')
// Khách xem bản rút gọn của trang công thức, không chia thẻ: các #neo của bản đồ phải có ở đó
const preview = readFileSync(new URL('../components/recipes/RecipePreview.tsx', import.meta.url), 'utf8')
const anchors = [...openJourney('x1').stops.map((s) => s.href), ...STOPS.flatMap((_, i) => subsOf(i, ALL, 'x1', undefined, true).map((x) => x.href))].filter((h): h is string => !!h?.startsWith('/recipes/x1#')).map((h) => h.split('#')[1])
eq([...new Set(anchors)].filter((a) => !preview.includes(`id="${a}"`) && !preview.includes(`'${a}'`)).join(), '', 'trang công thức cho khách có đủ nơi để bản đồ dẫn tới')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
