import Icon from '@/components/Icon'
import { SKIN_TYPE, label } from '@/lib/labels'
import { SKIN_METHOD_VI, verdictClass, type SkinReason, type SkinScore } from '@/lib/skin'
import { MIN_KNOWN, type Flag, type LabelReport, type Safety } from '@/lib/label-report'

/** Thứ tự hiện: hai loại da người dùng hay hỏi nhất đứng đầu */
const ORDER = ['oily', 'dry', 'combination', 'normal', 'sensitive']
const KIND_VI = { banned: 'Chất cấm', limit: 'Vượt giới hạn', caution: 'Cần xem lại', allergen: 'Dị ứng', scent: 'Dị ứng', group: 'Dị ứng' } as const

/** Tầng 1: cảnh báo, điểm an toàn tham khảo và độ hợp với 5 loại da */
export default function Overview({ report, estimated, coverage }: { report: LabelReport; estimated: boolean; coverage: number }) {
  const { flags, safety, skin } = report
  return (
    <>
      {flags.length > 0 ? (
        <ul className="plain-list ov-flags">
          {flags.map((f) => <FlagItem key={f.kind + f.title} f={f} />)}
        </ul>
      ) : (
        <p className="ov-flag ov-ok"><Icon name="check_circle" /> <span><strong>Không thấy chất cấm hay chất dễ gây dị ứng</strong> trong các tên nhận ra được.</span></p>
      )}
      <div className="ov-grid">
        <SafetyCard s={safety} />
        <section className="card ov-card" aria-labelledby="ov-skin">
          <h3 id="ov-skin">Độ phù hợp với 5 loại da</h3>
          {skin.length ? (
            <>
              <div className="fit-list">
                {ORDER.flatMap((t) => skin.find((s) => s.skin_type === t) ?? []).map((s) => <SkinRow key={s.skin_type} s={s} />)}
              </div>
              <p className="small muted m-0">
                Bấm một dòng để xem lý do.{estimated && ' Tính từ tỷ lệ ước lượng'}{estimated && coverage < 50 ? `, mới nhận ra ${coverage}% khối lượng nên chỉ để tham khảo.` : estimated && '.'}
              </p>
              <details className="small muted ov-how"><summary>Cách chấm điểm loại da</summary><p className="m-0">{SKIN_METHOD_VI}</p></details>
            </>
          ) : (
            <p className="small muted m-0">Chưa nhận ra chất nào trong thư viện nên chưa chấm được.</p>
          )}
        </section>
      </div>
    </>
  )
}

function FlagItem({ f }: { f: Flag }) {
  return (
    <li className={`ov-flag ov-${f.level}`}>
      <Icon name={f.level === 'red' ? 'error' : 'warning'} fill={f.level === 'red'} />
      <div>
        <strong>{KIND_VI[f.kind]}: {f.names.slice(0, 8).join(', ')}{f.names.length > 8 && ` và ${f.names.length - 8} chất khác`}</strong>
        <div className="small">{f.title}. {f.text}</div>
      </div>
    </li>
  )
}

export function SafetyCard({ s, title = 'Điểm an toàn tham khảo' }: { s: Safety; title?: string }) {
  return (
    <section className="card ov-card" aria-label={title}>
      <h3>{title}</h3>
      <div className="ov-score">
        <span className={`fit-big ${s.score === null ? 'muted' : scoreClass(s.score)}`}>{s.score ?? '–'}</span>
        <span className="small"><span className="muted">/100</span><br /><strong>{s.verdict}</strong></span>
      </div>
      <div className="fit-bar ov-bar" aria-hidden="true"><span className={scoreClass(s.score ?? 0)} style={{ width: `${s.score ?? 0}%` }} /></div>
      {s.score === null ? (
        <p className="small m-0">Mới nhận ra {s.known}% số tên trên nhãn, cần ít nhất {MIN_KNOWN}% mới chấm điểm.</p>
      ) : s.reasons.length ? (
        <ul className="plain-list small ov-reasons">
          <li><span>Bắt đầu</span><b>100</b></li>
          {s.reasons.map((r) => <li key={r.label}><span>{r.label}</span><b className="neg">−{-r.pts}</b></li>)}
        </ul>
      ) : (
        <p className="small m-0">Không có mục nào bị trừ điểm.</p>
      )}
      <p className="small muted m-0">Chỉ tính từ tên ghi trên nhãn{s.known < 100 && ` (nhận ra ${s.known}%)`}, không thay cho kết quả kiểm nghiệm sản phẩm.</p>
    </section>
  )
}
/** Thang riêng của điểm an toàn, khớp với câu nhận xét */
export const scoreClass = (n: number) => (n >= 85 ? 'fit-high' : n >= 65 ? 'fit-good' : n >= 40 ? 'fit-mid' : 'fit-low')

function SkinRow({ s }: { s: SkinScore }) {
  return (
    <details className="fit-row">
      <summary>
        <span className="fit-name">{label(SKIN_TYPE, s.skin_type)}</span>
        <span className="fit-bar" aria-hidden="true"><span className={verdictClass(s.score)} style={{ width: `${s.score}%` }} /></span>
        <span className="fit-score">{s.score}</span>
        <span className={`fit-verdict ${verdictClass(s.score)}`}>{s.verdict}</span>
      </summary>
      <Reasons items={s.pros} sign="+" />
      <Reasons items={s.cons} sign="−" />
      {!s.pros.length && !s.cons.length && <p className="muted small">Không có thành phần tác động đáng kể với loại da này.</p>}
    </details>
  )
}

function Reasons({ items, sign }: { items: SkinReason[]; sign: '+' | '−' }) {
  if (!items.length) return null
  return (
    <ul className={`fit-reasons ${sign === '+' ? 'pro' : 'con'}`}>
      {items.slice(0, 3).map((x) => <li key={x.label}>{sign} {x.label}{x.names ? <span className="muted"> ({x.names})</span> : null}</li>)}
    </ul>
  )
}
