'use client'

import { useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { shareLabel, unshareLabel } from '@/app/giai-ma-nhan/actions'
import Icon from '@/components/Icon'
import ShareButtons from '@/components/ShareButtons'
import { cardVerdict, sharePath, type LabelCard } from '@/lib/label-card'
import { SKIN_TYPE, label } from '@/lib/labels'

const W = 1080
const H = 1350
const SITE = 'https://opencometic.com'
const TEXT = 'Mình vừa phân tích bảng thành phần mỹ phẩm trên OpenCosmetic. Xem bản tóm tắt:'
const noop = () => () => {}

const tone = (n: number, cuts: [number, number, number]) => (n >= cuts[0] ? '#2e7d4f' : n >= cuts[1] ? '#6aa84f' : n >= cuts[2] ? '#d9a400' : '#ba1a1a')

/** Vẽ thẻ tóm tắt khổ 4:5 ngay trên trình duyệt; ảnh không gửi lên máy chủ. */
async function draw(canvas: HTMLCanvasElement, d: LabelCard, title: string) {
  const g = canvas.getContext('2d')!
  const family = (el: Element | null, fallback: string) => (el ? getComputedStyle(el).fontFamily : fallback)
  const body = family(document.body, 'sans-serif')
  const display = family(document.querySelector('h1'), 'serif')
  // Phông tải lỗi thì vẽ bằng phông dự phòng, không bỏ cả ảnh
  await Promise.allSettled([`700 60px ${display}`, `400 30px ${body}`, `600 30px ${body}`, `700 30px ${body}`].map((f) => document.fonts.load(f, 'Điểm hợp với làn da ẵ')))

  const text = (s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') => {
    g.font = font
    g.fillStyle = color
    g.textAlign = align
    g.fillText(s, x, y)
  }
  /** Ngắt dòng theo bề rộng; dòng cuối còn thừa chữ thì thêm dấu ba chấm */
  const wrap = (s: string, font: string, width: number, max: number) => {
    g.font = font
    const lines: string[] = []
    let line = ''
    for (const word of s.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word
      if (g.measureText(next).width <= width || !line) line = next
      else {
        lines.push(line)
        line = word
      }
    }
    lines.push(line)
    if (lines.length > max) {
      lines.length = max
      lines[max - 1] += '…'
    }
    return lines.map((l) => {
      let t = l
      while (t.length > 2 && g.measureText(t).width > width) t = `${t.slice(0, -2)}…`
      return t
    })
  }
  const bar = (x: number, y: number, w: number, h: number, v: number, color: string) => {
    for (const [width, fill] of [[w, '#F3C3D5'], [Math.max(h, (w * v) / 100), color]] as const) {
      g.fillStyle = fill
      g.beginPath()
      g.roundRect(x, y, width, h, h / 2)
      g.fill()
    }
  }

  g.fillStyle = '#FCD7E4'
  g.fillRect(0, 0, W, H)

  text('OpenCosmetic', 72, 112, `700 40px ${display}`, '#B31E66')
  text('Phân tích thành phần', W - 72, 110, `600 28px ${body}`, '#6B4F5E', 'right')

  // Tên dài thì thu nhỏ để hai dòng vẫn cách khung điểm bên dưới
  const long = wrap(title, `700 60px ${display}`, W - 144, 2).length > 1
  const heading = `700 ${long ? 46 : 60}px ${display}`
  let y = long ? 192 : 222
  for (const l of wrap(title, heading, W - 144, 2)) {
    text(l, 72, y, heading, '#2A0F1E')
    y += 58
  }
  y = 300

  g.fillStyle = '#fff'
  g.beginPath()
  g.roundRect(56, y, W - 112, 236, 32)
  g.fill()
  text('Điểm an toàn tham khảo', 96, y + 58, `600 30px ${body}`, '#6B4F5E')
  const safe: [number, number, number] = [85, 65, 40]
  text(d.score === null ? '–' : String(d.score), 96, y + 158, `700 104px ${body}`, d.score === null ? '#6B4F5E' : tone(d.score, safe))
  g.font = `700 104px ${body}`
  const w = g.measureText(d.score === null ? '–' : String(d.score)).width
  text('/100', 108 + w, y + 158, `600 36px ${body}`, '#6B4F5E')
  text(cardVerdict(d), W - 96, y + 120, `700 32px ${body}`, '#2A0F1E', 'right')
  text(d.banned ? `${d.banned} cảnh báo chất cấm` : 'Không thấy chất cấm', W - 96, y + 164, `400 28px ${body}`, d.banned ? '#ba1a1a' : '#6B4F5E', 'right')
  bar(96, y + 188, W - 192, 18, d.score ?? 0, tone(d.score ?? 0, safe))

  y = 612
  text('Độ phù hợp với loại da', 72, y, `700 36px ${body}`, '#2A0F1E')
  y += 28
  const skin = Object.entries(d.skin).map(([k, score]) => ({ label: label(SKIN_TYPE, k), score })).sort((a, b) => b.score - a.score)
  for (const s of skin) {
    y += 58
    text(s.label, 72, y, `600 30px ${body}`, '#2A0F1E')
    bar(320, y - 21, 600, 22, s.score, tone(s.score, [80, 65, 50]))
    text(String(s.score), W - 72, y, `700 32px ${body}`, '#2A0F1E', 'right')
  }
  if (!skin.length) text('Chưa đủ dữ liệu để chấm', 72, y + 58, `400 30px ${body}`, '#6B4F5E')

  y = 1010
  text(`Chất nổi bật trong ${d.total} thành phần`, 72, y, `700 36px ${body}`, '#2A0F1E')
  y += 50
  for (const l of wrap(d.keys.map((k) => k.name).join(', ') || 'Chưa nhận ra hoạt chất nào', `400 32px ${body}`, W - 144, 3)) {
    text(l, 72, y, `400 32px ${body}`, '#2A0F1E')
    y += 46
  }
  if (d.allergens) text(`${d.allergens} chất có thể gây dị ứng, nên thử trước trên vùng da nhỏ`, 72, 1206, `600 28px ${body}`, '#7A5200')

  g.fillStyle = '#E3A9C0'
  g.fillRect(72, 1240, W - 144, 2)
  text('opencometic.com/giai-ma-nhan', 72, 1292, `700 30px ${body}`, '#B31E66')
  text('Ước lượng từ nhãn, để tham khảo', W - 72, 1292, `400 26px ${body}`, '#6B4F5E', 'right')
}

/**
 * Nút chia sẻ kết quả: một liên kết tới bản tóm tắt, và ảnh thẻ để đăng lên mạng xã hội.
 * from.path: nơi ai cũng mở được sẵn (nhãn mẫu). from.id: nhãn đã phân tích, chỉ có liên kết khi chủ nhân bấm tạo.
 */
export type ShareFrom = { path: string } | { id: number; kv: string; ph: number | null; code: string | null }

export default function ShareCard({ data, from }: { data: LabelCard; from: ShareFrom | null }) {
  const box = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [code, setCode] = useState(from && 'id' in from ? from.code : null)
  const [note, setNote] = useState('')
  const [busy, run] = useTransition()
  const canShare = useSyncExternalStore(noop, () => typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'a.png', { type: 'image/png' })] }), () => false)
  const link = from && 'path' in from ? SITE + from.path : code ? SITE + sharePath(code) : null

  const make = () => run(async () => {
    if (!from || !('id' in from)) return
    const got = await shareLabel(from.id, from.kv, from.ph).catch(() => null)
    setCode(got)
    setNote(got ? '' : 'Chưa tạo được liên kết. Hãy thử lại.')
  })
  const drop = () => run(async () => {
    if (!from || !('id' in from)) return
    const ok = await unshareLabel(from.id).catch(() => false)
    if (ok) setCode(null)
    setNote(ok ? 'Đã thu hồi. Liên kết đã gửi không mở được nữa.' : 'Chưa thu hồi được. Hãy thử lại.')
  })

  async function render(name: string) {
    const c = canvas.current
    if (!c) return
    try {
      await draw(c, data, name.trim() || 'Bảng thành phần tôi vừa phân tích')
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'))
      if (!blob) throw new Error('toBlob')
      setUrl((old) => {
        if (old) URL.revokeObjectURL(old)
        return URL.createObjectURL(blob)
      })
      setFile(new File([blob], 'opencosmetic-thanh-phan.png', { type: 'image/png' }))
      setError('')
    } catch (e) {
      console.error(e)
      setError('Trình duyệt này không tạo được ảnh. Hãy thử trình duyệt khác.')
    }
  }
  async function share() {
    try {
      await navigator.share({ files: [file!], text: `${TEXT} ${link ?? `${SITE}/giai-ma-nhan`}` })
    } catch {
      // người dùng đóng bảng chia sẻ: không làm gì
    }
  }

  return (
    <>
      <button type="button" className="btn secondary pill" onClick={() => { box.current?.showModal(); void render(title) }}><Icon name="share" /> Chia sẻ kết quả</button>
      <dialog ref={box} className="card share-dialog" aria-labelledby="share-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="share-body">
          <div className="share-head">
            <h2 id="share-title">Chia sẻ kết quả</h2>
            <button type="button" className="btn secondary pill small-btn" onClick={() => box.current?.close()}><Icon name="close" /> Đóng</button>
          </div>
          <canvas ref={canvas} width={W} height={H} role="img" aria-label={`Thẻ tóm tắt: điểm an toàn ${data.score ?? 'chưa chấm'}, ${cardVerdict(data)}`} />
          <div className="share-side">
            {from && (
              <section className="share-link" aria-labelledby="share-link-h">
                <h3 id="share-link-h">Gửi liên kết</h3>
                {link ? (
                  <>
                    <p className="small m-0"><a href={link} target="_blank" rel="noopener">{link.replace('https://', '')}</a></p>
                    <ShareButtons url={link} title="Kết quả phân tích thành phần mỹ phẩm" text={TEXT} label="Chia sẻ kết quả" />
                    <p className="small m-0"><a href={`https://www.threads.com/intent/post?${new URLSearchParams({ text: TEXT, url: link })}`} target="_blank" rel="noopener noreferrer">Đăng lên Threads</a></p>
                    {'id' in from && <button type="button" className="link-btn small" disabled={busy} onClick={drop}>Thu hồi liên kết này</button>}
                  </>
                ) : <button type="button" className="btn pill" disabled={busy} onClick={make}><Icon name="share" /> {busy ? 'Đang tạo liên kết…' : 'Tạo liên kết'}</button>}
                <p className="small muted m-0" role="status">{note || ('id' in from ? 'Ai có liên kết cũng xem được bản tóm tắt: điểm, độ hợp với loại da và chất nổi bật. Bảng thành phần bạn dán và tên bạn không hiện.' : 'Nhãn mẫu ai cũng mở được.')}</p>
              </section>
            )}
            <section className="share-link" aria-labelledby="share-img-h">
              <h3 id="share-img-h">Đăng ảnh</h3>
              <label className="field"><span>Tên hiện trên ảnh (không bắt buộc)</span>
                <input value={title} maxLength={60} placeholder="ví dụ: Kem dưỡng đang dùng" onChange={(e) => { setTitle(e.target.value); void render(e.target.value) }} />
              </label>
              {error ? <p className="error small">{error}</p> : (
                <div className="share-actions">
                  {canShare && file && <button type="button" className="btn secondary pill" onClick={share}><Icon name="share" /> Chia sẻ ảnh</button>}
                  {url && <a className="btn secondary pill" href={url} download="opencosmetic-thanh-phan.png"><Icon name="download" /> Tải ảnh về</a>}
                </div>
              )}
              <p className="small muted m-0">Ảnh được vẽ trên máy bạn, không gửi lên máy chủ. Tải về rồi đính kèm vào bài đăng.</p>
            </section>
          </div>
        </div>
      </dialog>
    </>
  )
}
