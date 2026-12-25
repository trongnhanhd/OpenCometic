/**
 * Kiểm thử phần chỉnh chữ đọc từ ảnh nhãn (lib/label-ocr.ts) bằng chữ thô mà bộ đọc thật trả về:
 *   node scripts/check-label-ocr.mts
 */
import { readFileSync } from 'node:fs'
import { OCR_DIR } from '../lib/ocr-dir.ts'
import { indexNames, readOcr } from '../lib/label-ocr.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}
const NAMES = `Aqua|Glycerin|Niacinamide|Butylene Glycol|1,2-Hexanediol|Panthenol|Centella Asiatica Extract|Sodium Hyaluronate|Allantoin|Xanthan Gum|Carbomer|Tromethamine|Disodium EDTA|Phenoxyethanol|Ethylhexylglycerin|Parfum|Cocamidopropyl Betaine|Polysorbate 20|Polysorbate 60|Citric Acid|Sodium Chloride|Caprylyl Glycol|PEG-40 Stearate|PEG-100 Stearate|Caprylic/Capric Triglyceride|Methylparaben|Ethylparaben|Ceramide AP|Limonene|Dimethicone|Simmondsia Chinensis Seed Oil`
const idx = indexNames(NAMES.split('|').map((inci) => ({ inci })))
const text = (raw: string) => readOcr(raw, idx).text

console.log('Bỏ chữ ngoài bảng thành phần')
eq(text(`SERUM PHUC HOI B5\n\nCong dung: Cap am, lam diu da.\n\nThanh phan / Ingredients: Aqua, Glycerin, Niacinamide, Butylene Glycol, 1,2-\nHexanediol, Panthenol, Sodium Hyaluronate,\nAllantoin, Parfum.\n\nHuwdng dan str dung: Thoa 2-3 giot [én da mat, ngay 2 lan.\n\nBao quan noi khd mat, tranh anh nang.`),
  'Aqua, Glycerin, Niacinamide, Butylene Glycol, 1,2-Hexanediol, Panthenol, Sodium Hyaluronate, Allantoin, Parfum', 'nhãn hai thứ tiếng, có cách dùng phía sau, tên bị ngắt dòng')
eq(text(`J, ER ps RG\nThanh phan / Ingredients: Aqua, Glycerin, Butylene Glycol, 1.2-\nHexanediol, Xanthan Gum. Carbomer, Parfum.\nCach ding: Thoa déu én mat.\na ee Eee`), 'Aqua, Glycerin, Butylene Glycol, 1,2-Hexanediol, Xanthan Gum, Carbomer, Parfum', 'dấu phẩy đọc thành dấu chấm')
eq(text(`INGREDIENTS: Water, Cocamidopropyl Betaine, Glycerin, Polysorbate 20,\nCaprylyl\nGlycol, CI 42090\n\nDirections: Massage onto wet skin. Made in Vietham. LOT 2209A`), 'Water, Cocamidopropyl Betaine, Glycerin, Polysorbate 20, Caprylyl Glycol, CI 42090', 'mã màu ở cuối được giữ dù thư viện không có')
eq(text('AQUA, GLYCERIN, PHENOXYETHANOL'), 'Aqua, Glycerin, Phenoxyethanol', 'nhãn in hoa, không có tiêu đề')

console.log('Sửa tên đọc lệch')
eq(readOcr('Ingredients: Aqua, Glycerln, Phenoxvethenol, Limunene, CaprylicCapric riglveeride', idx).fixed, [{ from: 'Glycerln', to: 'Glycerin' }, { from: 'Phenoxvethenol', to: 'Phenoxyethanol' }, { from: 'Limunene', to: 'Limonene' }, { from: 'CaprylicCapric riglveeride', to: 'Caprylic/Capric Triglyceride' }], 'lệch vài nét thì sửa và báo lại')
eq(readOcr('Aqua, Sodiurn Chloride, Dirnethicone', idx).fixed.map((f) => f.to), ['Sodium Chloride', 'Dimethicone'], '"rn" là "m"')
eq(readOcr('Aqua, Polysorbate 80, PEG-10 Stearate, Ceramide NP, Propylparaben', idx).unsure, ['Polysorbate 80', 'PEG-10 Stearate', 'Ceramide NP', 'Propylparaben'], 'không đổi sang chất khác tên gần giống')
eq(text('Aqua, Methylparaben, Ethylparaben'), 'Aqua, Methylparaben, Ethylparaben', 'hai chất gần tên nhau đều giữ nguyên')
eq(text('Aqua, Glycerin Niacinamide Panthenol, Carbomer'), 'Aqua, Glycerin, Niacinamide, Panthenol, Carbomer', 'mất dấu phẩy thì tách khi mọi mảnh có trong thư viện')
eq(text('Aqua ; 70%\nNiacinamide ; 5%\nGlycerin 3,5%'), 'Aqua ; 70\nNiacinamide ; 5\nGlycerin ; 3,5', 'giữ tỷ lệ khi ảnh có ghi')

console.log('Ảnh không phải nhãn, thiếu thư viện')
eq([readOcr('', idx).count, readOcr('Khuyen mai lon\nMua 1 tang 1', idx).known], [0, 0], 'không nhận nhầm')
eq(readOcr('Ingredients: Aqua, Glycerln, Panthenol', indexNames([])).text, 'Aqua, Glycerln, Panthenol', 'chưa tải được thư viện thì giữ chữ máy đọc')

const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8')) as { packages: Record<string, { version?: string }> }
eq(OCR_DIR, `/ocr/${lock.packages['node_modules/tesseract.js']?.version}`, 'thư mục bộ đọc chữ khớp bản tesseract.js đang cài')

if (failed) { console.log(`\n${failed} lỗi`); process.exit(1) }
console.log('\nĐạt hết')
