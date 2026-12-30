/**
 * Lỗi máy chủ do máy quét tự động gây ra, không ghi vào trang Lỗi hệ thống để khỏi lấp lỗi thật.
 * Chỉ bỏ đúng hai trường hợp mà trình duyệt mở trang này không thể tạo ra; lỗi khác vẫn ghi như cũ.
 */
export function isScannerNoise(message: string, routePath: string) {
  // Gửi biểu mẫu hỏng tới địa chỉ không có trên trang (/wp-admin, /servlet…). Địa chỉ có thật mà đọc biểu mẫu lỗi thì vẫn ghi
  if (routePath.startsWith('/_not-found') && message === 'Failed to parse body as FormData.') return true
  // Dữ liệu server action tự chế để dò lỗ hổng: React chỉ báo câu này khi các phần trỏ tới nhau sai thứ tự, điều React ở trình duyệt không bao giờ gửi
  return message === 'Invalid forward reference.'
}
