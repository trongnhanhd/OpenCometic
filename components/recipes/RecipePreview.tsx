import JsonLd from '@/components/JsonLd'
import { breadcrumbLd, howToLd, outlineSteps } from '@/lib/seo'
import { regionName } from '@/lib/legal'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ShareButtons from '@/components/ShareButtons'
import SkinMatchBadge from '@/components/skin/SkinMatchBadge'
import Warnings from '@/components/Warnings'
import { autoRole } from '@/lib/ingredients'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, SKIN, label } from '@/lib/labels'
import type { RecipePreviewData } from '@/lib/recipes'
import type { SkinMatch } from '@/lib/skin'
import { SITE_URL } from '@/lib/supabase/env'

/**
 * Bản giới thiệu công thức cho khách chưa đăng nhập và máy tìm kiếm.
 * Không đưa tỷ lệ, khối lượng hay các bước làm vào trang: chỉ nói có bao nhiêu bước.
 */
export default function RecipePreview({ r, buyKit, match }: {
  r: RecipePreviewData; /** OpenCosmetic đóng được bộ kit cho công thức này */ buyKit: boolean; /** Độ hợp với làn da khách đã chọn */ match?: SkinMatch
}) {
  const loginHref = `/login?next=${encodeURIComponent(`/recipes/${r.slug}`)}`
  const premium = r.visibility === 'premium'
  const items = [...new Map(r.phases.flatMap((p) => p.items).map((i) => [i.ingredient.id, i])).values()]
  const steps = outlineSteps(r)
  const path = `/recipes/${r.slug}`
  return (
    <article className="recipe-preview">
      <JsonLd data={breadcrumbLd([['Công thức', '/'], [r.title_vi, path]])} />
      {steps.length > 0 && (
        <JsonLd data={howToLd({
          name: `Cách làm ${r.title_vi}`, description: r.description_vi, path, minutes: r.active_time_min, steps,
          supplies: items.map((i) => i.ingredient.name_vi), tools: r.equipment.map((e) => e.name_vi),
        })} />
      )}
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/">Công thức mở</Link><span aria-hidden="true">/</span><span>{r.title_vi}</span></nav>
      <header className="recipe-hero">
        <h1>{r.title_vi}</h1>
        {r.description_vi && <p className="lead">{r.description_vi}</p>}
        <div className="chips">
          <span className="chip mint">{label(CATEGORY, r.category)}</span>
          <span className="chip">{label(PRODUCT_TYPE, r.product_type)}</span>
          {r.skin_types.map((s) => <span key={s} className="chip">{label(SKIN, s)}</span>)}
          {r.is_vegan && <span className="chip">Thuần chay</span>}
          {premium && <span className="chip">Pro</span>}
        </div>
        <SkinMatchBadge match={match} category={r.category} />
        <dl className="hero-stats">
          <div><dt>Độ khó</dt><dd>{label(DIFFICULTY, r.difficulty)}</dd></div>
          {r.active_time_min != null && <div><dt>Thời gian làm</dt><dd className="mono">~{r.active_time_min} phút</dd></div>}
          {r.estimated_shelf_life_months != null && <div><dt>Hạn dùng</dt><dd className="mono">{r.estimated_shelf_life_months} tháng</dd></div>}
          {!!r.target_regions?.length && <div><dt>Đã kiểm tra quy định</dt><dd>{r.target_regions.map(regionName).join(', ')}</dd></div>}
        </dl>
      </header>

      {buyKit && (
        <div className="card buy-banner">
          <Icon name="inventory_2" />
          <div><strong>Mua bộ kit nguyên liệu cho công thức này</strong><div className="small muted">Chọn cỡ mẻ, bỏ món đã có ở nhà, kèm dụng cụ nếu cần</div></div>
          <Link className="btn pill small-btn" href={`/login?next=${encodeURIComponent(`${path}/bo-kit`)}`}>Đăng nhập để mua</Link>
        </div>
      )}

      <div className="layout-2">
        <div>
          <section>
            <h2>Nguyên liệu{items.length > 0 && ` (${items.length})`}</h2>
            {items.length > 0 ? (
              <ul className="preview-items">
                {items.map((i) => (
                  <li key={i.ingredient.id}>
                    <Link className="row-title" href={`/ingredients/${i.ingredient.id}`}>{i.ingredient.name_vi}</Link>
                    <div className="row-sub">{[i.ingredient.inci_name, autoRole(i.ingredient.functions ?? [])].filter(Boolean).join(' · ')}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">Danh sách nguyên liệu dành cho thành viên Pro.</p>
            )}
          </section>
          {steps.length > 0 && (
            <section>
              <h2>Quy trình tóm tắt</h2>
              <ol className="preview-steps">
                {steps.map((s, i) => <li key={i} id={`buoc-${i + 1}`}><strong>{s.name}:</strong> {s.text}</li>)}
              </ol>
              {r.equipment.length > 0 && <p className="small"><strong>Dụng cụ:</strong> {r.equipment.map((e) => e.name_vi).join(', ')}</p>}
            </section>
          )}
          {(r.benefits_vi || r.usage_vi || r.storage_vi) && (
            <section>
              <h2>Công dụng và cách dùng</h2>
              {r.benefits_vi && <p className="prewrap">{r.benefits_vi}</p>}
              {r.usage_vi && <p className="prewrap"><strong>Cách dùng:</strong> {r.usage_vi}</p>}
              {r.storage_vi && <p className="prewrap"><strong>Bảo quản:</strong> {r.storage_vi}</p>}
            </section>
          )}
          <section id="an-toan">
            <h2>Cảnh báo an toàn</h2>
            {r.contraindications_vi && <p className="warning warning"><strong>Không dùng cho, thận trọng:</strong> {r.contraindications_vi}</p>}
            {r.allergen_flags.length > 0 && <p className="small"><strong>Chất gây dị ứng cần ghi nhãn:</strong> {r.allergen_flags.join(', ')}</p>}
            <Warnings warnings={r.warnings} />
          </section>
        </div>

        <aside className="recipe-aside">
          <div className="card tonal preview-gate">
            <h2 className="mt-0"><Icon name="science" /> Tỷ lệ và cách làm</h2>
            <p>
              {premium ? 'Công thức Pro. Đăng nhập bằng tài khoản Pro để xem ' : 'Đăng nhập miễn phí để xem '}
              tỷ lệ từng nguyên liệu, khối lượng theo cỡ mẻ{r.steps.length > 0 && ` và ${r.steps.length} bước làm`}.
            </p>
            <Link className="btn pill block" href={loginHref}>Đăng nhập để xem đầy đủ</Link>
            <p className="small muted mb-0">Không cần mật khẩu, chỉ mất vài giây.</p>
          </div>
          {r.visibility !== 'exclusive' && <ShareButtons url={`${SITE_URL}/recipes/${r.slug}`} title={r.title_vi} />}
          <p className="small muted">Tác giả: {r.author_display} · phiên bản {r.version}</p>
        </aside>
      </div>
    </article>
  )
}
