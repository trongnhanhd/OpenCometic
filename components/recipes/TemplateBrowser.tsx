'use client'

import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import type { TemplateCategory } from '@/lib/formula-templates'
import { MAX_TEMPLATE_Q, NO_TEMPLATE_FILTERS, TEMPLATE_KINDS, TEMPLATE_LEVELS, gentleHref, parseTemplateFilters, proFiltersHref, templatesHref, type TemplateFilters } from '@/lib/template-filters'
import ActiveFilters, { type FilterChip } from './ActiveFilters'
import LibrarySkeleton from './LibrarySkeleton'
import { useUrlFilters } from './useUrlFilters'

type Kind = 'mau' | 'pro' | 'diu'
/** Mỗi danh sách nằm ở một trang, có tên và ô tìm riêng */
const PLACE: Record<Kind, { path: string; href: typeof templatesHref; label: string; find: string; hint: string }> = {
  mau: { path: '/mau-cong-thuc', href: templatesHref, label: 'Mẫu công thức', find: 'Tìm mẫu công thức', hint: 'Tìm mẫu: kem dưỡng, dầu gội, da dầu…' },
  pro: { path: '/', href: proFiltersHref, label: 'Công thức Pro', find: 'Tìm công thức Pro', hint: 'Tìm công thức Pro: serum, son, dầu gội…' },
  diu: { path: '/mau-cong-thuc/ban-diu', href: gentleHref, label: 'Công thức dịu nhẹ', find: 'Tìm công thức dịu nhẹ', hint: 'Tìm: serum, son dưỡng, dầu gội…' },
}

/** Tìm và lọc mẫu công thức, cùng thanh công cụ với thư viện mở. `pro`: danh sách trong tab Công thức Pro. `gentle`: trang Công thức dịu nhẹ, chỉ lọc theo loại. */
export default function TemplateBrowser({ filters, categories, pro, gentle, children }: { filters: TemplateFilters; categories: { key: TemplateCategory; label: string }[]; pro?: boolean; gentle?: boolean; children: ReactNode }) {
  const place = PLACE[gentle ? 'diu' : pro ? 'pro' : 'mau']
  const { f, pending, waiting, apply, type, submit } = useUrlFilters(filters, { path: place.path, href: place.href, parse: parseTemplateFilters })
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
    <section aria-label={place.label}>
      <form className={gentle ? 'lib-bar one' : pro ? 'lib-bar two' : 'lib-bar'} method="get" action={place.path} role="search" onSubmit={submit}>
        {pro && <input type="hidden" name="tab" value="pro" />}
        <label className="search-pill">
          <Icon name="search" />
          <input type="search" name="q" placeholder={place.hint} value={f.q} onChange={(e) => type(e.target.value)} maxLength={MAX_TEMPLATE_Q} aria-label={place.find} enterKeyHint="search" />
        </label>
        {pick('loai', 'Loại sản phẩm', categories.map((c) => [c.key, c.label]))}
        {!gentle && pick('muc', 'Độ khó', Object.entries(TEMPLATE_LEVELS))}
        {!pro && !gentle && pick('xem', 'Kiểu mẫu', Object.entries(TEMPLATE_KINDS))}
      </form>
      <ActiveFilters chips={chips} apply={apply} none={NO_TEMPLATE_FILTERS} />
      <div aria-busy={pending} className={pending ? 'lib-list busy' : 'lib-list'}>
        {waiting && <LibrarySkeleton />}
        <div hidden={waiting}>{children}</div>
      </div>
    </section>
  )
}
