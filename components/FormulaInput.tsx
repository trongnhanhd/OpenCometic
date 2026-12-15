'use client'

import { useRef, useState } from 'react'

/** Ô nhập công thức theo INCI, kèm nút tải tệp .csv / .txt (đọc ngay trên trình duyệt, không gửi tệp lên máy chủ). */
export default function FormulaInput({ defaultValue, maxLength, label = 'Công thức (mỗi dòng: tên INCI ; %)', placeholder }: {
  defaultValue: string
  maxLength: number
  label?: string
  placeholder?: string
}) {
  const [text, setText] = useState(defaultValue)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    setError(null)
    if (!f) return
    if (f.size > 100_000) {
      setError('Tệp quá lớn (tối đa 100 KB).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result ?? '').slice(0, maxLength)
      setText(content)
    }
    reader.onerror = () => setError('Không đọc được tệp.')
    reader.readAsText(f)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="formula-input">
      <label htmlFor="f" className="formula-label">{label}</label>
      <textarea
        id="f"
        name="f"
        rows={10}
        maxLength={maxLength}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder ?? 'Aqua ; 80\nGlycerin ; 4\nNiacinamide ; 4\nPanthenol ; 2\nPhenoxyethanol ; 0,9\nEthylhexylglycerin ; 0,1'}
        required
      />
      <div className="formula-tools small">
        <label className="btn secondary pill formula-upload">
          Tải tệp .csv / .txt
          <input ref={fileRef} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={onFile} hidden />
        </label>
        <span className="muted">Cột 1 là tên INCI, cột 2 là %. Có thể dán cả nhãn INCI cách nhau bằng dấu phẩy (không có %).</span>
      </div>
      {error && <p className="error small">{error}</p>}
    </div>
  )
}
