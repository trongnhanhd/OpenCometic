import Link from 'next/link'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { vialShape } from '@/lib/vial'
import { loadVials } from '@/lib/vial-load'
import Vial, { VialKey } from './Vial'

type Row = { id: string; slug: string; title_vi: string; category: string; product_type: string }

/** Đầu trang chủ: việc chính ở bên trái, bên phải là một công thức thật vẽ thành lọ phân lớp, mỗi ngày một công thức */
export default async function HomeHero() {
  const { supabase } = await getViewer()
  const { data } = await supabase.from('recipes').select('id, slug, title_vi, category, product_type').eq('status', 'published').eq('visibility', 'public').order('slug').limit(100)
  const rows = (data ?? []) as Row[]
  const vials = await loadVials(rows.map((r) => r.id))
  // Đủ nhiều lớp thì hình mới kể được chuyện
  const rich = rows.filter((r) => (vials[r.id]?.length ?? 0) >= 5)
  const pick = rich.length ? rich[Math.floor(new Date().getTime() / 86_400_000) % rich.length] : null
  return (
    <header className="home-hero bleed">
      <div className="home-hero-in">
        <div className="home-hero-text">
          <h1>Công thức mỹ&nbsp;phẩm tự&nbsp;làm</h1>
          <p>Biết rõ từng phần trăm trong lọ trước khi pha. Mỗi công thức đều đã được duyệt cảnh báo an toàn.</p>
          <nav aria-label="Việc chính">
            <Link className="btn on-deep" href="/lab"><Icon name="blender" /> Mở Phòng pha chế</Link>
            <Link className="btn ghost-deep" href="/giai-ma-nhan"><Icon name="biotech" /> Phân tích thành phần (INCI)</Link>
          </nav>
          <p className="home-hero-new">Mới bắt đầu? <Link href="/guide">Đọc hướng dẫn</Link></p>
        </div>
        {pick && (
          <Link className="home-hero-pick" href={`/recipes/${pick.slug}`}>
            <Vial layers={vials[pick.id]} shape={vialShape(pick.title_vi, pick.category, pick.product_type === 'rinse_off')} />
            <span className="home-hero-name">{pick.title_vi}</span>
            <VialKey layers={vials[pick.id]} />
          </Link>
        )}
      </div>
    </header>
  )
}
