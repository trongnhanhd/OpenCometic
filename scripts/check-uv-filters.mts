/**
 * Kiểm tra bảng bộ lọc chống nắng trong lib/uv-filters.ts:
 * mức tối đa phải khớp Phụ lục VI trong data/catalog/eu_annex_entries.csv,
 * phổ và các hàm gợi ý phải nói đúng.
 */
import { readFileSync } from 'node:fs'
import {
  FILTERS, FILTER_BY_ID, BANDS, BAND_VI, BAND_NOTE, coverageOf, DIY_WARNING,
} from '../lib/uv-filters.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => {
  if (!cond) { console.error('FAIL ' + msg); fail++ }
}

// --- 1. Bảng đủ và không trùng ---
ok(FILTERS.length >= 20, `cần ít nhất 20 bộ lọc, đang có ${FILTERS.length}`)
const ids = new Set<string>()
const incis = new Set<string>()
for (const f of FILTERS) {
  ok(!ids.has(f.id), `mã trùng: ${f.id}`)
  ids.add(f.id)
  const key = f.inci.toUpperCase()
  ok(!incis.has(key), `INCI trùng: ${f.inci}`)
  incis.add(key)
  ok(f.id.startsWith('uv_'), `mã phải bắt đầu bằng uv_: ${f.id}`)
  ok(f.name.length > 1, `thiếu tên quen gọi: ${f.id}`)
  ok(f.note.length > 20, `ghi chú quá ngắn: ${f.id}`)
  ok(f.range[0] >= 250 && f.range[1] <= 400 && f.range[0] < f.range[1], `khoảng bước sóng sai: ${f.id}`)
  if (f.peak != null) ok(f.peak >= f.range[0] - 5 && f.peak <= f.range[1], `đỉnh hấp thụ nằm ngoài khoảng: ${f.id}`)
  ok(BANDS.some((b) => f.cover[b] > 0), `bộ lọc không phủ dải nào: ${f.id}`)
  ok(f.usa.length > 3, `thiếu tình trạng ở Mỹ: ${f.id}`)
  ok(['oil', 'water', 'powder'].includes(f.phase), `pha sai: ${f.id}`)
  if (!f.photostable) ok(!!f.caution, `bộ lọc kém bền sáng phải có cảnh báo: ${f.id}`)
}

// --- 2. Mức tối đa khớp Phụ lục VI của EU ---
const csv = readFileSync(new URL('../data/catalog/eu_annex_entries.csv', import.meta.url), 'utf8')
const rows: string[][] = []
{
  let row: string[] = [], cell = '', q = false
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i]
    if (q) { if (c === '"') { if (csv[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
}
const head = rows[0]
const col = (name: string) => head.indexOf(name)
const annexVi = rows.slice(1).filter((r) => r[col('annex')] === 'VI')
ok(annexVi.length > 20, `Phụ lục VI trong danh mục có ${annexVi.length} dòng, chờ hơn 20`)
for (const f of FILTERS) {
  if (f.maxEu == null) continue
  const needle = f.inci.toUpperCase()
  const hit = annexVi.filter((r) => {
    const names = r[col('inci_names')].toUpperCase().split(';').map((s) => s.trim())
    // Vài dòng để trống cột INCI và chỉ ghi tên trong cột chất, ví dụ VI/23
    return names.includes(needle) || r[col('substance')].toUpperCase().includes(needle)
  })
  ok(hit.length > 0, `không thấy ${f.inci} trong Phụ lục VI của danh mục`)
  if (!hit.length) continue
  const maxes = hit.map((r) => Number(r[col('max_pct')])).filter((n) => Number.isFinite(n) && n > 0)
  ok(maxes.includes(f.maxEu), `${f.name}: ghi ${f.maxEu}% nhưng danh mục có ${maxes.join(', ') || 'không mức nào'}`)
  if (f.euRef) {
    const refs = hit.map((r) => 'VI/' + r[col('ref')] + r[col('part')])
    // VI/23 (thường) và VI/23a (nano) là cùng một chất, nên chấp nhận số hiệu là tiền tố
    ok(refs.some((r) => r === f.euRef || r.startsWith(f.euRef!)), `${f.name}: số hiệu ${f.euRef} không khớp danh mục (${refs.join(', ')})`)
  }
}

// --- 3. Những điều phải đúng về từng chất ---
const zinc = FILTER_BY_ID['uv_zinc_oxide']
ok(zinc && zinc.cover.uva1 > 0, 'kẽm oxit phải phủ được UVA1')
const tio2 = FILTER_BY_ID['uv_titanium_dioxide']
ok(tio2 && tio2.cover.uva1 === 0, 'titan dioxit gần như không phủ UVA1')
ok(FILTER_BY_ID['uv_avobenzone'].photostable === false, 'avobenzone không bền sáng')
ok(FILTER_BY_ID['uv_octinoxate'].photostable === false, 'octinoxate không bền sáng')
ok(FILTER_BY_ID['uv_bemotrizinol'].photostable === true, 'bemotrizinol bền sáng')
ok(/2026/.test(FILTER_BY_ID['uv_bemotrizinol'].usa), 'bemotrizinol được Mỹ duyệt năm 2026')
ok(FILTERS.filter((f) => f.kind === 'khoáng').length === 2, 'chỉ có hai bộ lọc khoáng')
ok(FILTERS.filter((f) => f.phase === 'water').length >= 4, 'cần vài bộ lọc tan trong nước')
ok(BANDS.every((b) => BAND_VI[b] && BAND_NOTE[b].includes('nm')), 'mỗi dải phải có tên và chú thích bước sóng')

// --- 4. Gộp phổ ---
const only = coverageOf(['uv_octinoxate'])
ok(only.cover.uvb === 2 && only.cover.uva1 === 0, 'một mình octinoxate chỉ phủ UVB')
ok(only.gaps.includes('uva1') && only.gaps.includes('uva2'), 'thiếu UVA phải được chỉ ra')
ok(!only.broad, 'một mình octinoxate không phải phổ rộng')

const pair = coverageOf(['uv_avobenzone', 'uv_octocrylene'])
ok(pair.cover.uva1 === 2 && pair.cover.uvb === 2, 'avobenzone cộng octocrylene phủ cả hai đầu')
ok(pair.notes.length === 0, `cặp này không cần cảnh báo, đang có: ${pair.notes.join(' | ')}`)

const lone = coverageOf(['uv_avobenzone'])
ok(lone.notes.some((n) => n.includes('bền sáng')), 'avobenzone đứng một mình phải bị nhắc')

const bad = coverageOf(['uv_avobenzone', 'uv_octinoxate'])
ok(bad.notes.some((n) => n.includes('phá nhau')), 'avobenzone với octinoxate phải bị nhắc')

const mineral = coverageOf(['uv_titanium_dioxide'])
ok(mineral.notes.some((n) => n.includes('kẽm oxit')), 'chỉ titan dioxit thì phải khuyên thêm kẽm oxit')

const broad = coverageOf(['uv_bemotrizinol'])
ok(broad.broad && broad.gaps.length === 0, 'bemotrizinol một mình đã là phổ rộng')

ok(coverageOf([]).gaps.length === 3, 'không có bộ lọc nào thì hở cả ba dải')
ok(coverageOf(['ing_khong_co']).cover.uvb === 0, 'mã lạ bị bỏ qua')

// --- 5. Câu nhắc không tự pha ---
ok(/ISO 24444/.test(DIY_WARNING) && /ISO 24443/.test(DIY_WARNING), 'câu nhắc phải dẫn hai tiêu chuẩn đo')
ok(/đọc nhãn/.test(DIY_WARNING), 'câu nhắc phải nói rõ bảng dùng để đọc nhãn')

if (fail) { console.error(`\n${fail} kiểm tra hỏng`); process.exit(1) }
console.log(`OK bộ lọc chống nắng: ${FILTERS.length} bộ lọc, mức tối đa khớp Phụ lục VI`)
