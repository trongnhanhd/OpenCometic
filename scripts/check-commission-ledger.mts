/** Kiểm tra sổ hoa hồng CSV (lib/commission-ledger.ts, lib/csv.ts): node scripts/check-commission-ledger.mts */
import assert from 'node:assert/strict'
import { ledgerTable, periodOptions, readPeriod, type LedgerRow } from '../lib/commission-ledger.ts'
import { toCsv } from '../lib/csv.ts'

// Mốc tháng theo giờ Việt Nam
assert.deepEqual([readPeriod('2026-12')!.from, readPeriod('2026-12')!.to], ['2026-11-30T17:00:00.000Z', '2026-12-31T17:00:00.000Z'])
assert.deepEqual([readPeriod('2026')!.from, readPeriod('2026')!.to], ['2025-12-31T17:00:00.000Z', '2026-12-31T17:00:00.000Z'])
for (const bad of [null, '', '2026-13', '2026-1', '1999', "2026-12'"]) assert.equal(readPeriod(bad), null, String(bad))

// 0 giờ 30 ngày 1/1 ở Việt Nam vẫn là 31/12 theo giờ quốc tế
const opts = periodOptions(new Date('2026-12-31T17:30:00Z'))
assert.equal(opts[0].key, '2027-01')
assert.deepEqual(opts.slice(11).map((o) => o.key), ['2026-02', '2027', '2026', 'chua-tra'])

const row = (x: Partial<LedgerRow>): LedgerRow => ({ order_id: 7, base_vnd: 200000, pct: 10, amount_vnd: 20000, created_at: '2026-12-01T00:00:00Z', paid_at: '2026-12-10T18:00:00Z', available_at: '2026-12-08T00:00:00Z', who_id: 'a', who: 'Lan', payout: 'VCB 1', state: 'Đã nhận tiền', note: null, ...x })
const t = ledgerTable([row({ note: '0026358123456789' }), row({ who_id: 'b', payout: 'ACB 2', amount_vnd: 50000 }), row({ amount_vnd: 1000 })], 'cua-hang', readPeriod('2026-12')!)
assert.deepEqual(t[3], ['2026-12-11', 'Lan', 'VCB 1', '#7', '2026-12-01', 200000, 10, 20000, 'Đã nhận tiền', 'GD 0026358123456789'])
assert.equal(t[2].length, t[3].length)
assert.deepEqual(t.slice(8, 11), [['Lan', 50000, 'ACB 2'], ['Lan', 21000, 'VCB 1'], ['Tổng cộng', 71000]], 'hai người trùng tên không bị gộp')
const m = ledgerTable([row({})], 'tiep-thi', readPeriod('chua-tra')!)
assert.equal(m[2].length, m[3].length)
assert.ok(!m.flat().includes('VCB 1'))
assert.equal(m[3][0], '2026-12-08', 'khoản chưa trả ghi hạn trả')
assert.equal(toCsv([['=1+1', 'a,b', 5]]), "\uFEFF'=1+1,\"a,b\",5\r\n")
console.log('OK: sổ hoa hồng')
