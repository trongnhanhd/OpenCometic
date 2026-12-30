import Link from '@/components/Link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import MotionToggle from '@/components/MotionToggle'
import JsonLd from '@/components/JsonLd'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import { breadcrumbLd, howToLd } from '@/lib/seo'
import { getViewer } from '@/lib/supabase/server'
import ProtectedContent from '@/components/ProtectedContent'
import MadeLink from '@/components/made/MadeLink'
import Vial, { VialKey } from '@/components/recipes/Vial'
import TemplateTile from '@/components/recipes/TemplateTile'
import { viewerMark } from '@/lib/protect'
import { fmtPct } from '@/lib/analyze'
import { SAMPLES } from '@/lib/stability'
import { labParam, starterRows, templateBySlug, TEMPLATE_CATEGORIES } from '@/lib/formula-templates'
import { GENTLE_PATH, gentleOf } from '@/lib/gentle-list'
import { proTemplatesHref, templatesHref } from '@/lib/template-filters'
import { OPEN_TEMPLATES, PRO_TEMPLATES, isProTemplate } from '@/lib/template-list'
import { templateArt, templateShape } from '@/lib/template-art'
import { TEMPLATE_PLANT } from '@/lib/tile-icons'
import { loadTemplateIngredients } from '@/lib/template-load'
import { baseById, baseOfTemplate } from '@/lib/bases'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = templateBySlug((await params).slug)
  return t ? { title: `Mẫu hồ sơ: ${t.name}`, description: t.summary, alternates: { canonical: `/mau-cong-thuc/${t.slug}` } } : { title: 'Không tìm thấy mẫu' }
}

function H({ n, id, children }: { n: number; id?: string; children: React.ReactNode }) {
  return <h2 className="analyze-h3" id={id}>{n}. {children}</h2>
}

const range = (a: number, b: number) => (a === b ? fmtPct(a) : `${fmtPct(a)} – ${fmtPct(b)}`)
const num = (n: number) => String(n).replace('.', ',')

export default async function TemplatePage({ params }: Props) {
  const t = templateBySlug((await params).slug)
  if (!t) notFound()
  const { supabase, user, profile, isStaff, isPremium } = await getViewer()
  // Công thức ý tưởng chỉ dành cho thành viên Pro: người khác chỉ thấy tên, tóm tắt và câu đầu của ý tưởng
  const ideaPro = isProTemplate(t)
  const crumbs = (
    <>
      {ideaPro
        ? <><Link href="/">Công thức</Link><span aria-hidden="true">/</span><Link href="/?tab=pro">Công thức Pro</Link></>
        : <><Link href="/lab">Tự pha</Link><span aria-hidden="true">/</span><Link href="/mau-cong-thuc">Mẫu công thức</Link></>}
      <span aria-hidden="true">/</span>
      <Link href={(ideaPro ? proTemplatesHref : templatesHref)({ loai: t.category })}>{TEMPLATE_CATEGORIES[t.category].label}</Link>
      <span aria-hidden="true">/</span><span>{t.name}</span>
    </>
  )
  if (ideaPro && !isPremium) {
    return (
      <>
        <nav className="crumbs small" aria-label="Đường dẫn">
          {crumbs}
        </nav>
        <header className="page-head">
          <span className="chip doc-eyebrow"><Icon name="auto_awesome" /> Công thức Pro</span>
          <h1>{t.name}</h1>
          <p className="lead">{t.summary}</p>
        </header>
        <div className="card tonal template-idea">
          <strong><Icon name="auto_awesome" /> Ý tưởng sản phẩm</strong>
          <p className="small">{t.idea!.split('. ')[0]}.</p>
        </div>
        <div className="card paywall">
          <p className="mt-0">
            Công thức này dành cho thành viên Pro: đầy đủ ý tưởng, khoảng % từng pha, pH, cách làm, dụng cụ, cách thử ổn định, vi sinh và công
            thức khởi điểm mở thẳng trong phòng pha chế.
          </p>
          {user ? <Link className="btn" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link> : <Link className="btn" href={`/login?next=/mau-cong-thuc/${t.slug}`}>Đăng nhập để nâng cấp Pro</Link>}
          {' '}<MadeLink href={`/mau-cong-thuc/${t.slug}/dat-lam`} />
        </div>
        <p className="small"><Link href="/mau-cong-thuc?xem=co-ban"><Icon name="arrow_back" /> Xem các mẫu cơ bản miễn phí</Link></p>
      </>
    )
  }
  const rows = starterRows(t)
  const ids = [...new Set(rows.map((r) => r.id))]
  const [{ data: ingData }, { data: eqData }, { data: mineData }, ings] = await Promise.all([
    ids.length ? supabase.from('ingredients').select('id, name_vi, inci_name, phase_hint').in('id', ids) : Promise.resolve({ data: [] }),
    t.tools.length ? supabase.from('equipment').select('id, name_vi').in('id', t.tools) : Promise.resolve({ data: [] }),
    user && t.tools.length ? supabase.from('user_equipment').select('equipment_id') : Promise.resolve({ data: [] }),
    loadTemplateIngredients(),
  ])
  const ing = new Map(((ingData ?? []) as { id: string; name_vi: string; inci_name: string; phase_hint: string | null }[]).map((i) => [i.id, i]))
  const eqName = new Map(((eqData ?? []) as { id: string; name_vi: string }[]).map((e) => [e.id, e.name_vi]))
  const have = new Set(((mineData ?? []) as { equipment_id: string }[]).map((r) => r.equipment_id))
  const missing = user ? t.tools.filter((id) => !have.has(id)) : []

  const q = new URLSearchParams({ src: 'template', f: labParam(rows), pt: t.productType })
  if (t.ph) q.set('ph', String(Math.round(((t.ph[0] + t.ph[1]) / 2) * 10) / 10))
  const labHref = `/lab?${q.toString()}`

  const path = `/mau-cong-thuc/${t.slug}`
  const art = templateArt(t, ings)
  // Cùng loại sản phẩm: mẫu cơ bản dẫn sang công thức Pro, công thức Pro dẫn về mẫu cơ bản
  const others = (ideaPro ? OPEN_TEMPLATES : PRO_TEMPLATES).filter((x) => x.category === t.category && !x.notRecommended)
  const page = (
    <>
      <JsonLd data={breadcrumbLd([['Mẫu công thức', '/mau-cong-thuc'], [t.name, path]])} />
      {/* Mẫu Pro chỉ thành viên đọc được, mẫu không khuyến nghị thì không hướng dẫn làm */}
      {!ideaPro && !t.notRecommended && t.steps.length > 0 && (
        <JsonLd data={howToLd({
          name: `Cách làm ${t.name}`, description: t.summary, path, steps: t.steps.map((text) => ({ text })),
          supplies: rows.map((r) => ({ name: ing.get(r.id)?.name_vi ?? '' })).filter((x) => x.name),
          tools: [...t.tools.map((id) => eqName.get(id) ?? ''), ...(t.extraTools ?? [])].filter(Boolean),
        })} />
      )}
      <nav className="crumbs small no-print" aria-label="Đường dẫn">
        {crumbs}
      </nav>
      <header className="recipe-hero">
        <div className="recipe-hero-text">
          <span className="chip doc-eyebrow"><Icon name={ideaPro ? 'auto_awesome' : 'inventory_2'} /> {ideaPro ? 'Công thức Pro' : 'Mẫu công thức'}</span>
          <h1>{t.name}</h1>
          <p className="lead">{t.summary}</p>
          <div className="chips">
            <span className="chip">{t.level}</span>
            <span className="chip">{t.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'}</span>
            <span className="chip">{t.water ? 'Có nước' : 'Khan (không nước)'}</span>
            <Link className="chip" href={`/nen#${baseOfTemplate(t)}`}><Icon name="layers" /> Nền: {baseById(baseOfTemplate(t))!.name}</Link>
            <span className="chip">Hạn sau mở nắp: {t.pao} tháng</span>
          </div>
          {!t.notRecommended && (
            <div className="row wrap-row no-print template-actions">
              <Link className="btn" href={labHref}><Icon name="science" /> Mở trong phòng pha chế</Link>
              <MadeLink href={`/mau-cong-thuc/${t.slug}/dat-lam`} />
              <PrintButton className="btn secondary" />
            </div>
          )}
        </div>
        {art.layers.length > 0 && (
          <figure className="recipe-hero-pic" data-cat={TEMPLATE_PLANT[t.category].cat}>
            <Vial layers={art.layers} plants={art.plants} shape={templateShape(t)} live />
            <figcaption>
              <strong>Công thức khởi điểm</strong>
              <VialKey layers={art.layers} />
            </figcaption>
            <MotionToggle corner />
          </figure>
        )}
      </header>

      {gentleOf(t.slug).map((g) => (
        <p key={g.slug} className="small no-print"><Icon name="spa" /> Có bản dịu nhẹ: <Link href={`${GENTLE_PATH}/${g.slug}`}>{g.name}</Link></p>
      ))}
      {t.idea && (
        <div className="card tonal template-idea">
          <strong><Icon name="auto_awesome" /> Ý tưởng sản phẩm</strong>
          <p className="small">{t.idea}</p>
          <p className="small muted">Mẫu thử nghiệm: chưa có sản phẩm tương tự để đối chiếu, nên thử ổn định và thử trên da kỹ hơn các mẫu quen thuộc.</p>
        </div>
      )}
      {t.notRecommended && (
        <p className="notice danger"><Icon name="warning" /> <span>{t.notRecommended}</span></p>
      )}

      <article className="card template-doc">
        <H n={1}>Điều kiện khí hậu</H>
        <ul>{t.climate.map((x) => <li key={x}>{x}</li>)}</ul>

        <H n={2}>Hành vi khi dùng</H>
        <ul>{t.usage.map((x) => <li key={x}>{x}</li>)}</ul>

        <H n={3}>Nên dùng, không nên dùng</H>
        <div className="template-two">
          <div><strong>Hợp với</strong><ul>{t.goodFor.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div><strong>Tránh</strong><ul>{t.avoid.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>

        <H n={4}>Khoảng % từng pha</H>
        <div className="table-wrap data-table">
          <table className="small">
            <thead><tr><th>Pha</th><th className="num">Khoảng %</th><th>Nhiệt độ</th><th>Gồm</th></tr></thead>
            <tbody>
              {t.phases.map((p) => (
                <tr key={p.code}>
                  <td><strong>{p.code}</strong> · {p.name}</td>
                  <td className="num">{range(p.min, p.max)}</td>
                  <td>{p.temp ? `${p.temp[0]}–${p.temp[1]} °C` : <span className="muted">Không đun</span>}</td>
                  <td>{p.holds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <H n={5}>Hoạt chất và chất bảo quản</H>
        <div className="template-two">
          <div className="stat-box">
            <span className="muted small">Hoạt chất</span>
            <strong>{range(t.active.min, t.active.max)}</strong>
            <p className="small">{t.active.note}</p>
          </div>
          <div className="stat-box">
            <span className="muted small">Chất bảo quản</span>
            <strong>{t.preservative.max ? range(t.preservative.min, t.preservative.max) : 'Không cần'}</strong>
            <p className="small">{t.preservative.note}</p>
          </div>
        </div>

        <H n={6}>Khoảng pH</H>
        <p>{t.ph ? <strong>pH {num(t.ph[0])} – {num(t.ph[1])}</strong> : <strong>Không đo pH</strong>}. <span className="small">{t.phNote}</span></p>
        {t.ph && <p className="small muted">Đo trên mẫu pha loãng 1 phần sản phẩm với 9 phần nước cất; chỉnh bằng dung dịch axit citric hoặc lactic 10–20 %, từng giọt.</p>}

        <H n={7}>Cách làm mẫu</H>
        <ol>{t.steps.map((x, i) => <li key={x} id={`buoc-${i + 1}`}>{x}</li>)}</ol>

        <H n={8}>Dụng cụ nên dùng</H>
        {t.tools.length === 0 ? <p className="muted small">Không đưa ra.</p> : (
          <ul className="template-tools">
            {t.tools.map((id) => (
              <li key={id}>
                <Link href={`/equipment#${id}`}>{eqName.get(id) ?? id}</Link>
                {user && (have.has(id) ? <span className="verdict pass">Đã có</span> : <span className="verdict warn">Còn thiếu</span>)}
              </li>
            ))}
            {(t.extraTools ?? []).map((x) => <li key={x}>{x}</li>)}
          </ul>
        )}
        {missing.length > 0 && <p className="small no-print">Bạn còn thiếu {missing.length} dụng cụ. <Link href="/equipment">Xem cách chọn và đánh dấu đã có</Link>.</p>}

        <H n={9}>Thử độ ổn định</H>
        <p className="small">Chia mẻ thử thành các lọ nhỏ, mỗi lọ một điều kiện; ghi lại ở từng mốc ngày trong <Link href="/my/batches">Nhật ký mẻ</Link>.</p>
        <div className="table-wrap data-table">
          <table className="small">
            <thead><tr><th>Lọ</th><th>Cách để</th><th>Ngày kiểm tra</th></tr></thead>
            <tbody>
              {t.stability.codes.map((c) => (
                <tr key={c}><td><strong>{c}</strong> · {SAMPLES[c].name}</td><td>{SAMPLES[c].how}</td><td>{SAMPLES[c].days.join(', ')}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small"><strong>Cần để ý:</strong></p>
        <ul className="small">{t.stability.watch.map((x) => <li key={x}>{x}</li>)}</ul>

        <H n={10}>Kiểm vi sinh</H>
        <ul className="small">{t.micro.map((x) => <li key={x}>{x}</li>)}</ul>

        <H n={11}>Hạn dùng và bao bì</H>
        <p className="small">Hạn sau mở nắp gợi ý <strong>{t.pao} tháng</strong> (khi đã qua thử ổn định). Bao bì: {t.packaging}</p>

        <H n={12} id="cong-thuc-khoi-diem">Công thức khởi điểm</H>
        {rows.length === 0 ? (
          <p className="muted small">Không có công thức khởi điểm cho mẫu này.</p>
        ) : (
          <>
            <div className="table-wrap data-table">
              <table className="small">
                <thead><tr><th>Nguyên liệu</th><th>INCI</th><th className="num">%</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td><Link className="ing-name-link" href={`/ingredients/${r.id}`}>{ing.get(r.id)?.name_vi ?? r.id}</Link></td>
                      <td className="muted">{ing.get(r.id)?.inci_name}</td>
                      <td className="num">{r.id === 'ing_aqua' ? `${fmtPct(r.pct)} (vừa đủ)` : fmtPct(r.pct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small muted">Công thức chưa qua kiểm nghiệm: là điểm bắt đầu để bạn chỉnh trong phòng pha chế (thay dầu, hoạt chất theo hồ sơ da), không phải công thức hoàn chỉnh.</p>
            <p className="no-print"><Link className="btn" href={labHref}><Icon name="science" /> Mở trong phòng pha chế</Link></p>
          </>
        )}

        <div className="template-blank print-only">
          <h2 className="analyze-h3">Ghi chép của bạn</h2>
          <p>Tên sản phẩm: ______________________ Mẻ số: ______ Ngày làm: ____/____/______ Khối lượng mẻ: ______ g</p>
          <p>pH đo được: ______ Nhiệt độ phòng: ______ °C Độ ẩm: ______ %</p>
          <p>Nhận xét ngày 1 / 7 / 14 / 28: ____________________________________________</p>
        </div>
      </article>
      {others.length > 0 && (
        <section className="no-print mt-l">
          <div className="section-head"><h2>{ideaPro ? 'Mẫu cơ bản cùng loại' : 'Công thức Pro cùng loại'}</h2><Link className="small" href={(ideaPro ? templatesHref : proTemplatesHref)({ loai: t.category })}>Xem cả {others.length}</Link></div>
          <div className="card-grid">{others.slice(0, 4).map((x) => <TemplateTile key={x.slug} template={x} ings={ings} locked={!ideaPro && !isPremium} />)}</div>
        </section>
      )}
      <p className="muted small">
        Khoảng % là mức thường gặp, không phải giới hạn pháp lý; liều tối đa từng chất xem trong thư viện nguyên liệu. Thử tại nhà không thay
        kiểm nghiệm độ ổn định và vi sinh khi bán sản phẩm.
      </p>
    </>
  )
  // Mẫu Pro: chặn sao chép, đóng dấu chìm tên người xem (vẫn in được để mang vào bếp)
  return ideaPro && !isStaff ? <ProtectedContent owner={viewerMark(user, profile)} allowPrint>{page}</ProtectedContent> : page
}
