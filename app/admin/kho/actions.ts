'use server'

import { revalidatePath } from 'next/cache'
import { refreshTag } from '@/lib/shared-cache'
import { dropLink, keepPrice, putLink, readShopUrl, type StoredLink } from '@/lib/buy-links'
import { editLinks } from '@/lib/buy-links-save'
import { MIN_PRICE_PER_G, type ImportError, type ImportItem } from '@/lib/ingredient-import'
import { getViewer } from '@/lib/supabase/server'

const NOT_ADMIN = 'Chỉ quản trị viên dùng được trang này.'

export type NumberField = 'price_per_gram' | 'min_pack_gram' | 'stock_gram'
export type CellResult<T> = { value: T } | { error: string }

/** Lưu một ô số. seen: số người sửa đang thấy; tồn kho chỉ cộng phần chênh để không ghi đè đơn vừa lấy hàng. */
export async function saveNumber(id: string, field: NumberField, value: number | null, seen: number | null): Promise<CellResult<number | null>> {
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return { error: NOT_ADMIN }
  if (value != null && !Number.isFinite(value)) return { error: 'Số nhập chưa đúng.' }
  if (field === 'stock_gram') return adjustStock(id, (value ?? 0) - (seen ?? 0))
  if (field === 'price_per_gram' && value != null && (value < MIN_PRICE_PER_G || value > 1_000_000)) return { error: `Giá mỗi gram từ ${MIN_PRICE_PER_G} đ đến 1.000.000 đ.` }
  if (field === 'min_pack_gram' && value != null && (value < 0.01 || value > 5000)) return { error: 'Cỡ gói từ 0,01 g đến 5.000 g.' }
  if (field !== 'price_per_gram' && field !== 'min_pack_gram') return { error: 'Không có cột này.' }
  const rounded = value == null ? null : Math.round(value * 100) / 100
  const { data, error } = await supabase.from('ingredients').update({ [field]: rounded }).eq('id', id).select('id')
  if (error || !data?.length) return { error: error?.message ?? 'Không tìm thấy nguyên liệu này.' }
  // Không dựng lại trang: đang lọc "Chưa có giá" thì dòng vừa nhập giá sẽ biến mất trước khi kịp nhập cỡ gói
  return { value: rounded }
}

/** Cộng (nhập thêm) hoặc trừ tồn kho, trả số tồn mới */
export async function adjustStock(id: string, delta: number): Promise<CellResult<number>> {
  const { supabase } = await getViewer()
  const { data, error } = await supabase.rpc('adjust_ingredient_stock', { p_id: id, p_delta: delta })
  if (error) return { error: `${error.message}.` }
  return { value: Number(data) }
}

/** Lưu link mua sửa ngay trên bảng: thay link old (trống: thêm mới). url trống: xoá link old. */
export async function saveBuyLink(id: string, old: Pick<StoredLink, 'platform' | 'seller'> | null, url: string, seller: string): Promise<CellResult<StoredLink[]>> {
  const at = (links: StoredLink[]) => links.findIndex((x) => old && x.platform === old.platform && x.seller === old.seller)
  let change: (links: StoredLink[]) => StoredLink[]
  if (!url.trim()) {
    if (!old) return { error: 'Chưa có link để lưu.' }
    change = (links) => dropLink(links, old)
  } else {
    const shop = readShopUrl(url)
    const name = seller.trim().replace(/\s+/g, ' ')
    if (!shop) return { error: 'Link phải là trang sản phẩm https trên Shopee, Lazada hoặc website của shop.' }
    if (name.length < 2 || name.length > 80) return { error: 'Tên nhà bán dài từ 2 đến 80 ký tự.' }
    change = (links) => {
      const i = at(links)
      const next = keepPrice(links[i], { ...shop, seller: name, active: i < 0 || links[i].active !== false })
      return i < 0 ? putLink(links, next) : dropLink(links.toSpliced(i, 1), next).toSpliced(i, 0, next)
    }
  }
  const r = await editLinks('ingredients', id, change)
  if ('error' in r) return r
  return { value: r.links }
}

type Changed = { row: number; inci_name: string }
/** Số đang có trong thư viện của một INCI, để đặt cạnh số trong tệp */
export type Current = { inci: string; price_per_gram: number | null; min_pack_gram: number | null; stock_gram: number }
export type ImportSummary = {
  ok: true; dry_run: boolean; total: number; inserted: number; updated: number; unchanged: number
  price_changed: number; stock_changed: number; links_changed: number; limits_changed: number
  pending: Changed[]
  limits_loosened: (Changed & { jurisdiction: string; product_type: string; from: number; to: number; basis: string })[]
  price_jumps: (Changed & { from: number; to: number })[]
  stock_seen: Record<string, number>
  /** chỉ có khi xem trước */
  current?: Current[]
}
export type ImportResult = ImportSummary | { ok: false; errors: ImportError[] }

/** Nhập cả tệp trong một giao dịch: có dòng sai thì không ghi dòng nào. dryRun: chỉ xem trước. */
export async function importIngredients(items: ImportItem[], dryRun: boolean): Promise<ImportResult> {
  const { supabase, isAdmin } = await getViewer()
  const fail = (message: string): ImportResult => ({ ok: false, errors: [{ row: 0, inci_name: '', message }] })
  if (!isAdmin) return fail(NOT_ADMIN)
  const [{ data, error }, now] = await Promise.all([
    supabase.rpc('bulk_upsert_ingredients', { p_items: items, p_dry_run: dryRun }),
    dryRun ? supabase.rpc('ingredient_prices', { p_inci: items.map((i) => i.inci_name) }) : null,
  ])
  if (error || now?.error) {
    const e = (error ?? now?.error)!
    return fail(e.code === '57014' ? 'Tệp có quá nhiều nguyên liệu mới nên ghi không kịp. Chưa ghi gì cả, hãy chia thành các tệp nhỏ hơn.' : `Chưa ghi gì cả: ${e.message}.`)
  }
  const result = data as ImportResult
  if (result.ok && now) result.current = now.data as Current[]
  if (result.ok && !dryRun) {
    refreshTag('ingredients') // thư viện, giới hạn pháp lý và link mua đều lưu đệm theo nhãn này
    revalidatePath('/admin', 'layout')
  }
  return result
}
