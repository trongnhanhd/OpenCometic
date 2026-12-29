import type { Metadata } from 'next'
import Link from '@/components/Link'
import LinkCards from '@/components/LinkCards'
import { tabsUnder } from '@/lib/sections'

export const metadata: Metadata = {
  title: 'Nhóm nguyên liệu',
  description:
    'Chín bảng tra theo nhóm nguyên liệu: dầu nền, chất làm đặc, chất tẩy rửa, hệ nhũ hoá, tinh dầu, chống oxy hoá, giữ ẩm, chỉnh pH, sáp và bơ.',
  alternates: { canonical: '/nhom-nguyen-lieu' },
}

const GROUPS = tabsUnder('/nhom-nguyen-lieu')

export default function GroupsPage() {
  return (
    <main className="container">
      <h1>Nhóm nguyên liệu</h1>
      <p className="lead">
        Thư viện tra từng nguyên liệu một. Còn đây là {GROUPS.length} bảng so sánh cả nhóm: cùng một thước đo cho mọi
        chất trong nhóm đó, kèm những con số quyết định mẻ của bạn hỏng hay được.
      </p>
      <LinkCards links={GROUPS} />
      <p className="small muted">
        Mỗi bảng đều nối thẳng với <Link href="/lab">Phòng pha chế</Link>: những giới hạn trong bảng chính là các cảnh
        báo bạn thấy khi dựng công thức. Tra từng chất một thì vào{' '}
        <Link href="/ingredients">Thư viện nguyên liệu</Link>, còn xem giới hạn pháp lý theo khu vực thì vào{' '}
        <Link href="/legal">Quy định pháp lý</Link>.
      </p>
    </main>
  )
}
