'use client'

import { useId, useRef, useState } from 'react'
import LabelScan from '@/components/analyze/LabelScan'
import Icon from '@/components/Icon'
import { cleanLabel } from '@/lib/clean-label'
import { splitLabel } from '@/lib/decode'

/** Số chất đang có trong ô, đếm sơ bộ ngay khi gõ */
const count = (s: string) => {
  const t = cleanLabel(s)
  return t ? t.split('\n').reduce((n, x) => n + splitLabel(x).length, 0) : 0
}

/** Ô nhập bảng thành phần: dán, làm sạch văn bản, tải tệp .csv / .txt, quét từ ảnh (đều đọc ngay trên trình duyệt, không gửi tệp lên máy chủ). */
export default function FormulaInput({ name = 'f', defaultValue, maxLength, label, placeholder, rows = 7, scan = false, action = 'Phân tích', onText }: {
  name?: string
  defaultValue: string
  maxLength: number
  label: string
  placeholder?: string
  rows?: number
  /** hiện nút quét từ ảnh nhãn */
  scan?: boolean
  /** chữ trên nút gửi của biểu mẫu, để lời nhắc sau khi quét nói đúng nút */
  action?: string
  /** báo cho khung ngoài mỗi khi nội dung đổi */
  onText?: (text: string) => void
}) {
  const id = useId()
  const [text, setText] = useState(defaultValue)
  const [before, setBefore] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [scanning, setScanning] = useState(false)
  const n = count(text)

  function put(next: string) {
    setText(next)
    onText?.(next)
  }

  function edit(next: string) {
    put(next)
    setBefore(null)
    setNote('')
  }

  function clean() {
    const next = cleanLabel(text).slice(0, maxLength)
    if (next === text) {
      setNote('Văn bản đã sạch, không cần sửa gì.')
      return
    }
    if (!next) {
      setNote('Không tìm thấy tên thành phần nào trong văn bản.')
      return
    }
    setBefore(text)
    put(next)
    setNote('Đã bỏ phần chữ thừa. Hãy so lại với nhãn.')
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    setError(null)
    if (!f) return
    if (f.size > 100_000) {
      setError('Tệp quá lớn (tối đa 100 KB).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => edit(String(reader.result ?? '').slice(0, maxLength))
    reader.onerror = () => setError('Không đọc được tệp.')
    reader.readAsText(f)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="formula-input">
      <div className="formula-name">
        <label htmlFor={id} className="formula-label">{label}</label>
        {n > 0 && <span className="small muted">{n} thành phần</span>}
      </div>
      <textarea
        id={id}
        name={name}
        rows={rows}
        maxLength={maxLength}
        value={text}
        onChange={(e) => edit(e.target.value)}
        placeholder={placeholder}
        required
      />
      <div className={`label-tools small${scan ? ' has-scan' : ''}`}>
        {scan && <button type="button" className="btn secondary pill small-btn" aria-expanded={scanning} onClick={() => setScanning(true)}><Icon name="photo_camera" /> Quét ảnh nhãn</button>}
        <label className="btn secondary pill small-btn formula-upload" title="Tải tệp .csv hoặc .txt, tối đa 100 KB">
          <Icon name="assignment" /> Tải tệp
          <input ref={fileRef} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={onFile} hidden />
        </label>
        <button type="button" className="btn secondary pill small-btn" onClick={clean} disabled={!text.trim()} title="Bỏ số thứ tự và phần chữ thừa, chỉ giữ tên thành phần"><Icon name="brush" /> Làm sạch chữ</button>
      </div>
      {scan && (
        <LabelScan name={label} action={action} open={scanning} onClose={() => setScanning(false)} onRead={(r) => {
          const had = text.trim()
          edit(r.text.slice(0, maxLength))
          if (had) { setBefore(text); setNote('Đã thay nội dung cũ bằng thành phần đọc từ ảnh.') }
        }} />
      )}
      <p className="small muted m-0" role="status">
        {note}{' '}
        {before !== null && <button type="button" className="link-btn" onClick={() => { edit(before) }}>Hoàn tác</button>}
      </p>
      {error && <p className="error small">{error}</p>}
    </div>
  )
}
