import { NextResponse, type NextRequest } from 'next/server'
import { getViewer } from '@/lib/supabase/server'
import { grams, loadRecipe } from '@/lib/recipes'
import { viewerMark } from '@/lib/protect'

const cell = (v: string | number | null | undefined) => {
  const s = v == null ? '' : String(v)
  // Chặn công thức bảng tính (CSV injection) và bọc ô có dấu phẩy, ngoặc kép, xuống dòng
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return /[",\n\r;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Bảng thành phần dạng CSV (mở được bằng Excel / Google Sheets): pha, nguyên liệu, INCI, %, gam theo mẻ. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user, profile, isPremium } = await getViewer()
  if (!user) return NextResponse.json({ error: 'Đăng nhập để tải bảng thành phần' }, { status: 401 })
  const r = await loadRecipe(supabase, slug)
  if (!r) return NextResponse.json({ error: 'Không tìm thấy công thức' }, { status: 404 })
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user.id) {
    return NextResponse.json({ error: 'Công thức Pro chỉ tải về được khi có gói Pro còn hạn' }, { status: 403 })
  }
  const b = Number(request.nextUrl.searchParams.get('batch'))
  const batch = b > 0 && b <= 100000 ? b : r.default_batch_g
  const rows: (string | number | null)[][] = [
    ['Pha', 'Tên pha', 'Nguyên liệu', 'INCI', '%', `Gam (mẻ ${batch} g)`, 'Tuỳ chọn', 'Ghi chú'],
    ...r.phases.flatMap((p) =>
      p.items.map((i) => [p.code, p.name_vi, i.ingredient.name_vi, i.ingredient.inci_name, i.percentage, grams(i.percentage, batch).toFixed(2), i.is_optional ? 'có' : '', i.note]),
    ),
    [],
    ['Công thức', r.title_vi],
    ['Phiên bản', r.version],
    ['Giấy phép', r.license],
    ['Nguồn', `${request.nextUrl.origin}/recipes/${r.slug}`],
    // Bản tải công thức Pro/độc quyền ghi tên người tải để truy vết khi bị chia sẻ lại
    ...(r.visibility !== 'public' && r.author_id !== user.id ? [['Cấp cho', `${viewerMark(user, profile)} (không được chia sẻ lại)`]] : []),
  ]
  const csv = '﻿' + rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${r.slug}-v${r.version}-${batch}g.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
