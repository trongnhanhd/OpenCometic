'use client'

import { useRef, useState, useSyncExternalStore } from 'react'
import Icon from '@/components/Icon'

export type CardData = {
  score: number | null
  verdict: string
  skin: { label: string; score: number }[]
  /** Hoạt chất và nền chính */
  keys: string[]
  total: number
  banned: number
  allergens: number
}

const W = 1080
const H = 1350
const PAGE = 'https://opencometic.com/giai-ma-nhan'
const TEXT = 'Mình vừa phân tích bảng thành phần mỹ phẩm trên OpenCosmetic. Dán nhãn của bạn vào để xem thử:'
const noop = () => () => {}

const tone = (n: number, cuts: [number, number, number]) => (n >= cuts[0] ? '#2e7d4f' : n >= cuts[1] ? '#6aa84f' : n >= cuts[2] ? '#d9a400' : '#ba1a1a')

/** Vẽ thẻ tóm tắt khổ 4:5 ngay trên trình duyệt; ảnh không gửi lên máy chủ. */
async function draw(canvas: HTMLCanvasElement, d: CardData, title: string) {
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
    for (const [width, fill] of [[w, '#dfe7e1'], [Math.max(h, (w * v) / 100), color]] as const) {
      g.fillStyle = fill
      g.beginPath()
      g.roundRect(x, y, width, h, h / 2)
      g.fill()
    }
  }

  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#F6FBF5')
  bg.addColorStop(1, '#D9E6DD')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)

  text('OpenCosmetic', 72, 112, `700 40px ${display}`, '#006B4E')
  text('Phân tích thành phần', W - 72, 110, `600 28px ${body}`, '#3E4943', 'right')

  // Tên dài thì thu nhỏ để hai dòng vẫn cách khung điểm bên dưới
  const long = wrap(title, `700 60px ${display}`, W - 144, 2).length > 1
  const heading = `700 ${long ? 46 : 60}px ${display}`
  let y = long ? 192 : 222
  for (const l of wrap(title, heading, W - 144, 2)) {
    text(l, 72, y, heading, '#171D1A')
    y += 58
  }
  y = 300

  g.fillStyle = '#fff'
  g.beginPath()
  g.roundRect(56, y, W - 112, 236, 32)
  g.fill()
  text('Điểm an toàn tham khảo', 96, y + 58, `600 30px ${body}`, '#3E4943')
  const safe: [number, number, number] = [85, 65, 40]
  text(d.score === null ? '–' : String(d.score), 96, y + 158, `700 104px ${body}`, d.score === null ? '#3E4943' : tone(d.score, safe))
  g.font = `700 104px ${body}`
  const w = g.measureText(d.score === null ? '–' : String(d.score)).width
  text('/100', 108 + w, y + 158, `600 36px ${body}`, '#3E4943')
  text(d.verdict, W - 96, y + 120, `700 32px ${body}`, '#171D1A', 'right')
  text(d.banned ? `${d.banned} cảnh báo chất cấm` : 'Không thấy chất cấm', W - 96, y + 164, `400 28px ${body}`, d.banned ? '#ba1a1a' : '#3E4943', 'right')
  bar(96, y + 188, W - 192, 18, d.score ?? 0, tone(d.score ?? 0, safe))

  y = 612
  text('Độ phù hợp với loại da', 72, y, `700 36px ${body}`, '#171D1A')
  y += 28
  for (const s of d.skin) {
    y += 58
    text(s.label, 72, y, `600 30px ${body}`, '#171D1A')
    bar(320, y - 21, 600, 22, s.score, tone(s.score, [80, 65, 50]))
    text(String(s.score), W - 72, y, `700 32px ${body}`, '#171D1A', 'right')
  }
  if (!d.skin.length) text('Chưa đủ dữ liệu để chấm', 72, y + 58, `400 30px ${body}`, '#3E4943')

  y = 1010
  text(`Chất nổi bật trong ${d.total} thành phần`, 72, y, `700 36px ${body}`, '#171D1A')
  y += 50
  for (const l of wrap(d.keys.join(', ') || 'Chưa nhận ra hoạt chất nào', `400 32px ${body}`, W - 144, 3)) {
    text(l, 72, y, `400 32px ${body}`, '#171D1A')
    y += 46
  }
  if (d.allergens) text(`${d.allergens} chất có thể gây dị ứng, nên thử trước trên vùng da nhỏ`, 72, 1206, `600 28px ${body}`, '#8a5a00')

  g.fillStyle = '#BDCAC1'
  g.fillRect(72, 1240, W - 144, 2)
  text('opencometic.com/giai-ma-nhan', 72, 1292, `700 30px ${body}`, '#006B4E')
  text('Ước lượng từ nhãn, để tham khảo', W - 72, 1292, `400 26px ${body}`, '#3E4943', 'right')
}

/** Nút tạo ảnh thẻ tóm tắt để đăng lên Threads, Facebook */
export default function ShareCard({ data }: { data: CardData }) {
  const box = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const canShare = useSyncExternalStore(noop, () => typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'a.png', { type: 'image/png' })] }), () => false)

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
      await navigator.share({ files: [file!], text: `${TEXT} ${PAGE}` })
    } catch {
      // người dùng đóng bảng chia sẻ: không làm gì
    }
  }

  return (
    <>
      <button type="button" className="btn secondary pill" onClick={() => { box.current?.showModal(); void render(title) }}><Icon name="share" /> Tạo ảnh thẻ tóm tắt để chia sẻ</button>
      <dialog ref={box} className="card share-dialog" aria-labelledby="share-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="share-body">
          <div className="share-head">
            <h2 id="share-title">Ảnh thẻ tóm tắt</h2>
            <button type="button" className="btn secondary pill small-btn" onClick={() => box.current?.close()}><Icon name="close" /> Đóng</button>
          </div>
          <canvas ref={canvas} width={W} height={H} role="img" aria-label={`Thẻ tóm tắt: điểm an toàn ${data.score ?? 'chưa chấm'}, ${data.verdict}`} />
          <div className="share-side">
            <label className="field"><span>Tên hiện trên ảnh (không bắt buộc)</span>
              <input value={title} maxLength={60} placeholder="ví dụ: Kem dưỡng đang dùng" onChange={(e) => { setTitle(e.target.value); void render(e.target.value) }} />
            </label>
            {error ? <p className="error small">{error}</p> : (
              <div className="share-actions">
                {canShare && file && <button type="button" className="btn pill" onClick={share}><Icon name="share" /> Chia sẻ ảnh</button>}
                {url && <a className={`btn pill ${canShare ? 'secondary' : ''}`} href={url} download="opencosmetic-thanh-phan.png"><Icon name="download" /> Tải ảnh về</a>}
                <a className="btn secondary pill" href={`https://www.threads.com/intent/post?${new URLSearchParams({ text: TEXT, url: PAGE })}`} target="_blank" rel="noopener noreferrer">Mở Threads</a>
                <a className="btn secondary pill" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(PAGE)}`} target="_blank" rel="noopener noreferrer">Mở Facebook</a>
              </div>
            )}
            <p className="small muted m-0">Threads và Facebook không nhận ảnh qua liên kết: tải ảnh về rồi đính kèm vào bài. Ảnh được vẽ trên máy bạn, không gửi lên máy chủ.</p>
          </div>
        </div>
      </dialog>
    </>
  )
}
