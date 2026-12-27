/**
 * Kiểm tra bảng tinh dầu trong lib/essential-oils.ts:
 * mã và INCI phải khớp thư viện, chất gây dị ứng ghi trong bảng phải trùng với thư viện,
 * phép tính nồng độ chất gây dị ứng và các cảnh báo phải chạy đúng.
 */
import { readFileSync } from 'node:fs'
import {
  ALLERGEN_VI, CAPS, ESSENTIAL_OILS, EO_BY_ID, KIDS_VI, LABEL_THRESHOLD, OXID_VI,
  allergensToLabel, eoIssues, pickEssentialOils, totalEo, type Allergen,
} from '../lib/essential-oils.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)

type Ing = { id: string; inci_name: string | null; functions: string[] | null; allergens: string[] | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng đủ và khớp thư viện ---
ok(ESSENTIAL_OILS.length >= 30, `cần ít nhất 30 tinh dầu, đang có ${ESSENTIAL_OILS.length}`)
const seen = new Set<string>()
for (const e of ESSENTIAL_OILS) {
  ok(!seen.has(e.id), `mã trùng: ${e.id}`)
  seen.add(e.id)
  const ing = byId.get(e.id)
  ok(!!ing, `không có ${e.id} trong thư viện nguyên liệu`)
  if (ing) {
    ok((ing.inci_name || '').toUpperCase() === e.inci.toUpperCase(), `INCI lệch: ${e.id} ghi "${e.inci}", thư viện ghi "${ing.inci_name}"`)
    ok((ing.functions || []).includes('fragrance'), `${e.id} trong thư viện không gắn nhãn fragrance`)
    // chất gây dị ứng ghi trong bảng phải nằm trong danh sách của thư viện
    for (const k of Object.keys(e.parts)) ok((ing.allergens || []).includes(k), `${e.id} ghi ${k} nhưng thư viện không liệt kê chất này`)
  }
  ok(e.months >= 12 && e.months <= 60, `hạn dùng sai: ${e.id}`)
  ok(e.note.length > 20, `ghi chú quá ngắn: ${e.id}`)
  ok(EO_BY_ID[e.id] === e, `tra theo mã hỏng: ${e.id}`)
  if (e.maxSkin != null) ok(e.maxSkin > 0 && e.maxSkin <= 20, `mức tối đa sai: ${e.id}`)
  // có giới hạn thì phải nói nguồn, không giới hạn thì thôi
  eq(e.src != null, e.maxSkin != null, `nguồn con số phải đi cùng mức tối đa: ${e.id}`)
  // quang độc thì mức tối đa phải bằng chính giới hạn quang độc
  if (e.photo != null) {
    eq(e.maxSkin, e.photo, `tinh dầu quang độc phải lấy luôn mức quang độc làm mức tối đa: ${e.id}`)
    ok(/quang độc|furocoumarin|cháy nắng/i.test(e.caution || ''), `tinh dầu quang độc phải nói rõ trong lưu ý: ${e.id}`)
  }
  // tinh dầu cấm cho trẻ nhỏ phải giải thích vì sao
  if (e.kids === 0) ok(!!e.caution, `tinh dầu tránh cho trẻ nhỏ phải có lưu ý: ${e.id}`)
  // mau oxy hoá thì hạn dùng không được dài
  if (e.oxid === 0) ok(e.months <= 12, `tinh dầu mau oxy hoá không thể để ${e.months} tháng: ${e.id}`)
  for (const [k, v] of Object.entries(e.parts)) {
    ok(!!ALLERGEN_VI[k as Allergen], `chất gây dị ứng lạ: ${k}`)
    ok(v > 0 && v <= 95, `tỉ lệ ${k} trong ${e.id} không hợp lý: ${v}`)
  }
  const sum = Object.values(e.parts).reduce((s, v) => s + v, 0)
  ok(sum <= 100, `tổng các chất gây dị ứng của ${e.id} vượt 100%`)
}
ok(ESSENTIAL_OILS.filter((e) => e.photo != null).length >= 5, 'cần ít nhất 5 tinh dầu quang độc trong bảng')
ok(ESSENTIAL_OILS.filter((e) => e.kids === 0).length >= 6, 'cần ít nhất 6 tinh dầu tránh cho trẻ nhỏ')
ok(ESSENTIAL_OILS.filter((e) => Object.keys(e.parts).length === 0).length >= 3, 'cần vài tinh dầu không có chất gây dị ứng phải ghi nhãn')
eq(KIDS_VI[0], 'tránh cho trẻ nhỏ', 'nhãn trẻ nhỏ sai')
eq(OXID_VI[0], 'mau oxy hoá', 'nhãn oxy hoá sai')
eq(LABEL_THRESHOLD['bôi lưu'], 0.001, 'ngưỡng ghi nhãn sản phẩm bôi lưu')
eq(LABEL_THRESHOLD['rửa trôi'], 0.01, 'ngưỡng ghi nhãn sản phẩm rửa trôi')
ok(CAPS.length >= 4, 'cần ít nhất 4 mức tổng tinh dầu theo loại sản phẩm')
// ngưỡng ghi nhãn tính theo phần trăm thành phẩm, không phải theo phần đơn vị
ok(LABEL_THRESHOLD['bôi lưu'] * 1000 === 1, 'ngưỡng bôi lưu phải là 0,001% chứ không phải 0,1%')
ok(allergensToLabel([{ id: 'ing_lavender_oil', pct: 0.005 }], 'bôi lưu').length > 0, 'ngưỡng bôi lưu phải bắt được lượng rất nhỏ')
for (const c of CAPS) ok(c.max > 0 && c.max <= 5, `mức tổng tinh dầu sai: ${c.key}`)

// Vài con số then chốt
eq(EO_BY_ID['ing_citrus_aurantium_bergamia_peel_oil_expressed'].photo, 0.4, 'bergamot ép lạnh giới hạn 0,4%')
eq(EO_BY_ID['ing_citrus_aurantium_bergamia_peel_oil_expressed'].src, 'IFRA', 'con số bergamot lấy từ IFRA')
eq(EO_BY_ID['ing_cinnamomum_zeylanicum_bark_oil'].maxSkin, 0.07, 'quế vỏ giới hạn 0,07%')
eq(EO_BY_ID['ing_sweet_orange_oil'].photo, null, 'cam ngọt không quang độc')
eq(EO_BY_ID['ing_citrus_reticulata_peel_oil'].photo, null, 'quýt không quang độc')
eq(EO_BY_ID['ing_mentha_piperita_oil'].kids, 0, 'bạc hà cay tránh cho trẻ nhỏ')
eq(EO_BY_ID['ing_tea_tree_oil'].months, 12, 'tràm trà chỉ để được một năm')

// --- 2. Cộng chất gây dị ứng và ngưỡng ghi nhãn ---
const lav = allergensToLabel([{ id: 'ing_lavender_oil', pct: 0.5 }], 'bôi lưu')
ok(lav.some((l) => l.allergen === 'linalool'), 'oải hương 0,5% phải ghi linalool')
eq(lav.find((l) => l.allergen === 'linalool')!.pct, 0.175, 'linalool từ 0,5% oải hương')
ok(lav.some((l) => l.allergen === 'limonene'), 'oải hương 0,5% cũng vượt ngưỡng limonene')
const tiny = allergensToLabel([{ id: 'ing_lavender_oil', pct: 0.001 }], 'bôi lưu')
eq(tiny.length, 0, 'lượng quá nhỏ thì không phải ghi gì')
const rinse = allergensToLabel([{ id: 'ing_lavender_oil', pct: 0.01 }], 'rửa trôi')
eq(rinse.length, 0, 'ngưỡng sản phẩm rửa trôi cao gấp mười lần')
const rinse2 = allergensToLabel([{ id: 'ing_lavender_oil', pct: 0.1 }], 'rửa trôi')
ok(rinse2.some((l) => l.allergen === 'linalool'), 'rửa trôi 0,1% oải hương thì phải ghi linalool')
const two = allergensToLabel([{ id: 'ing_lavender_oil', pct: 0.3 }, { id: 'ing_geranium_oil', pct: 0.3 }], 'bôi lưu')
const lin = two.find((l) => l.allergen === 'linalool')!
ok(lin.from.length === 2, 'linalool cộng dồn từ cả hai tinh dầu')
ok(two[0].pct >= two[two.length - 1].pct, 'xếp theo nồng độ giảm dần')
eq(allergensToLabel([{ id: 'ing_glycerin', pct: 5 }], 'bôi lưu').length, 0, 'không có tinh dầu thì không có gì phải ghi')
eq(totalEo([{ id: 'ing_lavender_oil', pct: 0.5 }, { id: 'ing_glycerin', pct: 5 }]), 0.5, 'tổng tinh dầu không tính nguyên liệu khác')

// --- 3. Cảnh báo ---
const photo = eoIssues([{ id: 'ing_citrus_aurantium_bergamia_peel_oil_expressed', pct: 1 }], { use: 'bôi lưu' })
ok(photo.some((i) => i.id.startsWith('photo-')), 'bergamot 1% trong sản phẩm bôi lưu phải báo quang độc')
ok(photo.some((i) => /cất hơi nước|tách furocoumarin/.test(i.fix)), 'cách sửa nhắc bản không quang độc')
const photoRinse = eoIssues([{ id: 'ing_citrus_aurantium_bergamia_peel_oil_expressed', pct: 1 }], { use: 'rửa trôi' })
ok(!photoRinse.some((i) => i.id.startsWith('photo-')), 'sản phẩm rửa trôi thì không báo quang độc')
const cinnamon = eoIssues([{ id: 'ing_cinnamomum_zeylanicum_bark_oil', pct: 0.5 }], { use: 'bôi lưu' })
ok(cinnamon.some((i) => i.id === 'max-ing_cinnamomum_zeylanicum_bark_oil'), 'quế vỏ 0,5% phải báo vượt mức')
const fine = eoIssues([{ id: 'ing_lavender_oil', pct: 0.5 }], { use: 'bôi lưu' })
eq(fine.length, 0, `oải hương 0,5% thì không có gì để báo: ${fine.map((i) => i.id).join(', ')}`)
const tooMuch = eoIssues([{ id: 'ing_lavender_oil', pct: 2 }], { use: 'bôi lưu' })
ok(tooMuch.some((i) => i.id === 'tong'), 'tổng 2% trong sản phẩm bôi lưu phải báo')
const faceCap = eoIssues([{ id: 'ing_lavender_oil', pct: 1 }], { use: 'bôi lưu', cap: 0.5 })
ok(faceCap.some((i) => i.id === 'tong'), 'mức riêng cho sản phẩm mặt phải chặt hơn')
const kidsEo = eoIssues([{ id: 'ing_mentha_piperita_oil', pct: 0.2 }], { use: 'bôi lưu', forKids: true })
ok(kidsEo.some((i) => i.id.startsWith('kids-')), 'bạc hà trong sản phẩm cho trẻ phải báo')
const kidsOk = eoIssues([{ id: 'ing_citrus_reticulata_peel_oil', pct: 0.2 }], { use: 'bôi lưu', forKids: true })
eq(kidsOk.length, 0, 'quýt thì hợp cho trẻ')
eq(eoIssues([{ id: 'ing_glycerin', pct: 5 }]).length, 0, 'không có tinh dầu thì không báo gì')

// --- 4. Chọn tinh dầu ---
const kidSafe = pickEssentialOils({ kids: true })
ok(kidSafe.length >= 8 && kidSafe.every((e) => e.kids === 2), 'lọc tinh dầu hợp trẻ em sai')
const sunSafe = pickEssentialOils({ sunSafe: true })
ok(sunSafe.every((e) => e.photo == null), 'lọc tinh dầu không quang độc sai')
ok(pickEssentialOils({ keeps: true }).every((e) => e.oxid === 2), 'lọc tinh dầu bền sai')
eq(pickEssentialOils({ limit: 3 }).length, 3, 'giới hạn số tinh dầu trả về')

// --- 5. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = []) => ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[] })
const run = (pt: 'leave_on' | 'rinse_off', rows: { pct: number; id: string; name: string; fn?: string[] }[]) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? []) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: pt as never, ph: 5.5, profile: {} as never, fit: null, scores: [],
  })

const sunCream = run('leave_on', [
  { pct: 98, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 1, id: 'ing_citrus_aurantium_bergamia_peel_oil_expressed', name: 'Bergamot ép lạnh', fn: ['fragrance'] },
])
ok(sunCream.some((x) => /vượt mức quang độc/.test(x.title)), 'Phòng pha chế báo bergamot quang độc')
ok(sunCream.some((x) => x.severity === 'serious' && /quang độc/.test(x.title)), 'lỗi quang độc phải ở mức nên sửa')
ok(sunCream.some((x) => /Nhãn phải ghi riêng/.test(x.title)), 'Phòng pha chế nhắc ghi chất gây dị ứng lên nhãn')

const plain = run('leave_on', [
  { pct: 99.7, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 0.3, id: 'ing_lavender_oil', name: 'Oải hương', fn: ['fragrance'] },
])
ok(!plain.some((x) => /vượt mức|quang độc/.test(x.title)), 'oải hương 0,3% thì không bị chê')
ok(plain.some((x) => /Nhãn phải ghi riêng/.test(x.title)), 'vẫn nhắc ghi linalool lên nhãn')

if (fail) { console.error(`\n${fail} kiểm tra hỏng`); process.exit(1) }
console.log(`OK tinh dầu: ${ESSENTIAL_OILS.length} tinh dầu, mã và chất gây dị ứng khớp thư viện, cảnh báo quang độc và ghi nhãn chạy đúng`)
