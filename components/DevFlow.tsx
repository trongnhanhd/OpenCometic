import Link from 'next/link'

/**
 * Thanh "Bạn đang ở đâu" trên trục phát triển sản phẩm, 5 chặng:
 * Ý tưởng (nguyên liệu, nguồn riêng, nhãn, hồ sơ da) → Pha → Công thức → Làm và thử (đi chợ, ghi mẻ) → Hồ sơ.
 * Chỉ dùng ở trang của người đang phát triển công thức của chính họ; người chỉ xem hay tra cứu không cần thấy.
 * Khi biết công thức (slug), các chặng sau trỏ thẳng tới đúng công thức đó.
 */
export type FlowStage = 1 | 2 | 3 | 4 | 5

export function flowSteps(slug?: string | null) {
  const s = slug ? encodeURIComponent(slug) : null
  return [
    { no: 1, title: 'Ý tưởng', hint: 'Nguyên liệu, nguồn riêng, nhãn', href: '/ingredients' },
    { no: 2, title: 'Pha', hint: 'Phòng pha chế, tỷ lệ, bảo quản', href: s ? `/lab?recipe=${s}` : '/lab' },
    { no: 3, title: 'Công thức', hint: 'Đăng, phiên bản, nhãn', href: s ? `/recipes/${s}` : '/recipes/new' },
    { no: 4, title: 'Làm và thử', hint: 'Đi chợ, ghi mẻ, thử ổn định', href: s ? `/recipes/${s}/make` : '/my/batches' },
    { no: 5, title: 'Hồ sơ', hint: 'Hồ sơ sản phẩm trước khi gia công', href: s ? `/my/pif?recipe=${s}#xem-truoc` : '/my/pif' },
  ] as const
}

export default function DevFlow({ current, slug }: { current: FlowStage; slug?: string | null }) {
  const steps = flowSteps(slug)
  const next = steps.find((x) => x.no === current + 1)
  return (
    <nav className="dev-flow no-print" aria-label="Bạn đang ở đâu trên trục phát triển sản phẩm">
      <ol>
        {steps.map((x) => (
          <li key={x.no} className={x.no === current ? 'on' : x.no < current ? 'done' : ''}>
            <Link href={x.href} aria-current={x.no === current ? 'step' : undefined}>
              <span className="dev-flow-no" aria-hidden>{x.no}</span>
              <span className="dev-flow-text"><strong>{x.title}</strong><span className="small">{x.hint}</span></span>
            </Link>
          </li>
        ))}
      </ol>
      {next && <Link className="small dev-flow-next" href={next.href}>Bước tiếp: {next.title} →</Link>}
    </nav>
  )
}
