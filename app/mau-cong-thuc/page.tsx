import Link from 'next/link'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import { FORMULA_TEMPLATES, TEMPLATE_CATEGORIES, type FormulaTemplate, type TemplateCategory } from '@/lib/formula-templates'
import { fmtPct } from '@/lib/analyze'

export const metadata: Metadata = {
  title: 'Mẫu công thức',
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
/** Tên nhóm trong danh sách của một loại sản phẩm */
const KIND_TITLE: Record<Kind, string> = { 'co-ban': 'Mẫu cơ bản', 'y-tuong': 'Ý tưởng mới', 'canh-bao': 'Không nên tự làm' }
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
  /** Chưa tìm hay lọc gì: chỉ hiện các loại sản phẩm để chọn, không trải mọi mẫu ra một trang */
  const browsing = !q && !loai && !xem

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/lab">Tự pha</Link><span aria-hidden="true">/</span><span>Mẫu công thức</span></nav>
      <header className="page-head">
        <span className="chip doc-eyebrow"><Icon name="handyman" /> Tự pha</span>
        <h1>Mẫu công thức</h1>
        <p className="lead">
          Khung sẵn cho từng loại sản phẩm, viết cho khí hậu nóng ẩm Việt Nam: % từng pha, pH, cách làm, dụng cụ và cách kiểm độ ổn định.
          Chọn một mẫu rồi mở trong phòng pha chế để chỉnh thành công thức của bạn.
        </p>
      </header>

      <div className="filter-panel template-filter">
        <form key={`${q}|${loai}|${xem}`} method="get" action="/mau-cong-thuc" className="filter-top" role="search">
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
        </form>
        {(q || loai || xem) && (
          <p className="small muted template-filter-note">
            Có {total} mẫu{loai ? `: ${TEMPLATE_CATEGORIES[loai].label}` : ''}{xem ? `, ${KINDS[xem].toLowerCase()}` : ''}{q ? `, từ khoá “${q}”` : ''}.{' '}
            <Link href="/mau-cong-thuc">Xem mọi loại sản phẩm</Link>
          </p>
        )}
      </div>

      {!shown.length && <p className="muted">Không có mẫu nào khớp bộ lọc.</p>}

      {browsing && (
        <div className="template-cats">
          {shown.map((c) => (
            <Link key={c} id={c} href={`/mau-cong-thuc?loai=${c}`} className="card template-card">
              <h2>{TEMPLATE_CATEGORIES[c].label}</h2>
              <span className="small muted">{TEMPLATE_CATEGORIES[c].hint}</span>
              <span className="small">{countIn(c)} mẫu</span>
            </Link>
          ))}
        </div>
      )}

      {!browsing && shown.map((c) => {
        const list = byKind.filter((t) => t.category === c)
        const kinds = KIND_ORDER.map((k) => ({ k, list: list.filter((t) => kindOf(t) === k) })).filter((x) => x.list.length)
        return (
          <section key={c} id={c} className="template-section">
            <h2>{TEMPLATE_CATEGORIES[c].label}</h2>
            {kinds.map(({ k, list }, i) => (
              // Nhóm đầu mở sẵn; đang tìm theo từ khoá thì mở hết để không giấu kết quả
              <details key={k} open={i === 0 || !!q}>
                <summary>{KIND_TITLE[k]} ({list.length}){k === 'y-tuong' && <span className="badge premium">Pro</span>}</summary>
                <ul className="template-list">
                  {list.map((t) => (
                    <li key={t.slug}>
                      <Link prefetch={false} href={`/mau-cong-thuc/${t.slug}`}>{t.name}</Link>
                      <span className="small muted template-sum">{t.idea ? t.idea.split('. ')[0] + '.' : t.summary}</span>
                      {!t.notRecommended && (
                        <span className="small muted">
                          {t.level} · {t.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'} · {t.ph ? `pH ${range(t.ph[0], t.ph[1]).replace(/%/g, '')}` : 'Không nước'}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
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
