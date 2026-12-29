/**
 * Bộ đệm dùng chung (lib/shared-cache.ts): khoá chỉ gồm tên, nên hai hàm trùng tên sẽ đọc nhầm dữ liệu của nhau,
 * và dữ liệu chỉ dành cho gói Pro không bao giờ được nằm trong đó.
 * Chạy: node scripts/check-cache.mts
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const files = ['app', 'lib', 'components'].flatMap((d) =>
  readdirSync(new URL(`../${d}`, import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`))
const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

const names = new Map<string, string>()
let calls = 0
for (const f of files) {
  if (f === 'lib/shared-cache.ts') continue
  const s = read(f)
  assert(!/\bunstable_cache\b/.test(s), `${f}: dùng sharedCache của lib/shared-cache.ts thay cho unstable_cache, nếu không mỗi trang sẽ có một bản đệm riêng`)
  assert(!/\b(updateTag|revalidateTag)\(/.test(s), `${f}: làm mới bằng refreshTag của lib/shared-cache.ts, nếu không bản giữ trong bộ nhớ vẫn là dữ liệu cũ`)
  const n = s.match(/\bsharedCache\(/g)?.length ?? 0
  if (!n) continue
  calls += n
  const keys = [...s.matchAll(/, \['([a-z0-9-]+)'\], \{ revalidate: /g)].map((m) => m[1])
  assert.equal(keys.length, n, `${f}: mỗi sharedCache cần đúng một tên dạng ['ten-khoa'], { revalidate: … }`)
  for (const k of keys) {
    assert(!names.has(k), `Tên bộ đệm "${k}" bị trùng ở ${names.get(k)} và ${f}`)
    names.set(k, f)
  }
  // Bộ đệm chung phải đọc bằng quyền khách: dùng client của người đang xem thì nội dung Pro có thể lọt sang người khác
  assert(s.includes('createPublicClient'), `${f}: dữ liệu đệm chung phải đọc bằng createPublicClient`)
}
assert(calls > 10, 'Không tìm thấy các bộ đệm, xem lại cách dò')

// Ba bảng chỉ gói Pro đọc được (RLS is_premium) phải đọc bằng client của người xem
const analyze = read('lib/analyze-load.ts')
const shared = analyze.slice(analyze.indexOf('const SHARED = {'), analyze.indexOf('} as const'))
for (const t of ['ingredient_guides', 'ingredient_effect_ranges', 'inci_catalog_guides']) {
  assert(!shared.includes(t), `${t} chỉ dành cho gói Pro, không được lưu đệm chung`)
  assert(analyze.includes(`supabase.from('${t}')`), `${t} phải đọc bằng client của người đang xem`)
}

// Báo cáo nhãn mẫu dựng sẵn là bản của khách: gói Pro thấy nhiều hơn nên phải đọc riêng
assert(/const stock = sample && !isPremium/.test(read('app/giai-ma-nhan/page.tsx')), 'Nhãn mẫu dựng sẵn chỉ dùng cho người không có gói Pro')

console.log(`Bộ đệm chung: ${calls} mục, tên không trùng, không chứa dữ liệu Pro`)
