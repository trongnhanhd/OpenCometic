/** Việc cần làm của ban quản trị: khoá khớp với hàm staff_work(), link tới trang có thật mà người nhận vào được. node scripts/check-admin-work.mts */
import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { canOpenAdmin } from '../lib/admin-gate.ts'
import { ADMIN_NAV } from '../lib/admin-nav.ts'
import { WORK, workByPage, workItems, workTotal } from '../lib/admin-work.ts'

const sql = globSync('supabase/migrations/*.sql').sort().map((f) => readFileSync(f, 'utf8')).filter((s) => /function public\.staff_work\(/.test(s)).at(-1)!
const body = sql.slice(sql.search(/function public\.staff_work\(/)).split('end $$')[0]
const keys = (s: string) => [...s.matchAll(/^\s+'(\w+)', \(select/gm)].map((m) => m[1])
const [forStaff, forAdmin] = body.split('if public.is_admin()').map(keys)
const known = WORK.flatMap((w) => [w.key, ...(w.also ? [w.also.key] : [])]).concat('taken_down')
assert.deepEqual([...known].sort(), [...forStaff, ...forAdmin].sort(), 'mỗi loại việc có đúng một số đếm trong staff_work()')

const nav = ADMIN_NAV.flatMap((g) => g.items.map((i) => i.href.split('?')[0]))
for (const w of WORK) {
  const page = w.href.split(/[?#]/)[0]
  assert.ok(existsSync(`app${page}/page.tsx`), `${w.key}: ${page} là trang có thật`)
  assert.ok(nav.includes(page), `${w.key}: ${page} có trên menu để hiện số`)
  assert.equal(canOpenAdmin(page, 'moderator'), forStaff.includes(w.key), `${w.key}: chỉ báo cho người vào được ${page}`)
}

const items = workItems({ recipes: 0, taken_down: 2, proposals: 0, substitutes: 3, suppliers: 1, claims: 1, errors: 6 })
const at = (k: string) => items.find((w) => w.key === k)!
assert.deepEqual(items.map((w) => w.key), ['recipes', 'proposals', 'suppliers', 'errors'], 'loại không được trả về thì không hiện')
assert.deepEqual([at('recipes').count, at('recipes').href, at('recipes').hint], [0, '/admin/recipes?nhom=da-go', 'chờ duyệt, 2 đã gỡ'])
assert.deepEqual([at('proposals').count, at('proposals').href], [3, '/admin/ingredients#thay-the'], 'chỉ còn đề xuất thay thế thì mở thẳng chỗ đó')
assert.deepEqual([at('suppliers').count, at('suppliers').href], [2, '/admin/suppliers'])
assert.equal(workTotal(items), 11)
assert.deepEqual(workByPage(items), { '/admin/ingredients': 3, '/admin/suppliers': 2, '/admin/errors': 6 })
assert.deepEqual(workItems({}), [], 'thành viên thường không có việc nào')
console.log(`Việc cần làm của ban quản trị: ${WORK.length} loại khớp`)
