import type { Metadata } from 'next'
import Link from 'next/link'
import { Fragment } from 'react'
import FormulaInput from '@/components/FormulaInput'
import Icon from '@/components/Icon'
import { SafetyCard } from '@/components/analyze/Overview'
import { fmtPct } from '@/lib/analyze'
import { buildView, compareRows, type LabelView } from '@/lib/label-view'
import { pairRows, type Flag, type PairRow } from '@/lib/label-report'
import { SKIN_TYPE, label } from '@/lib/labels'
import { loadLabData } from '@/lib/lab-load'
import type { LabelQuota } from '@/lib/plans'
import { LEGAL_DISCLAIMER, type LegalRegion } from '@/lib/legal'
import { verdictClass } from '@/lib/skin'
import { getViewer } from '@/lib/supabase/server'
import { compareLabels } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'So sánh hai bảng thành phần',
  description: 'Đặt hai nhãn mỹ phẩm cạnh nhau: điểm an toàn, độ hợp với 5 loại da, chất chung và chất riêng.',
  robots: { index: false },
}

const SKIN = ['oily', 'dry', 'combination', 'normal', 'sensitive']
type Row = { id: number; label_text: string; product_type: string }

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const head = (
    <header className="page-head">
      <span className="chip doc-eyebrow"><Icon name="compare_arrows" /> Gói Pro ✦</span>
      <h1>So sánh hai bảng thành phần</h1>
      <p className="lead">Dán hai nhãn để xem bên nào ít điểm cần lưu ý hơn, hợp loại da của bạn hơn, và hai sản phẩm khác nhau ở chất nào.</p>
      <div className="chips"><Link className="chip" href="/giai-ma-nhan"><Icon name="arrow_back" /> Phân tích một nhãn</Link></div>
    </header>
  )
  if (!isPremium)
    return (
      <>
        {head}
        <section className="card paywall">
          <strong><Icon name="lock" /> So sánh hai nhãn cạnh nhau dành cho gói Pro ✦</strong>
          <ul className="small">
            <li>Điểm an toàn và cảnh báo của hai nhãn đặt cạnh nhau</li>
            <li>Độ hợp với 5 loại da, chỉ rõ bên nào cao hơn</li>
            <li>Chất chung, chất chỉ có ở từng bên và tỷ lệ ước lượng của mỗi chất</li>
          </ul>
          <p className="row wrap-row m-0">
            <Link className="btn pill" href="/nang-cap#goi" data-pro="compare" aria-haspopup="dialog">Nâng cấp Pro</Link>
            {!user && <Link className="btn secondary pill" href={`/login?next=${encodeURIComponent('/giai-ma-nhan/so-sanh')}`}>Đã có gói Pro? Đăng nhập</Link>}
          </p>
        </section>
      </>
    )

  const ids = [Number(sp.a) || 0, Number(sp.b) || 0]
  const [{ data: saved }, { data: regionRows }, { data: quotaRow }] = await Promise.all([
    supabase.from('label_analyses').select('id, label_text, product_type').in('id', ids),
    supabase.from('legal_regions').select('*').eq('code', 'VN'),
    supabase.rpc('my_label_quota'),
  ])
  const quota = quotaRow as LabelQuota | null
  const full = quota?.limit != null && quota.used >= quota.limit
  const [a, b] = ids.map((id) => ((saved ?? []) as Row[]).find((r) => r.id === id) ?? null)
  let views: LabelView[] | null = null
  if (a && b) {
    const lab = await loadLabData()
    views = await Promise.all([a, b].map((r) => buildView(supabase, lab, {
      text: r.label_text, productType: r.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on', ph: null, regions: (regionRows ?? []) as LegalRegion[],
    })))
  }
  return (
    <>
      {head}
      <form action={compareLabels} className="card post-form analyze-form">
        <div className="cmp-inputs">
          <FormulaInput key={`a${a?.id}`} name="a" label="Nhãn A" defaultValue={a?.label_text ?? ''} maxLength={6000} rows={6} placeholder="Aqua, Glycerin, Niacinamide, …" />
          <FormulaInput key={`b${b?.id}`} name="b" label="Nhãn B" defaultValue={b?.label_text ?? ''} maxLength={6000} rows={6} placeholder="Aqua, Butylene Glycol, Panthenol, …" />
        </div>
        <div className="form-row even">
          <label className="field"><span>Loại sản phẩm</span>
            <select name="pt" defaultValue={(b ?? a)?.product_type ?? 'leave_on'}>
              <option value="leave_on">Lưu trên da (kem, serum, toner…)</option>
              <option value="rinse_off">Rửa trôi (sữa rửa mặt, dầu gội…)</option>
            </select>
          </label>
        </div>
        <div className="form-foot">
          <button className="btn pill" type="submit" disabled={full}><Icon name="compare_arrows" /> So sánh</button>
          {quota?.limit != null && (
            <span className="muted small">
              {full
                ? <>Hôm nay bạn đã dùng hết {quota.limit} lượt phân tích và so sánh. Mai dùng tiếp, hoặc <Link href="/nang-cap#business">lên Business</Link> để không giới hạn.</>
                : `Hôm nay: ${quota.used}/${quota.limit} lượt. So sánh hai nhãn tính một lượt.`}
            </span>
          )}
        </div>
      </form>
      {views && <Result a={views[0]} b={views[1]} />}
      <p className="notice small legal-disclaimer"><Icon name="warning" /> <span>{LEGAL_DISCLAIMER}</span></p>
    </>
  )
}

function Result({ a, b }: { a: LabelView; b: LabelView }) {
  const p = pairRows(compareRows(a), compareRows(b))
  const skin = SKIN.map((t) => ({ t, a: a.report.skin.find((s) => s.skin_type === t)?.score ?? null, b: b.report.skin.find((s) => s.skin_type === t)?.score ?? null }))
  return (
    <section id="ket-qua" className="analyze-result">
      <div className="section-head"><h2>Tổng quan</h2><span className="count-pill">{p.common.length} chất chung</span></div>
      <div className="cmp-pair">
        {([['A', a], ['B', b]] as const).map(([k, v]) => (
          <div key={k} className="cmp-side">
            <SafetyCard s={v.report.safety} title={`Nhãn ${k}: điểm an toàn tham khảo`} />
            <FlagLines flags={v.report.flags} />
          </div>
        ))}
      </div>

      <section className="card ov-card" aria-labelledby="cmp-skin">
        <h3 id="cmp-skin">Độ phù hợp với 5 loại da</h3>
        <div className="cmp-skin">
          {skin.map((s) => (
            <div key={s.t} className="cmp-skin-row">
              <strong>{label(SKIN_TYPE, s.t)}</strong>
              <Bar k="A" n={s.a} />
              <Bar k="B" n={s.b} />
              <span className="small muted cmp-diff">{diffText(s.a, s.b)}</span>
            </div>
          ))}
        </div>
        <p className="small muted m-0">Tính từ tỷ lệ ước lượng, chênh dưới 5 điểm coi như ngang nhau.</p>
      </section>

      <div className="section-head"><h2>Từng thành phần</h2></div>
      <div className="table-wrap cmp-wrap">
        <table className="small cmp-labels">
          <thead><tr><th>Thành phần</th><th>Nhãn A</th><th>Nhãn B</th></tr></thead>
          <tbody>
            {([['Có ở cả hai', p.common], ['Chỉ có ở nhãn A', p.onlyA], ['Chỉ có ở nhãn B', p.onlyB]] as const).map(([title, rows]) => rows.length > 0 && (
              <Fragment key={title}>
                <tr className="cmp-group"><th colSpan={3}>{title} · {rows.length}</th></tr>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td><strong>{r.name}</strong>{r.nameVi && r.nameVi.toLowerCase() !== r.name.toLowerCase() && <div className="muted">{r.nameVi}</div>}</td>
                    <td><Side s={r.a} /></td>
                    <td><Side s={r.b} /></td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">Số sau dấu # là vị trí trên nhãn. Tỷ lệ có dấu ≈ là ước lượng từ thứ tự ghi nhãn, không phải công thức thật của nhà sản xuất.</p>
    </section>
  )
}

const diffText = (a: number | null, b: number | null) =>
  a === null || b === null ? 'Chưa đủ dữ liệu' : Math.abs(a - b) < 5 ? 'Ngang nhau' : a > b ? `A hơn ${a - b} điểm` : `B hơn ${b - a} điểm`

function Bar({ k, n }: { k: string; n: number | null }) {
  return (
    <span className="cmp-bar">
      <b>{k}</b>
      <span className="fit-bar" aria-hidden="true"><span className={verdictClass(n ?? 0)} style={{ width: `${n ?? 0}%` }} /></span>
      <span className="fit-score">{n ?? '–'}</span>
    </span>
  )
}

function FlagLines({ flags }: { flags: Flag[] }) {
  if (!flags.length) return <p className="small m-0"><span className="verdict pass">Đạt</span> Không thấy chất cấm hay chất dễ gây dị ứng.</p>
  return (
    <ul className="plain-list small cmp-flags">
      {flags.map((f) => <li key={f.kind + f.title}><span className={`verdict ${f.level === 'red' ? 'fail' : 'warn'}`}>{f.level === 'red' ? 'Cấm hoặc vượt' : 'Lưu ý'}</span> {f.title}: {f.names.slice(0, 5).join(', ')}{f.names.length > 5 && '…'}</li>)}
    </ul>
  )
}

function Side({ s }: { s: PairRow['a'] }) {
  if (!s) return <span className="muted">Không có</span>
  return <><span className="muted">#{s.pos}</span> {s.pct === null ? <span className="muted">không ước lượng</span> : <strong className="cmp-pct">{s.stated ? '' : '≈ '}{fmtPct(s.pct)}</strong>}</>
}
