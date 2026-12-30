import { Fragment } from 'react'
import Link from '@/components/Link'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import PartMark from './PartMark'
import MotionToggle from '@/components/MotionToggle'
import JsonLd from '@/components/JsonLd'
import ShareButtons from '@/components/ShareButtons'
import { MadeBannerSoon } from '@/components/made/MadeBanner'
import ReadMore from '@/components/blog/ReadMore'
import Invite from '@/components/campaign/Invite'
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
import { breadcrumbLd, howToLd } from '@/lib/seo'
import type { SkinMatch } from '@/lib/skin'
import { SITE_URL } from '@/lib/supabase/env'

/** Cỡ mẻ mời khách chọn; sau khi đăng nhập trang mở sẵn đúng cỡ đó (?me=) */
const SIZES = [50, 100, 200, 500]
/** Cỡ mẻ của cột gam bị làm mờ */
const GATE_SIZE = 100
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
const role = (i: FullRecipe['phases'][number]['items'][number]) => i.note || autoRole(i.ingredient.functions ?? [])
const temp = (p: { temp_min: number | null; temp_max: number | null }) =>
  p.temp_min != null && p.temp_max != null ? `${p.temp_min}–${p.temp_max} °C` : p.temp_max != null ? `≤ ${p.temp_max} °C` : p.temp_min != null ? `≥ ${p.temp_min} °C` : ''

/**
 * Trang công thức cho khách và máy tìm kiếm: đọc trọn thành phần, tỷ lệ, các bước và cảnh báo.
 * Thứ tự: tổng quan, nguyên liệu, tỷ lệ kèm lời mời đăng nhập, quy trình và dụng cụ, công dụng và bảo quản, cảnh báo.
 * Cột gam bị làm mờ chỉ là hình trang trí, không có số thật trong mã trang.
 * Quy đổi gam, chấm da, lưu, chỉnh và mua thì mở hộp đăng nhập ngay tại chỗ.
 * Công thức Pro chỉ có phần giới thiệu: CSDL không gửi tỷ lệ và các bước cho khách, chỗ làm mờ không chứa số thật.
 */
export default function RecipePreview({ r, buyKit, made, match }: {
  r: FullRecipe; /** OpenCosmetic đóng được bộ kit cho công thức này */ buyKit: boolean; /** Giá đặt làm sẵn; trống khi chưa nhận đơn */ made: Promise<MadeQuote | null> | null; /** Độ hợp với làn da khách đã chọn */ match?: SkinMatch
}) {
  const path = `/recipes/${r.slug}`
  const premium = r.visibility === 'premium'
  const items = r.phases.flatMap((p) => p.items)
  const count = new Set(items.map((i) => i.ingredient.id)).size
  const layers = vialLayers(items.map((i) => ({ id: i.ingredient.id, pct: Number(i.percentage), functions: i.ingredient.functions ?? [] })))
  const plants = recipePlants(items.map((i) => i.ingredient.inci_name))
  const total = items.reduce((n, i) => n + i.percentage, 0)
  // Lời mời đăng nhập chen giữa bảng tỷ lệ, sau nửa số nguyên liệu
  const middle = items[Math.ceil(items.length / 2) - 1]?.id
  const extra = [
    r.contraindications_vi && { title: 'Không dùng cho, thận trọng', body: r.contraindications_vi },
    r.allergen_flags.length > 0 && { title: 'Chất gây dị ứng cần ghi nhãn', body: r.allergen_flags.join(', ') },
  ].filter((x) => !!x)
  const kitButton = buyKit
    ? <LoginLink className="btn secondary pill" why="kit" next={`${path}?kit=1`}><Icon name="inventory_2" /> Mua bộ kit nguyên liệu</LoginLink>
    : <LoginLink className="btn secondary pill" why="cost" next={`${path}?kit=1`}><Icon name="payments" /> Tính giá vốn &amp; Mua bộ kit</LoginLink>
  return (
    <article className="recipe-preview">
      <JsonLd data={breadcrumbLd([['Công thức', '/'], [r.title_vi, path]])} />
      {r.steps.length > 0 && (
        <JsonLd data={howToLd({
          name: `Cách làm ${r.title_vi}`, description: r.description_vi, path, minutes: r.active_time_min,
          steps: r.steps.map((s) => ({ name: `Bước ${s.step_no}`, text: s.text_vi })),
          supplies: items.map((i) => ({ name: i.ingredient.name_vi, amount: i.is_qs && !i.percentage ? 'vừa đủ 100%' : `${vn(i.percentage)}%` })),
          tools: r.equipment.map((e) => e.name_vi),
        })} />
      )}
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
      {made && <MadeBannerSoon quote={made} slug={r.slug} />}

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
                      <span className="small"><span className="muted">{i.ingredient.inci_name}</span>{role(i) && ` · ${role(i)}`}</span>
                    </li>
                  ))}
                </ul>
              ) : <ul className="ingredient-list">{r.inci_label.map((n) => <li key={n}>{n}</li>)}</ul>}
            </section>
          )}

          {items.length > 0 ? (
            <section id="bang-thanh-phan" className="formula-card">
              <div className="formula-head">
                <h2>Tỷ lệ (%) &amp; Cách làm chi tiết</h2>
                <span className={`total-pill${Math.abs(total - 100) < 0.05 ? '' : ' off'}`}>Tổng tỷ lệ: <span className="mono">{vn(total)}%</span></span>
              </div>
              <div className="table-wrap formula-table gate-table">
                <table>
                  <thead><tr><th>Nguyên liệu</th><th className="num">Tỷ lệ (%)</th><th className="num">Mẻ {GATE_SIZE} g</th></tr></thead>
                  <tbody>
                    {r.phases.filter((p) => p.items.length).map((p) => (
                      <Fragment key={p.code}>
                        <tr className="phase-title"><td colSpan={3}>Pha {p.code} · {p.name_vi} {temp(p) && <span className="mono small muted">{temp(p)}</span>}</td></tr>
                        {p.items.map((i) => (
                          <Fragment key={i.id}>
                            <tr>
                              <td>
                                {i.ingredient.name_vi}
                                {i.is_qs && <span className="muted small"> (vừa đủ)</span>}
                                {i.is_optional && <span className="muted small"> (tuỳ chọn)</span>}
                              </td>
                              <td className="num"><span className="pct-box">{i.is_qs && !i.percentage ? 'vừa đủ' : vn(i.percentage)}</span></td>
                              <td className="num"><span className="pct-box blurred" role="img" aria-label="Đăng nhập để xem số gam">00,0</span></td>
                            </tr>
                            {i.id === middle && (
                              <tr className="gate-row no-print"><td colSpan={3}>
                                <div className="gate-cta">
                                  <p className="m-0"><Icon name="lock" /> <strong>Đăng nhập miễn phí (5 giây, không cần mật khẩu) để mở khóa công cụ cân mẻ (g){r.steps.length > 0 && ` và chế độ làm theo từng bước cho ${r.steps.length} bước pha chế`}</strong></p>
                                  <LoginLink className="btn pill" why="batch" next={`${path}?me=${GATE_SIZE}#bang-thanh-phan`}>Đăng nhập miễn phí</LoginLink>
                                  <div className="gate-sizes small">
                                    <span className="muted">Hoặc chọn cỡ mẻ:</span>
                                    <div className="segmented" role="group" aria-label="Quy đổi tỷ lệ ra gam theo khối lượng mẻ">
                                      {SIZES.map((g) => <LoginLink key={g} why="batch" next={`${path}?me=${g}#bang-thanh-phan`}>{g}g</LoginLink>)}
                                    </div>
                                  </div>
                                </div>
                              </td></tr>
                            )}
                          </Fragment>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small">Luôn cân theo khối lượng (gam), không đong theo thể tích.</p>
              <div className="row no-print formula-actions guest-actions">
                <LoginLink className="btn secondary pill" why="lab" next={`/lab?recipe=${r.slug}`}><Icon name="science" /> Mở trong Phòng pha chế</LoginLink>
                {kitButton}
                <LoginLink className="btn secondary pill" why="save" next={path} save={r.id}><Icon name="favorite" /> Lưu công thức</LoginLink>
                <LoginLink className="btn secondary pill" why="skin" next={`${path}#hop-da`}><Icon name="face" /> Kiểm tra độ hợp với làn da của bạn</LoginLink>
              </div>
            </section>
          ) : premium && (
            <section id="bang-thanh-phan" className="formula-card">
              <div className="formula-head"><h2>Tỷ lệ (%) &amp; Cách làm chi tiết</h2></div>
              {/* Các dòng mờ là hình trang trí, không có số thật để dò */}
              <div className="gate-locked" id="muc-cach-lam">
                <div className="gate-fake" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <div key={i}><i /><span className="pct-box blurred">00,0</span><span className="pct-box blurred">00,0</span></div>)}</div>
                <div className="gate-cta">
                  <p className="m-0"><Icon name="lock" /> <strong>Tỷ lệ, nhiệt độ từng pha và cách làm dành cho thành viên Pro.</strong></p>
                  <div className="row">
                    <Link className="btn pill" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Mở khóa Công thức Pro ✦</Link>
                    <LoginLink className="btn secondary pill" why="pro" next={path}>Đã có gói Pro? Đăng nhập</LoginLink>
                  </div>
                </div>
              </div>
            </section>
          )}

          {(r.steps.length > 0 || r.equipment.length > 0) && (
            <section id={items.length > 0 || !premium ? 'muc-cach-lam' : 'cach-lam'}>
              <h2>{[r.steps.length > 0 && 'Quy trình tóm tắt', r.equipment.length > 0 && 'Dụng cụ cần chuẩn bị'].filter(Boolean).join(' & ')}</h2>
              {r.steps.length > 0 && <ol className="recipe-steps">{r.steps.map((s, i) => <li key={s.step_no} id={`buoc-${i + 1}`}>{s.text_vi}</li>)}</ol>}
              {r.equipment.length > 0 && <p className="small"><strong>Dụng cụ:</strong> {r.equipment.map((e) => e.name_vi).join(', ')}. <Link href="/equipment">Cách dùng dụng cụ</Link></p>}
            </section>
          )}
          <Invite />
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
              <LoginLink className="btn pill block" why="kit" next={`${path}?kit=1`}>Mua bộ kit</LoginLink>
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
