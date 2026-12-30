import Icon from '@/components/Icon'

/** Năm sao tô tới điểm đã cho. Kèm `text` khi chữ bên cạnh chưa nói điểm. */
export default function Stars({ n, text }: { n: number; text?: string }) {
  const full = Math.round(n)
  return (
    <span className="stars">
      <span className="stars-row" role="img" aria-label={`${full} trên 5 sao`}>
        {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" className={i <= full ? 'on' : 'off'} />)}
      </span>
      {text && <span className="small">{text}</span>}
    </span>
  )
}

/** Một ngôi sao đứng trước con số điểm, ví dụ "★ 4,5" */
export function Star() {
  return <Icon name="star" className="star-one" label="Điểm sao" />
}
