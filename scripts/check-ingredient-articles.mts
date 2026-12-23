// Bài viết nguyên liệu: đủ mục, đúng mã trong thư viện, không quá dài, nguồn nào cũng được dùng.
// Chạy: node scripts/check-ingredient-articles.mts
import { readFileSync } from 'node:fs'
import { ARTICLE_IDS, ARTICLE_SOURCES, ingredientArticle } from '../lib/ingredient-articles.ts'

const seed = readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8')
const bad: string[] = []
const used = new Set<string>()
for (const id of ARTICLE_IDS) {
  const a = ingredientArticle(id)!
  if (!seed.includes(`'${id}'`)) bad.push(`${id}: không có trong seed`)
  for (const k of ['lead', 'does', 'suits', 'making'] as const) {
    const n = a[k].length
    if (n < 30 || n > 420) bad.push(`${id}.${k}: dài ${n} ký tự`)
    if (/[—→]/.test(a[k])) bad.push(`${id}.${k}: có gạch ngang dài hoặc mũi tên`)
    if (!/[.]$/.test(a[k])) bad.push(`${id}.${k}: thiếu dấu chấm cuối`)
  }
  a.src.forEach((s) => used.add(s))
}
for (const k of Object.keys(ARTICLE_SOURCES)) if (!used.has(k)) bad.push(`nguồn ${k} không được dùng`)
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
console.log(`ok: ${ARTICLE_IDS.length} bài`)
