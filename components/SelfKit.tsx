import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { formatVnd } from '@/lib/labels'
import { per100g, webSearch } from '@/lib/suppliers'

export type SelfKitRow = {
  key: string | number
  phase: string
  ingredientId: string
  name: string
  inci: string
  grams: number | null
  qs: boolean
  optional: boolean
  /** cửa hàng rẻ nhất theo báo giá cộng đồng */
  shop: { id: number; name: string; city: string | null } | null
  vndPerG: number | null
  packPrice: number | null
  packG: number | null
}

const fmtG = (g: number) => (g >= 10 ? g.toFixed(1) : g >= 1 ? g.toFixed(2) : g.toFixed(3)).replace('.', ',')
const roundVnd = (n: number) => Math.round(n / 100) * 100

/**
 * Bộ kit tự gom: mọi công thức đều có, kể cả khi chưa ai đăng bán bộ kit đóng gói sẵn.
 * Liệt kê nguyên liệu cần mua cho một mẻ, lượng cân, nơi mua rẻ nhất và chi phí ước tính.
 */
export default function SelfKit({ slug, batch, rows, inciOnly, equipment, lockedNote, sharing }: {
  slug: string
  batch: number
  rows: SelfKitRow[]
  /** công thức Pro đang khoá: chỉ biết tên theo nhãn */
  inciOnly: string[]
  equipment: { id: string; name_vi: string }[]
  lockedNote?: boolean
  /** đã có tin chia lẻ để tìm */
  sharing?: boolean
}) {
  const priced = rows.filter((r) => r.vndPerG != null && r.grams != null)
  const total = priced.reduce((n, r) => n + r.vndPerG! * r.grams!, 0)
  const packTotal = rows.reduce((n, r) => n + (r.packPrice ?? 0), 0)
  const shops = new Map<number, { name: string; city: string | null; n: number }>()
  for (const r of rows) if (r.shop) shops.set(r.shop.id, { name: r.shop.name, city: r.shop.city, n: (shops.get(r.shop.id)?.n ?? 0) + 1 })
  const hasPrice = priced.length > 0
  const topShops = [...shops.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 3)

  return (
    <div className="self-kit">
      {rows.length > 0 ? (
        <>
          <p className="small m-0">
            Cho một mẻ <strong>{batch} g</strong>: {rows.length} nguyên liệu
            {priced.length > 0 && <> · ước tính <strong className="mono">{formatVnd(roundVnd(total))}</strong> theo lượng dùng{priced.length < rows.length && <> ({rows.length - priced.length} món chưa có giá)</>}</>}
            {packTotal > 0 && <> · <span className="muted">mua mỗi thứ một gói nhỏ nhất ≈ {formatVnd(packTotal)}</span></>}
          </p>
          <div className="table-wrap data-table mt-s">
            <table>
              <thead><tr><th>Pha</th><th>Nguyên liệu</th><th className="num">Cân</th><th>Mua ở đâu</th>{hasPrice && <th className="num">Giá/100 g</th>}</tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td>{r.phase}</td>
                    <td>
                      <Link href={`/ingredients/${r.ingredientId}`}>{r.name}</Link>{r.optional && <span className="muted small"> (tuỳ chọn)</span>}
                      <div className="muted tiny mono">{r.inci}</div>
                    </td>
                    <td className="num mono">{r.qs ? 'vừa đủ' : r.grams != null ? `${fmtG(r.grams)} g` : '–'}</td>
                    <td className="small">
                      {r.shop
                        ? <Link href={`/suppliers/${r.shop.id}`}>{r.shop.name}</Link>
                        : <a className="muted nowrap" href={webSearch(r.name, r.inci)} target="_blank" rel="noopener noreferrer" title="Tìm trên Google">Tìm nơi bán</a>}
                      {r.shop?.city && <span className="muted"> · {r.shop.city}</span>}
                    </td>
                    {hasPrice && <td className="num mono small">{r.vndPerG != null ? per100g(r.vndPerG) : <Empty />}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="small m-0">
          Nguyên liệu theo nhãn: {inciOnly.join(', ')}.
          {lockedNote && <> Lượng cân từng món và nơi mua cho công thức Pro dành cho <Link href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">thành viên Pro</Link>.</>}
        </p>
      )}
      {equipment.length > 0 && (
        <p className="small m-0 mt-s"><strong>Dụng cụ:</strong> {equipment.map((e) => e.name_vi).join(', ')}.</p>
      )}
      {topShops.length > 0 && (
        <p className="small m-0 mt-s">
          <strong>Mua ở ít chỗ nhất:</strong>{' '}
          {topShops.map(([id, s], i) => <span key={id}>{i > 0 && ', '}<Link href={`/suppliers/${id}`}>{s.name}</Link> ({s.n} món)</span>)}
        </p>
      )}
      <p className="row-actions mt-s">
        <Link className="btn small" href={`/recipes/${slug}/mua`}>Đi chợ cho bộ kit này</Link>
        <Link className="btn secondary small" href={`/shopping?r=${encodeURIComponent(`${slug}:${Math.round(batch)}`)}`}>Thêm vào giỏ đi chợ</Link>
        {sharing && <Link className="btn secondary small" href="/sharing">Tìm người chia lẻ</Link>}
      </p>
      <p className="small muted m-0">{hasPrice && 'Giá từ báo giá của cộng đồng, có thể đã đổi. '}Trang đi chợ trừ phần bạn đã có trong tủ nguyên liệu{sharing && ' và gợi ý tin chia lẻ gần bạn'}.</p>
    </div>
  )
}
