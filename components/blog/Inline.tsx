import Link from '@/components/Link'
import { inline } from '@/lib/blog/markup'

/** Chữ có đậm và liên kết. Trang khác mở ở thẻ mới, trang trong web thì mở tại chỗ. */
export default function Inline({ text }: { text: string }) {
  return inline(text).map((x, i) =>
    x.href ? (x.href.startsWith('/')
      ? <Link key={i} href={x.href} prefetch={false}>{x.text}</Link>
      : <a key={i} href={x.href} target="_blank" rel="noopener noreferrer">{x.text}</a>)
    : x.bold ? <strong key={i}>{x.text}</strong> : x.text)
}
