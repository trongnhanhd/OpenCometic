/** Kiểm tra luật tự xác nhận hoa hồng (lib/commissions.ts): node scripts/check-commissions.mts */
import assert from 'node:assert/strict'
import { commissionReceived, openPayments } from '../lib/commissions.ts'

const now = Date.parse('2027-02-01T00:00:00Z')
const ago = (d: number) => new Date(now - d * 86_400_000).toISOString()
const row = (d: number, x = {}) => ({ owner_id: 'a', amount_vnd: 1000, note: null, status: 'paid', paid_at: ago(d), denied_at: null as string | null, ...x })

assert.equal(commissionReceived(row(13.9), now), false)
assert.equal(commissionReceived(row(14), now), true)
assert.equal(commissionReceived(row(40, { denied_at: ago(50) }), now), false, 'từng báo chưa nhận thì không tự xác nhận')
assert.equal(commissionReceived(row(1, { status: 'confirmed' }), now), true)
assert.equal(commissionReceived(row(20, { status: 'pending', paid_at: null }), now), false)

const list = openPayments([row(20), row(3), row(3), row(3, { owner_id: 'b' }), row(44), row(60, { denied_at: ago(70) }), row(1, { status: 'confirmed' })], now)
assert.deepEqual(list.map((p) => [p.owner_id, p.amount_vnd, p.received, p.denied]), [['a', 2000, false, false], ['b', 1000, false, false], ['a', 1000, true, false], ['a', 1000, false, true]])
console.log('OK: tự xác nhận hoa hồng')
