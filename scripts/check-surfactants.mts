/**
 * Kiểm tra bảng chất tẩy rửa trong lib/surfactants.ts:
 * mã và INCI phải khớp thư viện, hàm lượng hoạt chất và khoảng pH phải hợp lệ,
 * phép quy đổi hoạt chất phải đúng, và các cảnh báo phải bắt đúng lỗi phối hệ.
 */
import { readFileSync } from 'node:fs'
import {
  CATION_NAME, CATION_POLYMERS, CATION_SURFACTANTS, CHARGE_NOTE, LEVEL_VI, SURFACTANTS, SURFACTANT_BY_ID, WASH_BY_KEY, WASH_TYPES,
  activeFrom, cleanserIssues, pickSurfactants, starterSystem, suppliedFor, totalActive,
} from '../lib/surfactants.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)

type Ing = { id: string; inci_name: string | null; functions: string[] | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng đủ và khớp thư viện ---
ok(SURFACTANTS.length >= 30, `cần ít nhất 30 chất tẩy rửa, đang có ${SURFACTANTS.length}`)
const ids = new Set<string>()
for (const s of SURFACTANTS) {
  ok(!ids.has(s.id), `mã trùng: ${s.id}`)
  ids.add(s.id)
  const ing = byId.get(s.id)
  ok(!!ing, `không có ${s.id} trong thư viện nguyên liệu`)
  if (ing) {
    ok((ing.inci_name || '').toUpperCase() === s.inci.toUpperCase(), `INCI lệch: ${s.id} ghi "${s.inci}", thư viện ghi "${ing.inci_name}"`)
    ok((ing.functions || []).includes('surfactant'), `${s.id} trong thư viện không gắn nhãn surfactant`)
  }
  ok(s.active > 0 && s.active <= 100, `hàm lượng hoạt chất sai: ${s.id}`)
  ok(s.min > 0 && s.max >= s.min && s.max <= 20, `khoảng hoạt chất sai: ${s.id}`)
  ok(s.phMin < s.phMax && s.phMin >= 3 && s.phMax <= 12, `khoảng pH sai: ${s.id}`)
  ok(s.how.length > 30, `cách dùng quá ngắn: ${s.id}`)
  ok(SURFACTANT_BY_ID[s.id] === s, `tra theo mã hỏng: ${s.id}`)
  // chất bột mịn phải nhắc khẩu trang, vì bụi chất tẩy rửa hại đường hô hấp
  if (s.form === 'bột') ok(/khẩu trang/.test(s.caution || ''), `chất dạng bột phải nhắc khẩu trang: ${s.id}`)
  // chất rửa mạnh phải có lưu ý
  if (s.mild === 0) ok(!!s.caution, `chất rửa mạnh phải có lưu ý: ${s.id}`)
  // hệ không đặc theo muối: chất chính phải nói cách làm đặc khác hoặc có lưu ý
  ok(s.role === 'chính' || s.role === 'phụ', `vai trò sai: ${s.id}`)
}
ok(Object.keys(CHARGE_NOTE).length === 4, 'phải có bốn nhóm điện tích')
ok(LEVEL_VI[0] === 'thấp' && LEVEL_VI[2] === 'cao', 'nhãn mức độ sai')

// --- 2. Đủ mỗi nhóm để còn có cái mà chọn ---
for (const c of ['anion', 'lưỡng tính', 'không ion', 'xà phòng'] as const) {
  const n = SURFACTANTS.filter((s) => s.charge === c).length
  ok(n >= 2, `nhóm ${c} chỉ có ${n} chất`)
}
ok(SURFACTANTS.filter((s) => s.mild === 2).length >= 10, 'cần ít nhất 10 chất thật dịu')
ok(SURFACTANTS.filter((s) => s.saltThick).length >= 8, 'cần ít nhất 8 chất đặc được theo muối')
ok(SURFACTANTS.filter((s) => s.role === 'chính').length >= 15, 'cần ít nhất 15 chất làm chất chính')

// Xà phòng chỉ sống ở kiềm, và phải nói rõ chuyện tách axit béo
for (const s of SURFACTANTS.filter((x) => x.charge === 'xà phòng')) {
  ok(s.phMin >= 9, `xà phòng phải cần pH từ 9 trở lên: ${s.id}`)
  ok(/axit béo/.test(s.caution || ''), `xà phòng phải nhắc chuyện tách axit béo: ${s.id}`)
}
// Glucosid là không ion nên dùng chung được với chất xả cation
for (const id of ['ing_decyl_glucoside', 'ing_coco_glucoside', 'ing_lauryl_glucoside']) {
  const s = SURFACTANT_BY_ID[id]
  ok(!!s && s.charge === 'không ion', `${id} phải là chất không ion`)
  ok(!!s && !s.saltThick, `${id} không được đánh dấu đặc theo muối`)
}
// Vài con số then chốt lấy từ bảng kỹ thuật của nhà sản xuất
eq(SURFACTANT_BY_ID['ing_sci'].active, 83, 'SCI khoảng 83% hoạt chất')
eq(SURFACTANT_BY_ID['ing_disodium_laureth_sulfosuccinate'].phMin, 5.5, 'sulfosuccinat cần pH từ 5,5')
eq(SURFACTANT_BY_ID['ing_disodium_laureth_sulfosuccinate'].phMax, 8, 'sulfosuccinat hỏng trên pH 8')
eq(SURFACTANT_BY_ID['ing_sodium_cocoyl_glutamate'].phMin, 5, 'glutamat cần pH từ 5')
eq(SURFACTANT_BY_ID['ing_sodium_cocoyl_glycinate'].phMin, 6, 'glycinat cần pH từ 6')
eq(SURFACTANT_BY_ID['ing_capb'].active, 30, 'betain bán ra khoảng 30% hoạt chất')

// Danh sách cation phải có thật trong thư viện, và polymer cation không được nằm chung
for (const id of CATION_SURFACTANTS) {
  ok(byId.has(id), `không có chất xả cation ${id} trong thư viện`)
  ok(!!CATION_NAME[id], `thiếu tên tiếng Việt cho ${id}`)
}
for (const id of CATION_POLYMERS) {
  ok(byId.has(id), `không có polymer cation ${id} trong thư viện`)
  ok(!CATION_SURFACTANTS.includes(id), `polymer cation ${id} không được tính là xung khắc`)
  ok(!!CATION_NAME[id], `thiếu tên tiếng Việt cho ${id}`)
}

// --- 3. Quy đổi hoạt chất ---
eq(activeFrom('ing_capb', 10), 3, '10% betain cho 3% hoạt chất')
eq(activeFrom('ing_sci', 10), 8.3, '10% SCI cho 8,3% hoạt chất')
eq(activeFrom('ing_khong_co', 10), 0, 'chất lạ thì không tính hoạt chất')
eq(suppliedFor('ing_capb', 3), 10, 'muốn 3% hoạt chất betain thì cân 10%')
eq(suppliedFor('ing_khong_co', 3), null, 'chất lạ thì không quy đổi được')
eq(totalActive([{ id: 'ing_capb', pct: 10 }, { id: 'ing_sci', pct: 10 }]), 11.3, 'cộng tổng hoạt chất')
eq(totalActive([]), 0, 'công thức rỗng thì tổng bằng 0')

// --- 4. Cảnh báo phối hệ ---
const say = (xs: { id: string }[]) => xs.map((x) => x.id).sort().join(' ')

const catFight = cleanserIssues([{ id: 'ing_sles', pct: 10 }, { id: 'ing_capb', pct: 6 }], {
  ph: 5.5, others: ['ing_sles', 'ing_capb', 'ing_btms50_blend'],
})
ok(catFight.some((i) => i.id === 'cation'), 'chất anion gặp BTMS phải báo kỵ nhau')
ok(catFight.some((i) => /polyquaternium/.test(i.fix)), 'cách sửa phải nhắc polymer cation')
const catOk = cleanserIssues([{ id: 'ing_sles', pct: 10 }, { id: 'ing_capb', pct: 6 }], {
  ph: 5.5, others: ['ing_sles', 'ing_capb', 'ing_polyquaternium_7'],
})
ok(!catOk.some((i) => i.id === 'cation'), 'polymer cation thì không báo kỵ nhau')

const phLow = cleanserIssues([{ id: 'ing_sodium_cocoyl_glutamate', pct: 20 }], { ph: 4.5 })
ok(phLow.some((i) => i.id === 'ph-ing_sodium_cocoyl_glutamate'), 'glutamat ở pH 4,5 phải báo')
ok(phLow.some((i) => /Nâng pH/.test(i.fix)), 'pH thấp thì bảo nâng pH')
const phHigh = cleanserIssues([{ id: 'ing_disodium_laureth_sulfosuccinate', pct: 20 }], { ph: 9 })
ok(phHigh.some((i) => /Hạ pH/.test(i.fix)), 'pH cao thì bảo hạ pH')
const soapAcid = cleanserIssues([{ id: 'ing_potassium_cocoate', pct: 30 }], { ph: 7 })
ok(soapAcid.some((i) => i.id === 'ph-ing_potassium_cocoate'), 'xà phòng ở pH 7 phải báo')
const phFine = cleanserIssues([{ id: 'ing_sodium_cocoyl_glutamate', pct: 20 }, { id: 'ing_capb', pct: 6 }], { ph: 5.5 })
ok(!phFine.some((i) => i.id.startsWith('ph-')), 'hệ glutamat ở pH 5,5 thì không báo pH')

const strong = cleanserIssues([{ id: 'ing_sles', pct: 30 }, { id: 'ing_capb', pct: 10 }], { ph: 5.5, wash: 'rua_mat' })
ok(strong.some((i) => i.id === 'manh'), 'sữa rửa mặt 24% hoạt chất phải báo quá mạnh')
const weak = cleanserIssues([{ id: 'ing_capb', pct: 4 }, { id: 'ing_sci', pct: 1 }], { ph: 5.5, wash: 'sua_tam' })
ok(weak.some((i) => i.id === 'yeu'), 'sữa tắm 2% hoạt chất phải báo hơi thấp')
const justRight = cleanserIssues([{ id: 'ing_sci', pct: 8 }, { id: 'ing_capb', pct: 10 }], { ph: 5.5, wash: 'rua_mat' })
ok(!justRight.some((i) => i.id === 'manh' || i.id === 'yeu'), `9,6% hoạt chất cho sữa rửa mặt là vừa, nhưng báo: ${say(justRight)}`)

const alone = cleanserIssues([{ id: 'ing_sls', pct: 10 }], { ph: 5.5 })
ok(alone.some((i) => i.id === 'thieu-luong-tinh'), 'SLS đứng một mình phải báo thiếu chất lưỡng tính')
const withBetaine = cleanserIssues([{ id: 'ing_sls', pct: 10 }, { id: 'ing_capb', pct: 10 }], { ph: 5.5 })
ok(!withBetaine.some((i) => i.id === 'thieu-luong-tinh'), 'có betain rồi thì thôi')

const saltGel = cleanserIssues([{ id: 'ing_decyl_glucoside', pct: 20 }], { ph: 5.5, salts: ['ing_sodium_chloride'] })
ok(saltGel.some((i) => i.id === 'muoi-khong-dac'), 'hệ glucosid có muối phải báo muối không làm đặc')
const saltOk = cleanserIssues([{ id: 'ing_sles', pct: 20 }, { id: 'ing_capb', pct: 6 }], { ph: 5.5, salts: ['ing_sodium_chloride'] })
ok(!saltOk.some((i) => i.id === 'muoi-khong-dac'), 'hệ SLES thì muối làm đặc được')
const noSalt = cleanserIssues([{ id: 'ing_decyl_glucoside', pct: 20 }], { ph: 5.5 })
ok(!noSalt.some((i) => i.id === 'muoi-khong-dac'), 'không có muối thì không cần nhắc')
eq(cleanserIssues([{ id: 'ing_glycerin', pct: 5 }], { ph: 5.5 }).length, 0, 'công thức không có chất tẩy rửa thì không báo gì')

// --- 5. Chọn chất và hệ khởi điểm ---
const mild55 = pickSurfactants({ ph: 5.5, mild: true, role: 'chính' })
ok(mild55.length >= 5, `pH 5,5 phải còn ít nhất 5 chất chính thật dịu, đang có ${mild55.length}`)
ok(mild55.every((s) => s.mild === 2 && s.phMin <= 5.5 && s.phMax >= 5.5), 'lọc theo pH và độ dịu sai')
ok(!mild55.some((s) => s.id === 'ing_sodium_cocoyl_glycinate'), 'glycinat không được lọt vào pH 5,5')
ok(!pickSurfactants({ ph: 5.5 }).some((s) => s.charge === 'xà phòng'), 'xà phòng không được lọt vào pH 5,5')
const cationOk = pickSurfactants({ cationOk: true })
ok(cationOk.length >= 4 && cationOk.every((s) => s.charge === 'không ion'), 'lọc chất dùng chung được với cation sai')
eq(pickSurfactants({ limit: 3 }).length, 3, 'giới hạn số chất trả về')
const foamy = pickSurfactants({ foam: true })
ok(foamy.every((s) => s.foam === 2), 'lọc theo bọt sai')

ok(WASH_TYPES.length >= 6, 'cần ít nhất 6 loại sản phẩm làm sạch')
for (const wt of WASH_TYPES) {
  ok(wt.min > 0 && wt.max > wt.min && wt.max <= 20, `khoảng hoạt chất sai: ${wt.key}`)
  ok(WASH_BY_KEY[wt.key] === wt, `tra theo mã loại hỏng: ${wt.key}`)
  const st = starterSystem(wt.key)
  ok(!!st, `không gợi ý được hệ cho ${wt.key}`)
  if (st) {
    const sum = st.parts.reduce((s, p) => s + p.active, 0)
    ok(Math.abs(sum - st.total) < 0.05, `tổng hoạt chất của hệ gợi ý lệch: ${wt.key}`)
    ok(st.total >= wt.min && st.total <= wt.max, `hệ gợi ý nằm ngoài khoảng của ${wt.key}`)
    ok(st.parts.some((p) => p.s.role === 'chính'), `hệ gợi ý thiếu chất chính: ${wt.key}`)
    ok(st.parts.some((p) => p.s.charge === 'lưỡng tính'), `hệ gợi ý thiếu chất lưỡng tính: ${wt.key}`)
    for (const p of st.parts) ok(p.supplied >= p.active, `lượng cân phải lớn hơn lượng hoạt chất: ${p.s.id}`)
    // hệ gợi ý không được tự nó sinh ra cảnh báo
    const self = cleanserIssues(st.parts.map((p) => ({ id: p.s.id, pct: p.supplied })), { ph: 5.5, wash: wt.key })
    eq(self.length, 0, `hệ gợi ý cho ${wt.key} lại bị chính phần cảnh báo chê: ${say(self)}`)
  }
}
eq(starterSystem('khong_co' as never), null, 'loại lạ thì không gợi ý')

// --- 6. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = []) => ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[] })
const run = (ph: number | null, rows: { pct: number; id: string; name: string; fn?: string[] }[]) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? []) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: 'rinse_off' as never, ph, profile: {} as never, fit: null, scores: [],
  })

const shampoo = run(5.5, [
  { pct: 60, id: 'ing_water', name: 'Nước cất', fn: ['solvent'] },
  { pct: 25, id: 'ing_sles', name: 'SLES', fn: ['surfactant'] },
  { pct: 10, id: 'ing_capb', name: 'Cocamidopropyl betain', fn: ['surfactant'] },
  { pct: 3, id: 'ing_btms50_blend', name: 'BTMS-50', fn: ['conditioning'] },
])
ok(shampoo.some((x) => /kỵ chất xả cation/.test(x.title)), 'Phòng pha chế báo dầu gội anion kỵ BTMS')
ok(shampoo.some((x) => x.severity === 'serious' && /kỵ chất xả cation/.test(x.title)), 'lỗi kỵ cation phải ở mức nên sửa')

const acidWash = run(4.5, [
  { pct: 70, id: 'ing_water', name: 'Nước cất', fn: ['solvent'] },
  { pct: 25, id: 'ing_sodium_cocoyl_glutamate', name: 'Natri cocoyl glutamat', fn: ['surfactant'] },
])
ok(acidWash.some((x) => /không bền ở pH 4,5/.test(x.title)), 'Phòng pha chế báo glutamat ở pH 4,5')

const gentle = run(5.5, [
  { pct: 70, id: 'ing_water', name: 'Nước cất', fn: ['solvent'] },
  { pct: 20, id: 'ing_sodium_cocoyl_glutamate', name: 'Natri cocoyl glutamat', fn: ['surfactant'] },
  { pct: 8, id: 'ing_capb', name: 'Cocamidopropyl betain', fn: ['surfactant'] },
])
ok(!gentle.some((x) => /không bền|kỵ chất xả|đang là mạnh/.test(x.title)), 'hệ glutamat dịu thì không bị chê')

if (fail) { console.error(`\n${fail} kiểm tra hỏng`); process.exit(1) }
console.log(`OK chất tẩy rửa: ${SURFACTANTS.length} chất, mã khớp thư viện, quy đổi hoạt chất và cảnh báo phối hệ chạy đúng`)
