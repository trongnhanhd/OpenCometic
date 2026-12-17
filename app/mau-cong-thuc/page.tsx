import Link from 'next/link'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import { FORMULA_TEMPLATES, TEMPLATE_CATEGORIES, TEMPLATE_SECTIONS, type FormulaTemplate, type TemplateCategory } from '@/lib/formula-templates'
import { fmtPct } from '@/lib/analyze'

export const metadata: Metadata = {
  title: 'Mẫu hồ sơ công thức',
  description:
    'Khung tài liệu cho từng loại sản phẩm: khí hậu, cách dùng, khoảng % từng pha, hoạt chất, chất bảo quản, pH, cách làm mẫu, dụng cụ, thử ổn định và kiểm vi sinh.',
}


const range = (a: number, b: number) => (a === b ? fmtPct(a) : `${fmtPct(a)}–${fmtPct(b)}`)

/** Kiểu mẫu: cơ bản (khung chuẩn), ý tưởng mới, cảnh báo (không khuyến nghị tự làm) */
const KINDS = {
  'co-ban': 'Mẫu cơ bản',
  'y-tuong': 'Ý tưởng mới',
  'canh-bao': 'Cảnh báo',
} as const
type Kind = keyof typeof KINDS
const kindOf = (t: FormulaTemplate): Kind => (t.notRecommended ? 'canh-bao' : t.idea ? 'y-tuong' : 'co-ban')
const KIND_ORDER: Kind[] = ['co-ban', 'y-tuong', 'canh-bao']

type SP = { loai?: string; xem?: string }

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const cats = Object.keys(TEMPLATE_CATEGORIES) as TemplateCategory[]
  const loai = cats.includes(sp.loai as TemplateCategory) ? (sp.loai as TemplateCategory) : null
  const xem = sp.xem && sp.xem in KINDS ? (sp.xem as Kind) : null
  const href = (l: TemplateCategory | null, x: Kind | null) => {
    const q = new URLSearchParams()
    if (l) q.set('loai', l)
    if (x) q.set('xem', x)
    const s = q.toString()
    return s ? `/mau-cong-thuc?${s}` : '/mau-cong-thuc'
  }
  const byKind = xem ? FORMULA_TEMPLATES.filter((t) => kindOf(t) === xem) : FORMULA_TEMPLATES
  const countIn = (c: TemplateCategory) => byKind.filter((t) => t.category === c).length
  const shown = (loai ? [loai] : cats).filter((c) => countIn(c) > 0)

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Xưởng của tôi</Link><span aria-hidden="true">/</span><span>Mẫu hồ sơ công thức</span></nav>
      <header className="page-head">
        <span className="chip doc-eyebrow"><Icon name="inventory_2" /> Xưởng</span>
        <h1>Mẫu hồ sơ công thức</h1>
        <p className="lead">
          Mỗi loại sản phẩm có một khung tài liệu điền sẵn gợi ý: viết cho khí hậu nóng ẩm Việt Nam, kèm khoảng % từng pha, pH, cách làm mẫu,
          dụng cụ và cách kiểm độ ổn định, vi sinh. Mở công thức khởi điểm trong phòng pha chế để chỉnh thành bản của bạn.
        </p>
      </header>

      <details className="card tonal small template-sections">
        <summary><strong>Một hồ sơ gồm {TEMPLATE_SECTIONS.length} mục</strong></summary>
        <ol>{TEMPLATE_SECTIONS.map((s) => <li key={s}>{s}</li>)}</ol>
      </details>

      <div className="filter-panel template-filter">
        <p className="small muted">Loại sản phẩm</p>
        <nav className="chips" aria-label="Lọc theo loại sản phẩm">
          <Link href={href(null, xem)} className={`chip${loai ? '' : ' active'}`} aria-current={loai ? undefined : 'true'}>Tất cả ({byKind.length})</Link>
          {cats.map((c) => {
            const n = countIn(c)
            if (!n) return null
            return (
              <Link key={c} href={href(c, xem)} className={`chip${loai === c ? ' active' : ''}`} aria-current={loai === c ? 'true' : undefined}>
                {TEMPLATE_CATEGORIES[c].label} ({n})
              </Link>
            )
          })}
        </nav>
        <p className="small muted">Kiểu mẫu</p>
        <nav className="chips" aria-label="Lọc theo kiểu mẫu">
          <Link href={href(loai, null)} className={`chip${xem ? '' : ' active'}`} aria-current={xem ? undefined : 'true'}>Tất cả</Link>
          {KIND_ORDER.map((k) => (
            <Link key={k} href={href(loai, k)} className={`chip${xem === k ? ' active' : ''}`} aria-current={xem === k ? 'true' : undefined}>
              {k === 'canh-bao' && <Icon name="warning" />} {KINDS[k]}
            </Link>
          ))}
        </nav>
      </div>

      {!shown.length && <p className="muted">Không có mẫu nào khớp bộ lọc.</p>}

      {shown.map((c) => {
        const list = byKind
          .filter((t) => t.category === c)
          .sort((a, b) => KIND_ORDER.indexOf(kindOf(a)) - KIND_ORDER.indexOf(kindOf(b)))
        const n = (k: Kind) => list.filter((t) => kindOf(t) === k).length
        const parts = KIND_ORDER.filter((k) => n(k)).map((k) => `${n(k)} ${KINDS[k].toLowerCase()}`)
        return (
          <section key={c} id={c}>
            <div className="section-head"><h2>{TEMPLATE_CATEGORIES[c].label}</h2><span className="count-pill">{list.length} mẫu</span></div>
            <p className="small muted">{TEMPLATE_CATEGORIES[c].hint} {parts.length > 1 ? `Gồm ${parts.join(', ')}.` : ''}</p>
            <div className="card-grid template-grid">
              {list.map((t) => (
                <Link key={t.slug} href={`/mau-cong-thuc/${t.slug}`} className={`card template-card${t.notRecommended ? ' template-warn' : ''}`}>
                  <h3>{t.name}</h3>
                  <p className="small muted">{t.idea ? t.idea.split('. ')[0] + '.' : t.summary}</p>
                  <div className="chips">
                    {t.notRecommended ? (
                      <span className="chip danger"><Icon name="warning" /> Không khuyến nghị tự làm</span>
                    ) : t.idea ? (
                      <span className="chip mint"><Icon name="auto_awesome" /> Ý tưởng mới</span>
                    ) : (
                      <span className="chip">{t.level}</span>
                    )}
                    {!t.notRecommended && (
                      <>
                        <span className="chip">{t.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'}</span>
                        <span className="chip">{t.ph ? `pH ${range(t.ph[0], t.ph[1]).replace(/%/g, '')}` : 'Không nước'}</span>
                        <span className="chip">Bảo quản {t.preservative.max ? range(t.preservative.min, t.preservative.max) : 'không cần'}</span>
                      </>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )
      })}
      <p className="muted small">
        Khoảng % là mức thường gặp trong pha chế thủ công và tài liệu nhà cung cấp, không phải giới hạn pháp lý. Liều tối đa từng chất xem trong
        <Link href="/ingredients"> thư viện nguyên liệu</Link> và <Link href="/legal">quy định 6 khu vực</Link>.
      </p>
    </>
  )
}
