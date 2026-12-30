/**
 * Kiểm bộ nhận diện (docs/brand/design-system.md) trên cả trang: màu, góc bo, bóng, cỡ chữ, nút, tên thương hiệu.
 *   node scripts/check-brand.mts
 * Chỗ nào buộc phải khác thì ghi vào danh sách miễn bên dưới, kèm lý do.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const errors: string[] = []
const css = readFileSync('app/globals.css', 'utf8')
const line = (i: number) => css.slice(0, i).split('\n').length

/** Tách từng khối `bộ chọn { khai báo }`, kèm các @media bọc ngoài */
type Rule = { sel: string; decls: [string, string][]; at: string; line: number }
const rules: Rule[] = []
{
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  const stack: { sel: string; from: number }[] = []
  let from = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') { stack.push({ sel: text.slice(from, i).trim().replace(/\s+/g, ' '), from: i + 1 }); from = i + 1 }
    else if (text[i] === '}') {
      const top = stack.pop()!
      const body = text.slice(from, i)
      const decls = body.split(/;(?![^(]*\))/).map((d) => d.trim()).filter((d) => d.includes(':')).map((d) => { const k = d.indexOf(':'); return [d.slice(0, k).trim(), d.slice(k + 1).trim().replace(/\s+/g, ' ')] as [string, string] })
      if (decls.length && !top.sel.startsWith('@media')) rules.push({ sel: top.sel, decls, at: stack.map((s) => s.sel).join(' '), line: line(from + (body.length - body.trimStart().length)) })
      from = i + 1
    } else if (text[i] === ';' && !stack.length) from = i + 1
  }
}

/** Nhãn dán chai và bản in: mực đen trên giấy trắng, không theo màu trang */
const PAPER = /\.(bl-|bottle-label|label-(sheet|page|frame))/
const COLOR = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|(?<![-\w])(white|black|red|green|blue|orange|yellow|gray|grey)(?![-\w])/i
const TOKEN_BLOCK = /^:root|^:is\(:root\[data-theme='dark'\], :root\.auto-dark\)$/
/** Vạch đậm một bên có nghĩa trong hình: mục lục của bài dài, mức giới hạn trên biểu đồ, kim đo pH, đường nối các bước, trục dòng thời gian */
const SIDE_LINE = [/^\.doc-toc /, /^\.bullet-limit$/, /^\.ph-line$/, /^\.flow-list > li \+ li::before$/, /^\.lc-timeline::before$/]
/** Dải chuyển màu có nghĩa: gạch chéo là khoảng pH không dùng được, thang nhiệt đi từ lạnh tới nóng */
const GRADIENT = [/^\.ph-band\.off$/, /^\.gauge-track$/]
/** Cỡ chữ riêng: tựa lớn co theo màn hình, ô nhập tối thiểu 16px để iPhone không tự phóng to, chữ trong hình SVG 40 đơn vị, tên ẩn khi bảng hẹp */
const FONT_SIZE = [/^clamp\(var\(--t-\w+\), [\d.]+vw, var\(--t-\w+\)\)$/, /^max\(16px, var\(--t-md\)\) !important$/]
/** Mục đang chọn được đậm hơn vì chiếm cả dòng, cả ô bảng, hoặc có bề rộng cố định, nên không đẩy mục bên cạnh */
const BOLD_ON = [/^\.foot-lang /, /^\.forum-cats /, /^\.page-no\.on$/, /^\.make-steps /, /^\.make-src-list /, /^\.pro-table /, /^\.lesson-layout /]
const FONT_SIZE_SEL = [/^\.tc-ax$/, /^\.imx-name$/]

for (const r of rules) {
  if (TOKEN_BLOCK.test(r.sel) || r.at.includes('@media print') || PAPER.test(r.sel) || r.at.startsWith('@keyframes')) continue
  const bad = (what: string, v: string) => errors.push(`globals.css:${r.line} ${what}: ${r.sel.slice(0, 90)} { ${v.slice(0, 110)} }`)
  // :has nằm trong :has là sai cú pháp, trình duyệt bỏ cả khối mà không báo
  for (const m of r.sel.matchAll(/:has\(/g)) {
    let depth = 1, i = m.index + 5
    while (depth && i < r.sel.length) { depth += r.sel[i] === '(' ? 1 : r.sel[i] === ')' ? -1 : 0; i++ }
    if (r.sel.slice(m.index + 5, i).includes(':has(')) { bad(':has lồng trong :has, trình duyệt bỏ cả khối', r.sel.slice(m.index, i)); break }
  }
  for (const [k, v] of r.decls) {
    if (k.startsWith('--') ? COLOR.test(v) : COLOR.test(v.replace(/#000\b/g, (m) => (/color-mix/.test(v) ? '' : m)))) bad('màu viết tay', `${k}: ${v}`)
    if (/^border(-\w+)*-radius$/.test(k) && !v.split(' ').every((x) => /^(0|50%|inherit|var\(--radius(-\w+)?\))$/.test(x))) bad('góc bo lạ', `${k}: ${v}`)
    if (k === 'box-shadow' && !/^(none( !important)?|var\(--shadow-pop\)|(inset )?0 0 0 [\d.]+px .+)$/.test(v)) bad('bóng lạ', `${k}: ${v}`)
    if (k === 'font-size' && !/^(var\(--t-[\w]+\)|inherit|[\d.]+em)$/.test(v) && !(/^\d+px$/.test(v) && /icon|svg/.test(r.sel)) && !FONT_SIZE.some((x) => x.test(v)) && !FONT_SIZE_SEL.some((x) => x.test(r.sel))) bad('cỡ chữ lạ', `${k}: ${v}`)
    if (k === 'font' && v !== 'inherit' && !/var\(--t-\w+\)/.test(v)) bad('cỡ chữ lạ', `${k}: ${v}`)
    if (k === 'font-family' && !/^(inherit|var\(--font-(name|body|mono)\))$/.test(v)) bad('phông lạ', `${k}: ${v}`)
    if (k === 'transition' && r.sel !== '.timer-fg' /* vòng đếm giờ phải chạy đều */ && !v.split(/,(?![^(]*\))/).every((x) => /var\(--ease-(state|enter)\)|^none/.test(x.trim()))) bad('nhịp chuyển động lạ', `${k}: ${v}`)
    if (/^border-(left|right|inline-start)$/.test(k) && /^([2-9]|\d{2,})px solid/.test(v) && !SIDE_LINE.some((x) => x.test(r.sel))) bad('vạch màu một bên', `${k}: ${v}`)
    if (k === 'background' && /(^|[ ,(>])select(?![\w-])/.test(r.sel) && !/::|option/.test(r.sel) && r.sel !== 'input, select, textarea') bad('nền ô chọn phải viết background-color để giữ mũi nhọn', `${k}: ${v}`)
    if (k === 'font-weight' && /(\.(on|active|is-on)|\[aria-(pressed|current|selected)[^\]]*\])(?![\w-])[^ ]*$/.test(r.sel) && !BOLD_ON.some((x) => x.test(r.sel))) bad('mục đang chọn đổi độ đậm làm lệch mục bên cạnh', `${k}: ${v}`)
    if (k === 'min-height' && /^(44px|2\.75rem)$/.test(v)) bad('chiều cao nút và ô nhập viết var(--o-cao)', `${k}: ${v}`)
    if (/gradient\(/.test(v) && !GRADIENT.some((x) => x.test(r.sel))) bad('dải chuyển màu', `${k}: ${v}`)
  }
}

const files = ['app', 'components', 'lib'].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => join(d, f)))
/** Nơi không đọc được biến CSS (ảnh dựng bằng canvas hoặc ImageResponse, email, tệp khai báo ứng dụng): được viết mã màu, nhưng phải là một màu có trong bảng */
const LITERAL = /opengraph-image\.tsx$|^(components\/analyze\/ShareCard\.tsx|lib\/(email|reminder-mail|og-plants)\.ts|app\/(manifest\.ts|layout\.tsx))$/
const PALETTE = new Set(rules.filter((r) => TOKEN_BLOCK.test(r.sel)).flatMap((r) => r.decls.map(([, v]) => v.toUpperCase())).filter((v) => v.startsWith('#')))
/** Màu riêng của hình: logo hoa sen, hoa lá vẽ tay, ảnh nhãn đưa vào máy đọc chữ */
const OWN_COLOR = new Set(['lib/brand-icon.tsx', 'lib/plants.ts', 'lib/label-scan.ts'])
/** "Open cosmetic formulas" ở bản tiếng Anh là câu mô tả (công thức mỹ phẩm mở), không phải tên thương hiệu */
const NAME = /Open cosmetic(?! formulas)|OpenCosmetics|Open Cosmetic|Opencosmetic|opencosmetic\.com/
/** Nơi được tự viết ô tìm: chính thành phần dùng chung, và ô tìm toàn trang ở đầu trang */
const SEARCH_OWN = new Set(['components/SearchField.tsx', 'components/IngredientPick.tsx'])
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2700}-\u{27BF}\u{2B50}\u{2B55}\u{FE0F}\u{25B2}-\u{25C4}\u{2605}\u{2606}]/u
for (const f of files) {
  const src = readFileSync(f, 'utf8')
  // Nút bật tắt đổi chữ khi bấm mà không giữ chỗ thì đẩy nút bên cạnh; rank-add giữ chỗ trong CSS
  for (const m of f.endsWith('.tsx') ? src.matchAll(/<button\b[^]*?<\/button>/g) : []) {
    const [tag] = m
    if (/aria-pressed|\? ' on'/.test(tag) && /className=[^>]*\bbtn\b/.test(tag) && !/\bhold-(s|m|l|xl)\b|\brank-add\b/.test(tag) && /\? '[^']+' : '[^']+'\}\s*<\/button>|\? <>[^]*<\/> : <>/.test(tag)) errors.push(`${f}:${src.slice(0, m.index).split('\n').length} nút đổi chữ khi bấm phải thêm hold-s, hold-m, hold-l hoặc hold-xl: ${tag.replace(/\s+/g, ' ').slice(0, 120)}`)
  }
  src.split('\n').forEach((s, i) => {
    const bad = (what: string) => errors.push(`${f}:${i + 1} ${what}: ${s.trim().slice(0, 150)}`)
    const code = s.replace(/^\s*(\/\/|\*|\/\*).*/, '')
    for (const [hex] of OWN_COLOR.has(f) ? [] : code.matchAll(/(?<=['"`:\s])#([0-9a-f]{6}|[0-9a-f]{3})\b(?=['"`;,)\s])/gi)) {
      if (!LITERAL.test(f)) bad(`màu viết tay ${hex}`)
      else if (!PALETTE.has(hex.toUpperCase())) bad(`màu ngoài bảng ${hex}`)
    }
    if (NAME.test(code)) bad('sai tên thương hiệu')
    if (EMOJI.test(code) || /(?:[>'"`]|\/> )\+ (?=[A-ZÀ-Ỹ]|\{\w+Of|\{fnLabel)/.test(code)) bad('ký tự thay biểu tượng')
    if (/>\s*[×↑↓←→]\s|>[×↑↓←→]<|\s[←→]<\//.test(code)) bad('dấu gõ tay thay biểu tượng')
    if (f.endsWith('.tsx') && /(?<!Nhân )(khóa|xóa|hủy|hòa|thủy|hóa)/i.test(code)) bad('dấu thanh khác cách viết của trang (xoá, khoá, huỷ, hoá)')
    if (/chúng tôi|các nàng|chị em ơi|quý khách/i.test(code)) bad('cách xưng hô khác giọng của trang')
    if (f.endsWith('.tsx') && !SEARCH_OWN.has(f) && (/type="search"/.test(code) || /placeholder=(["'`]|\{['"`])Tìm /.test(code) && !/<(AutoSubmitSearch|SearchField|IngredientPick|IngredientField)\b/.test(code) && !/^\s*placeholder=/.test(code))) bad('ô tìm viết riêng, dùng SearchField hoặc AutoSubmitSearch')
    if (f !== 'components/NavIcon.tsx' && /Trang (trước|sau|kế)\b(?! đó)/.test(code) && /<(Link|a|button)\b/.test(code)) bad('nút chuyển trang viết riêng, dùng Pager')
    if (f !== 'components/NavIcon.tsx' && /btn[^>]*>\s*(<Icon[^>]*>\s*)?(Xem thêm|Tải thêm|Hiện thêm)\b/.test(code)) bad('nút hiện thêm viết riêng, dùng ShowMore')
    if (f !== 'components/FindBar.tsx' && /type="submit"[^>]*>\s*(<Icon[^>]*>\s*)?(Lọc|Tìm|Tìm kiếm)</.test(code)) bad('nút Lọc hoặc Tìm thừa, danh sách tự đổi')
    if (/(Xoá|Xóa) (bộ )?lọc|Bỏ (hết|tất cả) (bộ )?lọc|Xoá tất cả lọc/.test(code)) bad('bỏ điều kiện lọc luôn ghi là "Bỏ lọc"')
    if (/(\?\?|\|\||:)\s*['"`]—['"`]|>—</.test(code)) bad('ô trống dùng <Empty/>')
    if (/ \/ ?(100 ?g|kg|ml|lít)\b|\/ (100 ?g|kg|ml|lít)\b/.test(code) && !/\bper\b/.test(code)) bad('đơn giá viết liền "/100 g"')
    if (/\bbtn\b[^`]*\$\{[^}]*\? '' : ' ?secondary ?'\}/.test(code) && /aria-pressed/.test(code)) bad('nút bật tắt tô kín, dùng "btn secondary on"')
    if (/\b(small-btn|danger-btn)\b|\bbtn\b[^'"`]*\bpill\b|\bpill\b[^'"`]*\bbtn\b/.test(code)) bad('lớp nút cũ')
  })
}

if (errors.length) { console.log(errors.join('\n')); console.log(`\n${errors.length} chỗ lệch bộ nhận diện`); process.exit(1) }
console.log(`Bộ nhận diện: ${rules.length} khối CSS và ${files.length} tệp mã đều đúng`)
