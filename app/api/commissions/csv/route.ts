import { NextResponse, type NextRequest } from 'next/server'
import { csvHeaders, toCsv } from '@/lib/csv'
import { ledgerTable, readPeriod, type LedgerRow } from '@/lib/commission-ledger'
import { SHOP_COMMISSION_SELECT, shopCommissionState, type ShopCommission } from '@/lib/shops'
import { getViewer } from '@/lib/supabase/server'

const PAGE = 1000
const MAX_PAGES = 20

/** Sổ hoa hồng của một kỳ, cho cửa hàng (?vai=cua-hang) hoặc người tiếp thị (?vai=tiep-thi). Tháng tính theo ngày chuyển tiền. */
export async function GET(request: NextRequest) {
  const { supabase, user } = await getViewer()
  if (!user) return NextResponse.json({ error: 'Đăng nhập để tải sổ hoa hồng' }, { status: 401 })
  const q = request.nextUrl.searchParams
  const role = q.get('vai') === 'tiep-thi' ? 'tiep-thi' : 'cua-hang'
  const period = readPeriod(q.get('ky'))
  if (!period) return NextResponse.json({ error: 'Kỳ không hợp lệ' }, { status: 400 })
  const shop = role === 'cua-hang'

  const rows: ShopCommission[] = []
  for (let i = 0; ; i++) {
    // Thà báo lỗi còn hơn đưa một sổ thiếu dòng
    if (i === MAX_PAGES) return NextResponse.json({ error: 'Kỳ này có quá nhiều khoản. Hãy tải theo từng tháng.' }, { status: 413 })
    let query = supabase.from('shop_commissions').select(SHOP_COMMISSION_SELECT).eq(shop ? 'owner_id' : 'member_id', user.id)
    query = period.from
      ? query.in('status', ['paid', 'confirmed']).gte('paid_at', period.from).lt('paid_at', period.to!).order('paid_at')
      : query.eq('status', 'pending').order('available_at')
    const { data, error } = await query.order('id').range(i * PAGE, (i + 1) * PAGE - 1)
    if (error) return NextResponse.json({ error: 'Chưa đọc được sổ, hãy thử lại' }, { status: 500 })
    rows.push(...((data ?? []) as ShopCommission[]))
    if ((data ?? []).length < PAGE) break
  }

  const people = new Map<string, { name: string; payout: string | null }>()
  if (shop) {
    const ids = [...new Set(rows.map((r) => r.member_id).filter((x): x is string => !!x))]
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error } = await supabase.from('shop_affiliates').select('member_id, payout_info, member:profiles!shop_affiliates_member_id_fkey(display_name)').eq('owner_id', user.id).in('member_id', ids.slice(i, i + 100))
      if (error) return NextResponse.json({ error: 'Chưa đọc được sổ, hãy thử lại' }, { status: 500 })
      for (const a of (data ?? []) as unknown as { member_id: string; payout_info: string; member: { display_name: string } | null }[]) people.set(a.member_id, { name: a.member?.display_name ?? 'Thành viên', payout: a.payout_info })
    }
  } else if (rows.length) {
    const { data, error } = await supabase.rpc('affiliate_shops')
    if (error) return NextResponse.json({ error: 'Chưa đọc được sổ, hãy thử lại' }, { status: 500 })
    for (const s of (data ?? []) as { owner_id: string; shop: string }[]) people.set(s.owner_id, { name: s.shop, payout: null })
  }

  const table = ledgerTable(rows.map((c): LedgerRow => {
    const id = shop ? c.member_id : c.owner_id
    const p = people.get(id ?? '')
    const st = shopCommissionState(c)
    return { ...c, who_id: id, who: p?.name ?? (shop ? 'Tài khoản đã xoá' : 'Cửa hàng đã đóng'), payout: p?.payout ?? null, state: st.sub ? `${st.text} (${st.sub.toLowerCase()})` : st.text }
  }), role, period)
  return new NextResponse(toCsv(table), { headers: csvHeaders(`so-hoa-hong-${role}-${period.key}.csv`) })
}
