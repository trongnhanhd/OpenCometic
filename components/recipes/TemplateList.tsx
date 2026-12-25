import Link from 'next/link'
import type { FormulaTemplate } from '@/lib/formula-templates'
import { fmtPct } from '@/lib/analyze'
import MadeLink from '../made/MadeLink'

const range = (a: number, b: number) => (a === b ? fmtPct(a) : `${fmtPct(a)}–${fmtPct(b)}`)

/** Danh sách mẫu gọn, mỗi mẫu một dòng, mở ở trang riêng */
export default function TemplateList({ list }: { list: FormulaTemplate[] }) {
  return (
    <ul className="template-list">
      {list.map((t) => (
        <li key={t.slug}>
          <Link prefetch={false} href={`/mau-cong-thuc/${t.slug}`}>{t.name}</Link>
          <span className="small muted template-sum">{t.summary}</span>
          {!t.notRecommended && (
            <span className="small muted">
              {t.level} · {t.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'} · {t.ph ? `pH ${range(t.ph[0], t.ph[1]).replace(/%/g, '')}` : 'Không nước'}
            </span>
          )}
          {!t.notRecommended && <MadeLink className="btn secondary pill small-btn list-made" href={`/mau-cong-thuc/${t.slug}/dat-lam`} name={t.name} />}
        </li>
      ))}
    </ul>
  )
}
