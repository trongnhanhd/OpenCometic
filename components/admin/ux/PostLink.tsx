'use client'

import { useState } from 'react'
import CopyLink from '@/components/CopyLink'
import { CHANNELS, postCode, postLink } from '@/lib/ux-events'

/** Tạo liên kết có ghi kênh và mã bài đăng, để biết bài nào kéo người tới */
export default function PostLink({ origin, start = '/', paths }: { origin: string; /** trang chọn sẵn */ start?: string; /** chọn trong vài trang thay vì gõ địa chỉ */ paths?: [string, string][] }) {
  const [channel, setChannel] = useState('tiktok')
  const [post, setPost] = useState('')
  const [path, setPath] = useState(start)
  const inside = path.startsWith('/') && !path.startsWith('//')
  const url = inside ? postLink(origin, path, channel, postCode(post)) : ''
  return (
    <div className="card panel post-link">
      <h3>Tạo liên kết cho bài đăng</h3>
      <p className="small muted m-0">TikTok và Zalo thường không cho biết người xem tới từ đâu. Dán liên kết này vào bài đăng thì lượt ghé được tính đúng kênh, đúng bài.</p>
      <div className="form-row even">
        <label className="field"><span>Kênh</span>
          <select value={channel} onChange={(e) => setChannel(e.target.value)}>{Object.entries(CHANNELS).filter(([k]) => k !== 'google').map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select>
        </label>
        <label className="field"><span>Tên bài đăng</span><input value={post} maxLength={60} placeholder="ví dụ: Video 1" onChange={(e) => setPost(e.target.value)} /></label>
        <label className="field"><span>Trang cần dẫn tới</span>{paths ? <select value={path} onChange={(e) => setPath(e.target.value)}>{paths.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select> : <input value={path} maxLength={200} placeholder="/giai-ma-nhan" onChange={(e) => setPath(e.target.value.trim())} />}</label>
      </div>
      {inside
        ? <p className="small m-0 post-link-out"><code>{url}</code> <CopyLink url={url} label="Sao chép liên kết cho bài đăng" /></p>
        : <p className="error-text small m-0">Địa chỉ phải bắt đầu bằng dấu /, ví dụ /giai-ma-nhan.</p>}
    </div>
  )
}
