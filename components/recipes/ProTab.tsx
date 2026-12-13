import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Icon, { type IconName } from '@/components/Icon'
import { CATEGORY, DIFFICULTY, SKIN, label } from '@/lib/labels'

type Row = {
  id: string; slug: string; title_vi: string; description_vi: string | null; category: string; difficulty: string
  skin_types: string[]; benefits_vi: string | null; target_users_vi: string | null
}

const STANDARDS: { group: string; icon: IconName; items: string[] }[] = [
  { group: 'Công thức', icon: 'science', items: ['Tỷ lệ từng thành phần theo pha, ghi rõ vai trò', 'Nhiệt độ từng pha, hạn dùng và cách bảo quản', 'Qua kiểm tra tự động: tổng 100%, chất bảo quản, pH, giới hạn EU/ASEAN'] },
  { group: 'Quy trình', icon: 'verified', items: ['Ít nhất 5 bước mô tả chi tiết', 'Danh sách dụng cụ đầy đủ', 'Tính khối lượng theo mẻ, bản in và file tải về'] },
  { group: 'Công dụng', icon: 'biotech', items: ['Công dụng và hiệu quả mong đợi', 'Cách dùng: liều lượng, tần suất, thời điểm'] },
  { group: 'Đối tượng', icon: 'warning', items: ['Đối tượng và loại da / tóc phù hợp', 'Ai không nên dùng, cách thử phản ứng'] },
]

/** Tab "Công thức Pro" trên trang công thức: danh sách công thức do ban biên tập soạn và bộ tiêu chuẩn */
export default async function ProTab() {
  const { supabase, isPremium } = await getViewer()
  const { data } = await supabase
    .from('recipes')
    .select('id, slug, title_vi, description_vi, category, difficulty, skin_types, benefits_vi, target_users_vi')
    .eq('visibility', 'premium')
    .eq('status', 'published')
    .order('updated_at', { ascending: false })
  const list = (data ?? []) as Row[]
  return (
    <>
      <p className="muted small mt-0">
        Do ban biên tập soạn, phải đạt bộ tiêu chuẩn bên dưới trước khi xuất bản. Ai cũng xem được tên, công dụng, nhãn INCI và cảnh báo;
        thành viên Pro xem đủ tỷ lệ, quy trình, bản in và file tải về.
        {!isPremium && <> <Link href="/nang-cap">Nâng cấp Pro ✦</Link></>}
      </p>
      {list.length === 0 ? (
        <div className="empty-state"><Icon name="auto_awesome" /><p>Ban biên tập đang hoàn thiện những công thức Pro đầu tiên.</p></div>
      ) : (
        <div className="card-grid">
          {list.map((r) => (
            <Link key={r.id} href={`/recipes/${r.slug}`} className="card recipe-card premium-tile">
              <span className="chip ai">Pro{!isPremium && <> <Icon name="lock" /></>}</span>
              <h3>{r.title_vi}</h3>
              <div className="chips">
                <span className="chip">{label(CATEGORY, r.category)}</span>
                <span className="chip">{label(DIFFICULTY, r.difficulty)}</span>
                {r.skin_types.slice(0, 3).map((s) => <span key={s} className="chip">{label(SKIN, s)}</span>)}
              </div>
              {(r.benefits_vi || r.description_vi) && <p className="small">{(r.benefits_vi || r.description_vi)!.slice(0, 160)}{(r.benefits_vi || r.description_vi)!.length > 160 ? '…' : ''}</p>}
              {r.target_users_vi && <p className="muted small m-0">Dành cho: {r.target_users_vi.slice(0, 100)}{r.target_users_vi.length > 100 ? '…' : ''}</p>}
            </Link>
          ))}
        </div>
      )}
      <details className="pro-std">
        <summary>Tiêu chuẩn của công thức Pro</summary>
        <div className="std-grid">
          {STANDARDS.map((g) => (
            <div key={g.group} className="card panel">
              <h3 className="aside-title"><Icon name={g.icon} /> {g.group}</h3>
              <ul className="small rules-list">{g.items.map((it) => <li key={it}>{it}</li>)}</ul>
            </div>
          ))}
        </div>
      </details>
    </>
  )
}
