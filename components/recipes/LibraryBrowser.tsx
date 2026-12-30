'use client'

import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import AdvancedFilters, { type TagOption } from '@/components/recipes/AdvancedFilters'
import LibrarySkeleton from '@/components/recipes/LibrarySkeleton'
import { CATEGORY, DIFFICULTY, SKIN_TYPE, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import { filtersHref, MAX_Q, NO_FILTERS, parseFilters, type LibraryFilters } from '@/lib/library-filters'
import ActiveFilters, { type FilterChip } from './ActiveFilters'
import { useUrlFilters } from './useUrlFilters'

/** Tìm và lọc thư viện công thức: mỗi thay đổi sửa địa chỉ trang, máy chủ trả lại danh sách (children) */
export default function LibraryBrowser({ filters, tags, hasSkin, children }: {
  filters: LibraryFilters; tags: TagOption[]; /** Đã biết làn da của người xem: cho xếp theo hợp da */ hasSkin: boolean; children: ReactNode
}) {
  const { f, pending, waiting, apply, type, submit } = useUrlFilters(filters, { path: '/', href: filtersHref, parse: parseFilters })

  const tagName = (id: string) => tags.find((t) => t.id === id)?.label_vi ?? id
  const chips: FilterChip<LibraryFilters>[] = [
    ...(f.q.trim() ? [{ key: 'q', text: `“${f.q.trim()}”`, without: { q: '' } }] : []),
    ...(f.category ? [{ key: 'category', text: label(CATEGORY, f.category), without: { category: '' } }] : []),
    ...(f.da ? [{ key: 'da', text: `Hợp ${label(SKIN_TYPE, f.da).toLowerCase()}`, without: { da: '' } }] : []),
    ...(f.difficulty ? [{ key: 'difficulty', text: `Độ khó: ${label(DIFFICULTY, f.difficulty)}`, without: { difficulty: '' } }] : []),
    ...f.kv.map((c) => ({ key: `kv-${c}`, text: regionName(c), without: { kv: f.kv.filter((x) => x !== c) } })),
    ...f.tag.map((t) => ({ key: `tag-${t}`, text: tagName(t), without: { tag: f.tag.filter((x) => x !== t) } })),
  ]

  const pick = (name: 'category' | 'da' | 'difficulty', all: string, options: Record<string, string>, aria: string) => (
    <select name={name} value={f[name]} aria-label={aria} className={f[name] ? 'on' : undefined} onChange={(e) => apply({ [name]: e.target.value })}>
      <option value="">{all}</option>
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  )

  return (
    <section aria-label="Thư viện công thức">
      <form className="lib-bar" method="get" action="/" role="search" onSubmit={submit}>
        <label className="search-pill">
          <Icon name="search" />
          <input type="search" name="q" placeholder="Tìm công thức, nguyên liệu…" value={f.q} onChange={(e) => type(e.target.value)} maxLength={MAX_Q} aria-label="Tìm công thức và nguyên liệu" enterKeyHint="search" />
        </label>
        {pick('category', 'Nhóm sản phẩm', CATEGORY, 'Nhóm sản phẩm')}
        {pick('da', 'Loại da', SKIN_TYPE, 'Loại da')}
        {pick('difficulty', 'Độ khó', DIFFICULTY, 'Độ khó')}
        <AdvancedFilters value={f} tags={tags} onApply={apply} />
        <label className="lib-sort small">
          <span className="muted">Sắp xếp</span>
          <select name="sort" value={f.sort} onChange={(e) => apply({ sort: e.target.value as LibraryFilters['sort'] })}>
            <option value="">{f.da ? 'Độ hợp da' : 'Tên'}</option>
            {(hasSkin || f.sort === 'da') && <option value="da">Hợp da của tôi trước</option>}
            <option value="diem">Điểm sao cao trước</option>
          </select>
        </label>
      </form>

      <ActiveFilters chips={chips} apply={apply} none={{ ...NO_FILTERS, sort: f.sort }} />

      <div aria-busy={pending} className={pending ? 'lib-list busy' : 'lib-list'}>
        {waiting && <LibrarySkeleton />}
        <div hidden={waiting}>{children}</div>
      </div>
    </section>
  )
}
