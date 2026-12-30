import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import FindBar, { FindCount } from '@/components/FindBar'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import { Pager } from '@/components/NavIcon'
import { getViewer } from '@/lib/supabase/server'
import { readAll } from '@/lib/read-all'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Hướng dẫn nguyên liệu' }

const PER_PAGE = 50

export default async function AdminGuidesPage({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; trang?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/guides')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho ban quản trị.</p>
  const q = (sp.q ?? '').trim().slice(0, 80)
  const like = q.replace(/[%,()]/g, '')
  const [{ data: ings }, { data: guides }, { data: ranges }] = await Promise.all([
    readAll<{ id: string; name_vi: string; inci_name: string }>((a, b) => {
      const all = supabase.from('ingredients').select('id, name_vi, inci_name').order('name_vi').order('id').range(a, b)
      return like ? all.or(`name_vi.ilike.%${like}%,inci_name.ilike.%${like}%`) : all
    }),
    readAll<{ ingredient_id: string; source_urls: string[] }>((a, b) => supabase.from('ingredient_guides').select('ingredient_id, source_urls').order('ingredient_id').range(a, b)),
    readAll<{ ingredient_id: string }>((a, b) => supabase.from('ingredient_effect_ranges').select('ingredient_id').order('id').range(a, b)),
  ])
  const guideMap = new Map(guides.map((g) => [g.ingredient_id, g.source_urls.length]))
  const rangeCount = new Map<string, number>()
  for (const r of ranges) rangeCount.set(r.ingredient_id, (rangeCount.get(r.ingredient_id) ?? 0) + 1)
  const found = ings.filter((i) =>
    sp.f === 'missing' ? !guideMap.has(i.id) : sp.f === 'nosource' ? guideMap.get(i.id) === 0 : sp.f === 'has' ? guideMap.has(i.id) : true)
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE))
  const page = Math.min(pages, Math.max(1, Number(sp.trang) || 1))
  const rows = found.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const at = (n: number) => `/admin/guides?${new URLSearchParams({ ...(q ? { q } : {}), ...(sp.f ? { f: sp.f } : {}), trang: String(n) })}`

  return (
    <>
      <header className="page-head">
        <h1>Hướng dẫn nguyên liệu</h1>
      <p className="lead">Hướng dẫn dùng hiện cho thành viên Pro ở trang nguyên liệu; ưu tiên thay khoảng “theo hướng dẫn biên tập” bằng nguồn đã công bố.</p>
      </header>
      <FindBar action="/admin/guides">
        <AutoSubmitSearch value={q} placeholder="Tìm tên nguyên liệu hoặc INCI" />
        <AutoSubmitSelect name="f" all="" defaultValue={sp.f ?? ''} aria-label="Tình trạng hướng dẫn">
          <option value="">Mọi tình trạng</option>
          <option value="has">Đã có hướng dẫn</option>
          <option value="missing">Chưa có hướng dẫn</option>
          <option value="nosource">Có hướng dẫn nhưng chưa có nguồn</option>
        </AutoSubmitSelect>
      </FindBar>
      <FindCount total={found.length} noun="nguyên liệu" on={!!(q || sp.f)} reset="/admin/guides"> · {guideMap.size.toLocaleString('vi-VN')} đã có hướng dẫn</FindCount>
      <div className="table-wrap data-table"><table>
        <thead><tr><th>Nguyên liệu</th><th>Hướng dẫn</th><th>Nguồn</th><th>Khoảng tác dụng</th></tr></thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i.id}>
              <td><Link href={`/admin/guides/${i.id}`}>{i.name_vi}</Link><div className="small muted">{i.inci_name}</div></td>
              <td>{guideMap.has(i.id) ? 'Có' : 'Chưa có'}</td>
              <td>{guideMap.has(i.id) ? guideMap.get(i.id) : ''}</td>
              <td>{rangeCount.get(i.id) ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <Pager page={page} pages={pages} href={at} total={found.length} per={PER_PAGE} noun="nguyên liệu" />
    </>
  )
}
