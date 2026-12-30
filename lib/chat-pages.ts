/** Phần nhẹ của trợ lý, tải ở mọi trang: có hiện nút chat không, mời câu gì. Câu trả lời nằm ở lib/chat-guide.ts, chỉ tải khi mở khung chat. */
import { onPath } from './nav-path.ts'

/** khoá trong TOPICS của lib/chat-guide.ts */
export type TopicKey = string

/** Trang đang mở là phần nào, để câu gợi ý đầu tiên đúng thứ người dùng đang nhìn. Đường dẫn cụ thể hơn đứng trước. */
export const PAGES: [string, TopicKey, string][] = [
  ['/recipes/new', 'tao-cong-thuc', 'Lần đầu tạo công thức? Tôi chỉ bạn đi từng phần.'],
  ['/recipes/dong-gop', 'tao-cong-thuc', 'Muốn biết công thức gửi lên được duyệt ra sao?'],
  ['/recipes', 'lam-theo', 'Muốn làm thử công thức này? Hỏi tôi bắt đầu từ đâu.'],
  ['/mau-cong-thuc', 'tim-cong-thuc', 'Chưa biết chọn mẫu nào? Hỏi tôi nhé.'],
  ['/ingredients', 'nguyen-lieu', 'Chưa biết chọn chất nào? Tôi chỉ bạn cách tra.'],
  ['/nhom-nguyen-lieu', 'nguyen-lieu', 'Chưa biết chọn chất nào? Tôi chỉ bạn cách tra.'],
  ['/giai-ma-nhan', 'phan-tich-nhan', 'Lần đầu phân tích nhãn? Tôi chỉ bạn cách làm.'],
  ['/skin-match', 'da-cua-toi', 'Chưa rõ da mình hợp chất nào? Hỏi tôi nhé.'],
  ['/my/skin', 'da-cua-toi', 'Hồ sơ da dùng để làm gì? Hỏi tôi nhé.'],
  ['/lab', 'phong-pha-che', 'Phòng pha chế dùng thế nào? Hỏi tôi nhé.'],
  ['/nen', 'tao-cong-thuc', 'Chưa biết chọn dạng nền nào? Hỏi tôi nhé.'],
  ['/legal', 'phap-ly', 'Muốn bán sản phẩm tự làm? Hỏi tôi cần xem gì.'],
  ['/my/pif', 'phap-ly', 'Hồ sơ PIF dùng để làm gì? Hỏi tôi nhé.'],
  ['/shopping', 'mua-nguyen-lieu', 'Giỏ đi chợ dùng thế nào? Hỏi tôi nhé.'],
  ['/my/pantry', 'mua-nguyen-lieu', 'Tủ nguyên liệu dùng để làm gì? Hỏi tôi nhé.'],
  ['/khoa-hoc', 'nguoi-moi', 'Mới bắt đầu? Tôi chỉ bạn nên học gì trước.'],
  ['/guide', 'nguoi-moi', 'Mới bắt đầu? Tôi chỉ bạn nên làm gì trước.'],
  ['/equipment', 'dung-cu', 'Chưa biết cần mua dụng cụ gì? Hỏi tôi nhé.'],
  ['/community', 'cong-dong', 'Muốn đăng câu hỏi đầu tiên? Tôi chỉ bạn cách làm.'],
  ['/nang-cap', 'goi-pro', 'Chưa rõ nên chọn gói nào? Hỏi tôi nhé.'],
]
const HELLO = 'Bạn mới tới? Hỏi tôi trang này làm được gì.'
const pageOf = (path: string) => PAGES.find(([p]) => onPath(path, p))
/** Lời mời trên bong bóng cạnh nút chat */
export const inviteOf = (path: string) => pageOf(path)?.[2] ?? HELLO
/** Các câu hỏi mở đầu, câu về trang đang xem đứng đầu */
export const startersOf = (path: string): TopicKey[] =>
  [...new Set([pageOf(path)?.[1] ?? 'tong-quan', 'tong-quan', 'nguoi-moi', 'phan-tich-nhan', 'da-cua-toi', 'mien-phi'])].slice(0, 5)

/** Trang không có nút chat: đang đăng nhập, quản trị, bản in, trang tiếng Anh (trợ lý chỉ nói tiếng Việt), trang nhận công thức có biểu mẫu riêng */
const HIDDEN = /^\/(admin|login|offline|huy-thu|en|dat-cong-thuc-mien-phi)(\/|$)|\/(print|phieu|label)$/
export const chatHidden = (path: string) => HIDDEN.test(path)
