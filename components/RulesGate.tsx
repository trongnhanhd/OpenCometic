import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { rulesHref } from '@/lib/rules'

/** Thay cho ô bình luận, đánh giá khi thành viên chưa đồng ý quy tắc cộng đồng */
export default function RulesGate({ next, to }: { next: string; to: string }) {
  return (
    <p className="card tonal rules-gate">
      <Icon name="gavel" />
      <span>Đọc <Link href={rulesHref(next)}>Quy tắc cộng đồng</Link> và bình luận “Đồng ý” một lần để {to}.</span>
    </p>
  )
}
