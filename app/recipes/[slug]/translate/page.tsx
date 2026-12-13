import Link from 'next/link'
import Icon from '@/components/Icon'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { loadRecipe } from '@/lib/recipes'
import { SEVERITY, label } from '@/lib/labels'
import { saveTranslation, saveWarningTranslation } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Dịch sang tiếng Anh', robots: { index: false } }

export default async function TranslatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect(`/login?next=/recipes/${slug}/translate`)
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  if (!(isStaff || r.author_id === user.id)) return <p className="error">Chỉ tác giả hoặc ban quản trị được dịch công thức này.</p>
  if (r.visibility === 'exclusive') return <p className="error">Công thức độc quyền không có bản tiếng Anh.</p>
  const warnings = r.warnings.filter((w) => w.status === 'approved')
  const done = r.steps.filter((s) => s.text_en).length
  const englishLive = r.status === 'published' && r.visibility === 'public'

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href={`/recipes/${slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Dịch</span></nav>
      <header className="page-head">
      <h1>Dịch sang tiếng Anh</h1>
      <div className="usage-meter">
        <div className="usage-top"><strong><span className="mono-num">{done}/{r.steps.length}</span> bước đã dịch</strong>{englishLive && <Link className="small" href={`/en/recipes/${slug}`} style={{ marginLeft: 'auto' }}>Xem trang tiếng Anh</Link>}</div>
        <div className="usage-bar" aria-hidden="true"><span style={{ width: `${r.steps.length ? Math.round((done / r.steps.length) * 100) : 0}%` }} /></div>
      </div>
      <p className="lead">
        Bản dịch hiện trên trang tiếng Anh của công thức mở đã xuất bản. Dịch không đổi trạng thái hay nội dung tiếng Việt, nên làm được
        cả khi công thức đã xuất bản. Tên nguyên liệu dùng INCI nên không cần dịch. Đã dịch {done}/{r.steps.length} bước.
        {!englishLive && ' Công thức này chưa có trang tiếng Anh (chỉ công thức mở đã xuất bản mới có).'}
      </p>
      </header>
      <Flash />
      <form action={saveTranslation} className="card post-form translate-form">
        <input type="hidden" name="id" value={r.id} />
        <input type="hidden" name="slug" value={slug} />
        <label className="field"><span>Tiêu đề tiếng Anh</span><span className="src-text">{r.title_vi}</span><input name="title_en" maxLength={200} defaultValue={r.title_en ?? ''} placeholder={r.title_vi} /></label>
        <label className="field">
          <span>Mô tả tiếng Anh</span>
          {r.description_vi && <span className="src-text">{r.description_vi}</span>}
          <textarea name="description_en" rows={3} maxLength={2000} defaultValue={r.description_en ?? ''} />
        </label>
        <h2 className="translate-steps">Các bước</h2>
        {r.steps.map((s) => (
          <label key={s.step_no} className={`field step-tr${s.text_en ? ' done' : ''}`}>
            <span><span className="step-no">{s.step_no}</span> Bước {s.step_no}{s.text_en && <Icon name="verified" />}</span>
            <span className="src-text">{s.text_vi}</span>
            <textarea name={`step_${s.step_no}`} rows={2} maxLength={2000} defaultValue={s.text_en ?? ''} />
          </label>
        ))}
        <div className="form-foot"><button className="btn pill" type="submit">Lưu bản dịch</button></div>
      </form>

      <div className="section-head" style={{ marginTop: '2rem' }}><h2 id="canh-bao">Cảnh báo an toàn</h2><span className="count-pill">{warnings.length}</span></div>
      {!isStaff && <p className="muted small">Cảnh báo đã qua kiểm duyệt nên chỉ ban quản trị dịch.</p>}
      {warnings.length === 0 && <p className="muted">Chưa có cảnh báo đã duyệt.</p>}
      {warnings.map((w) => (
        <form key={w.id} action={saveWarningTranslation} className="card admin-item translate-warning">
          <input type="hidden" name="id" value={w.id} />
          <input type="hidden" name="slug" value={slug} />
          <div className="small"><span className="chip">{label(SEVERITY, w.severity)}</span> {w.text_vi}</div>
          <fieldset disabled={!isStaff} className="row-actions">
            <textarea name="text_en" rows={2} maxLength={1000} defaultValue={w.text_en ?? ''} />
            <button className="btn secondary pill small-btn" type="submit">Lưu</button>
          </fieldset>
        </form>
      ))}
    </>
  )
}
