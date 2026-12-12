import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { deletePrice, savePrice } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bảng giá nguyên liệu', robots: { index: false } }

type Row = { ingredient_id: string; price_vnd: number; pack_g: number; supplier: string | null; updated_at: string; ingredient: { name_vi: string } | null }

const vnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ ing?: string }> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/prices')
  const [{ data }, { data: ingData }] = await Promise.all([
    supabase.from('my_ingredient_prices').select('ingredient_id, price_vnd, pack_g, supplier, updated_at, ingredient:ingredients(name_vi)').order('updated_at', { ascending: false }),
    supabase.from('ingredients').select('id, name_vi').eq('status', 'approved').order('name_vi'),
  ])
  const rows = (data ?? []) as unknown as Row[]
  const ings = (ingData ?? []) as { id: string; name_vi: string }[]
  const preset = sp.ing && ings.some((i) => i.id === sp.ing) ? sp.ing : ''

  return (
    <>
      <p><Link href="/my">← Trang của tôi</Link></p>
      <h1>Bảng giá nguyên liệu của tôi</h1>
      <p className="muted">
        Ghi giá bạn mua mỗi nguyên liệu (giá cả gói và khối lượng gói). Trang công thức sẽ ước tính chi phí mẻ theo bảng giá này. Chỉ bạn thấy
        bảng giá của mình.
      </p>
      <Flash />

      <form action={savePrice} className="card stack small" style={{ maxWidth: '40rem' }}>
        <strong>Thêm hoặc cập nhật giá</strong>
        <label>
          Nguyên liệu
          <select name="ingredient_id" required defaultValue={preset}>
            <option value="" disabled>Chọn nguyên liệu</option>
            {ings.map((i) => <option key={i.id} value={i.id}>{i.name_vi}</option>)}
          </select>
        </label>
        <div className="row">
          <label>Giá gói (đồng) <input name="price_vnd" required inputMode="numeric" placeholder="120000" style={{ width: '9rem' }} /></label>
          <label>Khối lượng gói (g) <input name="pack_g" required inputMode="decimal" placeholder="500" style={{ width: '7rem' }} /></label>
          <label>Nơi mua <input name="supplier" maxLength={120} placeholder="Không bắt buộc" /></label>
        </div>
        <button className="btn" type="submit">Lưu giá</button>
      </form>

      <h2>Đã ghi ({rows.length})</h2>
      {rows.length === 0 ? (
        <p className="muted">Chưa có giá nào.</p>
      ) : (
        <table>
          <thead><tr><th>Nguyên liệu</th><th className="num">Giá gói</th><th className="num">Gói</th><th className="num">Mỗi gam</th><th>Nơi mua</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ingredient_id}>
                <td><Link href={`/ingredients/${r.ingredient_id}`}>{r.ingredient?.name_vi ?? r.ingredient_id}</Link></td>
                <td className="num">{vnd(r.price_vnd)}</td>
                <td className="num">{Number(r.pack_g).toLocaleString('vi-VN')} g</td>
                <td className="num">{(r.price_vnd / r.pack_g).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} đ</td>
                <td className="small">{r.supplier ?? ''}</td>
                <td>
                  <form action={deletePrice}>
                    <input type="hidden" name="ingredient_id" value={r.ingredient_id} />
                    <button className="btn secondary small-btn" type="submit">Xoá</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
