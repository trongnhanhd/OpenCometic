import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/Icon'

/** Khung cho trang văn bản dài (giới thiệu, điều khoản, quyền riêng tư, API): tiêu đề, mục lục dính và nội dung dạng thẻ. */
export default function DocLayout({
  title, lead, eyebrow, icon = 'gavel', updated, toc, children,
}: {
  title: string
  lead?: ReactNode
  eyebrow?: string
  icon?: IconName
  updated?: string
  toc: { id: string; label: string }[]
  children: ReactNode
}) {
  return (
    <>
      <header className="page-head doc-head">
        {eyebrow && <span className="chip mint doc-eyebrow"><Icon name={icon} /> {eyebrow}</span>}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {updated && <p className="small muted" style={{ margin: 0 }}>Cập nhật ngày {updated}</p>}
      </header>
      <div className="doc-layout">
        {toc.length > 1 && (
          <nav className="doc-toc" aria-label="Mục lục">
            <p className="doc-toc-title">Mục lục</p>
            <ol>
              {toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.label}</a></li>)}
            </ol>
          </nav>
        )}
        <article className="card prose">{children}</article>
      </div>
    </>
  )
}
