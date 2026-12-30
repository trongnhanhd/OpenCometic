'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { IconFace } from './recipes/IconTool'
import { findPostSources } from '@/app/community/find-sources'
import { FORUM_CATEGORY } from '@/lib/forum'
import type { SourceHit, SourceQuery } from '@/lib/post-sources'

/**
 * Ô liên kết nguồn tự tìm theo tiêu đề, nội dung và nguyên liệu gắn vào bài.
 * Chỉ tự điền khi ô trống hoặc đang giữ liên kết do ô tự điền: chữ người viết gõ vào không bao giờ bị thay, xoá trắng thì thôi tự điền.
 */
export default function SourceField({ value, onChange, query, auto }: {
  value: string
  onChange: (url: string) => void
  query: SourceQuery
  /** false: chỉ tìm khi bấm nút, dùng lúc sửa bài đã đăng */
  auto: boolean
}) {
  const { category, title, body, ingredientId } = query
  const [hits, setHits] = useState<SourceHit[] | null>(null)
  const [state, setState] = useState<'' | 'busy' | 'failed'>('')
  /** liên kết ô tự điền gần nhất; null khi người viết đã tự nhập hoặc xoá đi */
  const filled = useRef<string | null>('')
  const turn = useRef(0)
  const now = useRef({ value, onChange })
  useEffect(() => { now.current = { value, onChange } })

  const find = async (q: SourceQuery, asked: boolean) => {
    const mine = ++turn.current
    setState('busy')
    try {
      const list = await findPostSources(q)
      if (mine !== turn.current) return // đã gõ tiếp, kết quả này cũ rồi
      setHits(list)
      setState('')
      const { value: cur, onChange: set } = now.current
      if (cur ? cur !== filled.current : filled.current === null && !asked) return
      const pick = list.find((h) => h.sure || asked)?.url ?? ''
      filled.current = pick
      if (pick !== cur) set(pick)
    } catch {
      if (mine === turn.current) setState('failed')
    }
  }

  useEffect(() => {
    if (!auto || title.trim().length < 5) return
    const t = setTimeout(() => find({ category, title, body, ingredientId }, false), 900)
    return () => clearTimeout(t)
  }, [auto, category, title, body, ingredientId])

  const type = (url: string) => { filled.current = null; onChange(url) }
  const ready = title.trim().length >= 5
  const shown = value ? hits?.find((h) => h.url === value) : undefined
  const others = hits?.filter((h) => h.url !== value).slice(0, 3) ?? []
  const strict = FORUM_CATEGORY[category]?.needsSource
  return (
    <div className="field src-field">
      <label className="field">
        <span>Liên kết nguồn {auto && <span className="muted">{strict ? '(bắt buộc)' : '(không bắt buộc)'}</span>}</span>
        <input name="source_url" type="url" pattern="https?://.+" maxLength={1000} required={auto && strict} value={value} onChange={(e) => type(e.target.value)} placeholder={auto ? 'Tự tìm theo tiêu đề, hoặc dán https://…' : 'https://…'} />
      </label>
      <button type="button" className="ico-tool" aria-label="Tìm nguồn" disabled={!ready || state === 'busy'} onClick={() => find(query, true)}><IconFace icon="search" text={state === 'busy' ? 'Đang tìm' : 'Tìm nguồn'} /></button>
      <div className="src-found small" aria-live="polite">
        {shown && (
          <p className="m-0">
            <Icon name="check_circle" /> <a href={shown.url} target="_blank" rel="noopener noreferrer">{shown.title}</a>
            {strict && <span className="muted"> Mở ra đối chiếu trước khi đăng.</span>}
          </p>
        )}
        {others.length > 0 && (
          <ul aria-label="Nguồn khác">
            {others.map((h) => <li key={h.url}><button type="button" className="small link-btn" title={h.title} onClick={() => type(h.url)}><Icon name="link" /><span>{h.title}</span></button></li>)}
          </ul>
        )}
        {state === 'failed' && <p className="muted m-0">Chưa tìm được, bạn bấm Tìm nguồn để thử lại.</p>}
        {!state && hits && !hits.length && !value && (
          <p className="muted m-0">Chưa có nguồn nào khớp với bài. <a href={`https://www.google.com/search?q=${encodeURIComponent(title.trim())}`} target="_blank" rel="noopener noreferrer">Tìm trên Google</a></p>
        )}
      </div>
    </div>
  )
}
