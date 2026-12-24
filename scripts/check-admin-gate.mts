// Kiểm tra ai vào được trang quản trị nào, và danh sách này khớp với kiểm tra quyền trong từng trang: node scripts/check-admin-gate.mts
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { canOpenAdmin, isAdminPath } from '../lib/admin-gate.ts'

const pages = globSync('app/admin/**/{page.tsx,route.ts}')
assert.ok(pages.length > 15, 'phải tìm thấy các trang quản trị')
for (const file of pages) {
  const path = '/' + file.replaceAll('\\', '/').replace(/^app\//, '').replace(/\/(page\.tsx|route\.ts)$/, '').replace(/\[\w+\]/g, 'x')
  const gate = readFileSync(file, 'utf8').match(/if \(!is(Staff|Admin)\)/)?.[1]
  assert.ok(gate, `${file} phải tự kiểm tra quyền, không chỉ dựa vào proxy.ts`)
  assert.ok(isAdminPath(path) && canOpenAdmin(path, 'admin'), `${path}: quản trị viên vào được`)
  assert.equal(canOpenAdmin(path, 'moderator'), gate === 'Staff', `${path}: điều hành viên`)
  assert.ok(!canOpenAdmin(path, 'member') && !canOpenAdmin(path, null), `${path}: thành viên thường không vào được`)
}
assert.ok(!canOpenAdmin('/admin/trang-moi', 'moderator'), 'trang mới chưa khai thì chỉ quản trị viên vào được')
assert.deepEqual(['/admin', '/admin/', '/admin/kho', '/administrator', '/recipes/admin'].map(isAdminPath), [true, true, true, false, false])
console.log(`Quyền vào khu quản trị: ${pages.length} trang khớp`)
