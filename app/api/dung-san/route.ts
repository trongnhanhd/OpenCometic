import { NextResponse } from 'next/server'
import { loadShared } from '@/lib/analyze-load'
import { loadBuyLinks } from '@/lib/buy-links-load'
import { loadLabData } from '@/lib/lab-load'
import { loadSampleLabel } from '@/lib/label-report-load'
import { SAMPLES } from '@/lib/label-sample'

// Đọc sẵn dữ liệu dùng chung ngay lúc build, để người đầu tiên mở trang sau mỗi lần cập nhật không phải chờ đọc cả thư viện:
// dữ liệu phân tích nhãn, phòng pha chế, link mua và báo cáo nhãn mẫu (nút "Mở kết quả mẫu" ở trang chủ, bài 1 của khoá học).
// Chỉ chạy được vì khoá đệm giống nhau giữa các trang, xem lib/shared-cache.ts.
export const dynamic = 'force-static'

/** Quá thời gian này thì thôi: trang vẫn tự đọc khi có người mở, không được làm hỏng bản build */
const WAIT = 25_000

export async function GET() {
  const late = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('quá lâu')), WAIT).unref())
  const jobs = Promise.all([
    loadLabData(), loadBuyLinks('ingredient'), loadBuyLinks('equipment'),
    loadShared('ingredients'), loadShared('regulatory_limits'), loadShared('preservative_coverage'),
    ...SAMPLES.map((s) => loadSampleLabel(s.key)),
  ])
  const ok = await Promise.race([jobs, late]).then(() => true, (e) => {
    console.warn('Chưa đọc sẵn được dữ liệu lúc build:', e instanceof Error ? e.message : e)
    return false
  })
  return NextResponse.json({ ok })
}
