/**
 * Kiểm tra bảng chất giữ ẩm trong lib/humectants.ts: mã và INCI phải khớp thư viện,
 * khoảng liều phải trùng khoảng thường dùng của thư viện, giới hạn tan và khoảng pH phải đúng,
 * và các cảnh báo phải bắt đúng lỗi, kể cả khi chạy thật trong Phòng pha chế.
 */
import { readFileSync } from 'node:fs'
import {
  BIG_HA, GLYCERIN_TACK, HUMECTANTS, HUM_BY_ID, STICKY_TOTAL, TACK_VI,
  humectantIssues, pickHumectants, suggestHumectant, totalHumectant,
} from '../lib/humectants.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)

type Ing = { id: string; inci_name: string | null; functions: string[] | null; typical_use_pct: { min: number; max: number } | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng khớp thư viện ---
ok(HUMECTANTS.length >= 18, `cần ít nhất 18 chất giữ ẩm, đang có ${HUMECTANTS.length}`)
const seen = new Set<string>()
for (const h of HUMECTANTS) {
  ok(!seen.has(h.id), `mã trùng: ${h.id}`)
  seen.add(h.id)
  const ing = byId.get(h.id)
  ok(!!ing, `không có ${h.id} trong thư viện`)
  if (ing) {
    ok((ing.inci_name || '').toUpperCase() === h.inci.toUpperCase(), `INCI lệch: ${h.id} ghi "${h.inci}", thư viện ghi "${ing.inci_name}"`)
    const t = ing.typical_use_pct
    if (t) ok(h.min >= t.min && h.max <= t.max, `khoảng liều ${h.id} (${h.min}–${h.max}%) phải nằm trong khoảng thư viện ${t.min}–${t.max}%`)
    const fns = ing.functions || []
    ok(fns.includes('humectant') || fns.includes('active'), `${h.id} phải được thư viện xếp vào nhóm giữ ẩm hoặc hoạt chất`)
  }
  ok(h.min > 0 && h.max >= h.min && h.max <= 30, `liều sai: ${h.id}`)
  ok(h.phMin < h.phMax && h.phMin >= 3 && h.phMax <= 10, `khoảng pH sai: ${h.id}`)
  ok(h.how.length > 30, `cách dùng quá ngắn: ${h.id}`)
  ok(HUM_BY_ID[h.id] === h, `tra theo mã hỏng: ${h.id}`)
  // chất kén nhiệt phải nói rõ nhiệt độ trong phần cách dùng hoặc phần thận trọng
  if (h.heat != null) ok(/°C|nguội|lạnh/.test(h.how + (h.caution ?? '')), `chất kén nhiệt phải dặn nhiệt độ: ${h.id}`)
  // chất có giới hạn tan phải cảnh báo chuyện kết tinh
  if (h.solub != null) ok(/kết tinh|lợn cợn/.test(h.caution ?? ''), `chất có giới hạn tan phải cảnh báo kết tinh: ${h.id}`)
  if (h.tack === 2) ok(/dính|bết/i.test(h.caution ?? ''), `chất dính rõ phải nói trong phần thận trọng: ${h.id}`)
}
ok(HUMECTANTS.filter((h) => h.natural).length >= 10, 'cần ít nhất 10 chất thiên nhiên')
ok(HUMECTANTS.filter((h) => h.tack === 0).length >= 4, 'cần ít nhất 4 chất không dính để thay glycerin')
ok(HUMECTANTS.some((h) => h.extra.includes('tăng lực bảo quản')), 'cần ít nhất một chất vừa giữ ẩm vừa tăng lực bảo quản')
eq(TACK_VI[2], 'dính rõ', 'nhãn độ dính sai')
for (const id of BIG_HA) ok(byId.has(id), `mã HA phân tử lớn ${id} không có trong thư viện`)

// --- 2. Vài số liệu phải đúng tài liệu ---
eq(HUM_BY_ID['ing_allantoin'].solub, 0.5, 'allantoin chỉ tan 0,5% trong nước')
eq(HUM_BY_ID['ing_panthenol'].heat, 40, 'panthenol cho vào lúc nguội dưới 40 °C')
eq(HUM_BY_ID['ing_panthenol'].phMax, 7, 'panthenol bền tới pH 7')
eq(HUM_BY_ID['ing_urea'].phMax, 5.5, 'urê phải giữ pH dưới 5,5')
eq(HUM_BY_ID['ing_glycerin'].tack, 2, 'glycerin là chất dính rõ')
eq(HUM_BY_ID['ing_sodium_lactate'].max, 2.5, 'natri lactat giữ dưới 2,5% trong sản phẩm bôi lưu')
eq(totalHumectant([{ id: 'ing_glycerin', pct: 5 }, { id: 'ing_betaine', pct: 3 }, { id: 'ing_aqua', pct: 80 }]), 8, 'cộng tổng chất giữ ẩm sai')
eq(totalHumectant([{ id: 'ing_glycerin', pct: 5 }, { id: 'ing_aloe', pct: 50 }]), 5, 'nước ép nha đam đứng thay nước, không tính là chất gây bết')

// --- 3. Cảnh báo ---
const many = humectantIssues([{ id: 'ing_glycerin', pct: 12 }, { id: 'ing_sorbitol', pct: 10 }])
ok(many.some((i) => i.id === 'tong-giu-am'), `tổng ${STICKY_TOTAL}% trở lên phải báo bết`)
ok(many.some((i) => i.id === 'glycerin-dinh'), `glycerin trên ${GLYCERIN_TACK}% phải báo dính`)
eq(humectantIssues([{ id: 'ing_glycerin', pct: 12 }, { id: 'ing_sorbitol', pct: 10 }], { use: 'rửa trôi' }).filter((i) => i.id === 'tong-giu-am').length, 0, 'sản phẩm rửa trôi thì không báo bết')

const grit = humectantIssues([{ id: 'ing_allantoin', pct: 1 }])
ok(grit.some((i) => i.id === 'tan-ing_allantoin'), 'allantoin 1% phải báo vượt giới hạn tan')
ok(grit.some((i) => /kết tinh/.test(i.why)), 'lý do phải nói chuyện kết tinh')
eq(humectantIssues([{ id: 'ing_allantoin', pct: 0.4 }]).filter((i) => i.id.startsWith('tan-')).length, 0, 'allantoin 0,4% thì không sao')

const smelly = humectantIssues([{ id: 'ing_urea', pct: 5 }], { ph: 7 })
ok(smelly.some((i) => i.id === 'ure-amoniac'), 'urê ở pH 7 phải báo mùi khai')
ok(smelly.some((i) => i.id === 'ph-ing_urea'), 'urê ở pH 7 cũng nằm ngoài khoảng bền')
eq(humectantIssues([{ id: 'ing_urea', pct: 5 }], { ph: 5 }).filter((i) => i.id === 'ure-amoniac').length, 0, 'urê ở pH 5 thì không sao')

const salty = humectantIssues([{ id: 'ing_sodium_lactate', pct: 4 }], { ph: 5 })
ok(salty.some((i) => i.id === 'lactat-nang'), 'natri lactat 4% bôi lưu phải báo')
ok(salty.some((i) => /nhạy nắng/.test(i.why)), 'lý do phải nói chuyện nhạy nắng')
eq(humectantIssues([{ id: 'ing_sodium_lactate', pct: 4 }], { ph: 5, use: 'rửa trôi' }).filter((i) => i.id === 'lactat-nang').length, 0, 'sản phẩm rửa trôi thì không báo')

const stringy = humectantIssues([{ id: 'ing_sodium_hyaluronate', pct: 1 }], { ph: 5 })
ok(stringy.some((i) => i.id === 'ha-keo-soi'), 'HA phân tử lớn 1% phải báo kéo sợi')
eq(humectantIssues([{ id: 'ing_sodium_hyaluronate', pct: 0.2 }], { ph: 5 }).filter((i) => i.id === 'ha-keo-soi').length, 0, 'HA 0,2% thì không sao')
eq(humectantIssues([{ id: 'ing_hydrolyzed_sodium_hyaluronate', pct: 0.5 }], { ph: 5 }).filter((i) => i.id === 'ha-keo-soi').length, 0, 'HA thuỷ phân không kéo sợi')

const bare = humectantIssues([{ id: 'ing_glycerin', pct: 5 }, { id: 'ing_betaine', pct: 5 }], { ph: 5, oilPct: 0 })
ok(bare.some((i) => i.id === 'thieu-khoa-am'), 'giữ ẩm nhiều mà không có pha dầu phải nhắc')
eq(humectantIssues([{ id: 'ing_glycerin', pct: 5 }, { id: 'ing_betaine', pct: 5 }], { ph: 5, oilPct: 8 }).filter((i) => i.id === 'thieu-khoa-am').length, 0, 'có pha dầu rồi thì thôi')

const cold = humectantIssues([{ id: 'ing_panthenol', pct: 2 }, { id: 'ing_honey', pct: 2 }], { ph: 5, oilPct: 8 })
const coldNote = cold.find((i) => i.id === 'cho-vao-nguoi')
ok(!!coldNote && /40/.test(coldNote.why), 'phải nhắc cho panthenol và mật ong vào lúc nguội')
eq(humectantIssues([{ id: 'ing_aqua', pct: 100 }]).length, 0, 'công thức không có chất giữ ẩm nào thì không báo')

// --- 4. Chọn chất ---
eq(pickHumectants({ limit: 1 })[0].id, 'ing_glycerin', 'glycerin là lựa chọn mặc định')
ok(pickHumectants({ natural: true }).every((h) => h.natural), 'lọc chất thiên nhiên sai')
ok(pickHumectants({ maxTack: 0 }).every((h) => h.tack === 0), 'lọc theo độ dính sai')
ok(pickHumectants({ ph: 8 }).every((h) => h.phMax >= 8), 'lọc theo pH sai')
ok(!pickHumectants({ ph: 8 }).some((h) => h.id === 'ing_urea'), 'urê không được gợi ý cho công thức pH 8')
ok(pickHumectants({ extra: 'tăng lực bảo quản' }).every((h) => h.extra.includes('tăng lực bảo quản')), 'lọc theo việc phụ sai')
eq(pickHumectants({ limit: 3 }).length, 3, 'giới hạn số chất trả về')

const s1 = suggestHumectant({ ph: 5.5 })
ok(/%/.test(s1) && /khoá ẩm/.test(s1), `gợi ý phải nêu liều và nhắc chất khoá ẩm: ${s1}`)
const s2 = suggestHumectant({ ph: 5.5, light: true })
ok(!/glycerin/i.test(s2), `gợi ý cho công thức ráo không được nêu glycerin: ${s2}`)
ok(/propanediol|butylene|pentylene|methylpropanediol/i.test(s2), `gợi ý cho công thức ráo phải nêu glycol nhẹ: ${s2}`)

// --- 5. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = [], phase?: string) =>
  ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[], phase_hint: phase ?? null })
const run = (rows: { pct: number; id: string; name: string; fn?: string[]; phase?: string }[], ph: number) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? [], r.phase) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: 'leave_on' as never, ph, profile: {} as never, fit: null, scores: [],
  })

const sticky = run([
  { pct: 70, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 25, id: 'ing_glycerin', name: 'Glycerin', fn: ['humectant'] },
], 5.5)
ok(sticky.some((x) => /dính tay/.test(x.title)), 'Phòng pha chế báo glycerin quá nhiều')
ok(sticky.some((x) => /khoá ẩm/.test(x.title)), 'Phòng pha chế nhắc thiếu chất khoá ẩm')

const ureaCream = run([
  { pct: 60, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 10, id: 'ing_urea', name: 'Urê', fn: ['humectant'] },
  { pct: 15, id: 'ing_squalane', name: 'Squalane', fn: ['emollient'], phase: 'oil' },
], 7)
ok(ureaCream.some((x) => /mùi khai/.test(x.title)), 'Phòng pha chế báo urê ở pH 7 sẽ dậy mùi khai')
ok(!ureaCream.some((x) => /khoá ẩm/.test(x.title)), 'công thức có squalane thì không nhắc khoá ẩm')

const fine = run([
  { pct: 70, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 4, id: 'ing_glycerin', name: 'Glycerin', fn: ['humectant'] },
  { pct: 0.2, id: 'ing_sodium_hyaluronate', name: 'Natri hyaluronat', fn: ['humectant'] },
  { pct: 10, id: 'ing_squalane', name: 'Squalane', fn: ['emollient'], phase: 'oil' },
], 5.5)
ok(!fine.some((x) => /giữ ẩm|dính tay|kéo sợi/.test(x.title)), `công thức cân đối thì không báo gì về giữ ẩm: ${fine.map((x) => x.title).join(' | ')}`)

const calm = (pct: number) => buildWarnings({
  items: [{ pct: 80, ing: ing('ing_aqua', 'Nước cất', ['solvent']) }, { pct, ing: { ...ing('ing_centella', 'Chiết xuất rau má', ['botanical_extract', 'active']), typical_min: 0.5, typical_max: 5 } }] as never,
  data: { limits: [], ingredients: [] } as never, pt: 'leave_on' as never, ph: 5.5, profile: { concerns: [], allergies: null } as never, fit: null, scores: [],
}).some((x) => /vượt khoảng khuyến nghị/.test(x.title))
ok(!calm(2), 'rau má 2% nằm trong mức dùng thường 0,5–5% thì không báo vượt')
ok(calm(6), 'rau má 6% cao hơn mức dùng thường thì phải báo vượt')

if (fail) { console.error(`\n${fail} lỗi`); process.exit(1) }
console.log(`OK giữ ẩm: ${HUMECTANTS.length} chất giữ ẩm, cảnh báo bết, kết tinh, mùi khai và thiếu khoá ẩm chạy đúng`)
