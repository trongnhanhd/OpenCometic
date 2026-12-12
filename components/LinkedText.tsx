import { splitLinks } from '@/lib/forum'

/** Văn bản người dùng viết: giữ xuống dòng, liên kết bấm được (nofollow, ugc). */
export default function LinkedText({ text }: { text: string }) {
  return (
    <div className="prewrap">
      {splitLinks(text).map((p, i) =>
        p.href ? <a key={i} href={p.href} target="_blank" rel="nofollow ugc noopener noreferrer">{p.text}</a> : <span key={i}>{p.text}</span>,
      )}
    </div>
  )
}
