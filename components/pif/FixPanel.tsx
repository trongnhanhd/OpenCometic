import Link from '@/components/Link'
import { missingLabel, type LabelKey, type Material, type Rule, type Snapshot } from '@/lib/pif'
import type { DossierRow } from '@/lib/pif-load'
import type { ClaimHit } from '@/lib/claims'
import { saveAdmin, saveAssessor, saveClaims } from '@/app/my/pif/actions'
import { FileSlot, TestForm } from './Fields'

const LABEL_INPUT: Record<LabelKey, { label: string; max: number; placeholder?: string; area?: boolean; hint?: string }> = {
  product_name: { label: 'Tên sản phẩm', max: 200 },
  benefits_vi: { label: 'Công dụng ghi trên nhãn', max: 1000, area: true, placeholder: 'ví dụ: Dưỡng ẩm, làm dịu da' },
  usage_vi: { label: 'Cách dùng ghi trên nhãn', max: 1000, area: true, placeholder: 'ví dụ: Thoa một lớp mỏng lên da sạch, sáng và tối' },
  net_content: { label: 'Khối lượng tịnh', max: 60, placeholder: '50 g' },
  batch_code_rule: { label: 'Quy ước số lô', max: 300, placeholder: 'NămThángNgày + số mẻ, ví dụ 261215-01' },
  shelf_life_months: { label: 'Hạn dùng (tháng)', max: 2 },
  resp_name: { label: 'Tổ chức chịu trách nhiệm', max: 200 },
  notification_no: { label: 'Số tiếp nhận Phiếu công bố', max: 60, placeholder: 'Điền sau khi được cấp', hint: 'Chưa công bố thì để trống, các ô khác vẫn lưu.' },
}

function Shelf() {
  return <input name="shelf_life_months" type="number" min={1} max={60} />
}

/** Bảng bổ sung cho một mục đang thiếu hoặc không đạt: chỉ hiện đúng những ô còn thiếu của mục đó */
export default function FixPanel({ rule, dossier: d, snap, materials, claimHits, signed, today }: {
  rule: Rule; dossier: DossierRow; snap: Snapshot; materials: Material[]; claimHits: ClaimHit[]; signed: Map<string, string>; today: string
}) {
  const back = `muc-${rule.no}`
  const url = (p: string | null) => (p ? signed.get(p) : undefined)
  const hidden = <><input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value={back} /></>
  const more = rule.fix && <Link className="small link-btn" href={rule.fix.href}>{rule.fix.label}</Link>

  switch (rule.no) {
    case 1:
    case 2:
      return (
        <>
          <p className="small m-0">
            Mục này nằm trong công thức, mà hồ sơ giữ nguyên bản chụp lúc lập. Sửa công thức trước, rồi <Link href={`/my/pif?recipe=${encodeURIComponent(snap.recipe.slug)}#xem-truoc`}>lập hồ sơ mới</Link> từ bản đã sửa.
          </p>
          {more}
        </>
      )
    case 4:
      return <TestForm id={d.id} kind="heavy_metal" today={today} back={back} strict />
    case 5:
      return <TestForm id={d.id} kind="micro" today={today} back={back} strict />
    case 6:
      return (
        <>
          {d.shelf_life_months == null && snap.recipe.shelf_life_months == null && (
            <form action={saveAdmin} className="row small">{hidden}
              <label className="field"><span>Hạn dùng (tháng)</span><Shelf /></label>
              <button className="btn small" type="submit">Lưu hạn dùng</button>
            </form>
          )}
          <TestForm id={d.id} kind="stability" today={today} back={back} strict />
          {more}
        </>
      )
    case 7: {
      const by = new Map(materials.map((m) => [m.ingredient_id, m]))
      const rows = [...new Map(snap.items.map((i) => [i.ingredient_id, i])).values()].flatMap((i) => {
        const m = by.get(i.ingredient_id)
        const kinds = [['coa', 'COA', m?.coa_path], ['sds', 'SDS', m?.sds_path], ...(i.functions.includes('fragrance') ? [['ifra', 'IFRA', m?.ifra_path]] : [])] as [string, string, string | null | undefined][]
        const miss = kinds.filter(([, , p]) => !p)
        return miss.length ? [{ i, miss }] : []
      })
      return (
        <>
          <p className="small muted m-0">COA là phiếu kiểm nghiệm lô, SDS là phiếu an toàn. Xin nơi bán khi mua nguyên liệu. Nhận PDF hoặc ảnh, tối đa 10 MB.</p>
          <ul className="pif-lack">
            {rows.map(({ i, miss }) => (
              <li key={i.ingredient_id}>
                <strong className="small">{i.name_vi}</strong>
                <div className="stack">
                  {miss.map(([k, text]) => <FileSlot key={k} id={d.id} target={`mat:${k}:${i.ingredient_id}`} label={text} path={null} need canEdit back={back} />)}
                </div>
              </li>
            ))}
          </ul>
          {more}
        </>
      )
    }
    case 8:
      return (
        <form action={saveAdmin} className="stack">{hidden}
          <div className="pif-grid">
            {missingLabel(snap, d).map((k) => {
              const f = LABEL_INPUT[k]
              return (
                <label key={k} className="field"><span>{f.label}</span>
                  {k === 'shelf_life_months' ? <Shelf />
                    : f.area ? <textarea name={k} rows={2} maxLength={f.max} placeholder={f.placeholder} />
                    : <input name={k} maxLength={f.max} placeholder={f.placeholder} />}
                  {f.hint && <span className="small muted">{f.hint}</span>}
                </label>
              )
            })}
          </div>
          <div className="row"><button className="btn small" type="submit">Lưu phần bổ sung</button>{more}</div>
        </form>
      )
    case 9:
      return (
        <>
          <form action={saveAssessor} className="stack">{hidden}
            <div className="pif-grid">
              <label className="field"><span>Người đánh giá</span><input name="assessor_name" defaultValue={d.assessor_name ?? ''} maxLength={200} /></label>
              <label className="field"><span>Ngày ký</span><input name="safety_signed_on" type="date" max={today} defaultValue={d.safety_signed_on ?? ''} /></label>
            </div>
            <div><button className="btn small" type="submit">Lưu tên và ngày ký</button></div>
          </form>
          <FileSlot id={d.id} target="safety" label="Báo cáo đã ký" path={d.safety_report_path} url={url(d.safety_report_path)} need canEdit back={back} />
          <FileSlot id={d.id} target="cv" label="Lý lịch người đánh giá" path={d.assessor_cv_path} url={url(d.assessor_cv_path)} need canEdit back={back} />
        </>
      )
    case 10:
      return (
        <form action={saveClaims} className="stack">{hidden}
          <label className="field"><span>Lời in trên nhãn</span><textarea name="claim_text" rows={2} maxLength={500} defaultValue={d.claim_text ?? ''} /></label>
          <ClaimFields hits={claimHits} evidence={d.claim_evidence} />
          <div><button className="btn small" type="submit">Lưu lời quảng cáo</button></div>
        </form>
      )
    default:
      return more ?? null
  }
}

/** Từng lời công dụng tìm thấy: lời của thuốc thì hướng dẫn sửa, còn lại có ô ghi căn cứ */
export function ClaimFields({ hits, evidence }: { hits: ClaimHit[]; evidence: Record<string, string> | null }) {
  if (!hits.length) return null
  return (
    <ul className="pif-claims small">
      {hits.map((h, k) => (
        <li key={k}>
          <span className={`verdict ${h.level === 'error' ? 'fail' : h.level === 'warn' ? 'warn' : 'pass'}`}>{h.level === 'error' ? 'Lời của thuốc' : 'Cần căn cứ'}</span> <strong>“{h.phrase}”</strong> {h.text}
          {h.level === 'error'
            ? h.fix && <div className="error-text">Sửa: {h.fix}</div>
            : <input name={`ev:${h.phrase}`} defaultValue={evidence?.[h.phrase] ?? ''} maxLength={500} placeholder="Căn cứ: hoạt chất và liều, tài liệu, kết quả thử" aria-label={`Căn cứ cho ${h.phrase}`} />}
        </li>
      ))}
    </ul>
  )
}
