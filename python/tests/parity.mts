/** Chạy bản TypeScript đang dùng trên trang với dữ liệu nhận từ stdin, để test_parity.py so với bản Python. */
import { readFileSync } from 'node:fs'
import { analyzeFormula, buildIndex, matchName, parseFormula } from '../../lib/analyze.ts'
import { decodeLabel } from '../../lib/decode.ts'
import { cleanText } from '../../lib/clean-label.ts'
import { keyIngredients } from '../../lib/similar-recipes.ts'

const { cases, ingredients, limits, regions, catalog, catalogGuides, decode, nhan, vanban } = JSON.parse(readFileSync(0, 'utf8'))
const idx = buildIndex(ingredients)
const out = cases.map((c: { text: string; productType: 'leave_on' | 'rinse_off'; ph: number | null }) => {
  const lines = parseFormula(c.text)
  const r = analyzeFormula({ lines, ingredients, limits, guides: [], effects: [], coverage: [], regions, productType: c.productType, ph: c.ph, catalog, catalogGuides })
  const byLine = new Map(r.items.map((i) => [i.line, i]))
  const catByLine = new Map(r.catalog.map((x) => [x.line, x]))
  return {
    lines: lines.map((l) => [l.name, l.pct]),
    ids: lines.map((l) => matchName(idx, l.name)),
    entries: lines.map((l) => catByLine.get(l)?.entry.inci_key ?? null),
    use: lines.map((l) => { const u = catByLine.get(l)?.usage; return u ? [u.min, u.max] : null }),
    limits: lines.map((l) => byLine.get(l)?.limits.map((x) => [x.region, x.status, x.max_as_is]) ?? null),
    banned: r.hazards.filter((h) => h.id.startsWith('annex2-')).map((h) => [h.id.slice(7), h.level]).sort(),
    // Mức tính theo axit hoặc đại lượng khác thì bản Python chỉ nhắc đối chiếu, vì danh mục không có hệ số quy đổi
    over: r.catalog.filter((x) => x.eu.some((e) => e.status === 'not_allowed' || (e.status === 'exceeds' && e.rule.basis === 'as_is'))).map((x) => x.entry.inci_key).sort(),
    hazards: r.hazards.filter((h) => !/^(annex2|library)-/.test(h.id)).map((h) => [h.id, h.level]).sort(),
  }
})
type Nhan = { items: Parameters<typeof decodeLabel>[0]; library: Parameters<typeof keyIngredients>[0] }
const labels = nhan.map((n: Nhan) => ({ ...decodeLabel(n.items), key: keyIngredients(n.library) }))
process.stdout.write(JSON.stringify({ cases: out, labels, sach: vanban.map(cleanText), decode: decode.map((d: Parameters<typeof decodeLabel>[0]) => decodeLabel(d).rows) }))
