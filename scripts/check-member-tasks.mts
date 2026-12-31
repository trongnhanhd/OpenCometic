/** Việc của thành viên: loại việc và nhóm khớp với member_tasks(), admin_members(); nút dẫn tới trang và chỗ có thật. node scripts/check-member-tasks.mts */
import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { GROUPS, LEVEL, MEMBER_TASK, draftFor, taskHref } from '../lib/member-tasks.ts'

const sql = globSync('supabase/migrations/*.sql').sort().map((f) => readFileSync(f, 'utf8'))
const body = (name: string) => { const s = sql.filter((x) => x.includes(`function public.${name}(`)).at(-1)!; return s.slice(s.indexOf(`function public.${name}(`)).split('\n$$;')[0].split('\nend $$')[0] }

const tasks = body('member_tasks')
// Cột thứ hai của mỗi nhánh union là loại việc; đơn bộ kit và đặt làm chung một nhánh
const kinds = new Set([...tasks.matchAll(/(?:select|union all select) [\w.]+(?: as member)?, '(\w+)'/g)].map((m) => m[1]).concat([...tasks.matchAll(/(?:then|else) '(\w+_order)'/g)].map((m) => m[1])))
assert.deepEqual([...kinds].sort(), Object.keys(MEMBER_TASK).sort(), 'mỗi loại việc có tên và nơi xử lý')
assert.deepEqual([...body('admin_members').split('lateral (values')[1].split(') m(')[0].matchAll(/\('([a-z-]+)', /g)].map((m) => m[1]), GROUPS.map((g) => g.key), 'nhóm trên trang khớp với admin_members()')

const src = globSync('{app/admin,components}/**/*.tsx').map((f) => readFileSync(f, 'utf8')).join('\n')
for (const [kind, t] of Object.entries(MEMBER_TASK)) {
  for (const href of [t.href(), t.href('7')]) {
    const [path, hash] = href.split('#')
    assert.ok(existsSync(`app${path.split('?')[0]}/page.tsx`), `${kind}: ${path} là trang có thật`)
    if (hash) assert.ok(src.includes(`id="${hash}"`) || src.includes(`id={\`${hash.replace(/7$/, '')}\${`), `${kind}: có chỗ #${hash}`)
  }
}
const at = { level: 3, since: '2026-12-31T00:00:00Z' }
assert.equal(taskHref({ ...at, kind: 'refund', ref: 'OC12', count: 1 }), '/admin/don-hang?loai=hoan-tien&q=OC12')
assert.equal(taskHref({ ...at, kind: 'refund', ref: 'OC12', count: 2 }), '/admin/don-hang?loai=hoan-tien', 'nhiều việc cùng loại thì mở cả danh sách')
assert.equal(taskHref({ ...at, kind: 'dispute', ref: '9', count: 1 }), '/admin/disputes#kn-9')
assert.deepEqual(Object.keys(LEVEL), ['1', '2', '3'])
for (const g of GROUPS) {
  const d = draftFor(g.key, { tasks: [{ ...at, kind: 'refund', ref: 'x', count: 1 }], plan_until: '2027-01-05T00:00:00Z' })
  assert.ok(d.title.length >= 3 && d.title.length <= 120 && d.body.length >= 3 && d.body.length <= 500, `${g.key}: lời soạn sẵn vừa giới hạn của message_member()`)
}
assert.equal(draftFor('tat-ca', { tasks: [], plan_until: null }).title, '', 'không có gì đặc biệt thì để trống')
console.log(`Việc của thành viên: ${kinds.size} loại, ${GROUPS.length} nhóm khớp`)
