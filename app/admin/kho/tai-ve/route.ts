import { NextResponse } from 'next/server'
import { catalogTable, COLUMN_WIDTHS, type CatalogRow } from '@/lib/ingredient-import'
import { getViewer } from '@/lib/supabase/server'
import { writeXlsx } from '@/lib/xlsx-write'

/** Bảng nguyên liệu đang có, để sửa trong Excel rồi nhập lại ở mục "Nhập từ tệp" */
export async function GET() {
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return NextResponse.json({ error: 'Chỉ quản trị viên tải được bảng này' }, { status: 403 })
  const { data, error } = await supabase.rpc('export_ingredient_catalog')
  if (error) return NextResponse.json({ error: 'Chưa đọc được danh sách, hãy thử lại' }, { status: 500 })
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
  return new NextResponse(new Uint8Array(writeXlsx('Nguyên liệu', catalogTable(data as CatalogRow[]), COLUMN_WIDTHS)), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="nguyen-lieu-${day}.xlsx"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
