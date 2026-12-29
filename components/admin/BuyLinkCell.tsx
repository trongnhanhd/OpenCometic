'use client'

import Link from '@/components/Link'
import { useState, useTransition } from 'react'
import { saveBuyLink } from '@/app/admin/kho/actions'
import { PLATFORM, readShopUrl, type StoredLink } from '@/lib/buy-links'
import { useConfirm } from './ConfirmDialog'

/** Ô link mua: dán link và tên nhà bán, Enter để lưu, Esc để bỏ. Nguyên liệu có từ hai link trở lên thì sửa ở tab Link mua. */
export default function BuyLinkCell({ id, name, links, onSaved }: { id: string; name: string; links: StoredLink[]; onSaved: (links: StoredLink[]) => void }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [url, setUrl] = useState('')
  const [busy, start] = useTransition()
  const [confirm, dialog] = useConfirm()
  const old = links[0] ?? null

  if (links.length > 1) return <Link className="small" href={`/admin/kho?xem=link#mon-${id}`}>{links.length} link, mở để sửa</Link>
  if (!open) {
    return (
      <button type="button" className="cell-view" aria-label={`Sửa link mua của ${name}`} onClick={() => { setError(''); setUrl(old?.url ?? ''); setOpen(true) }}>
        {old ? <>{PLATFORM[old.platform]}: {old.seller}{old.active === false && <span className="muted"> (đang tắt)</span>}</> : <span className="muted">Thêm link</span>}
      </button>
    )
  }
  const shop = url.trim() ? readShopUrl(url) : null
  return (
    <>
    <form className="link-cell" onKeyDown={(e) => { if (e.key === 'Escape' && !busy) setOpen(false) }} onSubmit={async (e) => {
      e.preventDefault()
      const seller = String(new FormData(e.currentTarget).get('seller') ?? '')
      // Hỏi trước khi vào transition: trong transition, hộp hỏi chỉ hiện sau khi việc xong
      if (old && !url.trim() && !(await confirm({ title: `Xoá link ${PLATFORM[old.platform]} của ${old.seller}?`, text: `${name} sẽ không còn nút mua.`, yes: 'Xoá link', danger: true }))) return
      start(async () => {
        const r = await saveBuyLink(id, old, url, seller).catch(() => ({ error: 'Không gửi được. Kiểm tra mạng rồi thử lại.' }))
        if ('error' in r) return setError(r.error)
        onSaved(r.value)
        setOpen(false)
      })
    }}>
      <input autoFocus aria-label={`Link Shopee hoặc Lazada của ${name}`} placeholder="Link Shopee hoặc Lazada" value={url} onChange={(e) => setUrl(e.target.value)} readOnly={busy} maxLength={500} />
      <input name="seller" aria-label="Tên nhà bán" placeholder="Tên nhà bán" defaultValue={old?.seller} readOnly={busy} maxLength={80} />
      <span className="link-acts">
        <button className="btn pill small-btn" type="submit" disabled={busy}>{busy ? 'Đang lưu…' : old && !url.trim() ? 'Xoá link' : 'Lưu'}</button>
        <button className="btn secondary pill small-btn" type="button" disabled={busy} onClick={() => setOpen(false)}>Bỏ</button>
        {shop && <span className="small muted">{PLATFORM[shop.platform]}</span>}
      </span>
      {error && <span className="small error-text" role="alert">{error}</span>}
    </form>
    {dialog}
    </>
  )
}
