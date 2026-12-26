/**
 * Kiểm tra bảng dầu nền trong lib/carrier-oils.ts:
 * mã nguyên liệu và INCI phải khớp thư viện, thành phần axit béo phải cộng lại gần 100,
 * nhóm độ bền phải ăn khớp với chỉ số iod, và các hàm gộp pha dầu phải nói đúng.
 */
import { readFileSync } from 'node:fs'
import { KEEPERS, KEEP_NOTE, OILS, OIL_BY_ID, STORAGE, blendProfile, pickOils, type Fat } from '../lib/carrier-oils.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }

type Ing = { id: string; inci_name: string | null; name_vi: string | null; functions: string[] | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng đủ, không trùng, mã có thật trong thư viện ---
ok(OILS.length >= 35, `cần ít nhất 35 dầu, đang có ${OILS.length}`)
const ids = new Set<string>()
for (const o of OILS) {
  ok(!ids.has(o.id), `mã trùng: ${o.id}`)
  ids.add(o.id)
  const ing = byId.get(o.id)
  ok(!!ing, `không có ${o.id} trong thư viện nguyên liệu`)
  if (ing) ok((ing.inci_name || '').toUpperCase() === o.inci.toUpperCase(), `INCI lệch với thư viện: ${o.id} ghi "${o.inci}", thư viện ghi "${ing.inci_name}"`)
  ok(o.how.length > 25, `mô tả quá ngắn: ${o.id}`)
  ok(['dầu', 'bơ', 'chế biến'].includes(o.kind), `loại sai: ${o.id}`)
  ok(['nhẹ', 'vừa', 'nặng'].includes(o.feel), `cảm giác sai: ${o.id}`)
}

// --- 2. Thành phần axit béo cộng lại gần 100 ---
for (const o of OILS) {
  const sum = (Object.keys(o.fat) as (keyof Fat)[]).reduce((s, k) => s + o.fat[k], 0)
  ok(sum >= 97 && sum <= 103, `${o.name}: axit béo cộng lại ${sum}%, phải quanh 100%`)
  for (const k of Object.keys(o.fat) as (keyof Fat)[]) ok(o.fat[k] >= 0 && o.fat[k] <= 100, `${o.name}: ${k} ngoài khoảng 0–100`)
  ok(o.fat.other < 10 || !!o.special, `${o.name}: phần "khác" ${o.fat.other}% mà không giải thích trong special`)
}

// --- 3. Độ bền ăn khớp chỉ số iod và hạn dùng ---
for (const o of OILS) {
  ok(o.iodine[0] <= o.iodine[1] && o.iodine[1] <= 210, `chỉ số iod sai: ${o.id}`)
  ok(o.months[0] <= o.months[1] && o.months[0] >= 3, `hạn dùng sai: ${o.id}`)
  if (o.keep === 'bền') {
    ok(o.months[0] >= 12, `${o.name}: nhóm bền mà hạn chỉ ${o.months[0]} tháng`)
    ok(o.iodine[1] <= 95 || !!o.special, `${o.name}: chỉ số iod ${o.iodine[1]} mà vẫn xếp bền thì phải nói rõ vì sao trong special`)
  }
  if (o.keep === 'mau ôi') {
    ok(o.iodine[1] >= 115 || o.fat.linolenic >= 15, `${o.name}: xếp mau ôi nhưng chỉ số iod ${o.iodine[1]} và linolenic ${o.fat.linolenic}%`)
    ok(o.months[1] <= 12, `${o.name}: xếp mau ôi mà hạn tới ${o.months[1]} tháng`)
    ok(!!o.caution || !!o.chill, `${o.name}: dầu mau ôi phải có lời dặn giữ gìn`)
  }
  if (o.chill) ok(o.keep === 'mau ôi', `${o.name}: chỉ dầu mau ôi mới cần tủ lạnh`)
}
ok(OILS.filter((o) => o.keep === 'bền').length >= 10, 'cần ít nhất 10 dầu bền để người dùng có lựa chọn')
ok(OILS.filter((o) => o.kind === 'bơ').length >= 5, 'cần ít nhất 5 loại bơ')
ok((['bền', 'vừa', 'mau ôi'] as const).every((k) => KEEP_NOTE[k].length > 20), 'mỗi nhóm độ bền phải có chú thích')

// --- 4. Vài điều phải đúng về từng dầu ---
ok(OIL_BY_ID['ing_squalane'].iodine[1] <= 2, 'squalane gần như không có nối đôi')
ok(OIL_BY_ID['ing_jojoba'].keep === 'bền' && /sáp/.test(OIL_BY_ID['ing_jojoba'].special || ''), 'jojoba bền vì là sáp lỏng')
ok(OIL_BY_ID['ing_rosehip'].chill === true, 'dầu tầm xuân phải để tủ lạnh')
ok(OIL_BY_ID['ing_plukenetia_volubilis_seed_oil'].fat.linolenic >= 40, 'sacha inchi rất nhiều alpha-linolenic')
ok(OIL_BY_ID['ing_coconut'].fat.sat >= 85 && /bít tắc/.test(OIL_BY_ID['ing_coconut'].caution || ''), 'dầu dừa no và dễ bít tắc')
ok(OIL_BY_ID['ing_carthamus_tinctorius_seed_oil'].fat.linoleic >= 70, 'dầu rum rất nhiều linoleic')

// --- 5. Chất chống oxy hoá và cách cất giữ ---
ok(KEEPERS.length >= 3 && STORAGE.length >= 4, 'thiếu phần giữ dầu lâu hỏng')
for (const k of KEEPERS) {
  const hit = lib.some((i) => (i.inci_name || '').toUpperCase() === k.inci.toUpperCase())
  ok(hit, `không có ${k.inci} trong thư viện nguyên liệu`)
  ok(/%/.test(k.pct), `thiếu liều cho ${k.name}`)
}

// --- 6. Gộp pha dầu ---
const empty = blendProfile([])
ok(empty.months === null && empty.notes.length === 0 && empty.limiting === null, 'pha rỗng thì không nói gì')
ok(blendProfile([{ id: 'ing_khong_co', pct: 5 }]).missing.length === 1, 'mã lạ phải được báo là thiếu')

const one = blendProfile([{ id: 'ing_squalane', pct: 10 }])
ok(one.fat.sat === 100 && one.iodine <= 1, 'một mình squalane: no hoàn toàn')
ok(one.feel === 'nhẹ' && one.months === 36, 'một mình squalane: nhẹ và để được lâu')

const mix = blendProfile([{ id: 'ing_squalane', pct: 5 }, { id: 'ing_rosehip', pct: 5 }])
ok(mix.limiting?.id === 'ing_rosehip', 'hạn của pha lấy theo dầu ngắn hạn nhất')
ok(mix.notes.some((n) => n.includes('mau ôi')), 'pha có dầu mau ôi phải được nhắc')
ok(mix.notes.some((n) => n.includes('vitamin E')), 'phải khuyên thêm vitamin E')
ok(Math.abs(mix.iodine - (1 + 175) / 2) < 2, `chỉ số iod trung bình sai: ${mix.iodine}`)

const linoleic = blendProfile([{ id: 'ing_carthamus_tinctorius_seed_oil', pct: 10 }])
ok(linoleic.notes.some((n) => n.includes('da dầu')), 'pha nhiều linoleic hợp da dầu mụn')

const heavy = blendProfile([{ id: 'ing_coconut', pct: 10 }, { id: 'ing_cocoa_butter', pct: 10 }])
ok(heavy.feel === 'nặng' && heavy.notes.some((n) => n.includes('no')), 'pha nhiều axit béo no thì nặng')

const stable = blendProfile([{ id: 'ing_jojoba', pct: 10 }, { id: 'ing_camellia_oleifera_seed_oil', pct: 10 }])
ok(!stable.notes.some((n) => n.includes('mau ôi')), 'pha toàn dầu bền thì không bị nhắc')

// --- 7. Gợi ý dầu ---
const light = pickOils({ feel: 'nhẹ' })
ok(light.length >= 5 && light.every((o) => o.feel === 'nhẹ'), 'lọc theo cảm giác nhẹ')
ok(light[0].keep === 'bền', 'gợi ý xếp dầu bền lên trước')
ok(pickOils({ keep: 'mau ôi' }).every((o) => o.keep === 'mau ôi'), 'lọc theo độ bền')
ok(pickOils().length === OILS.length, 'không lọc thì trả về cả bảng')

if (fail) { console.error(`\n${fail} kiểm tra hỏng`); process.exit(1) }
console.log(`OK dầu nền: ${OILS.length} dầu và bơ, mã khớp thư viện, axit béo và độ bền nhất quán`)
