// Kiểm tra phần đồng ý quy tắc cộng đồng. Chạy: node scripts/check-rules.mts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RULES_POST_ID, needsRules, rulesHref, saysAgree } from '../lib/rules.ts'

// Danh sách mẫu lấy thẳng từ bộ kiểm thử CSDL, để hai nơi luôn hiểu "đồng ý" như nhau
const sql = readFileSync(new URL('../supabase/tests/99_zz_zz_community_rules.test.sql', import.meta.url), 'utf8')
const [yes, no] = [...sql.matchAll(/unnest\(array\[(.*)\]\) x;/g)].map((m) => [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]).filter((x) => x))
assert.ok(yes.length >= 7 && no.length >= 5, `đọc được mẫu: ${yes.length}, ${no.length}`)
for (const x of yes) assert.ok(saysAgree(x), `tính là đồng ý: ${x}`)
for (const x of [...no, '']) assert.ok(!saysAgree(x), `không tính là đồng ý: ${x}`)
assert.ok(saysAgree('Đồng ý'.normalize('NFD')))
const migration = readFileSync(new URL('../supabase/migrations/20270218000000_community_rules.sql', import.meta.url), 'utf8')
assert.ok(migration.includes(`'select ${RULES_POST_ID}::bigint'`), 'số bài quy tắc ở CSDL và ở trang phải giống nhau')

assert.equal(rulesHref(), '/community/1')
assert.equal(rulesHref('/community/1'), '/community/1')
assert.equal(new URL(rulesHref('/recipes/x?me=100#hop-da'), 'https://x.vn').searchParams.get('next'), '/recipes/x?me=100#hop-da')

const me = { id: 'a' }, open = { visibility: 'public', author_id: 'b' }
for (const [r, v, want] of [
  [open, { user: null, agreed: false }, true], [open, { user: me, agreed: false }, true], [open, { user: me, agreed: true }, false],
  [{ ...open, author_id: 'a' }, { user: me, agreed: false }, false], [{ visibility: 'public', author_id: null }, { user: null, agreed: false }, true],
  [{ ...open, visibility: 'premium' }, { user: null, agreed: false }, false], [{ ...open, visibility: 'exclusive' }, { user: me, agreed: false }, false],
] as const) assert.equal(needsRules(r, v), want, JSON.stringify([r, v]))

// Phần giới thiệu không được đưa tỷ lệ, nhiệt độ hay lời các bước vào mã trang
const preview = readFileSync(new URL('../components/recipes/RecipePreview.tsx', import.meta.url), 'utf8')
for (const x of ['text_vi', 'temp_min', 'i.note', 'howToLd']) assert.ok(!preview.includes(x), `RecipePreview không dùng ${x}`)
assert.equal(preview.match(/\.percentage/g)?.length, 1, 'tỷ lệ chỉ dùng để vẽ lọ')
console.log('Quy tắc cộng đồng: đạt')
