'use client'

import Empty from '@/components/Empty'
import { useState } from 'react'
import Icon from '@/components/Icon'
import { MAX_IMPORT_ROWS, parseCsv, readImport, type ImportError, type ImportItem } from '@/lib/ingredient-import'
import { PRODUCT_SCOPE } from '@/lib/ingredients'
import { readXlsx } from '@/lib/xlsx-read'
import { importIngredients, type ImportSummary } from '@/app/admin/kho/actions'
import { useConfirm } from './ConfirmDialog'
import ImportPreview from './ImportPreview'

const MAX_FILE = 5 * 1024 * 1024
const nf = (n: number) => Number(n).toLocaleString('vi-VN')
type Step =
  | { at: 'idle' }
  | { at: 'busy'; file: string; text: string }
  | { at: 'errors'; file: string; errors: ImportError[] }
  | { at: 'preview'; file: string; items: ImportItem[]; sum: ImportSummary }
  | { at: 'done'; file: string; sum: ImportSummary }

async function readFile(file: File) {
  if (/\.xlsx$/i.test(file.name)) return readXlsx(await file.arrayBuffer())
  if (/\.xls$/i.test(file.name)) throw new Error('Tệp .xls kiểu cũ chưa đọc được. Trong Excel, chọn Lưu thành .xlsx rồi tải lại.')
  return parseCsv(await file.text())
}

/** Dòng đầu tiên cần xem, phần còn lại gộp số đếm để bảng không quá dài */
function Rows<T extends { row: number; inci_name: string }>({ list, children }: { list: T[]; children: (x: T) => React.ReactNode }) {
  const shown = list.slice(0, 50)
  return (
    <>
      <div className="table-wrap data-table"><table className="small">
        <thead><tr><th>Dòng</th><th>INCI</th><th>Nội dung</th></tr></thead>
        <tbody>{shown.map((x, i) => <tr key={i}><td>{x.row || <Empty />}</td><td data-label="INCI">{x.inci_name || <Empty />}</td><td data-label="Nội dung">{children(x)}</td></tr>)}</tbody>
      </table></div>
      {list.length > shown.length && <p className="small muted">Và {nf(list.length - shown.length)} dòng nữa.</p>}
    </>
  )
}

export default function ImportForm() {
  const [step, setStep] = useState<Step>({ at: 'idle' })
  const [confirm, dialog] = useConfirm()

  async function pick(file: File) {
    const errors = (list: ImportError[]) => setStep({ at: 'errors', file: file.name, errors: list })
    const say = (message: string) => errors([{ row: 0, inci_name: '', message }])
    if (file.size > MAX_FILE) return say('Tệp lớn hơn 5 MB.')
    setStep({ at: 'busy', file: file.name, text: 'Đang đọc tệp và so với thư viện…' })
    try {
      const got = readImport(await readFile(file))
      if (got.errors.length) return errors(got.errors)
      const sum = await importIngredients(got.items, true)
      if (!sum.ok) return errors(sum.errors)
      // Ghi kèm số tồn vừa xem: có đơn lấy hàng giữa chừng thì máy chủ báo, không ghi đè
      const items = got.items.map((i) => (i.stock_gram != null && i.stock_seen == null && sum.stock_seen[i.row] != null ? { ...i, stock_seen: Number(sum.stock_seen[i.row]) } : i))
      setStep({ at: 'preview', file: file.name, items, sum })
    } catch (e) {
      say(e instanceof Error && e.message.startsWith('Tệp') ? e.message : 'Chưa đọc được tệp này. Hãy kiểm tra tệp mở được trong Excel rồi thử lại.')
    }
  }

  async function save(file: string, items: ImportItem[], s: ImportSummary) {
    const loose = s.limits_loosened.length
    const yes = await confirm({
      title: `Ghi ${nf(s.inserted + s.updated)} nguyên liệu vào thư viện?`,
      text: <>Thêm mới {nf(s.inserted)}, cập nhật {nf(s.updated)}. Số cũ bị thay ngay, nên hãy <a href="/admin/kho/tai-ve" download>tải bảng đang có</a> để giữ một bản nếu cần quay lại.</>,
      yes: `Ghi ${nf(s.inserted + s.updated)} nguyên liệu`,
      check: loose ? `Tôi đã đối chiếu ${nf(loose)} giới hạn được nới với văn bản gốc` : undefined,
    })
    if (!yes) return
    setStep({ at: 'busy', file, text: `Đang ghi ${nf(items.length)} dòng…` })
    try {
      const sum = await importIngredients(items, false)
      setStep(sum.ok ? { at: 'done', file, sum } : { at: 'errors', file, errors: sum.errors })
    } catch {
      setStep({ at: 'errors', file, errors: [{ row: 0, inci_name: '', message: 'Mất kết nối khi đang ghi. Tải lại tệp để xem trước: dòng nào đã ghi sẽ hiện là không đổi.' }] })
    }
  }

  const sum = step.at === 'preview' || step.at === 'done' ? step.sum : null
  const changes = sum ? sum.inserted + sum.updated : 0
  const loosened = sum?.limits_loosened ?? []
  return (
    <div className="card panel stack">
      <p className="m-0">Tải bảng đang có, sửa trong Excel, rồi tải lên lại. Nguyên liệu khớp theo tên INCI: có rồi thì cập nhật giá, cỡ gói, tồn kho, giới hạn pháp lý và link mua; chưa có thì thêm mới. Ô để trống thì giữ số cũ.</p>
      <div className="promo-acts m-0">
        <a className="btn secondary" href="/admin/kho/tai-ve" download><Icon name="download" /> Tải bảng đang có (.xlsx)</a>
        <label className={`btn file-btn${step.at === 'busy' ? ' disabled' : ''}`}>
          Chọn tệp Excel hoặc CSV
          <input type="file" className="sr-only" accept=".xlsx,.xls,.csv,.tsv,.txt" disabled={step.at === 'busy'}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) pick(f) }} />
        </label>
      </div>
      <p className="small muted m-0">Tối đa {nf(MAX_IMPORT_ROWS)} dòng. Nguyên liệu mới cần có nhóm chức năng và mức dùng tối đa mới hiện ra thư viện. Giới hạn tách theo loại thì ghi: lưu 0,5; rửa 2,5.</p>

      <div className="stack" aria-live="polite">
        {step.at === 'busy' && <p className="m-0">{step.text}</p>}
        {step.at === 'errors' && (
          <div role="alert">
            <p className="error">Chưa ghi gì cả. {step.file} có {nf(step.errors.length)} chỗ cần sửa:</p>
            <Rows list={step.errors}>{(e) => e.message}</Rows>
          </div>
        )}
        {step.at === 'done' && <p className="ok m-0">Đã ghi {step.file}: thêm {nf(step.sum.inserted)}, cập nhật {nf(step.sum.updated)} nguyên liệu.</p>}
        {step.at === 'preview' && changes === 0 && <p className="ok m-0">{step.file} giống hệt số đang có, không cần ghi.</p>}
        {step.at === 'preview' && changes > 0 && (
          <>
            <h2 className="m-0">Xem trước: {step.file}</h2>
            <div className="admin-stats m-0">
              {([['Thêm mới', step.sum.inserted], ['Cập nhật', step.sum.updated], ['Đổi giá, cỡ gói', step.sum.price_changed], ['Đổi tồn kho', step.sum.stock_changed], ['Đổi giới hạn', step.sum.limits_changed], ['Đổi link mua', step.sum.links_changed]] as const).map(([label, n]) => (
                <div key={label} className="stat-box"><span className="small muted">{label}</span><strong>{nf(n)}</strong></div>
              ))}
            </div>
            {step.sum.unchanged > 0 && <p className="small muted m-0">{nf(step.sum.unchanged)} dòng không đổi.</p>}
            {loosened.length > 0 && (
              <section>
                <h3>Nới giới hạn pháp lý ({nf(loosened.length)})</h3>
                <Rows list={loosened}>{(l) => `${l.jurisdiction}, ${PRODUCT_SCOPE[l.product_type].toLowerCase()}: ${nf(l.from)}% lên ${nf(l.to)}%${l.basis === 'as_acid' ? ' (tính theo axit)' : ''}`}</Rows>
              </section>
            )}
            {step.sum.price_jumps.length > 0 && (
              <section>
                <h3>Giá lệch từ 3 lần trở lên ({nf(step.sum.price_jumps.length)})</h3>
                <Rows list={step.sum.price_jumps}>{(p) => `${nf(p.from)} đ thành ${nf(p.to)} đ mỗi gram`}</Rows>
              </section>
            )}
            {step.sum.pending.length > 0 && (
              <section>
                <h3>Còn thiếu mô tả ({nf(step.sum.pending.length)})</h3>
                <Rows list={step.sum.pending}>{() => 'Được lưu nhưng chưa hiện ra thư viện, cần thêm nhóm chức năng và mức dùng tối đa'}</Rows>
              </section>
            )}
            <ImportPreview items={step.items} current={step.sum.current ?? []} />
            <div className="promo-acts m-0">
              <button type="button" className="btn" onClick={() => save(step.file, step.items, step.sum)}>Ghi {nf(changes)} nguyên liệu</button>
              <button type="button" className="btn secondary" onClick={() => setStep({ at: 'idle' })}>Thôi</button>
            </div>
          </>
        )}
      </div>
      {dialog}
    </div>
  )
}
