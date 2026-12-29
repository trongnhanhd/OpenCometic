import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { saveDossier } from '@/app/my/pif/actions'

export type TrialMake = { id: number; made_on: string; stability_plans: { id: number }[] | { id: number } | null }

export const hasSamples = (m: TrialMake) => (Array.isArray(m.stability_plans) ? m.stability_plans.length > 0 : !!m.stability_plans)
const vnDate = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })

/**
 * Khung nối hồ sơ với mẻ thử: chưa có mẻ thì sang làm mẻ; có mẻ thì chia mẫu, lưu hồ sơ kèm mẫu, rồi theo dõi.
 * makes xếp mới nhất trước. save: hồ sơ (hoặc công thức chưa có hồ sơ) để nút Lưu hồ sơ ghi vào; bỏ trống khi chỉ được xem.
 */
export default function TrialStep({ slug, makes, linkedId = null, save }: { slug: string; makes: TrialMake[]; linkedId?: number | null; save?: { id?: string; recipeId: string } }) {
  const make = `/recipes/${slug}/make`
  const sampled = makes.find(hasSamples)
  const s = !makes.length
    ? { icon: 'science' as const, title: 'Bước tiếp: làm mẻ thử', text: 'Hồ sơ cần dữ liệu từ mẻ thật: độ ổn định, nơi mua và số lô nguyên liệu. Ghi mẻ xong bạn quay lại đây được ngay.', main: { href: make, label: 'Làm mẻ thử' }, side: { href: `/recipes/${slug}/mua`, label: 'Đi chợ nguyên liệu' } }
    : linkedId
      ? { icon: 'check_circle' as const, title: 'Đã lưu hồ sơ kèm mẻ thử', text: 'Ghi tiếp kết quả theo dõi, hồ sơ tự cập nhật.', main: { href: `/my/batches/${linkedId}`, label: 'Xem mẻ' }, side: { href: make, label: 'Làm mẻ khác' } }
      : !sampled
        ? { icon: 'science' as const, title: `Mẻ ngày ${vnDate(makes[0].made_on)} chưa chia mẫu thử`, text: 'Chia vài lọ nhỏ để thử ổn định nhanh, kết quả dùng được cho hồ sơ.', main: { href: `/my/batches/${makes[0].id}#thu-nhanh`, label: 'Chia mẫu thử' }, side: { href: make, label: 'Làm mẻ khác' } }
        : { icon: 'science' as const, title: `Mẻ ngày ${vnDate(sampled.made_on)} đã có bộ mẫu`, text: save ? 'Lưu hồ sơ kèm bộ mẫu này, kết quả theo dõi tự cập nhật vào hồ sơ.' : 'Ghi kết quả theo dõi để dùng cho hồ sơ.', main: save ? null : { href: `/my/batches/${sampled.id}`, label: 'Xem mẻ' }, side: { href: make, label: 'Làm mẻ khác' } }
  return (
    <section className="next-stop mb-m" id="me-thu" aria-label="Mẻ thử của công thức này">
      <Icon name={s.icon} />
      <div>
        <strong>{s.title}</strong>
        <div className="small muted">{s.text}</div>
      </div>
      <div className="row">
        <Link className="btn secondary small pill" href={s.side.href}>{s.side.label}</Link>
        {s.main ? <Link className="btn small pill" href={s.main.href}>{s.main.label}</Link> : save && sampled && (
          <form action={saveDossier} id="luu-ho-so">
            {save.id && <input type="hidden" name="id" value={save.id} />}
            <input type="hidden" name="recipe_id" value={save.recipeId} />
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="make_id" value={sampled.id} />
            <button className="btn small pill" type="submit">Lưu hồ sơ</button>
          </form>
        )}
      </div>
    </section>
  )
}
