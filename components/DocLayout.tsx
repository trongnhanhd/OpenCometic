import type { ReactNode } from 'react'

/** Khung cho trang văn bản dài (giới thiệu, điều khoản, quyền riêng tư, API): tiêu đề, mục lục dính và nội dung dạng thẻ. */
export default function DocLayout({
  title, lead, updated, toc, children,
}: {
  title: string
  lead?: ReactNode
  updated?: string
  toc: { id: string; label: string }[]
  children: ReactNode
}) {
  return (
    <>
      <header className="page-head doc-head">
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {updated && <p className="small muted m-0">Cập nhật ngày {updated}</p>}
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
