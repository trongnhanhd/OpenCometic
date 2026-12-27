/**
 * Lời mời đăng nhập theo việc khách vừa bấm. Mã nằm ở thuộc tính data-login của liên kết (components/auth/LoginLink),
 * hộp đăng nhập nhanh (components/auth/LoginModal) đọc mã để chọn lời.
 */
export const LOGIN_WHY = {
  hello: { title: 'Đăng nhập vào OpenCosmetic', then: 'Xong là bạn ở lại đúng trang này.' },
  batch: { title: 'Đăng nhập miễn phí trong 5 giây để quy đổi khối lượng cân mẻ và lưu công thức', then: 'Xong là bảng thành phần hiện sẵn số gam theo cỡ mẻ bạn vừa chọn.' },
  grams: { title: 'Đăng nhập miễn phí để xem số gam cần cân', then: 'Xong là bạn ở lại đúng trang này.' },
  skin: { title: 'Đăng nhập miễn phí để xem công thức hợp với làn da của bạn tới đâu', then: 'Xong là mở phần chấm điểm theo hồ sơ da.' },
  lab: { title: 'Đăng nhập miễn phí để chỉnh công thức này trong Phòng pha chế', then: 'Xong là công thức mở sẵn trong Phòng pha chế, bản gốc giữ nguyên.' },
  save: { title: 'Đăng nhập miễn phí để lưu công thức', then: 'Xong là công thức được lưu luôn, không phải bấm lại.' },
  cost: { title: 'Đăng nhập miễn phí để tính giá vốn và mua bộ kit', then: 'Xong là mở phần giá và nơi mua của công thức này.' },
  kit: { title: 'Đăng nhập miễn phí để đặt mua bộ kit', then: 'Xong là bạn quay lại đúng bộ kit đang chọn.' },
  made: { title: 'Đăng nhập miễn phí để đặt làm', then: 'Xong là trang đặt làm mở ra với đúng công thức này.' },
  shop: { title: 'Đăng nhập miễn phí để đi chợ cho mẻ này', then: 'Xong là danh sách mua được điền sẵn.' },
  pantry: { title: 'Đăng nhập miễn phí để ghi nguyên liệu vào tủ của bạn', then: 'Xong là bạn quay lại đúng chỗ đang xem trong thư viện.' },
  post: { title: 'Đăng nhập miễn phí để đăng bài và trả lời', then: 'Xong là trình soạn bài mở ra ngay.' },
  pro: { title: 'Đăng nhập để mở khoá công thức Pro', then: 'Có gói Pro thì xem được ngay; chưa có thì nâng cấp tại trang này.' },
  upgrade: { title: 'Đăng nhập để nâng cấp Pro', then: 'Xong là hộp nâng cấp mở lại đúng gói bạn vừa chọn, trang đang xem giữ nguyên.' },
  news: { title: 'Đăng nhập miễn phí để nhận bản tin', then: 'Bản tin gửi tới email bạn đăng nhập. Xong là bạn quay lại đúng bài này để bấm đồng ý.' },
  course: { title: 'Đăng nhập miễn phí để giữ tiến độ học', then: 'Các bài bạn đã đánh dấu được chuyển vào tài khoản. Xong là bạn quay lại đúng trang này.' },
  lesson: { title: 'Đăng nhập miễn phí để làm bài thực hành', then: 'Xong là trang thực hành mở ra ngay. Các bài đã học được giữ lại.' },
  tab: { title: 'Đăng nhập miễn phí để mở trang này', then: 'Xong là trang bạn vừa chọn mở ra ngay.' },
  plan: { title: 'Đăng nhập để chọn gói', then: 'Xong là bạn về lại đúng gói đang chọn.' },
  label: { title: 'Đăng nhập miễn phí để xem kết quả phân tích', then: 'Nhãn bạn vừa dán được giữ nguyên, đăng nhập xong là kết quả hiện ra ngay.' },
  ad: { title: 'Đăng nhập miễn phí để xem từng chỗ cần sửa', then: 'Bài bạn vừa dán vẫn còn nguyên trên máy này, đăng nhập xong là kết quả hiện ra ngay.' },
  stock: { title: 'Đăng nhập miễn phí để mở kho mỹ phẩm của bạn', then: 'Xong là kho mở ra ngay, ngày bạn vừa nhập được điền sẵn.' },
  'lab-save': { title: 'Đăng nhập miễn phí để lưu công thức bạn vừa pha', then: 'Nguyên liệu và tỷ lệ được giữ nguyên, bạn chỉ cần đặt tên rồi lưu.' },
  'lab-sheet': { title: 'Đăng nhập miễn phí để xuất phiếu pha chế', then: 'Xong là phiếu mở sẵn với công thức và cỡ mẻ bạn vừa nhập.' },
  'lab-share': { title: 'Đăng nhập miễn phí để đóng góp công thức cho cộng đồng', then: 'Nguyên liệu và tỷ lệ được điền sẵn vào form đóng góp.' },
  'lab-skin': { title: 'Đăng nhập để dùng hồ sơ da đã lưu', then: 'Công thức đang nhập được giữ nguyên.' },
  'lab-skin-new': { title: 'Đăng nhập miễn phí để tạo hồ sơ da', then: 'Xong là ô tạo hồ sơ mở sẵn, công thức và làn da bạn vừa chọn được giữ nguyên.' },
  'lab-cost': { title: 'Đăng nhập miễn phí để tính giá vốn của mẻ và giá bán bộ kit', then: 'Công thức đang nhập được giữ nguyên.' },
} as const
export type LoginWhy = keyof typeof LOGIN_WHY
export const loginWhy = (code: string | undefined) => LOGIN_WHY[code && Object.hasOwn(LOGIN_WHY, code) ? (code as LoginWhy) : 'hello']

export const loginHref = (next: string) => `/login?next=${encodeURIComponent(next)}`

/** Địa chỉ chạy phân tích một nhãn ngay khi vừa đăng nhập xong */
export const labelNext = (text: string, productType: string, claim: string) =>
  `/giai-ma-nhan?${new URLSearchParams({ f: text.slice(0, 3000), pt: productType, ...(claim.trim() ? { c: claim.trim() } : {}) })}`

/** Tên hiển thị mặc định của tài khoản tạo bằng email: phần trước @, bỏ đuôi +nhãn. Khớp với handle_new_user trong CSDL. */
export const nameFromEmail = (email: string | null | undefined) => (email ?? '').split('@')[0].split('+')[0].slice(0, 80)

/** Tài khoản mới tạo, mặc định là trong bảy ngày */
export const isNewAccount = (createdAt: string, within = 7 * 86_400_000) => Date.now() - Date.parse(createdAt) < within

/** Việc "Lưu công thức" khách bấm trước khi đăng nhập, nhớ trên trình duyệt này để làm nốt sau khi vào */
const SAVE_KEY = 'oc-luu-sau-dang-nhap'
const HOUR = 3_600_000

export function rememberSave(recipeId: string | null) {
  try {
    if (recipeId) localStorage.setItem(SAVE_KEY, JSON.stringify({ id: recipeId, at: Date.now() }))
    else localStorage.removeItem(SAVE_KEY)
  } catch { /* chế độ riêng tư hoặc hết chỗ */ }
}

/** Lấy ra và xoá luôn, nên chỉ lưu một lần; quá một giờ thì bỏ */
export function takeSave(recipeId: string): boolean {
  try {
    const x = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as { id: string; at: number } | null
    if (x?.id !== recipeId) return false
    localStorage.removeItem(SAVE_KEY)
    return Date.now() - x.at < HOUR
  } catch {
    return false
  }
}
