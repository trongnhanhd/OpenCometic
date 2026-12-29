import type { Metadata } from 'next'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import GroupCard from '@/components/made/GroupCard'
import type { MadeGroup } from '@/lib/made'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Đặt làm chung',
  description: 'Cửa hàng, chuyên gia đang có người đặt làm chung mỹ phẩm. Gom đơn 24 giờ, giá cả mẻ chia theo khối lượng mỗi người đặt.',
  alternates: { canonical: '/dat-lam-chung' },
}

/** Các đợt đặt chung đang gom, đợt sắp khoá đứng trước */
export default async function GroupsPage() {
  const { supabase } = await getViewer()
  const [{ data, error }, { data: settings }] = await Promise.all([
    supabase.rpc('made_group_cards'),
    supabase.from('made_settings').select('group_hours, group_pay_hours').maybeSingle(),
  ])
  const groups = (data ?? []) as MadeGroup[]
  const hours = settings?.group_hours ?? 24
  return (
    <>
      <header className="page-head">
        <h1>Đặt làm chung</h1>
        <p className="lead">Nhiều người cùng đặt một công thức ở một nơi làm. Giá cả mẻ chia theo khối lượng mỗi người đặt nên càng đông càng rẻ.</p>
      </header>
      {error ? <p className="error" role="alert">Chưa đọc được các đợt đang gom. Tải lại trang để thử lại.</p>
        : groups.length === 0 ? (
          <div className="empty-state">
            <Icon name="groups" />
            <p>Chưa có đợt nào đang gom.</p>
            <p className="small">Chọn một công thức, bấm Đặt làm rồi chọn Đặt chung để mở đợt đầu tiên.</p>
            <Link className="btn pill" href="/">Tìm công thức</Link>
          </div>
        ) : <div className="group-list">{groups.map((g) => <GroupCard key={g.id} group={g} />)}</div>}
      <section className="mt-l" aria-labelledby="cach-tinh">
        <h2 id="cach-tinh">Cách đặt chung</h2>
        <ol className="tight-list">
          <li>Chọn nơi làm, khối lượng và địa chỉ của bạn. Chưa phải trả tiền, rời đợt lúc nào cũng được khi chưa khoá.</li>
          <li>Đợt khoá sau {hours} giờ kể từ người đầu tiên. Giá chốt theo tổng khối lượng lúc đó, không cao hơn giá đặt riêng.</li>
          <li>Bạn nhận thông báo kèm mã VietQR và trả trong {settings?.group_pay_hours ?? 24} giờ. Người quá hạn bị huỷ đơn, giá của bạn giữ nguyên.</li>
          <li>Nơi làm pha một mẻ, chia theo từng đơn rồi gửi tới địa chỉ của mỗi người.</li>
        </ol>
      </section>
    </>
  )
}
