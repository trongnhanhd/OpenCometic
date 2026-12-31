/** Lệnh .upsert() không được đụng cột khoá mà cơ sở dữ liệu cấm sửa, nếu không người dùng bấm lưu là báo lỗi quyền: node scripts/check-upsert.mts */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const read = (p: string) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const files = (dir: string) => readdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true, encoding: 'utf8' })
const cols = (s: string) => s.split(',').map((c) => c.trim()).filter(Boolean)

// Quyền sửa của thành viên trên từng bảng: 'all' là mọi cột, còn lại là danh sách cột
const may = new Map<string, 'all' | Set<string>>()
for (const f of files('supabase/migrations').filter((x) => x.endsWith('.sql')).sort())
  for (const [, what, tables, who] of read(`supabase/migrations/${f}`).replace(/--.*$/gm, '').matchAll(/\bgrant\s+([^;]+?)\s+on\s+(?:table\s+)?([^;]+?)\s+to\s+([^;]+);/gi)) {
    if (!/\bauthenticated\b/.test(who)) continue
    const one = what.match(/\bupdate\s*\(([^)]*)\)/i), every = !one && /\b(update|all)\b/i.test(what)
    for (const t of cols(tables).map((x) => x.replace(/^public\./, ''))) {
      const had = may.get(t)
      if (every) may.set(t, 'all')
      else if (one && had !== 'all') may.set(t, new Set([...(had ?? []), ...cols(one[1])]))
    }
  }
assert.deepEqual(may.get('nomination_votes'), new Set(['support', 'comment']), 'đọc được quyền theo cột trong migration')

/** Phần trong ngoặc của lệnh gọi, tính từ sau dấu mở */
const args = (s: string, from: number) => { let depth = 1, i = from; for (; depth && i < s.length; i++) depth += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0; return s.slice(from, i - 1) }

let seen = 0
for (const dir of ['app', 'lib'])
  for (const f of files(dir).filter((x) => /\.tsx?$/.test(x))) {
    const src = read(`${dir}/${f}`)
    for (const m of src.matchAll(/\.from\('(\w+)'\)\s*\.upsert\(/g)) {
      seen++
      const sent = args(src, m.index + m[0].length), key = sent.match(/onConflict:\s*'([^']+)'/)?.[1], can = may.get(m[1])
      if (!key || /ignoreDuplicates:\s*true/.test(sent) || !can || can === 'all') continue
      // Cột chủ sở hữu thường do cơ sở dữ liệu tự điền: không gửi lên thì không bị chặn
      const blocked = cols(key).filter((c) => !can.has(c) && (c !== 'user_id' || /\buser_id\s*:/.test(sent)))
      assert.deepEqual(blocked, [], `${dir}/${f}: upsert vào ${m[1]} bị từ chối vì thành viên không được sửa cột ${blocked.join(', ')}; dùng saveOwn trong lib/save-own.ts`)
    }
  }
assert.ok(seen >= 5, 'không tìm thấy lệnh upsert nào, cách quét đã hỏng')
console.log(`ok: ${seen} lệnh upsert, không lệnh nào ghi cột bị cấm sửa`)
