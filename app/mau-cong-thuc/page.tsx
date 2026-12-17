import Link from 'next/link'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import { FORMULA_TEMPLATES, TEMPLATE_GROUPS, TEMPLATE_SECTIONS, type FormulaTemplate } from '@/lib/formula-templates'
import { fmtPct } from '@/lib/analyze'

export const metadata: Metadata = {
  title: 'Mẫu hồ sơ công thức',
  description:
    'Khung tài liệu cho từng loại sản phẩm: khí hậu, cách dùng, khoảng % từng pha, hoạt chất, chất bảo quản, pH, cách làm mẫu, dụng cụ, thử ổn định và kiểm vi sinh.',
}


const range = (a: number, b: number) => (a === b ? fmtPct(a) : `${fmtPct(a)}–${fmtPct(b)}`)

export default function TemplatesPage() {
  const groups = Object.entries(TEMPLATE_GROUPS) as [FormulaTemplate['group'], string][]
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

      {groups.map(([g, label]) => {
        const list = FORMULA_TEMPLATES.filter((t) => t.group === g)
        if (!list.length) return null
        return (
          <section key={g}>
            <div className="section-head"><h2>{label}</h2><span className="count-pill">{list.length} mẫu</span></div>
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
                    <span className="chip">{t.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'}</span>
                    <span className="chip">{t.ph ? `pH ${range(t.ph[0], t.ph[1]).replace(/%/g, '')}` : 'Không nước'}</span>
                    <span className="chip">Bảo quản {t.preservative.max ? range(t.preservative.min, t.preservative.max) : 'không cần'}</span>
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
