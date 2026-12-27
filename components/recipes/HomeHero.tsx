import Link from 'next/link'
import AudienceLinks from '@/components/AudienceLinks'
import LabelPaste from '@/components/analyze/LabelPaste'
import Icon from '@/components/Icon'
import MotionToggle from '@/components/MotionToggle'
import Plant from '@/components/Plant'
import { LESSON_SLUGS } from '@/lib/course/slugs'
import { getViewer } from '@/lib/supabase/server'
import { vialShape } from '@/lib/vial'
import { loadVials } from '@/lib/vial-load'
import Vial, { VialKey } from './Vial'

type Row = { id: string; slug: string; title_vi: string; category: string; product_type: string }

/** Đầu trang chủ: ô dán bảng thành phần ở bên trái, bên phải là một công thức thật đứng giữa bó hoa của chính nó, mỗi ngày một công thức */
export default async function HomeHero() {
  const { supabase, user } = await getViewer()
  const { data } = await supabase.from('recipes').select('id, slug, title_vi, category, product_type').eq('status', 'published').eq('visibility', 'public').order('slug').limit(100)
  const rows = (data ?? []) as Row[]
  const vials = await loadVials(rows.map((r) => r.id))
  // Đủ nhiều lớp và ít nhất hai loài cây thì hình mới kể được chuyện
  const rich = rows.filter((r) => (vials[r.id]?.layers.length ?? 0) >= 4 && vials[r.id].plants.length >= 2)
  const pick = rich.length ? rich[Math.floor(new Date().getTime() / 86_400_000) % rich.length] : null
  return (
    <header className="home-hero bleed">
      <div className="home-hero-in">
        <div className="home-hero-text">
          <h1>Phân tích thành phần, tự&nbsp;pha mỹ&nbsp;phẩm</h1>
          <p>Dán bảng thành phần in trên nhãn để biết chất nào cần chú ý, hợp da nào, rồi xem công thức tự làm tương tự.</p>
          <LabelPaste guest={!user} />
          <p className="home-hero-new"><Link className="btn secondary small" href="/khoa-hoc"><Icon name="menu_book" /> Khoá học miễn phí {LESSON_SLUGS.length} bài</Link> <span>hoặc <Link href="/lab">mở Phòng pha chế</Link></span></p>
          <AudienceLinks title="Dành cho:" />
        </div>
        {pick && (
          <Link className="home-hero-pick" href={`/recipes/${pick.slug}`}>
            <Plant id="sen-nen" className="home-hero-sen" />
            <Vial layers={vials[pick.id].layers} plants={vials[pick.id].plants} shape={vialShape(pick.title_vi, pick.category, pick.product_type === 'rinse_off')} live />
            <span className="home-hero-name">{pick.title_vi}</span>
            <VialKey layers={vials[pick.id].layers} />
          </Link>
        )}
        {pick && <MotionToggle corner />}
      </div>
    </header>
  )
}
