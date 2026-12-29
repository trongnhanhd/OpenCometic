/**
 * Kiểm thử phần Đánh giá lại sau khi sửa của Phòng pha chế (lib/lab-review.ts): node scripts/check-lab-review.mts
 */
import assert from 'node:assert/strict'
import type { Warning } from '../lib/lab.ts'
import type { TechAlert } from '../lib/lab-tech.ts'
import { reviewFix, type Checkup } from '../lib/lab-review.ts'

const w = (key: string, severity: Warning['severity'] = 'warning', advice = false): Warning => ({ key, severity, title: key, why: '', ...(advice && { advice: true as const }) })
const t = (key: string, level: TechAlert['level'] = 'warning'): TechAlert => ({ key: `kt:${key}`, level, text: key })
const at = (over: Partial<Checkup> = {}): Checkup => ({ total: 100, ph: 5.5, score: 70, warnings: [], tech: [], emulsion: null, water: true, ...over })
const cell = (r: ReturnType<typeof reviewFix>, label: string) => { const x = r.rows.find((y) => y.label === label); return x && `${x.from} ${x.to} ${x.tone}` }

{
  const r = reviewFix(
    at({ total: 113, ph: 7, score: 62, warnings: [w('tong', 'critical'), w('vuot:a'), w('duoi:b', 'info'), w('loi-dan', 'warning', true)], tech: [t('emulsifier', 'serious'), t('dau:x')] }),
    at({ warnings: [w('duoi:b', 'info'), w('loi-dan', 'warning', true)] }),
  )
  assert.equal(cell(r, 'Lỗi cần sửa'), '2 0 good', 'gợi ý và lời dặn không tính là lỗi')
  assert.equal(cell(r, 'Bảo quản'), 'Nên sửa Đạt good')
  assert.equal(cell(r, 'Nhũ hoá'), 'Cần sửa Đạt good')
  assert.equal(cell(r, 'Điểm hợp da'), '62 70 good')
  assert.equal(cell(r, 'pH'), '7 5,5 null')
  assert.equal(cell(r, 'Tổng'), '113% 100% good')
  assert.equal(r.cleared.length, 4)
  assert.equal(r.left.length + r.tech.length + r.fresh.length, 0)
  assert.equal(r.hints, 2)
}
{
  const r = reviewFix(at({ warnings: [w('bao-quan', 'critical'), w('vuot:a')], tech: [t('preservative', 'serious')] }), at({ warnings: [w('vuot:a')], tech: [t('hlb')], score: 65 }))
  assert.deepEqual(r.cleared.map((x) => x.key), ['bao-quan'], 'hai mục cùng báo thiếu bảo quản thì kể một lần')
  assert.deepEqual([r.left, r.tech, r.fresh].map((l) => l.map((x) => x.key).join()), ['vuot:a', '', 'kt:hlb'], 'phân biệt lỗi còn lại với lỗi mới phát sinh')
  assert.equal(cell(r, 'Lỗi cần sửa'), '2 1 null', 'bớt mà chưa hết thì chưa đánh dấu đạt')
  assert.equal(cell(r, 'Nhũ hoá'), 'Đạt Nên sửa bad')
  assert.equal(cell(r, 'Điểm hợp da'), '70 65 bad')
  assert.equal(cell(r, 'pH'), undefined, 'pH không đổi thì không nhắc')
}
{
  const r = reviewFix(at({ water: false, score: null }), at({ water: false, score: null }))
  assert.deepEqual(r.rows.map((x) => x.label), ['Lỗi cần sửa'], 'dầu khan: không có mục bảo quản, nhũ hoá; tóc, môi không có điểm da')
}
console.log('Đánh giá lại sau khi sửa: đạt')
