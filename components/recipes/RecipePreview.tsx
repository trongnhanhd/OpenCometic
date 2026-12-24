import Link from 'next/link'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import JsonLd from '@/components/JsonLd'
import ShareButtons from '@/components/ShareButtons'
import SkinMatchBadge from '@/components/skin/SkinMatchBadge'
import Warnings from '@/components/Warnings'
import { autoRole } from '@/lib/ingredients'
import { CATEGORY, DIFFICULTY, LICENSE_NAME, LICENSE_URL, PRODUCT_TYPE, SKIN, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import type { FullRecipe } from '@/lib/recipes'
import { breadcrumbLd, howToLd } from '@/lib/seo'
import type { SkinMatch } from '@/lib/skin'
import { SITE_URL } from '@/lib/supabase/env'

/** Cỡ mẻ mời khách chọn; sau khi đăng nhập trang mở sẵn đúng cỡ đó (?me=) */
const SIZES = [50, 100, 200, 500]
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
const temp = (p: { temp_min: number | null; temp_max: number | null }) =>
  p.temp_min != null && p.temp_max != null ? `${p.temp_min}–${p.temp_max} °C` : p.temp_max != null ? `≤ ${p.temp_max} °C` : p.temp_min != null ? `≥ ${p.temp_min} °C` : ''

/**
 * Trang công thức cho khách và máy tìm kiếm: đọc trọn thành phần, tỷ lệ, các bước và cảnh báo.
 * Quy đổi gam, chấm da, lưu, chỉnh và mua thì mở hộp đăng nhập ngay tại chỗ.
 * Công thức Pro chỉ có phần giới thiệu: CSDL không gửi tỷ lệ và các bước cho khách, chỗ làm mờ không chứa số thật.
 */
export default function RecipePreview({ r, buyKit, match }: {
  r: FullRecipe; /** OpenCosmetic đóng được bộ kit cho công thức này */ buyKit: boolean; /** Độ hợp với làn da khách đã chọn */ match?: SkinMatch
}) {
  const path = `/recipes/${r.slug}`
  const premium = r.visibility === 'premium'
  const items = r.phases.flatMap((p) => p.items)
  const count = new Set(items.map((i) => i.ingredient.id)).size
  const total = items.reduce((n, i) => n + i.percentage, 0)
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
      <header className="recipe-hero">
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
      </header>

      <div className="layout-2">
        <div>
          {items.length > 0 ? (
            <section id="bang-thanh-phan" className="formula-card">
              <div className="formula-head">
                <h2>Bảng thành phần ({count})</h2>
                <span className={`total-pill${Math.abs(total - 100) < 0.05 ? '' : ' off'}`}>Tổng tỷ lệ: <span className="mono">{vn(total)}%</span></span>
              </div>
              <div className="formula-toolbar no-print">
                <span className="small"><strong>Cân mẻ</strong></span>
                <div className="segmented" role="group" aria-label="Quy đổi tỷ lệ ra gam theo khối lượng mẻ">
                  {SIZES.map((g) => <LoginLink key={g} why="batch" next={`${path}?me=${g}#bang-thanh-phan`}>{g}g</LoginLink>)}
                </div>
                <span className="small muted">Bấm để đổi % ra gam cần cân</span>
              </div>
              <div className="table-wrap formula-table">
                <table>
                  <thead><tr><th className="phase-col">Pha</th><th>Nguyên liệu, INCI và vai trò</th><th className="num">Tỷ lệ (%)</th></tr></thead>
                  {r.phases.filter((p) => p.items.length).map((p) => (
                    <tbody key={p.code}>
                      <tr className="phase-title"><td colSpan={3}>Pha {p.code} · {p.name_vi} {temp(p) && <span className="mono small muted">{temp(p)}</span>}</td></tr>
                      {p.items.map((i) => (
                        <tr key={i.id}>
                          <td className="phase-col"><span className={`phase-badge p-${p.code.toLowerCase()}`}>{p.code}</span></td>
                          <td>
                            <Link className="row-title" href={`/ingredients/${i.ingredient.id}`} prefetch={false}>{i.ingredient.name_vi}</Link>
                            {i.is_qs && <span className="muted small"> (vừa đủ)</span>}
                            {i.is_optional && <span className="muted small"> (tuỳ chọn)</span>}
                            <div className="row-sub">{[i.ingredient.inci_name, i.note || autoRole(i.ingredient.functions ?? [])].filter(Boolean).join(' · ')}</div>
                          </td>
                          <td className="num"><span className="pct-box">{i.is_qs && !i.percentage ? 'vừa đủ' : vn(i.percentage)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </div>
              <p className="muted small">Luôn cân theo khối lượng (gam), không đong theo thể tích.</p>
              <div className="row no-print formula-actions guest-actions">
                <LoginLink className="btn pill" why="lab" next={`/lab?recipe=${r.slug}`}><Icon name="science" /> Mở trong Phòng pha chế để chỉnh sửa</LoginLink>
                <LoginLink className="btn secondary pill" why="save" next={path} save={r.id}><Icon name="favorite" /> Lưu công thức</LoginLink>
                <LoginLink className="btn secondary pill" why="skin" next={`${path}#hop-da`}><Icon name="face" /> Kiểm tra độ hợp với làn da của bạn</LoginLink>
                <LoginLink className="btn secondary pill" why="cost" next={`${path}#bo-kit`}><Icon name="payments" /> Tính giá vốn &amp; Mua bộ kit</LoginLink>
              </div>
            </section>
          ) : premium && (
            <section id="bang-thanh-phan" className="formula-card">
              <div className="formula-head"><h2>Bảng thành phần{r.inci_label.length > 0 && ` (${r.inci_label.length})`}</h2></div>
              <div className="pro-lock-cta">
                <p className="m-0"><Icon name="lock" /> <strong>Tỷ lệ, nhiệt độ từng pha và cách làm dành cho thành viên Pro.</strong></p>
                <div className="row">
                  <LoginLink className="btn pill" why="pro" next={path}>Mở khoá công thức</LoginLink>
                  <Link className="btn secondary pill" href="/nang-cap">Xem gói Pro</Link>
                </div>
              </div>
              {/* Chỉ có tên INCI như trên nhãn; ô tỷ lệ là hình trang trí, không có số thật để dò */}
              <div className="table-wrap formula-table">
                <table>
                  <thead><tr><th>Tên INCI</th><th className="num">Tỷ lệ (%)</th></tr></thead>
                  <tbody>{r.inci_label.map((n) => <tr key={n}><td>{n}</td><td className="num"><span className="pct-box blurred" aria-label="Bị khoá">00,0</span></td></tr>)}</tbody>
                </table>
              </div>
            </section>
          )}

          {r.steps.length > 0 && (
            <section id="cach-lam">
              <h2>Các bước pha chế</h2>
              <ol className="recipe-steps">{r.steps.map((s, i) => <li key={s.step_no} id={`buoc-${i + 1}`}>{s.text_vi}</li>)}</ol>
              {r.equipment.length > 0 && <p className="small"><strong>Dụng cụ:</strong> {r.equipment.map((e) => e.name_vi).join(', ')}. <Link href="/equipment">Cách dùng dụng cụ</Link></p>}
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
          <div className="panel">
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
            </dl>
          </div>
          {buyKit && (
            <div className="card tonal">
              <strong><Icon name="inventory_2" /> Có bộ kit cho công thức này</strong>
              <p className="small">Chọn cỡ mẻ, bỏ món đã có ở nhà, kèm dụng cụ nếu cần.</p>
              <LoginLink className="btn pill block" why="kit" next={`${path}/bo-kit`}>Mua bộ kit</LoginLink>
            </div>
          )}
          <ShareButtons url={`${SITE_URL}${path}`} title={r.title_vi} />
          {!premium && <p className="small muted">Giấy phép <a href={LICENSE_URL} rel="license">{LICENSE_NAME}</a>: được sao chép, chỉnh sửa và chia sẻ lại nếu ghi nguồn “{r.title_vi}” – {r.author_display}, OpenCosmetic.</p>}
        </aside>
      </div>
    </article>
  )
}
