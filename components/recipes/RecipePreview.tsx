import Link from '@/components/Link'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import PartMark from './PartMark'
import MotionToggle from '@/components/MotionToggle'
import JsonLd from '@/components/JsonLd'
import ShareButtons from '@/components/ShareButtons'
import MadeBanner from '@/components/made/MadeBanner'
import ReadMore from '@/components/blog/ReadMore'
import SkinMatchBadge from '@/components/skin/SkinMatchBadge'
import WarningGroups from '@/components/WarningGroups'
import UseNotes from './UseNotes'
import Vial, { VialKey } from './Vial'
import { postsAboutRecipe } from '@/lib/blog'
import { recipePlants } from '@/lib/plants'
import { vialLayers, vialShape } from '@/lib/vial'
import { autoRole } from '@/lib/ingredients'
import { CATEGORY, DIFFICULTY, LICENSE_NAME, LICENSE_URL, PRODUCT_TYPE, SKIN, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import type { MadeQuote } from '@/lib/made'
import type { FullRecipe } from '@/lib/recipes'
import { rulesHref } from '@/lib/rules'
import { breadcrumbLd } from '@/lib/seo'
import type { SkinMatch } from '@/lib/skin'
import { SITE_URL } from '@/lib/supabase/env'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })

/**
 * Phần giới thiệu của một công thức, cho khách, máy tìm kiếm và thành viên chưa đồng ý quy tắc cộng đồng.
 * Thứ tự: tổng quan, nguyên liệu, lời mời mở khoá tỷ lệ và cách làm, dụng cụ, công dụng và bảo quản, cảnh báo.
 * Không đưa tỷ lệ, ghi chú từng dòng, nhiệt độ hay lời các bước vào mã trang; các dòng mờ chỉ là hình trang trí, không có số thật.
 */
export default function RecipePreview({ r, buyKit, made, match, signedIn }: {
  /** Thành viên chưa đồng ý quy tắc cộng đồng; false là khách */ signedIn: boolean
  r: FullRecipe; /** OpenCosmetic đóng được bộ kit cho công thức này */ buyKit: boolean; /** Giá đặt làm sẵn; trống khi chưa nhận đơn */ made: MadeQuote | null; /** Độ hợp với làn da khách đã chọn */ match?: SkinMatch
}) {
  const path = `/recipes/${r.slug}`
  const premium = r.visibility === 'premium'
  const items = r.phases.flatMap((p) => p.items)
  const count = new Set(items.map((i) => i.ingredient.id)).size
  const layers = vialLayers(items.map((i) => ({ id: i.ingredient.id, pct: Number(i.percentage), functions: i.ingredient.functions ?? [] })))
  const plants = recipePlants(items.map((i) => i.ingredient.inci_name))
  const extra = [
    r.contraindications_vi && { title: 'Không dùng cho, thận trọng', body: r.contraindications_vi },
    r.allergen_flags.length > 0 && { title: 'Chất gây dị ứng cần ghi nhãn', body: r.allergen_flags.join(', ') },
  ].filter((x) => !!x)
  const kitHref = `${path}/bo-kit`
  return (
    <article className="recipe-preview">
      <JsonLd data={breadcrumbLd([['Công thức', '/'], [r.title_vi, path]])} />
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/">Công thức mở</Link><span aria-hidden="true">/</span><span>{r.title_vi}</span></nav>
      <PartMark />
      {/* Các id loai-da, muc-thanh-phan, muc-cach-lam, gui-duyet, an-toan là nơi các bước trên bản đồ dẫn tới, như ở trang của thành viên */}
      <header className="recipe-hero" id="loai-da">
        <div className="recipe-hero-text">
          <h1>{r.title_vi}</h1>
          {r.description_vi && <p className="lead">{r.description_vi}</p>}
          <div className="chips">
            <span className="chip mint">{label(CATEGORY, r.category)}</span>
            <span className="chip">{label(PRODUCT_TYPE, r.product_type)}</span>
            {r.skin_types.map((s) => <span key={s} className="chip">{label(SKIN, s)}</span>)}
            {r.is_vegan && <span className="chip">Thuần chay</span>}
            {premium && <span className="chip">Công thức Pro ✦</span>}
          </div>
          <SkinMatchBadge match={match} category={r.category} />
          <dl className="hero-stats">
            <div><dt>Độ khó</dt><dd>{label(DIFFICULTY, r.difficulty)}</dd></div>
            {r.active_time_min != null && <div><dt>Thời gian làm</dt><dd className="mono">~{r.active_time_min} phút</dd></div>}
            {r.estimated_shelf_life_months != null && <div><dt>Hạn dùng</dt><dd className="mono">{r.estimated_shelf_life_months} tháng</dd></div>}
            {!!r.target_regions?.length && <div><dt>Đã kiểm tra quy định</dt><dd>{r.target_regions.map(regionName).join(', ')}</dd></div>}
          </dl>
        </div>
        <figure className="recipe-hero-pic" data-cat={r.category}>
          <Vial layers={layers} plants={plants} shape={vialShape(r.title_vi, r.category, r.product_type === 'rinse_off')} live />
          {layers.length > 0 && <figcaption><VialKey layers={layers} /></figcaption>}
          <MotionToggle corner />
        </figure>
      </header>
      <MadeBanner quote={made} slug={r.slug} />

      <div className="layout-2">
        <div id="muc-thanh-phan">
          {(items.length > 0 || r.inci_label.length > 0) && (
            <section id="nguyen-lieu">
              <h2>Nguyên liệu ({items.length ? count : r.inci_label.length})</h2>
              {items.length > 0 ? (
                <ul className="ingredient-list">
                  {[...new Map(items.map((i) => [i.ingredient.id, i])).values()].map((i) => (
                    <li key={i.id}>
                      <Link className="row-title" href={`/ingredients/${i.ingredient.id}`} prefetch={false}>{i.ingredient.name_vi}</Link>
                      <span className="small"><span className="muted">{i.ingredient.inci_name}</span>{autoRole(i.ingredient.functions ?? []) && ` · ${autoRole(i.ingredient.functions ?? [])}`}</span>
                    </li>
                  ))}
                </ul>
              ) : <ul className="ingredient-list">{r.inci_label.map((n) => <li key={n}>{n}</li>)}</ul>}
            </section>
          )}

          {(premium || items.length > 0) && (
            <section id="bang-thanh-phan" className="formula-card">
              <div className="formula-head"><h2>Tỷ lệ (%) &amp; Cách làm chi tiết</h2></div>
              <div className="gate-locked" id="muc-cach-lam">
                <div className="gate-fake" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <div key={i}><i /><span className="pct-box blurred">00,0</span><span className="pct-box blurred">00,0</span></div>)}</div>
                {premium ? (
                  <div className="gate-cta">
                    <p className="m-0"><Icon name="lock" /> <strong>Tỷ lệ, nhiệt độ từng pha và cách làm dành cho thành viên Pro.</strong></p>
                    <div className="row">
                      <Link className="btn pill" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Mở khóa Công thức Pro ✦</Link>
                      <LoginLink className="btn secondary pill" why="pro" next={path}>Đã có gói Pro? Đăng nhập</LoginLink>
                    </div>
                  </div>
                ) : (
                  <div className="gate-cta">
                    <p className="m-0"><Icon name="lock" /> <strong>{signedIn ? 'Đọc Quy tắc cộng đồng và bình luận “Đồng ý” một lần để xem tỷ lệ và cách làm của mọi công thức mở.' : 'Đăng nhập miễn phí và đồng ý Quy tắc cộng đồng để xem tỷ lệ, số gam và cách làm.'}</strong></p>
                    {signedIn
                      ? <Link className="btn pill" href={rulesHref(path)}>Đọc quy tắc</Link>
                      : <LoginLink className="btn pill" why="rules" next={rulesHref(path)}>Đăng nhập miễn phí</LoginLink>}
                  </div>
                )}
              </div>
              {!premium && !signedIn && (
                <div className="row no-print formula-actions guest-actions">
                  <LoginLink className="btn secondary pill" why="lab" next={rulesHref(`/lab?recipe=${r.slug}`)}><Icon name="science" /> Mở trong Phòng pha chế</LoginLink>
                  <LoginLink className="btn secondary pill" why="save" next={rulesHref(path)} save={r.id}><Icon name="favorite" /> Lưu công thức</LoginLink>
                  <LoginLink className="btn secondary pill" why="skin" next={rulesHref(`${path}#hop-da`)}><Icon name="face" /> Kiểm tra độ hợp với làn da của bạn</LoginLink>
                </div>
              )}
            </section>
          )}

          {r.equipment.length > 0 && (
            <section id="cach-lam">
              <h2>Dụng cụ cần chuẩn bị</h2>
              <p className="small">{r.equipment.map((e) => e.name_vi).join(', ')}. <Link href="/equipment">Cách dùng dụng cụ</Link></p>
            </section>
          )}
          <UseNotes benefits={r.benefits_vi} usage={r.usage_vi} storage={r.storage_vi} />
          <section id="an-toan">
            <h2>Cảnh báo an toàn &amp; Lưu ý</h2>
            <WarningGroups warnings={r.warnings} extra={extra} />
          </section>
        </div>

        <aside className="recipe-aside">
          <div className="panel" id="gui-duyet">
            <div className="panel-head">
              <span className="spark"><Icon name="science" /></span>
              <div><h2>Thông số công thức</h2><p className="small muted">Bảo quản, pH và tác giả</p></div>
            </div>
            <dl className="facts">
              {r.ph_min != null && <><dt>pH mục tiêu</dt><dd>{vn(Number(r.ph_min))}–{vn(Number(r.ph_max))}</dd></>}
              <dt>Chứa nước</dt><dd>{r.contains_water ? 'Có, bắt buộc chất bảo quản' : 'Không'}</dd>
              {r.preservative_system.length > 0 && <><dt>Hệ bảo quản</dt><dd>{r.preservative_system.join(', ')}</dd></>}
              {!premium && <><dt>Mẻ chuẩn</dt><dd>{r.default_batch_g} g</dd></>}
              <dt>Tác giả</dt><dd>{r.author_display}</dd>
              <dt>Phiên bản</dt><dd>{r.version}</dd>
              {r.published_at && <><dt>Duyệt và đăng</dt><dd>{new Date(r.published_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</dd></>}
            </dl>
          </div>
          {buyKit && (
            <div className="card tonal">
              <strong><Icon name="inventory_2" /> Có bộ kit cho công thức này</strong>
              <p className="small">Chọn cỡ mẻ, bỏ món đã có ở nhà, kèm dụng cụ nếu cần.</p>
              {signedIn
                ? <Link className="btn pill block" href={kitHref}>Mua bộ kit</Link>
                : <LoginLink className="btn pill block" why="kit" next={kitHref}>Mua bộ kit</LoginLink>}
            </div>
          )}
          <ShareButtons url={`${SITE_URL}${path}`} title={r.title_vi} />
          {!premium && <p className="small muted">Giấy phép <a href={LICENSE_URL} rel="license">{LICENSE_NAME}</a>: được sao chép, chỉnh sửa và chia sẻ lại nếu ghi nguồn “{r.title_vi}” – {r.author_display}, OpenCosmetic.</p>}
        </aside>
      </div>
      <ReadMore posts={postsAboutRecipe(r.slug)} title="Bài viết hướng dẫn" />
    </article>
  )
}
