/**
 * Những việc chính người dùng tới trang để làm, mỗi việc gồm vài bước. Phần ghi trên trình duyệt đếm mỗi bước nhiều nhất một lần
 * trong một lượt ghé, trang quản trị so các bước để chỉ ra chỗ nhiều người bỏ nhất.
 * Bước nhận ra bằng trang đang mở, phần tử đang hiện hoặc biểu mẫu vừa gửi, nên không phải sửa gì ở các trang đó.
 * Đổi tên lớp hay id dùng ở đây thì sửa theo: node scripts/check-ux.mts
 */
type Sign = { page?: RegExp; /** phần tử đang hiện trên trang */ seen?: string; /** biểu mẫu vừa được gửi */ submit?: string }
export type GoalStep = { label: string; any: Sign[]; /** gợi ý thiết kế khi nhiều người dừng ngay trước bước này */ fix: string }
export type Goal = { key: string; label: string; page: string; steps: GoalStep[] }

const editorStep = (n: number): Sign[] => [{ page: /^\/recipes\/new$/, seen: `.editor-step:not(.off)[data-step="${n}"]` }]

export const GOALS: Goal[] = [
  {
    key: 'dang-nhap', label: 'Đăng nhập', page: '/login',
    steps: [
      { label: 'Thấy ô đăng nhập', any: [{ seen: '.auth-form' }], fix: '' },
      { label: 'Gửi email hoặc chọn Google, Facebook', any: [{ submit: '.auth-form, .auth-providers' }], fix: 'Nói rõ đăng nhập xong được gì ngay trên ô, và cho làm thử nhiều hơn trước khi hỏi tài khoản.' },
      { label: 'Vào được tài khoản', any: [{ seen: '.nav-account' }], fix: 'Người dùng đã muốn vào mà không vào được: xem thư đăng nhập có tới chậm hay rơi vào mục Spam, thêm nút mở hộp thư và cách nhập mã thay cho bấm liên kết.' },
    ],
  },
  {
    key: 'tao-cong-thuc', label: 'Tạo công thức', page: '/recipes/new',
    steps: [
      { label: 'Mở trình soạn', any: [{ page: /^\/recipes\/new$/ }], fix: '' },
      { label: 'Tới bước Thành phần', any: editorStep(1), fix: 'Bước Yêu cầu đang hỏi nhiều quá sớm: chỉ giữ tên và loại sản phẩm, phần còn lại để điền sau.' },
      { label: 'Tới bước Cách làm', any: editorStep(2), fix: 'Bước Thành phần khó nhất: đưa lối bắt đầu từ mẫu lên đầu bước, bật sẵn tự bù cho đủ 100% và mỗi lúc chỉ hiện một việc cần làm.' },
      { label: 'Tới bước Giá', any: editorStep(3), fix: 'Mở bước này là có sẵn các bước pha viết từ danh sách nguyên liệu, người dùng chỉ đọc và sửa.' },
      { label: 'Tới bước Kiểm tra', any: editorStep(4), fix: 'Bước Giá không bắt buộc: cho nút Bỏ qua nổi ngang nút Tiếp tục.' },
      { label: 'Lưu được công thức', any: [{ page: /^\/recipes\/:ma\/edit$/ }, { page: /^\/recipes\/:ma$/, seen: '#gui-duyet' }], fix: 'Cho lưu nháp dù còn thiếu, và liệt kê đúng những mục còn thiếu kèm nút tới từng mục.' },
    ],
  },
  {
    key: 'phan-tich-nhan', label: 'Phân tích nhãn', page: '/giai-ma-nhan',
    steps: [
      { label: 'Mở trang phân tích hoặc dán nhãn ở trang chủ', any: [{ page: /^\/giai-ma-nhan$/ }, { submit: '.label-paste' }], fix: '' },
      { label: 'Bấm Phân tích', any: [{ submit: '.analyze-form, .label-paste' }], fix: 'Người dùng chưa biết dán gì vào: đưa nút Quét từ ảnh nhãn và một nhãn mẫu bấm là chạy lên đầu trang.' },
      { label: 'Thấy kết quả', any: [{ page: /^\/giai-ma-nhan$/, seen: '#ket-qua.analyze-result' }], fix: 'Kết quả chỉ dành cho người đã đăng nhập, nên phần lớn dừng ở hộp đăng nhập. Hộp đã báo trước số chất đáng chú ý, nên thử nêu thêm loại da nào hợp nhất, mời xem nhãn mẫu trước để thấy đáng đăng nhập, và báo sớm khi hết lượt hoặc danh sách không đọc được.' },
    ],
  },
  {
    key: 'khoa-hoc', label: 'Học khoá miễn phí', page: '/khoa-hoc',
    steps: [
      { label: 'Mở trang khoá học hoặc một bài', any: [{ page: /^\/khoa-hoc(\/|$)/ }], fix: '' },
      { label: 'Mở một bài học', any: [{ page: /^\/khoa-hoc\/./ }], fix: 'Người xem đọc phần đầu trang mà chưa thấy khoá này dành cho mình: đưa nhóm người học lên trên danh sách bài và rút ngắn lời giới thiệu.' },
      { label: 'Học xong một bài', any: [{ submit: '.lesson-done' }], fix: 'Bài đang dài hoặc việc thực hành khó: xem người đọc dừng ở mục nào của bài đó, cắt bớt, và cho đánh dấu xong khi chưa làm thực hành.' },
    ],
  },
  {
    key: 'phong-pha-che', label: 'Pha chế trong phòng lab', page: '/lab',
    steps: [
      { label: 'Mở phòng pha chế', any: [{ page: /^\/lab$/ }], fix: '' },
      { label: 'Có nguyên liệu đầu tiên', any: [{ page: /^\/lab$/, seen: '.lab-rows tbody tr' }], fix: 'Bảng trống làm người mới bối rối: mở sẵn một công thức mẫu đơn giản để sửa trực tiếp, hoặc đặt hai nút lớn Từ mẫu và Từ đầu.' },
      { label: 'Đủ 100%', any: [{ page: /^\/lab$/, seen: '.total-meter.ok' }], fix: 'Tự bù phần còn thiếu bằng nước ngay khi thêm nguyên liệu, thay vì đợi người dùng bấm nút Điền đủ 100%.' },
      { label: 'Lưu, xuất phiếu hoặc đặt làm', any: [{ page: /^\/lab\/(phieu|dat-lam)$/ }, { page: /^\/recipes\/(new|dong-gop)$/ }], fix: 'Làm xong mà không biết để làm gì tiếp: đặt một nút chính duy nhất ở cuối bảng, các nút khác gom vào mục Thêm.' },
    ],
  },
  {
    key: 'lam-theo', label: 'Làm theo một công thức', page: '/recipes/:ma',
    steps: [
      { label: 'Mở một công thức', any: [{ page: /^\/recipes\/:ma$/ }], fix: '' },
      { label: 'Mở phần làm từng bước, đi chợ hoặc phiếu', any: [{ page: /^\/recipes\/:ma\/(make|mua|print|bo-kit|dat-lam)$/ }], fix: 'Đặt nút Làm công thức này cố định ở cuối màn hình điện thoại, và cho xem trước phần đi chợ khi chưa đăng nhập.' },
      { label: 'Ghi mẻ đã làm', any: [{ page: /^\/my\/batches(\/:ma)?$/ }], fix: 'Cuối phần làm từng bước cho ghi mẻ bằng một nút, các chi tiết pH, mùi, màu để điền sau.' },
    ],
  },
  {
    key: 'mua', label: 'Mua bộ kit, đặt làm', page: '/kits/:ma',
    steps: [
      { label: 'Mở trang đặt mua', any: [{ page: /^\/(kits\/:ma(\/mua)?|lab\/dat-lam|mau-cong-thuc\/:ma\/dat-lam|recipes\/:ma\/(bo-kit|dat-lam))$/ }], fix: '' },
      { label: 'Tạo được đơn', any: [{ page: /^\/cua-toi\/don-hang\/:ma$/ }, { seen: '.pay-gate' }], fix: 'Cho thấy tổng tiền và ngày giao trước khi hỏi địa chỉ, bỏ bớt ô không cần, nhớ địa chỉ của lần trước.' },
      { label: 'Trả tiền xong', any: [{ seen: '.pay-success' }], fix: 'Đặt nút Mở ứng dụng ngân hàng cạnh mã QR trên điện thoại, và nói rõ bao lâu thì tiền được xác nhận.' },
    ],
  },
  {
    key: 'nhan-cong-thuc', label: 'Nhận công thức miễn phí', page: '/dat-cong-thuc-mien-phi',
    steps: [
      { label: 'Mở trang', any: [{ page: /^\/dat-cong-thuc-mien-phi$/ }], fix: '' },
      { label: 'Chọn nhu cầu', any: [{ seen: '.cp-form[data-step="hoi"]' }, { seen: '.cp-form[data-step="dien"]' }], fix: 'Lời đầu trang chưa khớp với bài đăng vừa xem: thêm ?nhom=da, ?nhom=hoc hoặc ?nhom=spa vào liên kết để trang mở đúng câu hỏi, và viết lại tiêu đề theo lời trong video.' },
      { label: 'Tới bước điền email', any: [{ seen: '.cp-form[data-step="dien"]' }], fix: 'Bỏ bớt một câu hỏi, giữ lại câu nào làm đổi công thức đưa ra.' },
      { label: 'Điền xong email', any: [{ seen: '.cp-form[data-step="ma"]' }, { seen: '.cp-result' }], fix: 'Người dùng ngại để lại email: cho thấy thêm vài dòng của công thức ngay trên ô email, và nói rõ email chỉ dùng để mở và giữ công thức.' },
      { label: 'Xác nhận email, xem công thức', any: [{ seen: '.cp-result' }], fix: 'Xem thư mã có tới chậm hay rơi vào mục Spam, và hạn mức gửi thư mỗi giờ của Supabase, mỗi ngày của Resend còn đủ không.' },
      { label: 'Mở gói Pro', any: [{ page: /^\/dat-cong-thuc-mien-phi$/, seen: '.pro-dialog[open]' }], fix: 'Lợi ích ở thẻ Pro chưa đúng nhu cầu của nhóm này: đổi ba dòng trong nextStep (lib/campaign.ts) và so lại sau 100 lượt.' },
    ],
  },
  {
    key: 'nang-cap', label: 'Nâng cấp gói', page: '/nang-cap',
    steps: [
      { label: 'Xem các gói', any: [{ page: /^\/nang-cap$/ }, { seen: '.pro-dialog[open]' }], fix: '' },
      { label: 'Hiện mã thanh toán', any: [{ page: /^\/nang-cap$/, seen: '.pay-gate' }, { seen: '.pro-dialog[open] .pay-gate' }], fix: 'Người dùng chưa thấy đáng tiền: nêu đúng một lợi ích của tính năng họ vừa bấm, đưa ví dụ kết quả thật, bớt cột so sánh.' },
      { label: 'Trả tiền xong', any: [{ page: /^\/nang-cap$/, seen: '.pay-success' }, { seen: '.pro-dialog[open] .pay-success' }], fix: 'Đặt nút Mở ứng dụng ngân hàng cạnh mã QR trên điện thoại, và nói rõ bao lâu thì tiền được xác nhận.' },
    ],
  },
]

/**
 * Các bước mới tới, theo dạng "việc:số bước". done: số bước đã đếm của từng việc trong lượt ghé này.
 * Việc phải bắt đầu từ bước đầu; tới thẳng một bước sau thì các bước ở giữa cũng coi như đã qua.
 */
export function goalHits(page: string, done: Record<string, number>, seen: (selector: string) => boolean, submitted?: (selector: string) => boolean): string[] {
  const out: string[] = []
  for (const g of GOALS) {
    const from = done[g.key] ?? 0
    const match = (s: Sign) => (!s.page || s.page.test(page)) && (!s.seen || seen(s.seen)) && (!s.submit || !!submitted?.(s.submit))
    let to = from
    for (let i = from; i < g.steps.length; i++) {
      if (from === 0 && to === 0 && i > 0) break
      if (g.steps[i].any.some(match)) to = i + 1
    }
    for (let i = from; i < to; i++) out.push(`${g.key}:${i + 1}`)
    if (to > from) done[g.key] = to
  }
  return out
}
