import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { SEGMENTS, campaignHref } from '@/lib/campaign'

/** Câu hỏi đầu tiên của trang nhận công thức, đặt ngay đầu trang chủ cho người chưa đăng nhập: chạm một loại da là sang câu kế tiếp */
export default function SkinStart() {
  const [skin] = SEGMENTS.personal_user.questions
  return (
    <section className="skin-start" aria-labelledby="chon-da">
      <h2 id="chon-da">{skin.label}</h2>
      <p>Chọn một loại, trả lời thêm hai câu là có công thức hợp da, đủ tỷ lệ từng chất. Miễn phí.</p>
      <div className="skin-start-tiles">
        {skin.options.map((o) => <Link key={o.code} href={campaignHref('personal_user', { [skin.key]: o.code })} prefetch={false}>{o.label}</Link>)}
      </div>
      <p className="skin-start-more">
        <Link href={campaignHref('learner')} prefetch={false}><Icon name={SEGMENTS.learner.icon} /> {SEGMENTS.learner.label}</Link>
        <Link href={campaignHref('spa_brand')} prefetch={false}><Icon name={SEGMENTS.spa_brand.icon} /> {SEGMENTS.spa_brand.label}</Link>
      </p>
    </section>
  )
}
