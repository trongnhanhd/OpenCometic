import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import { CATEGORY, DIFFICULTY, label } from '@/lib/labels'

export type ShowcaseRecipe = {
  id: string
  slug: string
  title_vi: string
  description_vi: string | null
  category: string
  difficulty: string
  reviewed_at: string | null
  forked_from: string | null
}
export type ShowcaseStat = { recipe_id: string; make_count: number; rating_count: number }

const vn = (n: number) => n.toLocaleString('vi-VN')

/** Bốn bước dùng một công thức mở: tìm, lấy về, chế tạo, đóng góp lại */
const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'search', title: 'Tìm', text: 'Lọc theo nhóm, loại da, độ khó hoặc khu vực pháp lý bạn cần tuân thủ.' },
  { icon: 'download', title: 'Lấy về', text: 'Tính lại theo mẻ của bạn, tải JSON hoặc CSV (Excel), hoặc in phiếu pha chế.' },
  { icon: 'science', title: 'Chế tạo', text: 'Làm theo từng bước có hẹn giờ, đo pH và ghi nhật ký mẻ của mình.' },
  { icon: 'share', title: 'Đóng góp lại', text: 'Đánh giá, chia sẻ ảnh, hoặc sao chép thành bản phái sinh để cải tiến.' },
]

/**
 * Bảng giới thiệu thư viện công thức mở: giấy phép, số liệu, cách lấy về và chế tạo, vài công thức chọn sẵn.
 * Nhận dữ liệu trang chủ đã tải (công thức công khai đã xuất bản và thống kê) nên không truy vấn thêm.
 */
export default function OpenShowcase({ recipes, stats }: { recipes: ShowcaseRecipe[]; stats: Map<string, ShowcaseStat> }) {
  const makes = (id: string) => stats.get(id)?.make_count ?? 0
  const totalMakes = recipes.reduce((n, r) => n + makes(r.id), 0)
  const totalRatings = recipes.reduce((n, r) => n + (stats.get(r.id)?.rating_count ?? 0), 0)
  const forks = recipes.filter((r) => r.forked_from).length
  const byCategory = Object.keys(CATEGORY)
    .map((k) => ({ key: k, count: recipes.filter((r) => r.category === k).length }))
    .filter((c) => c.count > 0)

  // Ba công thức chọn sẵn, không trùng nhau: dễ cho người mới, được làm nhiều nhất, mới xuất bản
  const used = new Set<string>()
  const pick = (title: string, icon: IconName, list: ShowcaseRecipe[]) => {
    const r = list.find((x) => !used.has(x.id))
    if (!r) return null
    used.add(r.id)
    return { title, icon, r }
  }
  const picks = [
    pick('Dễ cho người mới', 'spa', recipes.filter((r) => r.difficulty === 'beginner').sort((a, b) => makes(b.id) - makes(a.id))),
    pick('Được làm nhiều nhất', 'favorite', [...recipes].filter((r) => makes(r.id) > 0).sort((a, b) => makes(b.id) - makes(a.id))),
    pick('Mới xuất bản', 'auto_awesome', [...recipes].filter((r) => r.reviewed_at).sort((a, b) => String(b.reviewed_at).localeCompare(String(a.reviewed_at)))),
  ].filter((p) => p !== null)

  const facts: { value: string; label: string }[] = [
    { value: vn(recipes.length), label: 'công thức mở' },
    { value: vn(byCategory.length), label: 'nhóm sản phẩm' },
    { value: vn(totalMakes), label: 'lượt làm thử' },
    { value: vn(totalRatings), label: 'đánh giá' },
    ...(forks > 0 ? [{ value: vn(forks), label: 'bản phái sinh' }] : []),
  ]

  return (
    <section className="open-showcase" aria-labelledby="gioi-thieu-mo">
      <div className="os-intro">
        <div>
          <span className="os-badge"><Icon name="verified" /> CC BY-SA 4.0</span>
          <h2 id="gioi-thieu-mo">Công thức mở: lấy về, tự làm, cải tiến</h2>
          <p>
            Mọi công thức trong thư viện đều mở theo giấy phép Creative Commons BY-SA 4.0. Bạn được tải về, tự làm, sửa đổi và chia sẻ lại,
            kể cả mục đích thương mại, miễn là ghi nguồn và giữ cùng giấy phép cho bản phái sinh. Mỗi công thức đều đã qua kiểm duyệt
            cảnh báo an toàn trước khi xuất bản.
          </p>
          <p className="os-links small">
            <Link href="/about">Về dự án</Link>
            <Link href="/guide">Hướng dẫn cho người mới</Link>
            <a href="/api/export">Tải toàn bộ (JSON)</a>
            <Link href="/recipes/new">Đóng góp công thức</Link>
          </p>
        </div>
        <dl className="os-facts">
          {facts.map((f) => (
            <div key={f.label}><dt>{f.label}</dt><dd className="mono">{f.value}</dd></div>
          ))}
        </dl>
      </div>

      <ol className="os-steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <span className="os-step-no" aria-hidden="true">{i + 1}</span>
            <div>
              <strong><Icon name={s.icon} /> {s.title}</strong>
              <p className="small muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>

      {picks.length > 0 && (
        <div className="os-picks">
          {picks.map(({ title, icon, r }) => (
            <Link key={r.id} className="card os-pick" href={`/recipes/${r.slug}`}>
              <span className="os-pick-kind"><Icon name={icon} /> {title}</span>
              <strong>{r.title_vi}</strong>
              {r.description_vi && <span className="small muted os-pick-desc">{r.description_vi}</span>}
              <span className="tiny muted">
                {label(CATEGORY, r.category)} · {label(DIFFICULTY, r.difficulty)}{makes(r.id) > 0 && ` · ${vn(makes(r.id))} lượt làm`}
              </span>
            </Link>
          ))}
        </div>
      )}

      {byCategory.length > 0 && (
        <nav className="chips os-cats" aria-label="Công thức mở theo nhóm">
          {byCategory.map((c) => (
            <Link key={c.key} className="chip" href={`/?category=${c.key}`}>{CATEGORY[c.key]} <span className="mono">{c.count}</span></Link>
          ))}
        </nav>
      )}
    </section>
  )
}
