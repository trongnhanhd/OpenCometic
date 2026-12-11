import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { grams, loadRecipe } from '@/lib/recipes'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'
import { SITE_URL } from '@/lib/supabase/env'
import Warnings from '@/components/Warnings'
import PrintButton from './PrintButton'

export const dynamic = 'force-dynamic'

export default async function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ batch?: string }>
}) {
  const { slug } = await params
  const { batch: b } = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user?.id) {
    return (
      <article>
        <h1>{r.title_vi}</h1>
        <p>Bản in công thức premium chỉ dành cho thành viên premium.</p>
        <p><Link className="btn" href="/premium#goi">Đăng ký premium</Link> <Link href={`/recipes/${r.slug}`}>← Quay lại công thức</Link></p>
      </article>
    )
  }
  const batch = Number(b) > 0 && Number(b) <= 100000 ? Number(b) : r.default_batch_g

  return (
    <article>
      <div className="no-print row" style={{ marginBottom: '1rem' }}>
        <PrintButton />
        <a href={`/recipes/${r.slug}`}>← Quay lại công thức</a>
      </div>
      <h1>{r.title_vi}</h1>
      <p className="muted">Mẻ {batch} g · phiên bản {r.version}{r.ph_min != null && ` · pH mục tiêu ${r.ph_min}–${r.ph_max}`}</p>

      <h2>Cảnh báo an toàn</h2>
      <Warnings warnings={r.warnings} />

      <h2>Thành phần</h2>
      <table>
        <thead><tr><th>Pha</th><th>Nguyên liệu</th><th>INCI</th><th className="num">%</th><th className="num">Gam</th><th>Đã cân</th></tr></thead>
        <tbody>
          {r.phases.flatMap((p) =>
            p.items.map((i) => (
              <tr key={i.id}>
                <td>{p.code}</td>
                <td>{i.ingredient.name_vi}{i.is_optional && ' (tùy chọn)'}</td>
                <td className="small">{i.ingredient.inci_name}</td>
                <td className="num">{i.percentage}</td>
                <td className="num">{grams(i.percentage, batch).toFixed(2)}</td>
                <td>☐</td>
              </tr>
            )),
          )}
        </tbody>
      </table>

      <h2>Cách làm</h2>
      <ol>{r.steps.map((s) => <li key={s.step_no}>{s.text_vi}</li>)}</ol>

      <h2>Nhãn INCI</h2>
      <p className="small">{r.inci_label.join(', ')}</p>
      {r.storage_vi && <p className="small"><strong>Bảo quản:</strong> {r.storage_vi}</p>}
      {r.usage_vi && <p className="small"><strong>Cách dùng:</strong> {r.usage_vi}</p>}
      {r.contraindications_vi && <p className="small"><strong>Không dùng cho / thận trọng:</strong> {r.contraindications_vi}</p>}

      <p className="small muted" style={{ marginTop: '2rem' }}>
        {r.visibility === 'premium' ? (
          <>“{r.title_vi}” – {r.author_display}, OpenCosmetic Premium. Chỉ dùng cho thành viên premium; không chia sẻ lại công thức.</>
        ) : r.visibility === 'exclusive' ? (
          <>“{r.title_vi}” – {r.author_display}, OpenCosmetic. Công thức độc quyền, chỉ dùng cá nhân; không chia sẻ lại hay bán.</>
        ) : (
          <>“{r.title_vi}” – {r.author_display}, OpenCosmetic ({SITE_URL}/recipes/{r.slug}). Giấy phép {LICENSE_NAME}: {LICENSE_URL}.</>
        )}
        Công thức chưa qua kiểm nghiệm vi sinh hay độ ổn định.
      </p>
    </article>
  )
}
