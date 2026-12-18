import Link from 'next/link'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import AutoSubmitSelect from '@/components/AutoSubmitSelect'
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

type SP = { loai?: string; xem?: string; q?: string }

/** Bỏ dấu tiếng Việt để tìm "kem nen" vẫn ra "kem nền" */
const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const cats = Object.keys(TEMPLATE_CATEGORIES) as TemplateCategory[]
  const loai = cats.includes(sp.loai as TemplateCategory) ? (sp.loai as TemplateCategory) : null
  const xem = sp.xem && sp.xem in KINDS ? (sp.xem as Kind) : null
  const q = (sp.q ?? '').trim().slice(0, 80)
  // Tìm theo tên và tóm tắt, không dấu. Khớp nguyên cụm trước ("kem nền"); không có mẫu nào thì mới khớp từng từ.
  const needle = fold(q).replace(/\s+/g, ' ')
  const hay = (t: FormulaTemplate) => fold(`${t.name} ${t.summary}`)
  const base = FORMULA_TEMPLATES.filter((t) => !xem || kindOf(t) === xem)
  let byKind = needle ? base.filter((t) => hay(t).includes(needle)) : base
  if (needle && !byKind.length) {
    const words = needle.split(' ')
    byKind = base.filter((t) => words.every((w) => hay(t).includes(w)))
  }
  const countIn = (c: TemplateCategory) => byKind.filter((t) => t.category === c).length
  const shown = (loai ? [loai] : cats).filter((c) => countIn(c) > 0)
  const total = shown.reduce((n, c) => n + countIn(c), 0)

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
        <form method="get" action="/mau-cong-thuc" className="filter-top" role="search">
          <label className="search-pill">
            <Icon name="search" />
            <input type="search" name="q" defaultValue={q} placeholder="Tìm mẫu: kem nền, mascara, da dầu, mẹ bầu…" aria-label="Tìm mẫu công thức" />
          </label>
          <label className="fn-select">
            <Icon name="spa" />
            <AutoSubmitSelect name="loai" defaultValue={loai ?? ''} aria-label="Loại sản phẩm">
              <option value="">Mọi loại sản phẩm</option>
              {cats.map((c) => <option key={c} value={c}>{TEMPLATE_CATEGORIES[c].label} ({countIn(c)})</option>)}
            </AutoSubmitSelect>
          </label>
          <label className="fn-select">
            <Icon name="tune" />
            <AutoSubmitSelect name="xem" defaultValue={xem ?? ''} aria-label="Kiểu mẫu">
              <option value="">Mọi kiểu mẫu</option>
              {KIND_ORDER.map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}
            </AutoSubmitSelect>
          </label>
          <button className="btn pill small-btn" type="submit">Tìm</button>
          <span className="count-pill"><Icon name="inventory_2" /> {total} mẫu</span>
        </form>
        {(q || loai || xem) && (
          <p className="small muted template-filter-note">
            Đang lọc{loai ? `: ${TEMPLATE_CATEGORIES[loai].label}` : ''}{xem ? `, ${KINDS[xem].toLowerCase()}` : ''}{q ? `, từ khoá “${q}”` : ''}.{' '}
            <Link href="/mau-cong-thuc">Bỏ lọc</Link>
          </p>
        )}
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
                      <><span className="chip mint"><Icon name="auto_awesome" /> Ý tưởng mới</span><span className="badge premium">Pro</span></>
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
