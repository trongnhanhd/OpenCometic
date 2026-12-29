import type { Metadata } from 'next'
import Link from '@/components/Link'
import Flash from '@/components/Flash'
import { stopEmails } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Tắt thư nhắc hạn', robots: { index: false }, referrer: 'no-referrer' }

/** Mở từ liên kết cuối thư nhắc. Phải bấm nút mới tắt, vì trình quét thư tự mở mọi liên kết. */
export default async function StopEmailsPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  return (
    <div className="narrow-page">
      <header className="page-head"><h1>Tắt thư nhắc hạn</h1></header>
      <Flash />
      <div className="card panel stack">
        {t ? (
          <>
            <p className="m-0">Bạn sẽ không nhận email nhắc hoa hồng, khiếu nại và hạn gói Business nữa. Nhắc trong trang vẫn hiện khi bạn đăng nhập.</p>
            <form action={stopEmails}><input type="hidden" name="t" value={t} /><button className="btn pill" type="submit">Tắt thư nhắc</button></form>
          </>
        ) : <p className="m-0">Bật hoặc tắt thư nhắc ở <Link href="/my/account#thu-nhac">trang Tài khoản</Link>.</p>}
      </div>
    </div>
  )
}
