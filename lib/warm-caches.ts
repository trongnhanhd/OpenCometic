import { loadShared } from './analyze-load'
import { loadBuyLinks } from './buy-links-load'
import { loadLabData } from './lab-load'
import { loadSampleLabel } from './label-report-load'
import { SAMPLES } from './label-sample'

let done = false

/**
 * Đọc sẵn dữ liệu dùng chung (phân tích nhãn, phòng pha chế, link mua, báo cáo nhãn mẫu) một lần sau mỗi lần máy chủ khởi động.
 * Máy chủ không giữ bộ đệm lúc build, nên nếu không làm vậy thì người đầu tiên mở các trang đó sau mỗi lần cập nhật phải chờ đọc cả thư viện.
 * Trang chủ gọi hàm này sau khi đã trả trang (`after`), người xem không phải chờ. Đọc lỗi thì lượt mở trang chủ kế tiếp thử lại.
 */
export async function warmCaches(): Promise<void> {
  if (done) return
  done = true
  try {
    const lab = await loadLabData()
    if (!lab.ingredients.length) throw new Error('thư viện trống') // loadLabData đọc lỗi thì trả danh sách rỗng
    await Promise.all([loadBuyLinks('ingredient'), loadShared('ingredients'), loadShared('regulatory_limits'), loadShared('preservative_coverage')])
    // Lần lượt từng nhãn để không dồn việc lên máy chủ dữ liệu lúc vừa khởi động
    for (const s of SAMPLES) await loadSampleLabel(s.key)
  } catch (e) {
    done = false
    console.warn('Chưa đọc sẵn được dữ liệu dùng chung:', e instanceof Error ? e.message : e)
  }
}
