/** Việc của từng thành viên đang chờ ban quản trị. Loại việc và mức cấp thiết lấy từ hàm member_tasks(). Kiểm tra: node scripts/check-member-tasks.mts */
import type { IconName } from '../components/Icon.tsx'

export type MemberTask = { kind: string; /** 3 gấp, 2 cần sớm, 1 thường */ level: number; /** mã của việc gấp nhất trong loại này */ ref: string; since: string; count: number }
export type Member = {
  id: string; display_name: string; email: string; role: 'member' | 'moderator'; expert_title: string | null
  created_at: string; seen: string | null; plan_until: string | null; business: boolean | null
  /** số bài, công thức, bình luận, đánh giá đang hiện */
  given: number; level: number; tasks: MemberTask[]
}
export type MemberPage = { counts: Record<string, number>; rows: Member[] }

export const LEVEL: Record<number, { label: string; chip: string }> = {
  3: { label: 'Gấp', chip: 'chip danger' },
  2: { label: 'Cần sớm', chip: 'chip warn' },
  1: { label: 'Thường', chip: 'chip' },
}

const orders = (loai: string) => (ref?: string) => `/admin/don-hang?${new URLSearchParams({ ...(loai && { loai }), ...(ref && { q: ref }) })}`

/** Tên việc, chữ trên nút và nơi xử lý. Không có mã thì mở cả danh sách. */
export const MEMBER_TASK: Record<string, { label: string; act: string; icon: IconName; href: (ref?: string) => string }> = {
  refund: { label: 'Khiếu nại hoàn tiền', act: 'Xử lý hoàn tiền', icon: 'payments', href: orders('hoan-tien') },
  dispute: { label: 'Khiếu nại đơn hàng', act: 'Phân xử khiếu nại', icon: 'gavel', href: (r) => `/admin/disputes${r ? `#kn-${r}` : ''}` },
  receipt: { label: 'Đã chuyển tiền, chờ duyệt biên lai', act: 'Duyệt biên lai', icon: 'payments', href: orders('bien-lai') },
  payout: { label: 'Chờ rút hoa hồng', act: 'Chuyển hoa hồng', icon: 'sell', href: () => '/admin/promotions#rut-tien' },
  report_sent: { label: 'Đã báo cáo vi phạm, chờ trả lời', act: 'Xem báo cáo', icon: 'warning', href: (r) => `/admin/reports${r ? `#bc-${r}` : ''}` },
  reported: { label: 'Nội dung bị người khác báo cáo', act: 'Xem báo cáo', icon: 'warning', href: (r) => `/admin/reports${r ? `#bc-${r}` : ''}` },
  appeal: { label: 'Kháng nghị quyết định kiểm duyệt', act: 'Xét kháng nghị', icon: 'gavel', href: (r) => `/admin/appeals${r ? `#kg-${r}` : ''}` },
  kit_order: { label: 'Đơn bộ kit chờ gửi', act: 'Xử lý đơn', icon: 'local_shipping', href: orders('') },
  made_order: { label: 'Đơn đặt làm chờ gửi', act: 'Xử lý đơn', icon: 'local_shipping', href: orders('dat-lam') },
  request: { label: 'Yêu cầu thiết kế công thức', act: 'Xử lý yêu cầu', icon: 'auto_awesome', href: (r) => `/admin/requests${r ? `#y-${r}` : ''}` },
  formula_order: { label: 'Yêu cầu công thức riêng, chưa có đề xuất', act: 'Xem yêu cầu', icon: 'assignment', href: () => '/admin/chien-dich#yeu-cau' },
  lead: { label: 'Để lại số, chờ liên hệ', act: 'Liên hệ khách', icon: 'chat_bubble_outline', href: () => '/admin/chien-dich?ngay=90#khach' },
  recipe: { label: 'Công thức chờ duyệt', act: 'Duyệt công thức', icon: 'science', href: () => '/admin/recipes' },
  photo: { label: 'Ảnh chờ duyệt', act: 'Duyệt ảnh', icon: 'photo_camera', href: () => '/admin/photos' },
  post: { label: 'Tin chờ đối chiếu nguồn', act: 'Duyệt tin', icon: 'newspaper', href: () => '/admin/community' },
  proposal: { label: 'Đề xuất nguyên liệu mới', act: 'Duyệt đề xuất', icon: 'add_circle', href: () => '/admin/ingredients' },
  claim: { label: 'Xin quản lý trang cửa hàng', act: 'Duyệt liên kết', icon: 'storefront', href: () => '/admin/suppliers#lien-ket' },
  maker: { label: 'Đăng ký nhận đặt làm', act: 'Duyệt nơi làm', icon: 'handyman', href: () => '/admin/dat-lam?muc=noi-lam' },
  expert: { label: 'Hồ sơ chuyên gia chờ xác nhận', act: 'Xem hồ sơ', icon: 'verified', href: () => '/admin/chien-dich#chuyen-gia' },
  nomination: { label: 'Được đề cử điều hành viên', act: 'Xem đề cử', icon: 'groups', href: () => '/admin/nominations' },
}

/** Nơi xử lý: một việc thì mở đúng việc đó, nhiều việc cùng loại thì mở cả danh sách */
export const taskHref = (t: MemberTask) => MEMBER_TASK[t.kind].href(t.count === 1 ? t.ref : undefined)

/** Nhóm thành viên, khớp với admin_members() */
export const GROUPS = [
  { key: 'tat-ca', label: 'Tất cả', empty: 'Chưa có thành viên nào.' },
  { key: 'can-xu-ly', label: 'Cần xử lý', empty: 'Không có thành viên nào đang chờ ban quản trị.' },
  { key: 'khieu-nai', label: 'Có khiếu nại', empty: 'Không có khiếu nại nào đang mở.' },
  { key: 'moi', label: 'Mới tham gia', empty: 'Không có ai tham gia trong 7 ngày qua.' },
  { key: 'sap-het-goi', label: 'Sắp hết gói', empty: 'Không có gói nào hết hạn trong 14 ngày tới.' },
  { key: 'dong-gop', label: 'Đóng góp nhiều', empty: 'Chưa có ai có từ 3 đóng góp đang hiện.' },
  { key: 'vang', label: 'Lâu chưa quay lại', empty: 'Không có ai vắng quá 30 ngày.' },
] as const
export type GroupKey = (typeof GROUPS)[number]['key']

const COMPLAINT = ['refund', 'dispute', 'report_sent', 'appeal']
const day = (s: string) => new Date(s).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

/** Lời soạn sẵn theo nhóm đang xem, sửa được trước khi gửi */
export function draftFor(group: GroupKey, m: Pick<Member, 'tasks' | 'plan_until'>): { title: string; body: string } {
  if (group === 'moi') return { title: 'Chào mừng bạn đến với OpenCosmetic', body: 'Bạn có thể dán bảng thành phần trên nhãn vào trang Phân tích để xem chất nào cần chú ý, hoặc mở Phòng pha chế để thử công thức đầu tiên. Cần giúp thì đăng câu hỏi ở mục Cộng đồng.' }
  if (group === 'sap-het-goi' && m.plan_until) return { title: 'Gói của bạn sắp hết hạn', body: `Gói của bạn dùng được tới ngày ${day(m.plan_until)}. Sau ngày đó, bạn mua tiếp ở trang Các gói và giá.` }
  if (group === 'dong-gop') return { title: 'Cảm ơn những đóng góp của bạn', body: 'Bài của bạn giúp người khác tự làm mỹ phẩm dễ hơn. Nếu muốn cùng kiểm duyệt nội dung, bạn có thể ứng cử điều hành viên ở trang Quy chế điều hành.' }
  if (group === 'vang') return { title: 'OpenCosmetic có chức năng mới', body: 'Trang vừa có thêm nút Gợi ý công thức ở Phòng pha chế và gợi ý sản phẩm từ tủ nguyên liệu của bạn. Mời bạn vào xem thử.' }
  if (m.tasks.some((t) => COMPLAINT.includes(t.kind))) return { title: 'Về khiếu nại của bạn', body: 'Ban quản trị đã nhận được và đang xem. Bạn sẽ nhận thông báo khi có kết quả.' }
  return { title: '', body: '' }
}
