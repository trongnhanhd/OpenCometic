import { KIND_VI, type SuggestResult } from '@/lib/suggest-process'

const fmt = (v: number | string | null | undefined) => {
  if (v === null || v === undefined || v === '') return ''
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%` : ''
}

/** Hiển thị cách làm gợi ý: kiểu sản phẩm, các pha (kèm nhiệt độ, thành phần) và các bước. */
export default function SuggestedProcess({ result, names, pcts, heading = 'h3' }: {
  result: SuggestResult
  /** tên từng thành phần, theo thứ tự đã đưa vào thuật toán */
  names: string[]
  pcts?: (number | string | null)[]
  heading?: 'h2' | 'h3'
}) {
  const H = heading
  return (
    <div className="suggested-process">
      <p className="small m-0"><span className="chip">{KIND_VI[result.kind]}</span>{result.ph && <> · pH mục tiêu <strong>{[...new Set(result.ph.map((x) => x.toFixed(1).replace('.', ',')))].join('–')}</strong></>}</p>
      <div className="suggest-phases">
        {result.phases.map((p) => (
          <div key={p.code} className="suggest-phase">
            <H className="small m-0">
              <span className={`phase-badge p-${p.code.toLowerCase()}`}>{p.code}</span> {p.name_vi}
              {p.temp_max != null && <span className="muted"> · {p.temp_min}–{p.temp_max} °C</span>}
            </H>
            <ul className="small">
              {p.items.map((i) => <li key={i}>{names[i]}{pcts && fmt(pcts[i]) && <span className="muted mono"> {fmt(pcts[i])}</span>}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <ol className="suggest-steps small">
        {result.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      {result.notes.length > 0 && (
        <ul className="small suggest-notes">
          {result.notes.map((n) => <li key={n} className="warn-text">{n}</li>)}
        </ul>
      )}
    </div>
  )
}
