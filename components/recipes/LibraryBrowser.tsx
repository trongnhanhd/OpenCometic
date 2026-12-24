'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react'
import Icon from '@/components/Icon'
import AdvancedFilters, { type TagOption } from '@/components/recipes/AdvancedFilters'
import LibrarySkeleton from '@/components/recipes/LibrarySkeleton'
import { CATEGORY, DIFFICULTY, SKIN_TYPE, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import { filtersHref, MAX_Q, NO_FILTERS, parseFilters, type LibraryFilters } from '@/lib/library-filters'

/** Ngừng gõ chừng này mới gửi tìm kiếm */
const SEARCH_WAIT = 300
/** Máy chủ trả lời nhanh hơn mức này thì không hiện khung chờ, để trang không nháy */
const SKELETON_WAIT = 150

/**
 * Tìm và lọc thư viện công thức. Mỗi thay đổi sửa địa chỉ trang, máy chủ trả lại danh sách (children);
 * lượt mới thay lượt cũ còn đang chờ nên kết quả về trễ không đè lên kết quả mới.
 */
export default function LibraryBrowser({ filters, tags, hasSkin, children }: {
  filters: LibraryFilters; tags: TagOption[]; /** Đã biết làn da của người xem: cho xếp theo hợp da */ hasSkin: boolean; children: ReactNode
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  // Lựa chọn hiện ngay trên màn hình, không đợi máy chủ
  const [f, setF] = useState(filters)
  const current = filtersHref(filters)
  const [seen, setSeen] = useState(current)
  const [sent, setSent] = useState(current)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Địa chỉ đổi từ nơi khác (liên kết trong trang): theo địa chỉ mới. Do chính bộ lọc đổi thì giữ nguyên chữ đang gõ.
  if (seen !== current) {
    setSeen(current)
    if (current !== sent && !pending) { setSent(current); setF(filters) }
  }

  useEffect(() => {
    // Nút Quay lại / Tiến của trình duyệt
    const onPop = () => {
      if (location.pathname !== '/') return
      clearTimeout(timer.current)
      const back = parseFilters(Object.fromEntries(new URLSearchParams(location.search)))
      setSent(filtersHref(back))
      setF(back)
    }
    window.addEventListener('popstate', onPop)
    return () => { window.removeEventListener('popstate', onPop); clearTimeout(timer.current) }
  }, [])

  const go = (next: LibraryFilters, typing = false) => {
    clearTimeout(timer.current)
    const href = filtersHref(next)
    if (href === sent) return
    setSent(href)
    // Gõ tiếp cùng một lượt tìm thì không thêm mục vào lịch sử, để bấm Quay lại không phải lùi từng chữ
    const replace = typing && filters.q !== ''
    start(() => router[replace ? 'replace' : 'push'](href, { scroll: false }))
  }
  const apply = (over: Partial<LibraryFilters>) => { const next = { ...f, ...over }; setF(next); go(next) }
  const type = (q: string) => {
    const next = { ...f, q }
    setF(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go(next, true), SEARCH_WAIT)
  }
  const submit = (e: FormEvent) => { e.preventDefault(); go(f) }

  const tagName = (id: string) => tags.find((t) => t.id === id)?.label_vi ?? id
  const chips: { key: string; text: string; without: Partial<LibraryFilters> }[] = [
    ...(f.q.trim() ? [{ key: 'q', text: `“${f.q.trim()}”`, without: { q: '' } }] : []),
    ...(f.category ? [{ key: 'category', text: label(CATEGORY, f.category), without: { category: '' } }] : []),
    ...(f.da ? [{ key: 'da', text: `Hợp ${label(SKIN_TYPE, f.da).toLowerCase()}`, without: { da: '' } }] : []),
    ...(f.difficulty ? [{ key: 'difficulty', text: `Độ khó: ${label(DIFFICULTY, f.difficulty)}`, without: { difficulty: '' } }] : []),
    ...f.kv.map((c) => ({ key: `kv-${c}`, text: regionName(c), without: { kv: f.kv.filter((x) => x !== c) } })),
    ...f.tag.map((t) => ({ key: `tag-${t}`, text: tagName(t), without: { tag: f.tag.filter((x) => x !== t) } })),
  ]

  const waiting = useLate(pending, SKELETON_WAIT)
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
            <option value="diem">Điểm ★ cao trước</option>
          </select>
        </label>
      </form>

      {chips.length > 0 && (
        <div className="lib-active">
          <span className="small muted">Đang lọc theo:</span>
          <ul>
            {chips.map((c) => (
              <li key={c.key}>
                <button type="button" className="lib-chip" onClick={() => apply(c.without)} aria-label={`Bỏ lọc ${c.text}`}>{c.text}<Icon name="close" /></button>
              </li>
            ))}
          </ul>
          {chips.length > 1 && <button type="button" className="link-btn small" onClick={() => apply({ ...NO_FILTERS, sort: f.sort })}>Xoá tất cả</button>}
        </div>
      )}

      <div aria-busy={pending} className={pending ? 'lib-list busy' : 'lib-list'}>
        {waiting && <LibrarySkeleton />}
        <div hidden={waiting}>{children}</div>
      </div>
    </section>
  )
}

/** Chỉ đúng khi `on` đã kéo dài quá `ms` */
function useLate(on: boolean, ms: number) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => setLate(true), ms)
    return () => { clearTimeout(t); setLate(false) }
  }, [on, ms])
  return on && late
}
