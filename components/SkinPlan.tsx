import Link from '@/components/Link'
import { CONCERN, label } from '@/lib/labels'
import { EVIDENCE, buildSkeleton, planActives, type ProfileInput } from '@/lib/skin-research'

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const phText = ([a, b]: [number, number]) => (a === b ? num(a) : `${num(a)}–${num(b)}`)

/** Kế hoạch hoạt chất và khung công thức gợi ý cho một hồ sơ da (tính tại máy chủ, không lưu). */
export default function SkinPlan({ p, profileId }: { p: ProfileInput; profileId?: string }) {
  const concerns = p.concerns.filter((c) => c !== 'other')
  if (!concerns.length) {
    return (
      <p className="muted small m-xs">
        Chọn ít nhất một vấn đề da để nhận gợi ý hoạt chất và khung công thức. <Link href="/skin-research">Nghiên cứu hồ sơ da</Link>
      </p>
    )
  }
  const plan = planActives(p)
  const sk = buildSkeleton(p)
  return (
    <div className="skin-plan">
      <strong className="small">Hoạt chất phù hợp theo nghiên cứu</strong>
      <ul className="small tight-list">
        {concerns.map((c) => {
          const items = plan.items.filter((i) => i.concern === c)
          if (!items.length) return null
          return (
            <li key={c}>
              <strong>{label(CONCERN, c)}:</strong>{' '}
              {items.map((i, k) => (
                <span key={i.active.id}>
                  {k > 0 && ', '}
                  {i.active.name} {num(i.active.min)}–{num(i.active.max)}%
                  <span className={`chip ev-${i.active.evidence}`} title={EVIDENCE[i.active.evidence]}>{EVIDENCE[i.active.evidence].replace('Bằng chứng ', '')}</span>
                  {i.status === 'caution' && <span className="muted"> (thận trọng: {i.note})</span>}
                </span>
              ))}
            </li>
          )
        })}
      </ul>
      {plan.excluded.length > 0 && (
        <p className="small m-xs">
          <strong>Không khuyến nghị cho hồ sơ này:</strong>{' '}
          {plan.excluded.map((e) => `${e.active.name} (${e.reason.toLowerCase()})`).join('; ')}.
        </p>
      )}

      <details className="mt-s">
        <summary className="small"><strong>Khung công thức gợi ý: {sk.baseName}</strong> · 100 g · pH {phText(sk.ph)}</summary>
        {sk.why.length > 0 && <p className="muted small m-xs">Chọn nền vì {sk.why.join('; ')}. <Link href="/nen#ket-qua">Xem các dạng nền khác</Link></p>}
        <table className="compare-table mt-s">
          <thead><tr><th>Pha</th><th>Nguyên liệu</th><th className="num">%</th><th>Ghi chú</th></tr></thead>
          <tbody>
            {sk.phases.flatMap((ph) => ph.items.map((it, k) => (
              <tr key={ph.code + it.id} className={sk.actives.includes(it.id) ? 'diff-added' : undefined}>
                <td className="small">{k === 0 ? <><strong>{ph.code}</strong> {ph.name}</> : ''}</td>
                <td>{it.name}</td>
                <td className="num">{it.pct === 'qs' ? 'vđ' : num(it.pct)}</td>
                <td className="small muted">{it.note ?? ''}</td>
              </tr>
            )))}
          </tbody>
        </table>
        <ul className="small tight-list">
          {sk.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
        {profileId && (
          <p className="m-xs">
            <Link className="btn" href={`/recipes/new?hs=${encodeURIComponent(profileId)}`}>Tạo bản nháp từ khung này</Link>{' '}
            <Link className="btn secondary" href={`/lab?hs=${encodeURIComponent(profileId)}`}>Thử và phân tích trong phòng pha chế</Link>{' '}
            <span className="muted small">Mở trình soạn với khung đã điền sẵn; chỉ lưu khi bạn bấm lưu.</span>
          </p>
        )}
        <p className="muted small m-0">
          Dòng tô màu là hoạt chất chọn theo vấn đề da. Khung là điểm bắt đầu tham khảo, chưa được kiểm nghiệm; hãy nhập vào trình soạn để kiểm tra giới hạn
          pháp lý và cảnh báo trước khi làm. <Link href="/skin-research">Cơ sở nghiên cứu</Link>
        </p>
      </details>
    </div>
  )
}
