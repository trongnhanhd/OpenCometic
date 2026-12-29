import type { Metadata } from 'next'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import MadeOrder from '@/components/made/MadeOrder'
import { grams } from '@/lib/basket'
import { decodeRows } from '@/lib/lab'
import { loginHref } from '@/lib/login-prompt'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đặt làm công thức đang thử', robots: { index: false } }

/** Đặt làm công thức đang thử ở Phòng pha chế hoặc bản nháp trong giỏ đi chợ */
export default async function LabMadePage({ searchParams }: { searchParams: Promise<{ f?: string; pt?: string; g?: string }> }) {
  const sp = await searchParams
  const query = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === 'string')).toString()
  if (!(await getViewer()).user) redirect(loginHref(`/lab/dat-lam?${query}`))
  const formula = decodeRows(sp.f).filter((r) => r.pct > 0)
  if (!formula.length) redirect('/lab')
  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href={`/lab?${query}`} prefetch={false}>Phòng pha chế</Link><span aria-hidden="true">/</span><span>Đặt làm</span></nav>
      <MadeOrder source={{ formula, type: sp.pt === 'rinse_off' ? 'rinse_off' : 'leave_on' }} grams={grams(sp.g, 50)} back={{ href: `/lab?${query}`, text: 'Quay lại sửa công thức' }} />
    </article>
  )
}
