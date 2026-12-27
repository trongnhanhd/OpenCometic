import Link from 'next/link'
import { AUDIENCES, audienceHref } from '@/lib/audience'

/** Lối sang trang của từng nhóm khách. skip: nhóm đang xem. */
export default function AudienceLinks({ title, skip }: { title: string; skip?: string }) {
  return (
    <nav className="aud-links" aria-label={title}>
      <span>{title}</span>
      {AUDIENCES.filter((a) => a.slug !== skip).map((a) => <Link key={a.slug} href={audienceHref(a.slug)} prefetch={false}>{a.chip}</Link>)}
    </nav>
  )
}
