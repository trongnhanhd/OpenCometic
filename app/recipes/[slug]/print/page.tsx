import Link from 'next/link'
import Icon from '@/components/Icon'
import { IconLink, StepNav } from '@/components/NavIcon'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { grams, loadRecipe } from '@/lib/recipes'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'
import { SITE_URL } from '@/lib/supabase/env'
import { analyzeStep, buildFlow } from '@/lib/process'
import { EQUIP_GUIDE, techniqueById } from '@/lib/equipment-guide'
import Warnings from '@/components/Warnings'
import EquipIcon from '@/components/make/EquipIcon'
import { ProcessMap } from '@/components/make/Process'
import PrintButton from './PrintButton'
import ProtectedContent from '@/components/ProtectedContent'
import { viewerMark } from '@/lib/protect'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  return { title: r ? `Phiếu pha chế: ${r.title_vi}` : 'Phiếu pha chế', robots: { index: false } }
}

const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d })
const range = (t: [number, number]) => (t[0] === t[1] ? `${t[0]} °C` : `${t[0]}–${t[1]} °C`)
const KIND: Record<string, string> = { heated: 'đun nóng', cool: 'thêm khi nguội', cold: 'không đun' }

export default async function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ batch?: string }>
}) {
  const { slug } = await params
  const { batch: b } = await searchParams
  const { supabase, user, profile, isStaff, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user?.id) {
    return (
      <article>
        <h1>{r.title_vi}</h1>
        <p>Bản in công thức Pro chỉ dành cho thành viên Pro.</p>
        <StepNav back={<IconLink href={`/recipes/${r.slug}`} icon="arrow_back" label="Quay lại công thức" />}><Link className="btn" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link></StepNav>
      </article>
    )
  }
  const batch = Number(b) > 0 && Number(b) <= 100000 ? Number(b) : Number(r.default_batch_g)
  const flow = buildFlow(r)
  const codes = r.phases.map((p) => p.code)
  const infos = r.steps.map((s) => analyzeStep(s.text_vi, codes))

  // Dụng cụ: tác giả ghi + nhắc tới trong các bước + bộ an toàn tối thiểu
  const fromRecipe = new Map(r.equipment.map((e) => [e.id, e]))
  const essentials = Object.values(EQUIP_GUIDE).filter((g) => g.essential === 'all' || (g.essential === 'water' && r.contains_water)).map((g) => g.id)
  const toolIds = [...new Set([...r.equipment.map((e) => e.id), ...infos.flatMap((i) => i.equipment), ...essentials])]
  const missingNames = toolIds.filter((id) => !fromRecipe.has(id))
  const extraNames = missingNames.length
    ? new Map(((await supabase.from('equipment').select('id, name_vi').in('id', missingNames)).data ?? []).map((e) => [e.id as string, e.name_vi as string]))
    : new Map<string, string>()
  const tools = toolIds.map((id) => ({ id, name: fromRecipe.get(id)?.name_vi ?? extraNames.get(id) ?? id, note: fromRecipe.get(id)?.note ?? null, star: fromRecipe.has(id) }))

  const pro = isPremium
  const today = new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

  const protect = (r.visibility === 'premium' || r.visibility === 'exclusive') && r.author_id !== user?.id && !isStaff
  const page = (
    <article className="sheet">
      <div className="no-print row mb-m sheet-tools">
        <IconLink href={`/recipes/${r.slug}`} icon="arrow_back" label="Quay lại công thức" />
        <PrintButton />
        <form method="get" className="row small">
          <label>Cỡ mẻ (g) <input name="batch" inputMode="decimal" defaultValue={batch} size={6} /></label>
          <button className="btn secondary small" type="submit">Tính lại</button>
        </form>
        <Link className="btn small push-end" href={`/recipes/${r.slug}/make?batch=${batch}`}>Làm từng bước <Icon name="arrow_forward" /></Link>
      </div>

      <header className="sheet-head">
        <div>
          <div className="make-eyebrow">Phiếu pha chế</div>
          <h1 className="mt-0">{r.title_vi}</h1>
          <p className="muted small mt-0">Mẻ <strong>{vn(batch, 0)} g</strong> · phiên bản {r.version}{flow.ph && ` · pH mục tiêu ${flow.ph[0]}–${flow.ph[1]}`} · in ngày {today}</p>
        </div>
        {pro && (
          <dl className="sheet-fields small">
            <dt>Ngày làm</dt><dd />
            <dt>Mã mẻ</dt><dd />
            <dt>Người làm</dt><dd />
          </dl>
        )}
      </header>

      {!pro && (
        <p className="no-print notice small">
          Bạn đang xem bản in cơ bản: cảnh báo, bảng cân và các bước. Phiếu pha chế đầy đủ (danh sách dụng cụ, sơ đồ thứ tự, cột cân thực tế, ô ghi nhiệt độ và thời gian, nhật ký mẻ và theo dõi mẫu lưu) dành cho{' '}
          <Link href="/nang-cap#goi" data-pro="print" aria-haspopup="dialog">thành viên Pro ✦</Link>.
        </p>
      )}

      <section className="sheet-block">
        <h2>1. Cảnh báo an toàn</h2>
        <Warnings warnings={r.warnings} />
      </section>

      {pro && <section className="sheet-block">
        <h2>2. Chuẩn bị dụng cụ</h2>
        <p className="small muted mt-0">Đánh dấu khi đã có và đã sát khuẩn bằng cồn 70%. Dấu ★ là dụng cụ tác giả ghi; còn lại là bộ an toàn tối thiểu hoặc được nhắc tới trong các bước.</p>
        <ul className="sheet-tools-grid">
          {tools.map((t) => (
            <li key={t.id}>
              <span className="sheet-box" aria-hidden="true" />
              <EquipIcon id={t.id} size={28} />
              <span className="small"><strong>{t.star && '★ '}{t.name}</strong>{t.note && <span className="tiny muted block">{t.note}</span>}</span>
            </li>
          ))}
        </ul>
      </section>}

      {pro && <section className="sheet-block">
        <h2>3. Thứ tự chế tạo</h2>
        <ProcessMap flow={flow} />
      </section>}

      <section className="sheet-block">
        <h2>{pro ? '4' : '2'}. Cân nguyên liệu theo pha</h2>
        <p className="small muted mt-0">Mỗi pha một cốc, trừ bì trước mỗi nguyên liệu.{pro && ' Ghi lượng cân thực tế; lệch quá 2% thì cân lại.'}</p>
        {r.phases.map((p, i) => {
          const fp = flow.phases[i]
          const sum = p.items.reduce((s, it) => s + Number(it.percentage), 0)
          return (
            <div key={p.code} className="sheet-scroll"><table className="sheet-table">
              <caption>
                <span className={`sheet-phase k-${fp?.kind ?? 'cold'}`}>Pha {p.code}</span> {p.name_vi}
                <span className="small muted"> · {KIND[fp?.kind ?? 'cold']}{fp?.temp && `, ${range(fp.temp)}`}</span>
              </caption>
              <thead><tr><th>Nguyên liệu</th><th>INCI</th><th className="num">%</th><th className="num">Gam cần</th>{pro && <><th className="num">Cân thực tế</th><th>Xong</th></>}</tr></thead>
              <tbody>
                {p.items.map((it) => (
                  <tr key={it.id}>
                    <td>{it.ingredient.name_vi}{it.is_optional && <span className="muted"> (tuỳ chọn)</span>}{it.is_qs && Number(it.percentage) > 0 && <span className="muted"> (vừa đủ)</span>}</td>
                    <td className="small">{it.ingredient.inci_name}</td>
                    <td className="num">{vn(Number(it.percentage), Number(it.percentage) < 1 ? 2 : 1)}</td>
                    <td className="num">{it.is_qs && Number(it.percentage) === 0 ? <span className="muted">vừa đủ</span> : <strong>{vn(grams(Number(it.percentage), batch))}</strong>}</td>
                    {pro && <><td className="num sheet-blank">______ g</td>
                    <td><span className="sheet-box" aria-hidden="true" /></td></>}
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={2}>Cộng pha {p.code}</td><td className="num">{vn(sum, 1)}</td><td className="num">{vn((sum * batch) / 100)}</td>{pro && <><td /><td /></>}</tr></tfoot>
            </table></div>
          )
        })}
      </section>

      <section className="sheet-block">
        <h2>{pro ? '5' : '3'}. Các bước</h2>
        <ol className="sheet-steps">
          {r.steps.map((s, i) => {
            const info = infos[i]
            const tech = info.technique ? techniqueById(info.technique) : null
            return (
              <li key={s.step_no}>
                <span className="sheet-box" aria-hidden="true" />
                <div>
                  <p className="mt-0 mb-0">{s.text_vi}</p>
                  <div className="sheet-chips tiny">
                    {tech && <span>{tech.name}</span>}
                    {info.equipment.map((e) => <span key={e} className="sheet-chip-icon"><EquipIcon id={e} size={16} />{tools.find((t) => t.id === e)?.name ?? e}</span>)}
                    {info.temp && <span>Mục tiêu {range(info.temp)}{pro && ' · đo được ____ °C'}</span>}
                    {info.durationText && <span>{info.durationText}{pro && ' · bắt đầu __:__'}</span>}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      {pro ? <section className="sheet-block">
        <h2>6. Ghi chép mẻ</h2>
        <dl className="sheet-fields wide small">
          <dt>Khối lượng thành phẩm</dt><dd>______ g (hao hụt ______ g)</dd>
          {r.contains_water && <><dt>pH đo được</dt><dd>______ {flow.ph && <span className="muted">(mục tiêu {flow.ph[0]}–{flow.ph[1]})</span>}</dd></>}
          <dt>Màu, mùi, kết cấu</dt><dd />
          <dt>Điều chỉnh so với công thức</dt><dd />
        </dl>
        <div className="sheet-scroll"><table className="sheet-table mt-s">
          <caption>Theo dõi mẫu lưu</caption>
          <thead><tr><th>Mốc</th><th>Ngày</th><th>Tách lớp</th><th>Đổi màu/mùi</th><th>Nấm, đốm lạ</th><th>Ghi chú</th></tr></thead>
          <tbody>
            {['Sau 1 ngày', 'Sau 1 tuần', 'Sau 2 tuần', 'Sau 4 tuần'].map((m) => (
              <tr key={m}><td>{m}</td><td /><td><span className="sheet-box" aria-hidden="true" /></td><td><span className="sheet-box" aria-hidden="true" /></td><td><span className="sheet-box" aria-hidden="true" /></td><td /></tr>
            ))}
          </tbody>
        </table></div>
        <p className="small muted">Thử trên vùng da nhỏ 24–48 giờ trước khi dùng thường xuyên. Có dấu hiệu bất thường ở bất kỳ mốc nào thì bỏ cả mẻ.</p>
      </section> : <p className="small muted">Thử trên vùng da nhỏ 24–48 giờ trước khi dùng thường xuyên.</p>}

      <section className="sheet-block">
        <h2>Nhãn INCI</h2>
        <p className="small">{r.inci_label.join(', ')}</p>
        {r.storage_vi && <p className="small"><strong>Bảo quản:</strong> {r.storage_vi}</p>}
        {r.usage_vi && <p className="small"><strong>Cách dùng:</strong> {r.usage_vi}</p>}
        {r.contraindications_vi && <p className="small"><strong>Không dùng cho / thận trọng:</strong> {r.contraindications_vi}</p>}
      </section>

      <p className="small muted mt-l">
        {r.visibility === 'premium' ? (
          <>“{r.title_vi}” – {r.author_display}, OpenCosmetic Pro. Chỉ dùng cho thành viên Pro; không chia sẻ lại công thức.</>
        ) : r.visibility === 'exclusive' ? (
          <>“{r.title_vi}” – {r.author_display}, OpenCosmetic. Công thức độc quyền, chỉ dùng cá nhân; không chia sẻ lại hay bán.</>
        ) : (
          <>“{r.title_vi}” – {r.author_display}, OpenCosmetic ({SITE_URL}/recipes/{r.slug}). Giấy phép {LICENSE_NAME}: {LICENSE_URL}.</>
        )}{' '}
        Công thức chưa qua kiểm nghiệm vi sinh hay độ ổn định.
      </p>
    </article>
  )
  return protect ? <ProtectedContent owner={viewerMark(user, profile)} allowPrint>{page}</ProtectedContent> : page
}
