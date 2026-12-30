import Link from '@/components/Link'
import LabelPaste from '@/components/analyze/LabelPaste'
import SkinStart from '@/components/campaign/SkinStart'
import Icon from '@/components/Icon'
import MotionToggle from '@/components/MotionToggle'
import Plant from '@/components/Plant'
import { LESSON_SLUGS } from '@/lib/course/slugs'
import { loadHeroRecipes } from '@/lib/home-load'
import { getViewer } from '@/lib/supabase/server'
import { vialShape } from '@/lib/vial'
import { loadVials } from '@/lib/vial-load'
import Vial, { VialKey } from './Vial'

/** Đầu trang chủ: khách thấy câu hỏi loại da trước, rồi tới ô dán bảng thành phần; bên phải là một công thức thật đứng giữa bó hoa của chính nó, mỗi ngày một công thức */
export default async function HomeHero() {
  const [{ user }, rows] = await Promise.all([getViewer(), loadHeroRecipes()])
  const vials = await loadVials(rows.map((r) => r.id))
  // Đủ nhiều lớp và ít nhất hai loài cây thì hình mới kể được chuyện
  const rich = rows.filter((r) => (vials[r.id]?.layers.length ?? 0) >= 4 && vials[r.id].plants.length >= 2)
  const pick = rich.length ? rich[Math.floor(new Date().getTime() / 86_400_000) % rich.length] : null
  return (
    <header className="home-hero bleed">
      <div className="home-hero-in">
        <div className="home-hero-text">
          <h1>Phân tích thành phần, tự&nbsp;pha mỹ&nbsp;phẩm</h1>
          {user
            ? <p>Dán bảng thành phần in trên nhãn để biết chất nào cần chú ý, hợp da nào, rồi xem công thức tự làm tương tự.</p>
            : <><p>Xem công thức hợp với da bạn, hoặc dán nhãn của món đang dùng để biết chất nào cần chú ý.</p><SkinStart /></>}
          <LabelPaste guest={!user} />
          <p className="home-hero-new"><Link className="btn secondary small" href="/khoa-hoc"><Icon name="menu_book" /> Khoá học miễn phí {LESSON_SLUGS.length} bài</Link> <span>hoặc <Link href="/lab">mở Phòng pha chế</Link></span></p>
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
