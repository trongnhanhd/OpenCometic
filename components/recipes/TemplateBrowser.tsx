'use client'

import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import type { TemplateCategory } from '@/lib/formula-templates'
import { MAX_TEMPLATE_Q, NO_TEMPLATE_FILTERS, TEMPLATE_KINDS, TEMPLATE_LEVELS, parseTemplateFilters, proFiltersHref, templatesHref, type TemplateFilters } from '@/lib/template-filters'
import ActiveFilters, { type FilterChip } from './ActiveFilters'
import LibrarySkeleton from './LibrarySkeleton'
import { useUrlFilters } from './useUrlFilters'

/** Tìm và lọc mẫu công thức, cùng thanh công cụ với thư viện mở. `pro`: danh sách trong tab Công thức Pro. */
export default function TemplateBrowser({ filters, categories, pro, children }: { filters: TemplateFilters; categories: { key: TemplateCategory; label: string }[]; pro?: boolean; children: ReactNode }) {
  const { f, pending, waiting, apply, type, submit } = useUrlFilters(filters, { path: pro ? '/' : '/mau-cong-thuc', href: pro ? proFiltersHref : templatesHref, parse: parseTemplateFilters })
  const chips: FilterChip<TemplateFilters>[] = [
    ...(f.q.trim() ? [{ key: 'q', text: `“${f.q.trim()}”`, without: { q: '' } }] : []),
    ...(f.loai ? [{ key: 'loai', text: categories.find((c) => c.key === f.loai)?.label ?? f.loai, without: { loai: '' as const } }] : []),
    ...(f.muc ? [{ key: 'muc', text: `Độ khó: ${TEMPLATE_LEVELS[f.muc]}`, without: { muc: '' as const } }] : []),
    ...(f.xem ? [{ key: 'xem', text: TEMPLATE_KINDS[f.xem], without: { xem: '' as const } }] : []),
  ]
  const pick = (name: 'loai' | 'muc' | 'xem', all: string, options: [string, string][]) => (
    <select name={name} value={f[name]} aria-label={all} className={f[name] ? 'on' : undefined} onChange={(e) => apply({ [name]: e.target.value })}>
      <option value="">{all}</option>
      {options.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  )
  return (
    <section aria-label={pro ? 'Công thức Pro' : 'Mẫu công thức'}>
      <form className={pro ? 'lib-bar two' : 'lib-bar'} method="get" action={pro ? '/' : '/mau-cong-thuc'} role="search" onSubmit={submit}>
        {pro && <input type="hidden" name="tab" value="pro" />}
        <label className="search-pill">
          <Icon name="search" />
          <input type="search" name="q" placeholder={pro ? 'Tìm công thức Pro: serum, son, dầu gội…' : 'Tìm mẫu: kem dưỡng, dầu gội, da dầu…'} value={f.q} onChange={(e) => type(e.target.value)} maxLength={MAX_TEMPLATE_Q} aria-label={pro ? 'Tìm công thức Pro' : 'Tìm mẫu công thức'} enterKeyHint="search" />
        </label>
        {pick('loai', 'Loại sản phẩm', categories.map((c) => [c.key, c.label]))}
        {pick('muc', 'Độ khó', Object.entries(TEMPLATE_LEVELS))}
        {!pro && pick('xem', 'Kiểu mẫu', Object.entries(TEMPLATE_KINDS))}
      </form>
      <ActiveFilters chips={chips} apply={apply} none={NO_TEMPLATE_FILTERS} />
      <div aria-busy={pending} className={pending ? 'lib-list busy' : 'lib-list'}>
        {waiting && <LibrarySkeleton />}
        <div hidden={waiting}>{children}</div>
      </div>
    </section>
  )
}
