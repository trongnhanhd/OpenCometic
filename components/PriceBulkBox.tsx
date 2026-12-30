'use client'

import Empty from '@/components/Empty'
import { useMemo, useState } from 'react'
import { loadFullList } from '@/components/IngredientPick'
import { makeMatcher, toMatchable, type Matchable } from '@/lib/ingredient-names'
import { MAX_PRICE_ROWS, parsePriceLines } from '@/lib/price-import'

const vnd = (n: number) => `${n.toLocaleString('vi-VN')} đ`

/**
 * Nhập bảng giá hàng loạt: dán nhiều dòng (từ bảng tính hoặc gõ tay) hoặc tải tệp CSV / TXT,
 * xem trước dòng nào khớp thư viện, dòng nào lỗi, rồi lưu một lần.
 * Danh sách thư viện chỉ tải khi bắt đầu nhập; chưa tải xong (hoặc lỗi) thì vẫn lưu được, máy chủ tự khớp tên.
 */
export default function PriceBulkBox({ custom }: { custom: Matchable[] }) {
  const [text, setText] = useState('')
  const [fileMsg, setFileMsg] = useState('')
  const [library, setLibrary] = useState<Matchable[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = () => {
    if (library) return
    setFailed(false)
    loadFullList().then((list) => setLibrary(list.map(toMatchable)), () => setFailed(true))
  }
  const match = useMemo(() => makeMatcher([...(library ?? []), ...custom]), [library, custom])
  const lines = useMemo(() => parsePriceLines(text), [text])
  const good = lines.filter((l) => !l.error).slice(0, MAX_PRICE_ROWS)
  const payload = JSON.stringify(good.map((l) => ({ id: match(l.name)?.id ?? null, name: l.name, price_vnd: l.price_vnd, pack_g: l.pack_g, supplier: l.supplier })))

  async function onFile(f: File | undefined) {
    if (!f) return
    load()
    if (f.size > 512 * 1024) { setFileMsg('Tệp lớn hơn 512 KB. Hãy chia nhỏ tệp.'); return }
    const t = await f.text()
    setText(t)
    setFileMsg(`Đã đọc ${f.name}.`)
  }

  return (
    <div className="price-bulk">
      <label htmlFor="price-bulk-text" className="small">
        Mỗi dòng một nguyên liệu: <strong>tên ; giá gói ; khối lượng gói ; nơi mua</strong> (nơi mua không bắt buộc). Dán thẳng từ Excel hoặc Google
        Sheets (cột cách nhau bằng Tab) cũng được. Giá ghi kiểu 120000, 120.000 hoặc 120k; khối lượng ghi 500, 500g hoặc 1kg.
      </label>
      <textarea id="price-bulk-text" rows={5} maxLength={60000} value={text} onFocus={load} onChange={(e) => { load(); setText(e.target.value) }}
        placeholder={'Glycerin; 45.000; 500g; Shop A\nDầu dừa; 120k; 1kg\nNiacinamide; 95000; 100'} />
      <div className="row wrap-row gap-s">
        <label className="btn secondary small file-btn">
          Tải tệp .csv / .txt
          <input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <span className="tiny muted">Tệp CSV: cột 1 tên, cột 2 giá, cột 3 khối lượng (g), cột 4 nơi mua; có hay không có dòng tiêu đề đều được. {fileMsg}</span>
      </div>
      <input type="hidden" name="rows" value={payload} />
      {lines.length > 0 && (
        <div className="table-wrap data-table price-preview" aria-live="polite">
          <table>
            <thead><tr><th>Dòng</th><th>Nguyên liệu</th><th className="num">Giá gói</th><th className="num">Gói</th><th>Nơi mua</th></tr></thead>
            <tbody>
              {lines.slice(0, MAX_PRICE_ROWS + 20).map((l) => {
                const m = l.error ? null : match(l.name)
                return (
                  <tr key={l.line} className={l.error ? 'row-err' : ''}>
                    <td className="tiny muted">{l.line}</td>
                    <td>
                      {l.error ? <>{l.name || <span className="muted">(trống)</span>} <span className="chip names-new">{l.error}</span></>
                        : m && !m.custom ? <span className="chip names-ok">{m.label}</span>
                        : !library ? <span className="chip">{l.name} · {failed ? 'sẽ khớp khi lưu' : 'đang khớp…'}</span>
                        : <span className="chip names-new" title="Chưa có trong thư viện: lưu là nguyên liệu tự nhập">{l.name} · tự nhập</span>}
                    </td>
                    <td className="num">{l.price_vnd != null ? vnd(l.price_vnd) : <Empty />}</td>
                    <td className="num">{l.pack_g != null ? `${l.pack_g.toLocaleString('vi-VN')} g` : '–'}</td>
                    <td className="small">{l.supplier}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {lines.length > 0 && (
        <p className="tiny muted m-0">
          {good.length} dòng hợp lệ{lines.length - good.length > 0 ? `, ${lines.length - good.length} dòng bị bỏ qua` : ''}.
          {lines.filter((l) => !l.error).length > MAX_PRICE_ROWS && ` Mỗi lần lưu tối đa ${MAX_PRICE_ROWS} dòng.`}
          {' '}Nguyên liệu đã có giá sẽ được cập nhật giá mới.
        </p>
      )}
      <div><button className="btn small" type="submit" disabled={good.length === 0}>Lưu {good.length || ''} giá</button></div>
    </div>
  )
}
