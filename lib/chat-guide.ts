/**
 * Trợ lý giới thiệu trang (components/chat): mọi câu trả lời đều soạn sẵn ở đây, không gọi dịch vụ AI nào,
 * nên không tốn phí theo lượt hỏi, không bịa tính năng và câu người dùng gõ không rời trình duyệt.
 * Con số của các gói lấy từ lib/plans.ts. Giá tiền không ghi ở đây vì ban quản trị đổi được, chỉ dẫn tới trang Các gói và giá.
 * Kiểm thử: node scripts/check-chat-guide.mts
 */
import type { TopicKey } from './chat-pages.ts'
import type { MarketOpen } from './features.ts'
import { requiresLogin } from './login-gate.ts'
import { PLAN_CAPS as C, PRO_RECIPES } from './plans.ts'
import { foldVi } from './search.ts'

export type ChatLink = { href: string; label: string }
export type Topic = {
  /** câu hỏi, cũng là chữ trên nút gợi ý */
  ask: string
  /** mỗi phần tử là một đoạn */
  say: (m: MarketOpen) => string[]
  links: (m: MarketOpen) => ChatLink[]
  /** câu hỏi gợi ý tiếp theo */
  next: string[]
  /** cụm từ nhận ra câu hỏi, viết không dấu */
  keys: string[]
  /** gõ kèm tên một thứ cụ thể thì mời tìm ngay thứ đó ở trang này */
  find?: 'recipe' | 'ingredient'
}

const kitOpen = (m: MarketOpen) => m.kits || m.kit_shop

export const TOPICS: Record<string, Topic> = {
  'tong-quan': {
    ask: 'Trang này làm được gì?',
    say: () => [
      'OpenCosmetic là thư viện công thức mỹ phẩm mở: bạn lấy công thức về và tự pha tại nhà.',
      'Bạn cũng tra được nguyên liệu, phân tích nhãn mỹ phẩm đang dùng, tìm chất hợp với da mình và thử công thức trước khi pha thật.',
    ],
    links: () => [{ href: '/', label: 'Xem công thức' }, { href: '/giai-ma-nhan', label: 'Phân tích một nhãn' }],
    next: ['nguoi-moi', 'phan-tich-nhan', 'mien-phi'],
    keys: ['trang nay', 'web nay', 'trang web', 'website', 'app nay', 'lam duoc gi', 'co nhung gi', 'co gi', 'tinh nang', 'chuc nang cua trang', 'gioi thieu', 'opencosmetic', 'opencometic', 'huong dan su dung', 'cach dung trang'],
  },
  'nguoi-moi': {
    ask: 'Tôi mới bắt đầu thì làm gì trước?',
    say: () => [
      'Đọc trang Bắt đầu từ đây để nắm vệ sinh, bảo quản và pH, rồi học khoá miễn phí 12 bài. Khoá đi từ đọc nhãn tới hai mẻ đầu tiên là son dưỡng và toner.',
      'Muốn pha ngay thì lọc công thức theo độ khó và chọn mức dễ.',
    ],
    links: () => [{ href: '/guide', label: 'Bắt đầu từ đây' }, { href: '/khoa-hoc', label: 'Khoá học miễn phí' }],
    next: ['dung-cu', 'tim-cong-thuc', 'an-toan'],
    keys: ['moi bat dau', 'nguoi moi', 'bat dau tu dau', 'bat dau', 'chua biet gi', 'chua tung', 'khoa hoc', 'hoc', 'bai hoc', 'day pha', 'lan dau'],
  },
  'tim-cong-thuc': {
    ask: 'Tìm công thức thế nào?',
    say: () => [
      'Ở trang chủ, bạn gõ tên sản phẩm hoặc nguyên liệu, rồi lọc theo nhóm, loại da và độ khó.',
      'Khách xem được thành phần, tỷ lệ phần trăm, các bước và cảnh báo của mọi công thức mở. Đăng nhập miễn phí thì quy đổi ra số gam theo cỡ mẻ và lưu lại được.',
    ],
    links: () => [{ href: '/', label: 'Tìm công thức' }, { href: '/mau-cong-thuc', label: 'Mẫu theo loại sản phẩm' }],
    next: ['lam-theo', 'chinh-cong-thuc', 'cong-thuc-pro'],
    keys: ['cong thuc', 'tim cong thuc', 'cach lam', 'cach pha', 'mau cong thuc', 'loc cong thuc', 'recipe'],
    find: 'recipe',
  },
  'lam-theo': {
    ask: 'Làm theo một công thức ra sao?',
    say: () => [
      'Mở công thức, chọn cỡ mẻ để trang tính số gam từng chất, rồi bấm làm từng bước để đi lần lượt, có hẹn giờ. Bạn cũng in được phiếu pha chế và nhãn chai.',
      'Làm xong, ghi mẻ vào Nhật ký mẻ để theo dõi pH, mùi, màu theo tuần. Các phần này cần đăng nhập, miễn phí.',
    ],
    links: () => [{ href: '/', label: 'Chọn một công thức' }, { href: '/my/batches', label: 'Nhật ký mẻ' }],
    next: ['dung-cu', 'mua-nguyen-lieu', 'an-toan'],
    keys: ['lam theo', 'tung buoc', 'quy doi', 'so gam', 'gam', 'khoi luong', 'co me', 'phieu pha che', 'in nhan', 'nhan chai', 'nhat ky', 'nhat ky me', 'tai cong thuc', 'tai ve', 'in cong thuc'],
  },
  'phong-pha-che': {
    ask: 'Phòng pha chế là gì?',
    say: () => [
      'Đây là nơi thử công thức trên màn hình trước khi pha thật. Bạn thêm nguyên liệu, đổi tỷ lệ, trang báo ngay độ hợp da, pH và cảnh báo.',
      'Dùng được luôn, không cần tài khoản. Đăng nhập khi muốn lưu hoặc xuất phiếu.',
    ],
    links: () => [{ href: '/lab', label: 'Mở Phòng pha chế' }],
    next: ['tao-cong-thuc', 'chinh-cong-thuc', 'an-toan'],
    keys: ['phong pha che', 'pha che', 'lab', 'thu cong thuc', 'thu ty le', 'mo phong', 'pha thu'],
  },
  'tao-cong-thuc': {
    ask: 'Tạo công thức của riêng tôi?',
    say: () => [
      'Trang Tạo công thức dẫn bạn từ chọn nguyên liệu, tính đủ 100%, viết các bước tới tính giá vốn. Bản nháp chỉ mình bạn xem.',
      `Muốn chia sẻ thì gửi duyệt. Người kiểm duyệt đọc xong công thức mới hiện công khai. Gói Miễn phí gửi duyệt ${C.reviews.free} lần mỗi ngày.`,
    ],
    links: () => [{ href: '/recipes/new', label: 'Tạo công thức' }, { href: '/nen', label: 'Chọn dạng nền trước' }],
    next: ['phong-pha-che', 'chinh-cong-thuc', 'cong-dong'],
    keys: ['tao cong thuc', 'viet cong thuc', 'soan cong thuc', 'cong thuc cua toi', 'cong thuc rieng', 'dong gop', 'dang cong thuc', 'gui duyet', 'duyet', 'chia se cong thuc', 'dang nen', 'gia von'],
  },
  'chinh-cong-thuc': {
    ask: 'Chỉnh công thức cho tốt hơn?',
    say: () => [
      'Trang Tối ưu của mỗi công thức chỉ ra chỗ nên sửa, như chất ngoài khoảng dùng hay pH chưa hợp. Gói Miễn phí xem được phân tích, gói Pro có gợi ý và áp dụng một chạm.',
      'Bạn cũng mở được công thức trong Phòng pha chế để tự đổi, bản gốc giữ nguyên.',
    ],
    links: () => [{ href: '/', label: 'Chọn công thức để chỉnh' }, { href: '/lab', label: 'Mở Phòng pha chế' }],
    next: ['phong-pha-che', 'goi-pro', 'da-cua-toi'],
    keys: ['toi uu', 'chinh cong thuc', 'sua cong thuc', 'thay the', 'cai thien', 'tot hon', 'doi ty le'],
  },
  'nguyen-lieu': {
    ask: 'Tra một nguyên liệu ở đâu?',
    say: () => [
      'Thư viện nguyên liệu cho biết chất đó để làm gì, dùng bao nhiêu, hợp da nào và giới hạn ở từng khu vực. Bạn gõ tên hoặc gõ công dụng, ví dụ “dưỡng ẩm”, đều tìm được.',
      'Chất nào có nghiên cứu phù hợp thì kèm điểm bằng chứng và nguồn.',
    ],
    links: () => [{ href: '/ingredients', label: 'Thư viện nguyên liệu' }, { href: '/ingredients/compare', label: 'So sánh nguyên liệu' }, { href: '/nhom-nguyen-lieu', label: 'Tra theo nhóm' }],
    next: ['da-cua-toi', 'phan-tich-nhan', 'mua-nguyen-lieu'],
    keys: ['nguyen lieu', 'hoat chat', 'thanh phan', 'inci', 'chat nay', 'la chat gi', 'tac dung', 'lieu dung', 'nong do', 'bang chung', 'nghien cuu', 'so sanh nguyen lieu', 'tinh dau', 'dau nen'],
    find: 'ingredient',
  },
  'phan-tich-nhan': {
    ask: 'Phân tích nhãn mỹ phẩm thế nào?',
    say: () => [
      'Dán bảng thành phần hoặc quét từ ảnh chụp nhãn. Trang ước lượng tỷ lệ từng chất, tìm chất cấm, chất dễ gây dị ứng và chấm độ hợp với 5 loại da.',
      `Nhãn mẫu xem được ngay. Nhãn của bạn cần đăng nhập, miễn phí ${C.labels.free} nhãn mỗi ngày.`,
    ],
    links: () => [{ href: '/giai-ma-nhan', label: 'Phân tích một nhãn' }, { href: '/giai-ma-nhan/danh-muc', label: 'Tra một tên INCI' }],
    next: ['da-cua-toi', 'nguyen-lieu', 'an-toan'],
    keys: ['phan tich nhan', 'phan tich', 'doc nhan', 'nhan my pham', 'giai ma', 'bang thanh phan', 'quet anh', 'quet nhan', 'chup nhan', 'chup anh', 'chat cam', 'san pham dang dung', 'kiem tra my pham', 'kiem tra san pham'],
  },
  'da-cua-toi': {
    ask: 'Chất nào hợp với da tôi?',
    say: () => [
      'Chọn loại da và vấn đề da ở trang Hợp với làn da, trang xếp hạng nguyên liệu và gợi ý công thức cho bạn. Không cần tài khoản.',
      `Đăng nhập thì lưu được hồ sơ da (${C.skin.free} hồ sơ ở gói Miễn phí) để mọi công thức tự chấm độ hợp.`,
    ],
    links: () => [{ href: '/skin-match', label: 'Hợp với làn da' }, { href: '/my/skin', label: 'Hồ sơ da của tôi' }],
    next: ['nguyen-lieu', 'tim-cong-thuc', 'an-toan'],
    keys: ['da toi', 'loai da', 'lan da', 'hop da', 'hop voi da', 'ho so da', 'da dau', 'da kho', 'da nhay cam', 'da hon hop', 'da mun', 'tri mun', 'mun', 'nam', 'tan nhang', 'lao hoa', 'duong am', 'duong trang', 'lam sang', 'tham'],
  },
  'an-toan': {
    ask: 'Tự pha có an toàn không?',
    say: () => [
      'Công thức trên trang chưa qua kiểm nghiệm vi sinh hay độ ổn định, nên bạn hãy đọc phần cảnh báo ở từng công thức, giữ dụng cụ sạch và thử trên một vùng da nhỏ trước. Cảnh báo an toàn miễn phí ở mọi gói.',
      'Đang mang thai, cho con bú, dị ứng hay đang điều trị da thì hỏi bác sĩ trước khi dùng. Tôi chỉ giải thích cách dùng trang, không tư vấn y tế.',
    ],
    links: () => [{ href: '/guide', label: 'Vệ sinh, bảo quản, pH' }, { href: '/transparency', label: 'Công thức được duyệt ra sao' }],
    next: ['nguoi-moi', 'phan-tich-nhan', 'phap-ly'],
    keys: ['an toan', 'nguy hiem', 'canh bao', 'kich ung', 'di ung', 'mang thai', 'ba bau', 'cho con bu', 'tre em', 'em be', 'bac si', 'tac hai', 'tac dung phu', 'bao quan', 'moc', 'han dung', 'doc hai', 'kiem duyet', 'bong rat', 'ngua', 'do rat'],
  },
  'dung-cu': {
    ask: 'Cần dụng cụ gì?',
    say: () => ['Trang Dụng cụ và thao tác liệt kê dụng cụ cần có, cách dùng và thứ tự các pha. Bạn có thể ghi dụng cụ mình đang có vào tài khoản.'],
    links: () => [{ href: '/equipment', label: 'Dụng cụ và thao tác' }],
    next: ['nguoi-moi', 'mua-nguyen-lieu', 'an-toan'],
    keys: ['dung cu', 'thiet bi', 'may khuay', 'may danh', 'can tieu ly', 'giay do ph', 'thao tac', 'ky thuat'],
  },
  'mua-nguyen-lieu': {
    ask: 'Mua nguyên liệu ở đâu?',
    say: (m) => [
      'Giỏ đi chợ gộp nguyên liệu của nhiều công thức thành một danh sách và trừ phần bạn đã có trong Tủ nguyên liệu.',
      kitOpen(m) ? 'Công thức nào có bộ kit thì có nút mua bộ kit ngay trên trang công thức.' : 'Bộ kit đóng sẵn theo công thức chưa mở bán.',
    ],
    links: (m) => [
      { href: '/shopping', label: 'Giỏ đi chợ' },
      { href: '/my/pantry', label: 'Tủ nguyên liệu' },
      ...(m.suppliers ? [{ href: '/suppliers', label: 'Nơi bán' }] : []),
      ...(m.kits ? [{ href: '/kits', label: 'Bộ kit' }] : []),
    ],
    next: ['lam-theo', 'dat-lam', 'dung-cu'],
    keys: ['mua', 'mua nguyen lieu', 'mua o dau', 'di cho', 'gio hang', 'gio di cho', 'bo kit', 'kit', 'noi ban', 'cua hang', 'shopee', 'lazada', 'tu nguyen lieu', 'ship', 'giao hang'],
  },
  'dat-lam': {
    ask: 'Có nhận làm sẵn sản phẩm không?',
    say: (m) => (m.made
      ? ['Có. Mở công thức bạn thích rồi bấm Đặt làm sẵn để xem giá và chọn khối lượng.']
      : ['Hiện trang chưa nhận đơn đặt làm sẵn. Bạn có thể tự pha theo công thức mở, có hướng dẫn từng bước.']),
    links: (m) => (m.orders ? [{ href: '/', label: 'Chọn công thức' }, { href: '/cua-toi/don-hang', label: 'Đơn đã mua' }] : [{ href: '/', label: 'Chọn công thức' }]),
    next: ['mua-nguyen-lieu', 'lam-theo', 'goi-pro'],
    keys: ['dat lam', 'lam san', 'dat hang', 'gia cong', 'mua san pham', 'don hang', 'don cua toi', 'thanh pham'],
  },
  'mien-phi': {
    ask: 'Dùng có mất tiền không?',
    say: () => [
      'Gói Miễn phí có mọi công thức mở, Phòng pha chế, thư viện nguyên liệu, khoá học và đủ cảnh báo an toàn.',
      `Mỗi ngày bạn phân tích được ${C.labels.free} nhãn. Cần nhiều hơn thì xem gói Pro.`,
    ],
    links: () => [{ href: '/nang-cap', label: 'So sánh các gói' }],
    next: ['goi-pro', 'dang-nhap', 'nguoi-moi'],
    keys: ['mien phi', 'mat tien', 'mat phi', 'ton tien', 'ton phi', 'co phi', 'free', 'tra tien', 'tra phi'],
  },
  'goi-pro': {
    ask: 'Gói Pro có gì hơn?',
    say: (m) => [
      `Pro có ${PRO_RECIPES} Công thức Pro, tối ưu công thức một chạm, ${C.labels.pro} lượt phân tích nhãn mỗi ngày, kiểm tra pháp lý từng công thức và ${C.skin.pro} hồ sơ da.`,
      ...(m.shops ? ['Business gồm mọi quyền của Pro, thêm khuyến mãi, tiếp thị liên kết và báo cáo cho người bán hàng.'] : []),
      'Bạn trả bằng chuyển khoản, gói không tự gia hạn. Hết hạn thì công thức, hồ sơ da và nhật ký mẻ vẫn còn.',
    ],
    links: () => [{ href: '/nang-cap', label: 'Các gói và giá' }, { href: '/?tab=pro', label: 'Xem Công thức Pro' }],
    next: ['cong-thuc-pro', 'mien-phi', 'ban-hang'],
    keys: ['goi pro', 'pro', 'business', 'nang cap', 'gia bao nhieu', 'bao nhieu tien', 'gia goi', 'bang gia', 'premium', 'thanh toan', 'chuyen khoan', 'gia han', 'huy goi', 'cac goi', 'khuyen mai', 'ma giam gia'],
  },
  'cong-thuc-pro': {
    ask: 'Công thức Pro khác gì công thức mở?',
    say: () => [
      `Công thức mở ai cũng xem được trọn vẹn. ${PRO_RECIPES} Công thức Pro là công thức ý tưởng cho khí hậu Việt Nam, xếp theo loại sản phẩm; gói Miễn phí xem tên và tóm tắt, gói Pro xem khoảng phần trăm và cách làm.`,
    ],
    links: () => [{ href: '/?tab=pro', label: 'Xem Công thức Pro' }, { href: '/nang-cap', label: 'Các gói và giá' }],
    next: ['goi-pro', 'tim-cong-thuc', 'chinh-cong-thuc'],
    keys: ['cong thuc pro', 'cong thuc mo', 'khac gi', 'doc quyen', 'thiet ke rieng'],
  },
  'phap-ly': {
    ask: 'Muốn bán thì cần giấy tờ gì?',
    say: () => [
      'Trang Quy định pháp lý tóm tắt luật mỹ phẩm ở 6 khu vực và mức tối đa của các chất bị giới hạn. Gói Pro kiểm tra được từng công thức.',
      `Hồ sơ PIF giúp bạn gom giấy tờ sản phẩm và chỉ ra việc còn thiếu. Lập hồ sơ cần gói Pro, tới ${C.pif.pro} hồ sơ. Đây là công cụ chuẩn bị, bạn vẫn phải tự làm thủ tục với cơ quan quản lý.`,
    ],
    links: () => [{ href: '/legal', label: 'Quy định pháp lý' }, { href: '/my/pif', label: 'Hồ sơ PIF' }],
    next: ['ban-hang', 'goi-pro', 'an-toan'],
    keys: ['phap ly', 'phap luat', 'luat', 'quy dinh', 'giay to', 'cong bo', 'giay phep kinh doanh', 'pif', 'ho so san pham', 'muon ban', 'duoc phep ban', 'eu', 'asean'],
  },
  'ban-hang': {
    ask: 'Tôi bán được gì trên trang?',
    say: (m) => [
      `Gói Pro đăng bán được ${C.kits.pro} bộ kit cùng lúc và có trang riêng dạng @ten.`,
      ...(m.shops ? ['Business bán bộ kit không giới hạn, có mã giảm giá riêng và người tiếp thị bán giúp, hoa hồng tự tính.'] : []),
    ],
    links: () => [{ href: '/nang-cap', label: 'Các gói và giá' }, { href: '/my/trang-rieng', label: 'Trang riêng' }],
    next: ['phap-ly', 'goi-pro', 'tao-cong-thuc'],
    keys: ['ban hang', 'ban bo kit', 'mo cua hang', 'kinh doanh', 'kiem tien', 'hoa hong', 'tiep thi', 'affiliate', 'gioi thieu ban be', 'trang rieng', 'spa'],
  },
  'cong-dong': {
    ask: 'Hỏi người khác ở đâu?',
    say: () => ['Diễn đàn là nơi hỏi đáp và chia sẻ kinh nghiệm. Ai cũng đọc được, đăng bài và trả lời thì cần đăng nhập. Dưới mỗi công thức cũng có phần đánh giá và bình luận.'],
    links: () => [{ href: '/community', label: 'Vào Diễn đàn' }, { href: '/blog', label: 'Đọc blog' }],
    next: ['tao-cong-thuc', 'dang-nhap', 'nguoi-moi'],
    keys: ['dien dan', 'cong dong', 'hoi nguoi khac', 'hoi dap', 'binh luan', 'danh gia', 'dang bai', 'blog', 'lien he', 'ho tro', 'nhan vien', 'nguoi that', 'gap ai', 'bao loi', 'gop y', 'admin'],
  },
  'dang-nhap': {
    ask: 'Có cần tài khoản không?',
    say: () => [
      'Xem công thức, tra nguyên liệu, học và dùng Phòng pha chế thì không cần. Tài khoản miễn phí để quy đổi gam, lưu công thức, phân tích nhãn và ghi nhật ký mẻ.',
      'Bạn đăng nhập qua email, không cần mật khẩu. Xoá tài khoản hoặc tải dữ liệu về lúc nào cũng được.',
    ],
    links: () => [{ href: '/my', label: 'Trang Của tôi' }, { href: '/my/account', label: 'Tài khoản và bảo mật' }],
    next: ['mien-phi', 'nguoi-moi', 'goi-pro'],
    keys: ['dang nhap', 'dang ky', 'tai khoan', 'mat khau', 'xoa tai khoan', 'email', 'khong vao duoc', 'dang xuat', 'du lieu cua toi', 'doi ten', 'ten hien thi', 'bao mat', 'rieng tu'],
  },
  'giay-phep': {
    ask: 'Lấy công thức về dùng có được không?',
    say: () => ['Được, kể cả để kinh doanh. Công thức mở theo giấy phép CC BY-SA 4.0: bạn ghi nguồn và chia sẻ bản sửa lại theo cùng giấy phép. Công thức Pro không thuộc phần này.'],
    links: () => [{ href: '/about', label: 'Giới thiệu và giấy phép' }],
    next: ['tim-cong-thuc', 'phap-ly', 'tao-cong-thuc'],
    keys: ['giay phep', 'ban quyen', 'cc by', 'nguon mo', 'sao chep', 'duoc phep dung', 'lay ve'],
  },
}

/** Trang cần tài khoản: khách bấm thì hộp đăng nhập mở tại chỗ */
export const needsAccount = (href: string) => { const p = href.split(/[?#]/)[0]; return requiresLogin(p) || /^\/(my|cua-toi)(\/|$)/.test(p) }

const words = (s: string) => foldVi(s).replace(/[^a-z0-9]+/g, ' ').trim()
/** Chữ đệm trong câu hỏi, không phải tên thứ cần tìm */
const FILLER = new Set(('toi minh ban em anh chi ad shop cho xin hoi muon can co khong the nao la gi o lam sao cach dung de duoc bi va voi hay hoac ve cua nay kia mot cac nhung nhu bao nhieu ' +
  'tim xem tra giup chi loai chat tac loi hai ma nha nhe a oi luu khi vao ra san pham nguyen lieu cong thuc hoat thanh phan ty le dung pha tu recipe trang web').split(' '))
/** Tên sản phẩm hoặc nguyên liệu trong câu, giữ nguyên dấu; không rõ thì chuỗi trống */
export function subjectOf(q: string): string {
  const all = q.replace(/[?!.,;:"“”()]+/g, ' ').replace(/(^|\s)(ở\s+|o\s+)?(đâu|o\s+dau)(?=\s|$)/gi, ' ').trim().split(/\s+/).filter(Boolean)
  const real = (w: string) => { const f = words(w); return !!f && !FILLER.has(f) }
  const from = all.findIndex(real)
  if (from < 0) return ''
  // Bỏ chữ đệm ở hai đầu, giữ chữ ở giữa: “cho tôi công thức kem chống nắng” còn “kem chống nắng”
  const out = all.slice(from, all.findLastIndex(real) + 1)
  return out.length <= 5 ? out.join(' ') : ''
}

/** Các chủ đề khớp câu hỏi, khớp nhất đứng đầu. Cụm dài đáng tin hơn chữ lẻ nên được cộng nhiều hơn; gõ lại đúng câu gợi ý thì ra chính câu đó. */
export function matchTopics(q: string): TopicKey[] {
  const text = ` ${words(q)} `
  return Object.entries(TOPICS)
    .map(([key, t]) => ({ key, n: t.keys.reduce((sum, k) => sum + (text.includes(` ${k} `) ? k.split(' ').length ** 2 : 0), text === ` ${words(t.ask)} ` ? 1000 : 0) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.key)
}

export type Reply = { say: string[]; links: ChatLink[]; next: TopicKey[] }
const findRecipe = (s: string): ChatLink => ({ href: `/?q=${encodeURIComponent(s)}`, label: `Tìm công thức “${s}”` })
const findIngredient = (s: string): ChatLink => ({ href: `/ingredients?q=${encodeURIComponent(s)}`, label: `Tìm nguyên liệu “${s}”` })

export function topicReply(key: TopicKey, market: MarketOpen): Reply {
  const t = TOPICS[key]
  return { say: t.say(market), links: t.links(market), next: t.next }
}
/** Trả lời câu gõ tự do. Không khớp chủ đề nào thì nói rõ là không biết và chỉ chỗ tìm, không đoán. */
export function answer(q: string, market: MarketOpen): Reply {
  const [best, second] = matchTopics(q)
  const s = subjectOf(q)
  if (best) {
    const r = topicReply(best, market)
    const find = TOPICS[best].find
    if (find && s) r.links = [find === 'recipe' ? findRecipe(s) : findIngredient(s), ...r.links.slice(1)]
    return second ? { ...r, next: [...new Set([second, ...r.next])].slice(0, 3) } : r
  }
  if (/^(xin )?(chao|hello|hi|alo|hey)\b/.test(words(q))) return { say: ['Chào bạn. Tôi giải thích các tính năng của trang và chỉ bạn tới đúng chỗ. Bạn muốn làm gì?'], links: [], next: ['tong-quan', 'nguoi-moi', 'phan-tich-nhan'] }
  if (/^(cam on|thanks|thank you|ok|oke|okay)\b/.test(words(q))) return { say: ['Không có gì. Cần gì bạn cứ hỏi tiếp nhé.'], links: [], next: ['tim-cong-thuc', 'nguyen-lieu', 'cong-dong'] }
  return s
    ? { say: [`Tôi chỉ trả lời được về cách dùng trang. Nếu “${s}” là một sản phẩm hay nguyên liệu, bạn tìm ngay ở đây. Câu hỏi khác thì hỏi trên Diễn đàn.`], links: [...(/ (la gi|de lam gi)( |$)/.test(` ${words(q)}`) ? [findIngredient(s), findRecipe(s)] : [findRecipe(s), findIngredient(s)]), { href: '/community', label: 'Hỏi trên Diễn đàn' }], next: ['tong-quan', 'nguoi-moi', 'mien-phi'] }
    : { say: ['Tôi chưa hiểu câu này. Tôi chỉ trả lời được về cách dùng trang; bạn chọn một câu bên dưới, hoặc hỏi trên Diễn đàn.'], links: [{ href: '/community', label: 'Hỏi trên Diễn đàn' }], next: ['tong-quan', 'nguoi-moi', 'mien-phi'] }
}
