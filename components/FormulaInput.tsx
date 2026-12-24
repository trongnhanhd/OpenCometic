'use client'

import Link from 'next/link'
import { useId, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { cleanLabel } from '@/lib/clean-label'
import { splitLabel } from '@/lib/decode'

/** Số chất đang có trong ô, đếm sơ bộ ngay khi gõ */
const count = (s: string) => {
  const t = cleanLabel(s)
  return t ? t.split('\n').reduce((n, x) => n + splitLabel(x).length, 0) : 0
}

/** Ô nhập bảng thành phần: dán, dùng thử nhãn mẫu, làm sạch văn bản, tải tệp .csv / .txt (đọc ngay trên trình duyệt, không gửi tệp lên máy chủ). */
export default function FormulaInput({ name = 'f', defaultValue, maxLength, label, placeholder, sampleHref, rows = 7 }: {
  name?: string
  defaultValue: string
  maxLength: number
  label: string
  placeholder?: string
  /** Trang kết quả của nhãn mẫu; bỏ trống thì không hiện nút */
  sampleHref?: string
  rows?: number
}) {
  const id = useId()
  const [text, setText] = useState(defaultValue)
  const [before, setBefore] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const n = count(text)

  function edit(next: string) {
    setText(next)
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
    setText(next)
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
      <label htmlFor={id} className="formula-label">{label}</label>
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
      <div className="formula-tools small">
        {sampleHref && <Link className="btn secondary pill small-btn" href={sampleHref} prefetch={false}><Icon name="auto_awesome" /> Dùng thử mẫu nhãn sản phẩm</Link>}
        <button type="button" className="btn secondary pill small-btn" onClick={clean} disabled={!text.trim()}><Icon name="brush" /> Làm sạch văn bản</button>
        <label className="btn secondary pill small-btn formula-upload">
          <Icon name="assignment" /> Tải tệp .csv / .txt
          <input ref={fileRef} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={onFile} hidden />
        </label>
        {n > 0 && <span className="muted">{n} thành phần</span>}
      </div>
      <p className="small muted m-0" role="status">
        {note}{' '}
        {before !== null && <button type="button" className="link-btn" onClick={() => { edit(before) }}>Hoàn tác</button>}
      </p>
      {error && <p className="error small">{error}</p>}
    </div>
  )
}
