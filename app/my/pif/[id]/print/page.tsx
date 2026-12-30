import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { BackLink } from '@/components/NavIcon'
import { notFound, redirect } from 'next/navigation'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import { getViewer } from '@/lib/supabase/server'
import { HEAVY_METALS, MICRO_TAMC, PART_VI, PATHOGENS, STATUS_VI, TEST_KIND_VI, progress, restricted } from '@/lib/pif'
import { DOSSIER_SELECT, loadReadiness, normSnapshot, type DossierRow } from '@/lib/pif-load'
import { fnLabel } from '@/lib/ingredients'
import { CATEGORY, PRODUCT_TYPE, label } from '@/lib/labels'
import { isOpenQs } from '@/lib/qs'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'In hồ sơ PIF', robots: { index: false } }

const vn = (x: number) => (Math.round(x * 1000) / 1000).toLocaleString('vi-VN')
const vnDate = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })
const FOOT = 'Bản nháp do OpenCosmetic tạo, chưa có giá trị pháp lý khi chưa có đánh giá an toàn đã ký.'
const yes = (p: string | null | undefined) => (p ? 'Có' : 'Chưa có')

export default async function PifPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user, isPremium } = await getViewer()
  if (!user) redirect(`/login?next=/my/pif/${id}/print`)
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { data } = await supabase.from('pif_dossiers').select(DOSSIER_SELECT).eq('id', id).maybeSingle()
  if (!data) notFound()
  const d = data as unknown as DossierRow
  const snap = normSnapshot(d.snapshot)
  const r = snap.recipe
  const { rules, limits, claimHits, materials, tests, home } = await loadReadiness(supabase, snap, d)
  const p = progress(rules)

  if (!isPremium) return <p>In hồ sơ PIF dành cho thành viên Pro. <Link href="/nang-cap#goi">Nâng cấp Pro</Link></p>
  if (!p.printable) {
    return (
      <div className="card">
        <h1>Chưa in được hồ sơ</h1>
        <p>Lời quảng cáo trên nhãn còn lời của thuốc. Sửa ở thẻ I của <Link href={`/my/pif/${d.id}#loi-quang-cao`}>hồ sơ</Link> rồi in lại.</p>
      </div>
    )
  }

  const rs = restricted(snap, limits)
  const inci = [...snap.items].sort((a, b) => b.percentage - a.percentage).map((i) => i.inci_name ?? i.name_vi)
  const matById = new Map(materials.map((m) => [m.ingredient_id, m]))
  const items = [...new Map(snap.items.map((i) => [i.ingredient_id, i])).values()]
  const shelf = d.shelf_life_months ?? r.shelf_life_months

  return (
    <article className="pif-print">
      <div className="no-print row mb-m">
        <BackLink href={`/my/pif/${d.id}`} to="hồ sơ" />
        <PrintButton />
        <span className="small muted">Đạt {p.ok}/{p.total} mục kiểm tra{p.ready ? '' : ' · bản nháp chưa sẵn sàng'}</span>
      </div>

      <header>
        <p className="small muted m-0">Hồ sơ thông tin sản phẩm (PIF) theo ASEAN · bản nháp</p>
        <h1>{d.brand ? `${d.brand} – ` : ''}{d.product_name || r.title_vi}</h1>
        <p className="small">
          Công thức: {r.title_vi}, phiên bản {d.recipe_version}{r.license === 'CC-BY-SA-4.0' ? `, tác giả ${r.author_name ?? 'cộng đồng OpenCosmetic'}, giấy phép CC BY-SA 4.0` : ''} · lập ngày {vnDate(d.created_at)} · cập nhật {vnDate(d.updated_at)}
        </p>
      </header>

      <h2>Phiếu công bố sản phẩm mỹ phẩm (nháp)</h2>
      <p className="small muted">{d.template_ref}. OpenCosmetic không nộp phiếu; tổ chức chịu trách nhiệm tự nộp trên cổng của Cục Quản lý Dược.</p>
      <dl className="facts">
        <dt>Nhãn hàng</dt><dd>{d.brand || '…'}</dd>
        <dt>Tên sản phẩm</dt><dd>{d.product_name || '…'}</dd>
        <dt>Dạng sản phẩm</dt><dd>{label(CATEGORY, r.category)}, {label(PRODUCT_TYPE, r.product_type).toLowerCase()}</dd>
        <dt>Mục đích sử dụng</dt><dd>{d.benefits_vi || r.benefits_vi || '…'}</dd>
        <dt>Thành phần (INCI)</dt><dd>{inci.join(', ')}</dd>
        <dt>Chất có giới hạn</dt><dd>{rs.length ? rs.map((x) => `${x.item.inci_name} ${vn(x.item.percentage)}%`).join('; ') : 'Không có'}</dd>
        <dt>Tổ chức chịu trách nhiệm</dt><dd>{[d.responsible?.name, d.responsible?.address].filter(Boolean).join(', ') || '…'}</dd>
        <dt>Người đại diện</dt><dd>{d.responsible?.representative || '…'}</dd>
        <dt>Nhà sản xuất</dt><dd>{[d.manufacturer?.name, d.manufacturer?.address].filter(Boolean).join(', ') || '…'}</dd>
        <dt>Số tiếp nhận</dt><dd>{d.notification_no || 'chưa có'}</dd>
      </dl>

      <h2>Phần I. {PART_VI.I}</h2>
      <h3>Công thức định lượng</h3>
      <table className="small">
        <thead><tr><th>INCI</th><th className="num">%</th><th>Chức năng</th></tr></thead>
        <tbody>{snap.items.map((i, k) => <tr key={k}><td>{i.inci_name}</td><td className="num">{isOpenQs(i, i.ingredient_id) ? 'vđ' : vn(i.percentage)}</td><td>{i.functions.map(fnLabel).join(', ')}</td></tr>)}</tbody>
      </table>
      <h3>Nhãn và hướng dẫn dùng</h3>
      <dl className="facts">
        <dt>Công dụng</dt><dd>{d.benefits_vi || r.benefits_vi || '…'}</dd>
        <dt>Cách dùng</dt><dd>{d.usage_vi || r.usage_vi || '…'}</dd>
        <dt>Cảnh báo</dt><dd>{r.contraindications_vi || 'Thử trên vùng da nhỏ trước khi dùng. Tránh tiếp xúc mắt.'}</dd>
        <dt>Bảo quản</dt><dd>{r.storage_vi || '…'}</dd>
        <dt>Khối lượng tịnh</dt><dd>{d.net_content || '…'}</dd>
        <dt>Số lô</dt><dd>{d.batch_code_rule || '…'}</dd>
        <dt>Hạn dùng</dt><dd>{shelf ? `${shelf} tháng kể từ ngày sản xuất` : '…'}</dd>
        <dt>CGMP-ASEAN</dt><dd>{yes(d.gmp_path)}</dd>
      </dl>
      <h3>Căn cứ lời quảng cáo</h3>
      {claimHits.length ? (
        <table className="small">
          <thead><tr><th>Lời</th><th>Căn cứ</th></tr></thead>
          <tbody>{claimHits.map((h, k) => <tr key={k}><td>“{h.phrase}”</td><td>{d.claim_evidence?.[h.phrase] || 'chưa ghi'}</td></tr>)}</tbody>
        </table>
      ) : <p className="small">{d.claim_text ? 'Không có lời công dụng cần căn cứ.' : 'Chưa có lời quảng cáo.'}</p>}

      <h2>Phần II. {PART_VI.II}</h2>
      <table className="small">
        <thead><tr><th>Nguyên liệu (INCI)</th><th>Nơi mua</th><th>Số lô</th><th>COA</th><th>SDS</th><th>IFRA</th></tr></thead>
        <tbody>
          {items.map((i) => {
            const m = matById.get(i.ingredient_id)
            return (
              <tr key={i.ingredient_id}>
                <td>{i.inci_name}</td><td>{m?.supplier_name || '…'}</td><td>{m?.lot_no || '…'}</td>
                <td>{yes(m?.coa_path)}</td><td>{yes(m?.sds_path)}</td><td>{i.functions.includes('fragrance') ? yes(m?.ifra_path) : <Empty />}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <h2>Phần III. {PART_VI.III}</h2>
      <h3>Tiêu chuẩn thành phẩm</h3>
      <dl className="facts">
        <dt>pH</dt><dd>{r.ph_min != null || r.ph_max != null ? `${r.ph_min ?? '?'}–${r.ph_max ?? '?'}` : '…'}</dd>
        <dt>Vi sinh</dt><dd>Tổng vi sinh hiếu khí ≤ {d.sensitive_use ? MICRO_TAMC.sensitive : MICRO_TAMC.normal} cfu/g; không có {PATHOGENS.map((x) => x.name).join(', ')} trong 0,1 g</dd>
        <dt>Kim loại nặng</dt><dd>{HEAVY_METALS.map((m) => `${m.name} ≤ ${m.max}`).join(', ')} mg/kg</dd>
      </dl>
      <h3>Kết quả kiểm nghiệm</h3>
      {tests.length ? (
        <ul className="small">{tests.map((t, k) => <li key={k}>{TEST_KIND_VI[t.kind]}{t.tested_on ? `, ${vnDate(t.tested_on)}` : ''}: {Object.entries(t.results).map(([a, b]) => `${a} ${typeof b === 'boolean' ? (b ? 'có' : 'không') : b}`).join(', ') || (t.report_path ? 'có báo cáo' : '–')}</li>)}</ul>
      ) : <p className="small">Chưa có phiếu kiểm nghiệm.</p>}
      {home && <p className="small">Thử ổn định tự làm tại nhà: {home.days} ngày, {home.fails} cảnh báo không đạt. Không thay báo cáo phòng thí nghiệm.</p>}
      <h3>Quy trình</h3>
      <ol className="small">{snap.steps.map((s) => <li key={s.step_no}>{s.text_vi}</li>)}</ol>

      <h2>Phần IV. {PART_VI.IV}</h2>
      <dl className="facts">
        <dt>Đánh giá an toàn</dt><dd>{d.safety_report_path ? `Có báo cáo, ký ngày ${d.safety_signed_on ? vnDate(d.safety_signed_on) : '…'} bởi ${d.assessor_name ?? '…'}` : 'Chưa có báo cáo đã ký'}</dd>
        <dt>Lý lịch người đánh giá</dt><dd>{yes(d.assessor_cv_path)}</dd>
        <dt>Dữ liệu hiệu quả</dt><dd>{yes(d.efficacy_path)}</dd>
      </dl>

      <h2>Danh mục kiểm tra</h2>
      <table className="small">
        <thead><tr><th>#</th><th>Mục</th><th>Kết quả</th><th>Ghi chú</th></tr></thead>
        <tbody>{rules.map((x) => <tr key={x.no}><td>{x.no}</td><td>{x.title}</td><td>{STATUS_VI[x.status]}</td><td>{x.detail}</td></tr>)}</tbody>
      </table>
      <p className="pif-print-foot">{FOOT}</p>
    </article>
  )
}
