/**
 * Mẫu hồ sơ công thức theo loại sản phẩm (trang Xưởng → Mẫu công thức).
 *
 * Mỗi mẫu là một khung tài liệu điền sẵn gợi ý, theo cùng một bố cục:
 *   1. Khí hậu (mặc định Việt Nam: nóng ẩm, 28–38 °C, độ ẩm 70–90 %)
 *   2. Hành vi khi dùng (vùng bôi, lưu hay rửa, tần suất, cách lấy sản phẩm)
 *   3. Điều kiện nên dùng / không nên dùng
 *   4. Khoảng % từng pha (A, B, C…), % hoạt chất, % chất bảo quản, khoảng pH
 *   5. Cách làm mẫu, dụng cụ nên dùng
 *   6. Kiểm độ ổn định (bộ lọ R/C/H/F/L của Nhật ký mẻ) và kiểm vi sinh
 * Con số là khoảng thường gặp trong pha chế thủ công và tài liệu nhà cung cấp, không phải giới hạn pháp lý;
 * giới hạn từng chất vẫn theo thư viện nguyên liệu và trang Quy định.
 *
 * File này không import giá trị nào để kiểm thử chạy thẳng bằng Node (scripts/check-formula-templates.mts).
 */
import type { SampleCode } from './stability'

export type TemplatePhase = {
  code: string
  name: string
  min: number
  max: number
  /** nhiệt độ pha (°C), nếu cần đun */
  temp?: [number, number]
  /** gồm những gì */
  holds: string
}
export type Range = { min: number; max: number; note: string }
export type FormulaTemplate = {
  slug: string
  name: string
  /** nhóm hiển thị */
  group: 'skin' | 'body' | 'clean' | 'hair' | 'special'
  productType: 'leave_on' | 'rinse_off'
  /** sản phẩm có nước (cần bảo quản, cần đo pH) */
  water: boolean
  summary: string
  level: 'Dễ' | 'Trung bình' | 'Nâng cao'
  /** không khuyến nghị tự làm: chỉ hiện lý do và cảnh báo, không có công thức khởi điểm */
  notRecommended?: string
  climate: string[]
  usage: string[]
  goodFor: string[]
  avoid: string[]
  phases: TemplatePhase[]
  active: Range
  preservative: Range
  ph: [number, number] | null
  phNote: string
  steps: string[]
  /** mã dụng cụ trong bảng equipment */
  tools: string[]
  /** dụng cụ thêm (không có trong bảng equipment) */
  extraTools?: string[]
  stability: { codes: SampleCode[]; watch: string[] }
  micro: string[]
  /** hạn dùng sau mở nắp gợi ý (tháng) và bao bì */
  pao: number
  packaging: string
  /** công thức khởi điểm để mở trong phòng pha chế; nước (ing_aqua) lấy phần còn lại */
  starter: { id: string; pct: number }[]
}

export const TEMPLATE_GROUPS: Record<FormulaTemplate['group'], string> = {
  skin: 'Chăm sóc da mặt',
  body: 'Cơ thể và môi',
  clean: 'Làm sạch',
  hair: 'Tóc',
  special: 'Cần cân nhắc',
}

/** Bố cục chung của mọi mẫu, theo thứ tự trên trang chi tiết */
export const TEMPLATE_SECTIONS = [
  'Điều kiện khí hậu',
  'Hành vi khi dùng',
  'Nên dùng, không nên dùng',
  'Khoảng % từng pha (A, B, C)',
  '% hoạt chất và % chất bảo quản',
  'Khoảng pH',
  'Cách làm mẫu',
  'Dụng cụ nên dùng',
  'Thử độ ổn định',
  'Kiểm vi sinh',
  'Hạn dùng sau mở nắp và bao bì',
  'Công thức khởi điểm mở trong phòng pha chế',
]

/** Khí hậu Việt Nam: dùng chung cho mọi mẫu có nước */
const HOT_HUMID = 'Nóng ẩm quanh năm (28–38 °C, độ ẩm 70–90 %): vi sinh phát triển nhanh, nhũ tương dễ tách khi để trong xe hay cạnh cửa sổ.'
const SEASON = 'Mùa mưa, nồm (miền Bắc tháng 2–4): nấm mốc dễ mọc ở miệng hũ; ưu tiên chai bơm, vòi nhấn.'

const MICRO_WATER = [
  'Tại nhà không đếm được vi sinh. Chỉ thay được bằng quan sát: mốc, váng, đổi mùi, đổi màu, pH trôi quá 0,5 so với ngày đầu.',
  'Trước khi bán hay tặng nhiều người: gửi mẫu đi phòng kiểm nghiệm để đếm vi sinh theo ISO 17516. Mức thường áp cho sản phẩm thông thường là tổng vi sinh hiếu khí ≤ 1.000 CFU/g và không có P. aeruginosa, S. aureus, C. albicans trong 1 g; sản phẩm cho trẻ dưới 3 tuổi, vùng mắt, niêm mạc có mức chặt hơn (theo Hướng dẫn giới hạn tạp nhiễm ASEAN).',
  'Thử thách hệ bảo quản theo ISO 11930 (cấy vi khuẩn, nấm men, nấm mốc rồi theo dõi 28 ngày) là cách duy nhất chứng minh chất bảo quản đủ mạnh cho công thức đó.',
]
const MICRO_ANHYDROUS = [
  'Sản phẩm khan (không nước) có hoạt độ nước thấp nên ít nguy cơ vi sinh; theo ISO 29621 có thể được miễn thử thách hệ bảo quản.',
  'Nguy cơ đến từ nước lọt vào khi dùng (tay ướt, để trong phòng tắm): hướng dẫn người dùng giữ khô, dùng thìa sạch.',
  'Vẫn nên gửi đếm vi sinh một lần (ISO 17516) trước khi bán, vì bột thực vật, đất sét có thể mang sẵn vi sinh.',
]

export const FORMULA_TEMPLATES: FormulaTemplate[] = [
  {
    slug: 'kem-duong-am',
    name: 'Kem dưỡng ẩm (nhũ tương dầu trong nước)',
    group: 'skin', productType: 'leave_on', water: true, level: 'Trung bình',
    summary: 'Kem mặt nhẹ, thấm nhanh, hợp khí hậu nóng ẩm. Nền cho hầu hết kem dưỡng có hoạt chất.',
    climate: [HOT_HUMID, 'Giữ tổng dầu 10–18 % cho da dầu, hỗn hợp; da khô hoặc phòng máy lạnh cả ngày có thể lên 20–25 %.', SEASON],
    usage: ['Lưu trên da mặt, sáng và tối, sau toner/serum.', 'Lấy bằng tay nhiều lần mỗi ngày: nguy cơ nhiễm khuẩn cao, cần hệ bảo quản phổ rộng.', 'Thường dùng dưới kem chống nắng: tránh quá nhờn gây vón.'],
    goodFor: ['Da thường, hỗn hợp, da khô nhẹ.', 'Da nhạy cảm nếu bỏ hương và tinh dầu.'],
    avoid: ['Không thêm tinh dầu cho da nhạy cảm, phụ nữ mang thai.', 'Không dùng hũ miệng rộng nếu không có thìa riêng.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 65, max: 82, temp: [70, 75], holds: 'Nước, chất giữ ẩm (glycerin 2–5 %), chất tạo đặc gôm 0,1–0,5 %, chất tạo phức.' },
      { code: 'B', name: 'Pha dầu', min: 12, max: 28, temp: [70, 75], holds: 'Dầu, bơ 8–20 %; chất nhũ hoá 3–6 %; cồn béo 1–4 %; vitamin E.' },
      { code: 'C', name: 'Pha nguội (dưới 40 °C)', min: 3, max: 10, holds: 'Hoạt chất nhạy nhiệt, chiết xuất, chất bảo quản, hương.' },
    ],
    active: { min: 2, max: 10, note: 'Ví dụ niacinamide 2–5 %, panthenol 1–5 %, allantoin 0,1–0,5 %. Không chồng nhiều hoạt chất mạnh trong một kem.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol 0,5–1 % + ethylhexylglycerin 0,1–0,3 % (phổ rộng, chịu pH 4–8); hoặc axit hữu cơ nếu pH ≤ 5,5.' },
    ph: [5, 6], phNote: 'Hợp pH da; niacinamide ổn định nhất ở 5–7.',
    steps: [
      'Sát khuẩn dụng cụ, chai lọ bằng cồn 70°, để khô.',
      'Cân pha A; rắc gôm vào glycerin cho tan đều rồi mới đổ nước.',
      'Cân pha B. Đun cách thuỷ cả hai pha tới 70–75 °C, giữ 20 phút.',
      'Đổ pha B vào pha A, đánh máy xay cầm tay 1–2 phút từng đợt ngắn.',
      'Khuấy nhẹ tới khi nguội; dưới 40 °C thêm pha C, khuấy đều.',
      'Đo pH trên mẫu pha loãng 1:10, chỉnh về 5–6.',
      'Chia mẻ: một phần đóng chai dùng, một phần chia lọ thử ổn định.',
    ],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_stick_blender', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'C', 'H', 'F'], watch: ['Tách lớp hoặc chảy nước ở lọ nóng 40–45 °C: tăng nhũ hoá hoặc cồn béo.', 'Lợn cợn sau đông–rã đông: thêm gôm hoặc đổi chất nhũ hoá.', 'pH trôi > 0,5 sau 4 tuần.'] },
    micro: MICRO_WATER,
    pao: 3, packaging: 'Chai bơm hoặc tuýp; tránh hũ mở.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_xanthan', pct: 0.2 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_olivate_blend', pct: 4 }, { id: 'ing_cetearyl_alcohol', pct: 1.5 }, { id: 'ing_cct', pct: 8 }, { id: 'ing_squalane', pct: 4 }, { id: 'ing_tocopherol', pct: 0.5 },
      { id: 'ing_niacinamide', pct: 4 }, { id: 'ing_panthenol', pct: 1 }, { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'gel-duong-am',
    name: 'Gel dưỡng ẩm (gốc nước, không dầu)',
    group: 'skin', productType: 'leave_on', water: true, level: 'Dễ',
    summary: 'Gel trong, mát, không bết. Hợp da dầu, mùa hè, hoặc làm lớp dưỡng ẩm dưới kem.',
    climate: [HOT_HUMID, 'Không dầu nên hợp nhất với trời nóng; trời hanh khô (miền Bắc mùa đông) nên phủ thêm kem.'],
    usage: ['Lưu trên da, có thể dùng nhiều lần mỗi ngày.', 'Hay để tủ lạnh cho mát: vẫn phải có chất bảo quản.'],
    goodFor: ['Da dầu, da mụn, da hỗn hợp.', 'Sau khi đi nắng (kèm lô hội, panthenol).'],
    avoid: ['Da rất khô dùng riêng gel sẽ không đủ.', 'Gôm xanthan cao (> 0,8 %) dễ vón, để lại vụn khi xoa.'],
    phases: [
      { code: 'A', name: 'Pha nước có chất tạo gel', min: 85, max: 97, holds: 'Nước hoặc nước lô hội, chất giữ ẩm 2–6 %, chất tạo gel 0,3–1,5 %, chất tạo phức.' },
      { code: 'C', name: 'Pha nguội', min: 2, max: 12, holds: 'Hoạt chất, chiết xuất, chất bảo quản.' },
    ],
    active: { min: 1, max: 8, note: 'Panthenol, allantoin, chiết xuất rau má, trà xanh; HA 0,1–0,5 %.' },
    preservative: { min: 0.5, max: 1.2, note: 'Natri benzoat + kali sorbat (cần pH ≤ 5,5) hoặc phenoxyethanol + ethylhexylglycerin.' },
    ph: [4.8, 5.5], phNote: 'Nếu dùng natri benzoat, kali sorbat: bắt buộc pH ≤ 5,5 để chất bảo quản có tác dụng.',
    steps: [
      'Sát khuẩn dụng cụ.',
      'Trộn chất tạo gel với glycerin cho ướt đều, rồi đổ nước vào và khuấy tới khi gel trong (10–20 phút, không cần đun).',
      'Thêm hoạt chất, chiết xuất, chất bảo quản.',
      'Đo pH, chỉnh về 4,8–5,5 bằng axit citric hoặc lactic pha loãng.',
      'Để yên 1–2 giờ cho bọt khí thoát rồi đóng chai.',
    ],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_pipette', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'L'], watch: ['Gel loãng dần ở lọ nóng: tăng chất tạo gel hoặc đổi sang loại chịu điện giải.', 'Đổi màu ở lọ ánh sáng: chiết xuất nhạy sáng, dùng chai tối màu.'] },
    micro: MICRO_WATER,
    pao: 3, packaging: 'Chai bơm hoặc tuýp.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_xanthan', pct: 0.5 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_aloe', pct: 20 }, { id: 'ing_panthenol', pct: 2 }, { id: 'ing_allantoin', pct: 0.2 }, { id: 'ing_sodium_hyaluronate', pct: 0.2 },
      { id: 'ing_sodium_benzoate', pct: 0.4 }, { id: 'ing_potassium_sorbate', pct: 0.3 },
    ],
  },
  {
    slug: 'serum-goc-nuoc',
    name: 'Serum hoạt chất gốc nước',
    group: 'skin', productType: 'leave_on', water: true, level: 'Trung bình',
    summary: 'Serum lỏng tập trung một nhóm hoạt chất (niacinamide, rau má, HA). Dùng trước kem.',
    climate: [HOT_HUMID, 'Hoạt chất dễ oxy hoá (vitamin C, chiết xuất) nhanh hỏng hơn ở 35 °C: dùng chai tối, mẻ nhỏ.'],
    usage: ['Vài giọt, lưu trên da, sáng hoặc tối.', 'Hay dùng cùng sản phẩm khác: tránh trùng hoạt chất mạnh (AHA, retinoid, vitamin C cùng lúc).'],
    goodFor: ['Người đã biết da hợp hoạt chất nào.', 'Mục tiêu cụ thể: thâm, lỗ chân lông, phục hồi.'],
    avoid: ['Không tăng hoạt chất vượt khoảng thường dùng với hy vọng hiệu quả hơn.', 'Phụ nữ mang thai: tránh retinoid, kiểm tra từng hoạt chất.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 80, max: 95, holds: 'Nước, chất giữ ẩm 2–8 %, chất tạo đặc nhẹ 0,1–0,5 %, chất tạo phức.' },
      { code: 'C', name: 'Pha hoạt chất và bảo quản', min: 5, max: 18, holds: 'Hoạt chất chính, chiết xuất, chất bảo quản.' },
    ],
    active: { min: 4, max: 15, note: 'Niacinamide 2–5 % (tối đa 10 %), panthenol 1–5 %, chiết xuất rau má 0,5–5 %. Xem liều từng chất trong thư viện.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol + ethylhexylglycerin hợp với hầu hết hoạt chất.' },
    ph: [5, 6.5], phNote: 'Theo hoạt chất chính: niacinamide 5–7; AHA 3,5–4; vitamin C dạng axit ≤ 3,5 (khi đó là mẫu khác).',
    steps: [
      'Sát khuẩn dụng cụ.',
      'Hoà tan chất tạo đặc trong glycerin rồi thêm nước.',
      'Hoà tan từng hoạt chất, đợi tan hết rồi mới thêm chất sau.',
      'Thêm chất bảo quản, đo pH và chỉnh.',
      'Lọc qua vải lọc mịn nếu còn cặn, đóng chai nhỏ giọt tối màu.',
    ],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_pipette', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    extraTools: ['Cân 0,001 g nếu mẻ dưới 50 g (hoạt chất dưới 1 %).'],
    stability: { codes: ['R', 'H', 'L'], watch: ['Ngả vàng ở lọ nóng hoặc ánh sáng: hoạt chất bị oxy hoá.', 'Kết tủa ở lọ lạnh: hoạt chất vượt độ tan, giảm nồng độ.'] },
    micro: MICRO_WATER,
    pao: 3, packaging: 'Chai nhỏ giọt thuỷ tinh tối màu hoặc chai bơm.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_propanediol', pct: 3 }, { id: 'ing_hec', pct: 0.5 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_niacinamide', pct: 5 }, { id: 'ing_panthenol', pct: 2 }, { id: 'ing_centella', pct: 2 }, { id: 'ing_sodium_hyaluronate', pct: 0.2 },
      { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'nuoc-can-bang',
    name: 'Nước cân bằng (toner)',
    group: 'skin', productType: 'leave_on', water: true, level: 'Dễ',
    summary: 'Lỏng như nước, cấp ẩm nhẹ sau rửa mặt. Mẫu dễ nhất cho người mới.',
    climate: [HOT_HUMID, 'Toner rất loãng, gần như toàn nước: môi trường lý tưởng cho vi sinh nếu bảo quản yếu.'],
    usage: ['Lưu trên da, dùng bông hoặc vỗ tay, 1–2 lần mỗi ngày.', 'Bông và tay chạm miệng chai nhiều lần.'],
    goodFor: ['Mọi loại da; người mới bắt đầu tự làm.'],
    avoid: ['Không thêm cồn khô (ethanol) cao cho da khô, nhạy cảm.', 'Nước hoa hồng tự chưng cất không có chất bảo quản: hỏng sau vài ngày.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 90, max: 98, holds: 'Nước hoặc nước cất thực vật, chất giữ ẩm 1–5 %, chất tạo phức.' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 8, holds: 'Hoạt chất nhẹ, chiết xuất, chất bảo quản.' },
    ],
    active: { min: 0.5, max: 5, note: 'Panthenol, allantoin, chiết xuất trà xanh, rau má.' },
    preservative: { min: 0.5, max: 1.2, note: 'Bắt buộc; nước cất thực vật cũng cần bảo quản.' },
    ph: [4.5, 5.5], phNote: 'Gần pH da sau rửa mặt.',
    steps: ['Sát khuẩn dụng cụ.', 'Trộn tất cả vào pha nước, khuấy tan.', 'Thêm chất bảo quản, đo pH, chỉnh.', 'Đóng chai xịt hoặc chai nắp nhỏ.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'L'], watch: ['Đục hoặc có váng: vi sinh hoặc chiết xuất kết tủa.', 'Đổi mùi: bỏ mẻ.'] },
    micro: MICRO_WATER,
    pao: 3, packaging: 'Chai xịt phun sương hoặc chai nắp bật.',
    starter: [
      { id: 'ing_glycerin', pct: 2 }, { id: 'ing_butylene_glycol', pct: 2 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_panthenol', pct: 1 }, { id: 'ing_allantoin', pct: 0.2 }, { id: 'ing_green_tea', pct: 1 },
      { id: 'ing_sodium_benzoate', pct: 0.4 }, { id: 'ing_potassium_sorbate', pct: 0.3 },
    ],
  },
  {
    slug: 'dau-duong-da',
    name: 'Dầu dưỡng da (khan, trộn nguội)',
    group: 'skin', productType: 'leave_on', water: false, level: 'Dễ',
    summary: 'Hỗn hợp dầu thực vật, không nước nên không cần chất bảo quản. Lo chính là dầu bị ôi.',
    climate: ['Nóng làm dầu nhiều axit béo không no (tầm xuân, hướng dương) ôi nhanh: thêm vitamin E, chai tối, mẻ nhỏ.', 'Không cần chất bảo quản nếu giữ khô.'],
    usage: ['Vài giọt buổi tối, hoặc trộn vào kem.', 'Dùng tay khô; không để nước vào chai.'],
    goodFor: ['Da khô, da thiếu dầu, môi trường máy lạnh.'],
    avoid: ['Da mụn: tránh dầu dễ gây bít tắc (dừa, bơ ca cao).', 'Không dùng ngay trước khi ra nắng nếu có tinh dầu cam chanh (nhạy sáng).'],
    phases: [
      { code: 'A', name: 'Pha dầu', min: 98, max: 99.8, holds: 'Dầu nền nhẹ (squalane, triglyceride, jojoba) và dầu giàu dưỡng chất.' },
      { code: 'B', name: 'Chống oxy hoá', min: 0.2, max: 1, holds: 'Vitamin E 0,2–1 %.' },
    ],
    active: { min: 0, max: 2, note: 'Có thể thêm chiết xuất tan dầu; tinh dầu tối đa 0,5–1 % cho mặt.' },
    preservative: { min: 0, max: 0, note: 'Không cần chất bảo quản diệt vi sinh (không có nước); chỉ cần chống oxy hoá.' },
    ph: null, phNote: 'Không đo pH (không có nước).',
    steps: ['Sát khuẩn và làm khô hoàn toàn dụng cụ, chai.', 'Cân từng dầu vào cốc khô, khuấy nhẹ.', 'Thêm vitamin E, trộn đều.', 'Đóng chai nhỏ giọt tối màu.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_pipette', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'L'], watch: ['Mùi ôi, mùi sơn dầu ở lọ nóng hoặc ánh sáng: dầu bị oxy hoá.', 'Đục, kết tinh ở lạnh với dầu nhiều axit béo no: bình thường, ấm lên sẽ trong.'] },
    micro: MICRO_ANHYDROUS,
    pao: 6, packaging: 'Chai thuỷ tinh tối màu, nắp nhỏ giọt.',
    starter: [
      { id: 'ing_jojoba', pct: 40 }, { id: 'ing_squalane', pct: 20 }, { id: 'ing_cct', pct: 19.5 }, { id: 'ing_sunflower', pct: 10 }, { id: 'ing_rosehip', pct: 10 }, { id: 'ing_tocopherol', pct: 0.5 },
    ],
  },
  {
    slug: 'son-duong-moi',
    name: 'Son dưỡng môi (sáp, nấu chảy)',
    group: 'body', productType: 'leave_on', water: false, level: 'Dễ',
    summary: 'Thỏi sáp và dầu, không nước. Vấn đề chính ở Việt Nam là chảy mềm khi trời nóng.',
    climate: ['Để trong túi, xe máy dễ lên 40–50 °C: tăng sáp (candelilla cứng hơn sáp ong) hoặc bơ ca cao.', 'Mùa lạnh khô: tăng dầu để thỏi mềm, dễ tán.'],
    usage: ['Bôi lên môi nhiều lần mỗi ngày; một phần bị nuốt.', 'Chỉ dùng nguyên liệu an toàn khi ăn phải lượng nhỏ.'],
    goodFor: ['Môi khô, nứt nẻ.'],
    avoid: ['Không dùng tinh dầu cam chanh, quế, bạc hà liều cao (kích ứng, nhạy sáng).', 'Không dùng chất màu không được phép cho môi (Phụ lục IV EU).'],
    phases: [
      { code: 'A', name: 'Sáp', min: 18, max: 32, temp: [75, 85], holds: 'Sáp ong hoặc sáp candelilla (dùng ít hơn sáp ong khoảng một nửa).' },
      { code: 'B', name: 'Bơ và dầu', min: 65, max: 82, temp: [70, 75], holds: 'Bơ 20–35 %, dầu lỏng 40–55 % (thầu dầu cho độ bóng).' },
      { code: 'C', name: 'Thêm cuối', min: 0.5, max: 2, holds: 'Vitamin E, hương thực phẩm nếu muốn.' },
    ],
    active: { min: 0, max: 2, note: 'Vitamin E, chiết xuất tan dầu.' },
    preservative: { min: 0, max: 0, note: 'Không cần chất bảo quản; vitamin E 0,5 % chống ôi.' },
    ph: null, phNote: 'Không đo pH.',
    steps: ['Sát khuẩn, làm khô dụng cụ và thỏi son.', 'Đun cách thuỷ sáp cho chảy hẳn, thêm bơ và dầu, khuấy tới trong.', 'Nhấc khỏi nồi, thêm vitamin E.', 'Rót nhanh vào thỏi khi còn lỏng, để nguội ở nhiệt độ phòng (không cho vào tủ đông ngay, dễ nứt).'],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_spatula', 'eq_ethanol70', 'eq_jars'],
    extraTools: ['Ống son hoặc khuôn thỏi son.'],
    stability: { codes: ['R', 'H', 'C'], watch: ['Chảy, mềm ở lọ 40–45 °C: tăng sáp 2–5 %.', 'Hạt sạn (bơ kết tinh lại): đun lâu hơn rồi làm lạnh nhanh.', 'Mùi ôi sau 2–3 tháng: dầu cũ hoặc thiếu vitamin E.'] },
    micro: MICRO_ANHYDROUS,
    pao: 12, packaging: 'Ống son vặn.',
    starter: [
      { id: 'ing_beeswax', pct: 25 }, { id: 'ing_shea', pct: 20 }, { id: 'ing_cocoa_butter', pct: 10 }, { id: 'ing_ricinus_communis_seed_oil', pct: 20 }, { id: 'ing_almond', pct: 24.5 }, { id: 'ing_tocopherol', pct: 0.5 },
    ],
  },
  {
    slug: 'sua-duong-the',
    name: 'Sữa dưỡng thể (lotion lỏng)',
    group: 'body', productType: 'leave_on', water: true, level: 'Trung bình',
    summary: 'Nhũ tương lỏng, ít dầu, thấm nhanh để không dính áo trong thời tiết nóng.',
    climate: [HOT_HUMID, 'Dùng nhiều sau tắm trong phòng tắm ẩm: chai bơm, đậy kín.'],
    usage: ['Bôi lượng lớn lên toàn thân, ngày 1–2 lần.', 'Diện tích lớn: hạn chế hương liệu, tinh dầu vì tổng lượng hấp thu cao.'],
    goodFor: ['Da thân khô, da sau tắm nước nóng.'],
    avoid: ['Không dùng tinh dầu cam chanh trên vùng da phơi nắng.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 72, max: 85, temp: [70, 75], holds: 'Nước, glycerin 3–5 %, gôm 0,1–0,3 %.' },
      { code: 'B', name: 'Pha dầu', min: 10, max: 20, temp: [70, 75], holds: 'Dầu 6–14 %, nhũ hoá 2–4 %, cồn béo 0,5–2 %.' },
      { code: 'C', name: 'Pha nguội', min: 2, max: 6, holds: 'Panthenol, chất bảo quản, hương.' },
    ],
    active: { min: 1, max: 5, note: 'Panthenol, urea thấp, chiết xuất.' },
    preservative: { min: 0.5, max: 1.2, note: 'Như kem dưỡng.' },
    ph: [5, 6], phNote: 'Gần pH da.',
    steps: ['Như kem dưỡng ẩm nhưng ít cồn béo hơn để lotion lỏng.', 'Đổ pha dầu vào pha nước ở 70–75 °C, đánh nhũ 1–2 phút.', 'Khuấy tới nguội, thêm pha nguội dưới 40 °C, chỉnh pH.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_stick_blender', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'F'], watch: ['Lotion lỏng dễ tách nhất: lọ nóng tách lớp sau 1–2 tuần là dấu hiệu cần tăng gôm hoặc nhũ hoá.'] },
    micro: MICRO_WATER,
    pao: 6, packaging: 'Chai bơm.',
    starter: [
      { id: 'ing_glycerin', pct: 4 }, { id: 'ing_xanthan', pct: 0.2 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_olivate_blend', pct: 3 }, { id: 'ing_cetyl_alcohol', pct: 1 }, { id: 'ing_sunflower', pct: 6 }, { id: 'ing_shea', pct: 3 }, { id: 'ing_tocopherol', pct: 0.3 },
      { id: 'ing_panthenol', pct: 2 }, { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'sua-rua-mat',
    name: 'Sữa rửa mặt dạng gel dịu nhẹ',
    group: 'clean', productType: 'rinse_off', water: true, level: 'Trung bình',
    summary: 'Gel làm sạch bằng chất hoạt động bề mặt dịu (glucoside, betaine), ít khô căng.',
    climate: [HOT_HUMID, 'Để trong phòng tắm: nước bắn vào miệng chai làm loãng chất bảo quản.'],
    usage: ['Rửa trôi sau 30–60 giây, 1–2 lần mỗi ngày.', 'Có thể dính vào mắt: tránh chất kích ứng mạnh.'],
    goodFor: ['Da thường, da dầu, da nhạy cảm (với chất làm sạch glucoside).'],
    avoid: ['Không dùng xà phòng (xút) trộn với chất hoạt động bề mặt axit.', 'Không vượt 15 % chất hoạt động thực (tính theo hoạt chất, không theo nguyên liệu).'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 50, max: 75, holds: 'Nước, glycerin 2–5 %, chất tạo đặc.' },
      { code: 'B', name: 'Chất hoạt động bề mặt', min: 20, max: 40, holds: 'Nguyên liệu dạng dung dịch 20–40 % (≈ 8–15 % chất hoạt động thực): glucoside, betaine, sarcosinate.' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 6, holds: 'Panthenol, chiết xuất, chất bảo quản.' },
    ],
    active: { min: 0.5, max: 3, note: 'Panthenol, allantoin, chiết xuất trà xanh. Hoạt chất trong sản phẩm rửa trôi tác dụng ít.' },
    preservative: { min: 0.5, max: 1.2, note: 'Natri benzoat + kali sorbat ở pH ≤ 5,5, hoặc phenoxyethanol.' },
    ph: [5, 5.5], phNote: 'Glucoside có pH cao (11–12) khi mua: phải hạ bằng axit citric/lactic.',
    steps: ['Sát khuẩn dụng cụ.', 'Phân tán chất tạo đặc trong glycerin, thêm nước.', 'Thêm từng chất hoạt động bề mặt, khuấy chậm bằng đũa (không dùng máy xay, sẽ ra bọt).', 'Thêm pha nguội, đo pH, hạ về 5–5,5.', 'Để yên qua đêm cho hết bọt rồi đóng chai.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_pipette', 'eq_gloves', 'eq_goggles', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'C'], watch: ['Đục hoặc tách ở lạnh: một số chất hoạt động bề mặt kết tinh, thường tự trong lại khi ấm.', 'Loãng dần: chỉnh chất tạo đặc hoặc thêm muối 0,2–1 % (thử từng ít).'] },
    micro: MICRO_WATER,
    pao: 6, packaging: 'Chai bơm hoặc chai nắp bật, tránh để ngửa dưới vòi nước.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_xanthan', pct: 0.6 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_coco_glucoside', pct: 15 }, { id: 'ing_capb', pct: 10 },
      { id: 'ing_panthenol', pct: 1 }, { id: 'ing_sodium_benzoate', pct: 0.4 }, { id: 'ing_potassium_sorbate', pct: 0.3 },
    ],
  },
  {
    slug: 'dau-goi',
    name: 'Dầu gội dịu nhẹ',
    group: 'hair', productType: 'rinse_off', water: true, level: 'Trung bình',
    summary: 'Dầu gội không sulfat, có chất dưỡng cation để tóc không rối.',
    climate: [HOT_HUMID, 'Trời nóng gội hằng ngày: chất làm sạch dịu, tránh làm khô da đầu.'],
    usage: ['Rửa trôi, dùng lượng lớn, gần như hằng ngày.', 'Chai để trong phòng tắm, nước dễ lọt vào.'],
    goodFor: ['Tóc thường, da đầu dầu nhẹ.'],
    avoid: ['Không trộn chất dưỡng cation lượng lớn với chất hoạt động bề mặt anion (kết tủa).'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 45, max: 70, holds: 'Nước, chất dưỡng cation 0,2–0,5 % (phân tán trước), glycerin.' },
      { code: 'B', name: 'Chất hoạt động bề mặt', min: 25, max: 45, holds: 'Nguyên liệu 25–45 % (≈ 10–18 % chất hoạt động thực).' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 6, holds: 'Panthenol, protein thuỷ phân, chất bảo quản, hương.' },
    ],
    active: { min: 0.5, max: 3, note: 'Panthenol, protein thuỷ phân.' },
    preservative: { min: 0.5, max: 1.2, note: 'Như sữa rửa mặt.' },
    ph: [4.5, 5.5], phNote: 'pH hơi axit giúp lớp biểu bì tóc khép lại, đỡ rối.',
    steps: ['Phân tán chất dưỡng cation vào nước, khuấy tới tan.', 'Thêm chất hoạt động bề mặt, khuấy chậm.', 'Thêm pha nguội, đo pH, hạ về 4,5–5,5.', 'Chỉnh độ đặc bằng muối hoặc gôm, để yên cho hết bọt.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_pipette', 'eq_gloves', 'eq_goggles', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'C'], watch: ['Kết tủa trắng: chất cation phản ứng với chất anion.', 'Đổi độ đặc theo nhiệt độ.'] },
    micro: MICRO_WATER,
    pao: 12, packaging: 'Chai nắp bật hoặc vòi bơm.',
    starter: [
      { id: 'ing_polyquaternium_10', pct: 0.3 }, { id: 'ing_glycerin', pct: 2 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_coco_glucoside', pct: 15 }, { id: 'ing_capb', pct: 12 }, { id: 'ing_sodium_lauroyl_sarcosinate', pct: 6 },
      { id: 'ing_panthenol', pct: 1 }, { id: 'ing_hydrolyzed_wheat_protein', pct: 1 }, { id: 'ing_sodium_benzoate', pct: 0.4 }, { id: 'ing_potassium_sorbate', pct: 0.3 },
    ],
  },
  {
    slug: 'dau-xa',
    name: 'Dầu xả (nhũ tương cation, rửa trôi)',
    group: 'hair', productType: 'rinse_off', water: true, level: 'Trung bình',
    summary: 'Kem xả dùng chất nhũ hoá cation (behentrimonium), gỡ rối và làm mềm tóc.',
    climate: [HOT_HUMID],
    usage: ['Thoa lên thân tóc 1–3 phút rồi xả sạch.'],
    goodFor: ['Tóc khô, rối, tóc đã nhuộm.'],
    avoid: ['Không thoa sát da đầu dầu.', 'Behentrimonium gây cay mắt: đeo kính khi cân bột.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 80, max: 90, temp: [70, 75], holds: 'Nước, glycerin.' },
      { code: 'B', name: 'Pha dầu cation', min: 6, max: 14, temp: [75, 80], holds: 'Behentrimonium methosulfat 2–5 %, cồn béo 2–5 %, dầu 1–3 %.' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 5, holds: 'Panthenol, protein, chất bảo quản.' },
    ],
    active: { min: 0.5, max: 3, note: 'Panthenol, protein thuỷ phân.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol + ethylhexylglycerin.' },
    ph: [4, 5], phNote: 'pH thấp hợp với chất dưỡng cation và tóc.',
    steps: ['Đun pha A và pha B tới 75–80 °C (behentrimonium cần nóng để tan).', 'Đổ pha B vào pha A, đánh nhũ.', 'Khuấy tới nguội, thêm pha C, chỉnh pH.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_stick_blender', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_goggles', 'eq_mask', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'F'], watch: ['Đặc lại thành sáp sau vài ngày: giảm cồn béo.', 'Tách nước ở lọ nóng.'] },
    micro: MICRO_WATER,
    pao: 12, packaging: 'Tuýp hoặc chai nắp bật.',
    starter: [
      { id: 'ing_glycerin', pct: 2 }, { id: 'ing_behentrimonium_methosulfate', pct: 3 }, { id: 'ing_cetearyl_alcohol', pct: 4 }, { id: 'ing_almond', pct: 2 },
      { id: 'ing_panthenol', pct: 1 }, { id: 'ing_hydrolyzed_wheat_protein', pct: 1 }, { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'mat-na-dat-set',
    name: 'Mặt nạ đất sét dạng bột (pha khi dùng)',
    group: 'skin', productType: 'rinse_off', water: false, level: 'Dễ',
    summary: 'Bột khô, trộn nước ngay khi dùng. Tránh làm sẵn dạng ướt vì rất dễ nhiễm vi sinh.',
    climate: ['Bột hút ẩm trong mùa nồm: hũ kín, gói hút ẩm, thìa khô.'],
    usage: ['Trộn 1 phần bột với 1–2 phần nước, đắp 5–10 phút rồi rửa.', '1–2 lần mỗi tuần.'],
    goodFor: ['Da dầu, lỗ chân lông to.'],
    avoid: ['Da khô, nhạy cảm: giảm bentonite, đắp ngắn, không để khô nứt.', 'Đất sét có thể chứa kim loại nặng: mua loại có phiếu kiểm nghiệm (CoA).'],
    phases: [
      { code: 'A', name: 'Bột nền', min: 85, max: 100, holds: 'Kaolin, bentonite, bột gạo.' },
      { code: 'B', name: 'Bột thêm', min: 0, max: 15, holds: 'Bột chiết xuất khô, bột yến mạch.' },
    ],
    active: { min: 0, max: 10, note: 'Bột thực vật khô; không thêm chất lỏng vào bột.' },
    preservative: { min: 0, max: 0, note: 'Không cần nếu giữ khô; bản pha ướt làm sẵn thì bắt buộc bảo quản và thử thách vi sinh.' },
    ph: null, phNote: 'Không đo pH bột; bột bentonite pha nước có pH 8–10, kaolin gần trung tính.',
    steps: ['Sấy khô dụng cụ, hũ (không dùng cồn còn ướt).', 'Cân và trộn các bột, rây qua lưới mịn cho đều.', 'Đóng hũ kín kèm thìa nhựa khô.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_mask', 'eq_gloves', 'eq_jars'],
    extraTools: ['Rây bột lưới mịn.'],
    stability: { codes: ['R', 'H'], watch: ['Vón cục: hút ẩm, kiểm tra nắp hũ.', 'Đổi mùi sau khi mở: có nước lọt vào.'] },
    micro: MICRO_ANHYDROUS,
    pao: 12, packaging: 'Hũ kín, gói hút ẩm.',
    starter: [{ id: 'ing_kaolin', pct: 60 }, { id: 'ing_bentonite', pct: 20 }, { id: 'ing_rice_powder', pct: 20 }],
  },
  {
    slug: 'dau-tay-trang',
    name: 'Dầu tẩy trang (khan, nhũ hoá khi gặp nước)',
    group: 'clean', productType: 'rinse_off', water: false, level: 'Dễ',
    summary: 'Dầu hoà tan kem chống nắng, trang điểm; có chất nhũ hoá để gặp nước thì thành sữa và rửa sạch, không để lại màng dầu.',
    climate: ['Không nước nên không cần chất bảo quản, nhưng chai để trong phòng tắm dễ bị nước lọt vào: dùng vòi bơm, đậy kín.', 'Trời nóng dầu dễ ôi: vitamin E, chai tối màu.'],
    usage: ['Thoa lên mặt khô 30–60 giây, thêm ít nước cho nhũ hoá rồi rửa sạch; sau đó rửa lại bằng sữa rửa mặt.', 'Dùng gần mắt: tránh tinh dầu, hương.'],
    goodFor: ['Người dùng kem chống nắng, trang điểm hằng ngày.', 'Da khô, da thường.'],
    avoid: ['Da mụn: tránh dầu dừa, chọn dầu nhẹ (triglyceride, coco-caprylate).', 'Không để dầu dính sàn nhà tắm (trơn).'],
    phases: [
      { code: 'A', name: 'Dầu', min: 85, max: 95, holds: 'Dầu nhẹ, este (coco-caprylate), dầu thực vật.' },
      { code: 'B', name: 'Chất nhũ hoá tan dầu', min: 5, max: 12, holds: 'Polyglyceryl-4 oleate, polysorbate 80 (5–10 % tổng).' },
      { code: 'C', name: 'Chống oxy hoá', min: 0.2, max: 1, holds: 'Vitamin E.' },
    ],
    active: { min: 0, max: 1, note: 'Không cần hoạt chất; sản phẩm rửa trôi.' },
    preservative: { min: 0, max: 0, note: 'Không cần nếu giữ khô.' },
    ph: null, phNote: 'Không đo pH.',
    steps: ['Làm khô hoàn toàn dụng cụ, chai.', 'Cân dầu, thêm chất nhũ hoá, khuấy đều (không cần đun, trừ khi chất nhũ hoá đặc).', 'Thêm vitamin E, đóng chai bơm.', 'Thử: nhỏ vài giọt vào lòng bàn tay, thêm nước, phải chuyển màu trắng đục và rửa sạch.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'C', 'H'], watch: ['Đục, tách lớp ở lạnh: chất nhũ hoá kết tinh, để ấm lại.', 'Mùi ôi ở lọ nóng.', 'Rửa không sạch: tăng chất nhũ hoá 1–2 %.'] },
    micro: MICRO_ANHYDROUS,
    pao: 6, packaging: 'Chai vòi bơm.',
    starter: [
      { id: 'ing_cct', pct: 20 }, { id: 'ing_sunflower', pct: 30 }, { id: 'ing_jojoba', pct: 24.5 }, { id: 'ing_coco_caprylate', pct: 15 },
      { id: 'ing_pg4_oleate', pct: 5 }, { id: 'ing_polysorbate80', pct: 5 }, { id: 'ing_tocopherol', pct: 0.5 },
    ],
  },
  {
    slug: 'nuoc-tay-trang',
    name: 'Nước tẩy trang (micellar)',
    group: 'clean', productType: 'leave_on', water: true, level: 'Dễ',
    summary: 'Nước có chất hoạt động bề mặt rất dịu, lau bằng bông. Nhiều người không rửa lại nên tính như sản phẩm lưu trên da.',
    climate: [HOT_HUMID, 'Gần như toàn nước, lại hay đổ ra bông: bảo quản phải đủ mạnh.'],
    usage: ['Thấm bông, lau mặt và mắt, có thể không rửa lại.', 'Dùng vùng mắt: tránh hương, tinh dầu; giới hạn vi sinh vùng mắt chặt hơn.'],
    goodFor: ['Trang điểm nhẹ, da nhạy cảm.'],
    avoid: ['Không tẩy được kem chống nắng chống nước, mascara chống nước: dùng dầu tẩy trang.', 'Không dùng chất hoạt động bề mặt mạnh (sulfat).'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 90, max: 97, holds: 'Nước, glycerin 1–4 %, chất tạo phức.' },
      { code: 'B', name: 'Chất làm sạch dịu', min: 1.5, max: 5, holds: 'Poloxamer 184, caprylyl/capryl glucoside.' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 3, holds: 'Panthenol, chất bảo quản.' },
    ],
    active: { min: 0, max: 1, note: 'Panthenol, chiết xuất dịu; không cần hoạt chất mạnh.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol + ethylhexylglycerin (ít cay mắt hơn axit hữu cơ).' },
    ph: [5.5, 6.5], phNote: 'Gần trung tính để không cay mắt.',
    steps: ['Sát khuẩn dụng cụ.', 'Hoà chất làm sạch vào nước, khuấy nhẹ (tránh bọt).', 'Thêm glycerin, panthenol, chất bảo quản.', 'Đo pH, chỉnh về 5,5–6,5; đóng chai nắp nhấn.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'C'], watch: ['Đục ở lọ nóng: một số chất làm sạch có điểm đục, giảm nồng độ hoặc đổi chất.', 'Đổi mùi, có váng: bỏ mẻ.'] },
    micro: MICRO_WATER,
    pao: 6, packaging: 'Chai nắp nhấn (pump dispenser cho bông).',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_poloxamer_184', pct: 2 }, { id: 'ing_caprylyl_capryl_glucoside', pct: 1.5 },
      { id: 'ing_panthenol', pct: 0.5 }, { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'kem-mat',
    name: 'Kem mắt nhẹ',
    group: 'skin', productType: 'leave_on', water: true, level: 'Trung bình',
    summary: 'Nhũ tương mỏng nhẹ cho vùng da quanh mắt, ít dầu để không bị kê mắt (hạt milia).',
    climate: [HOT_HUMID, 'Vùng mắt đổ mồ hôi, dễ trôi: giữ dầu thấp, kết cấu mỏng.'],
    usage: ['Lượng bằng hạt gạo, vỗ nhẹ quanh hốc mắt, sáng và tối.', 'Có thể vào mắt: tránh chất gây cay, hương, tinh dầu.'],
    goodFor: ['Vùng mắt khô, quầng mắt do thiếu ngủ (caffeine chỉ hỗ trợ tạm thời).'],
    avoid: ['Không dùng tinh dầu, hương, AHA, retinoid tự pha.', 'Không bôi sát mí mắt trong.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 72, max: 85, temp: [70, 75], holds: 'Nước, glycerin, gôm, chất tạo phức.' },
      { code: 'B', name: 'Pha dầu', min: 10, max: 18, temp: [70, 75], holds: 'Dầu nhẹ 6–12 %, chất nhũ hoá dịu 2–4 %, cồn béo.' },
      { code: 'C', name: 'Pha nguội', min: 2, max: 6, holds: 'Caffeine, panthenol, HA, chất bảo quản.' },
    ],
    active: { min: 1, max: 5, note: 'Caffeine 0,5–3 %, panthenol 1–2 %, HA 0,1–0,3 %.' },
    preservative: { min: 0.5, max: 1.1, note: 'Phenoxyethanol + ethylhexylglycerin; vùng mắt cần thử thách vi sinh nếu bán.' },
    ph: [5.5, 6.5], phNote: 'Gần pH nước mắt để không cay.',
    steps: ['Như kem dưỡng ẩm: đun pha A, B tới 70–75 °C, nhũ hoá, khuấy nguội.', 'Caffeine hoà tan trong pha nước khi còn ấm (tan chậm ở nước lạnh).', 'Dưới 40 °C thêm pha C, chỉnh pH.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_stick_blender', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    extraTools: ['Cân 0,001 g cho mẻ nhỏ.'],
    stability: { codes: ['R', 'C', 'H', 'F'], watch: ['Caffeine kết tinh ở lọ lạnh: giảm xuống ≤ 2 %.', 'Tách lớp ở lọ nóng.'] },
    micro: MICRO_WATER,
    pao: 3, packaging: 'Tuýp nhỏ đầu kim loại hoặc chai bơm nhỏ.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_xanthan', pct: 0.2 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_glyceryl_stearate_citrate', pct: 3 }, { id: 'ing_cetyl_alcohol', pct: 1 }, { id: 'ing_squalane', pct: 5 }, { id: 'ing_cct', pct: 5 }, { id: 'ing_tocopherol', pct: 0.3 },
      { id: 'ing_caffeine', pct: 1 }, { id: 'ing_panthenol', pct: 1 }, { id: 'ing_sodium_hyaluronate', pct: 0.1 }, { id: 'ing_phenoxyethanol', pct: 0.8 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'toner-aha',
    name: 'Nước tẩy tế bào chết AHA',
    group: 'skin', productType: 'leave_on', water: true, level: 'Nâng cao',
    summary: 'Toner axit glycolic nồng độ thấp. Hiệu quả và độ kích ứng phụ thuộc pH, nên bắt buộc có bút đo pH.',
    climate: ['Nắng mạnh quanh năm: AHA làm da nhạy nắng hơn, bắt buộc kem chống nắng ban ngày.', HOT_HUMID],
    usage: ['Lau hoặc vỗ lên da buổi tối, 2–3 lần mỗi tuần lúc đầu.', 'Không dùng cùng retinoid, vitamin C axit trong cùng buổi.'],
    goodFor: ['Da dày, sần, thâm sau mụn; người đã quen hoạt chất.'],
    avoid: ['Da nhạy cảm, da đang tổn thương, đang viêm.', 'Không đo được pH thì không làm mẫu này.', 'Ghi nhãn cảnh báo dùng kem chống nắng.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 85, max: 95, holds: 'Nước, glycerin, chất làm dịu.' },
      { code: 'B', name: 'Axit và chỉnh pH', min: 3, max: 11, holds: 'Axit glycolic 3–8 %, natri hydroxit hoặc kali hydroxit pha loãng để nâng pH.' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 3, holds: 'Panthenol, allantoin, chất bảo quản.' },
    ],
    active: { min: 3, max: 8, note: 'Axit glycolic 3–8 % ở pH 3,5–4. Mỹ (CIR) giới hạn AHA tiêu dùng ≤ 10 % ở pH ≥ 3,5.' },
    preservative: { min: 0.5, max: 1.2, note: 'Axit hữu cơ (natri benzoat, kali sorbat) rất hiệu quả ở pH thấp.' },
    ph: [3.5, 4], phNote: 'Dưới 3,5 dễ bỏng rát; trên 4,5 tác dụng tẩy tế bào chết giảm mạnh.',
    steps: ['Đeo găng tay, kính: axit glycolic đậm đặc gây bỏng.', 'Cho axit vào nước (không làm ngược lại), khuấy tan.', 'Nhỏ từng giọt dung dịch xút 10 %, đo pH liên tục tới 3,5–4.', 'Thêm glycerin, chất làm dịu, chất bảo quản; đo lại pH.', 'Ghi pH cuối lên nhãn mẻ.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_pipette', 'eq_gloves', 'eq_goggles', 'eq_ethanol70', 'eq_jars'],
    extraTools: ['Bút đo pH đã hiệu chuẩn (giấy pH không đủ chính xác cho mẫu này).'],
    stability: { codes: ['R', 'H', 'L'], watch: ['pH trôi > 0,2: chỉnh lại, ghi nhận.', 'Đổi màu, mùi.'] },
    micro: MICRO_WATER,
    pao: 6, packaging: 'Chai nhựa PET hoặc thuỷ tinh, nắp nhấn; không dùng chai kim loại.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_glycolic_acid', pct: 5 },
      { id: 'ing_panthenol', pct: 1 }, { id: 'ing_allantoin', pct: 0.2 }, { id: 'ing_sodium_benzoate', pct: 0.4 }, { id: 'ing_potassium_sorbate', pct: 0.2 },
    ],
  },
  {
    slug: 'serum-vitamin-c',
    name: 'Serum vitamin C (axit ascorbic)',
    group: 'skin', productType: 'leave_on', water: true, level: 'Nâng cao',
    summary: 'Axit ascorbic trong nước hỏng rất nhanh (ngả vàng, nâu). Làm mẻ nhỏ dùng trong vài tuần.',
    climate: ['Ở 30–35 °C, serum vitamin C gốc nước có thể ngả màu sau 1–3 tuần: mẻ 10–20 g, giữ tủ lạnh.', HOT_HUMID],
    usage: ['Vài giọt buổi sáng, sau đó kem dưỡng và kem chống nắng.', 'Có thể châm chích lúc đầu do pH thấp.'],
    goodFor: ['Da xỉn màu, thâm; người đã dùng quen hoạt chất.'],
    avoid: ['Da nhạy cảm: chọn dẫn xuất (ascorbyl glucoside, natri ascorbyl phosphat) ở pH cao hơn.', 'Ngả nâu đậm thì bỏ.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 70, max: 88, holds: 'Nước, chất giữ ẩm, chất tạo đặc nhẹ, chất tạo phức.' },
      { code: 'B', name: 'Vitamin C và chống oxy hoá', min: 10, max: 22, holds: 'Axit ascorbic 10–15 %, axit ferulic 0,5 % (hoà trong propanediol).' },
      { code: 'C', name: 'Bảo quản', min: 0.5, max: 1.5, holds: 'Chất bảo quản.' },
    ],
    active: { min: 10, max: 16, note: 'Axit ascorbic 10–15 %; axit ferulic 0,5 % giúp bền hơn.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol + ethylhexylglycerin.' },
    ph: [3, 3.5], phNote: 'Axit ascorbic chỉ thấm tốt ở pH ≤ 3,5; nước pha tự cho pH khoảng này, thường không cần chỉnh.',
    steps: ['Pha mẻ nhỏ (10–20 g).', 'Hoà axit ferulic trong propanediol (ấm nhẹ nếu cần).', 'Hoà axit ascorbic vào nước ở nhiệt độ phòng, không đun.', 'Trộn hai phần, thêm chất bảo quản, đo pH.', 'Đóng chai tối màu, để tủ lạnh, ghi ngày.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_pipette', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    extraTools: ['Cân 0,001 g; chai thuỷ tinh hổ phách nhỏ giọt.'],
    stability: { codes: ['R', 'C', 'H', 'L'], watch: ['Ngả vàng nhanh ở lọ nóng, ánh sáng: bình thường với vitamin C, là căn cứ để chốt hạn dùng.', 'Kết tinh ở lọ lạnh: giảm nồng độ.'] },
    micro: MICRO_WATER,
    pao: 1, packaging: 'Chai thuỷ tinh hổ phách, càng ít không khí càng tốt.',
    starter: [
      { id: 'ing_propanediol', pct: 10 }, { id: 'ing_glycerin', pct: 3 }, { id: 'ing_hec', pct: 0.5 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_ascorbic_acid', pct: 10 }, { id: 'ing_ferulic_acid', pct: 0.5 },
      { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'mat-na-ngu',
    name: 'Mặt nạ ngủ dạng gel',
    group: 'skin', productType: 'leave_on', water: true, level: 'Dễ',
    summary: 'Lớp gel dày giữ ẩm qua đêm, dùng thay bước kem cuối 2–3 tối mỗi tuần.',
    climate: [HOT_HUMID, 'Phòng máy lạnh ban đêm làm da mất nước: hợp mẫu này.'],
    usage: ['Lớp mỏng sau cùng buổi tối, để qua đêm.', 'Hay lấy bằng tay từ hũ: dùng thìa hoặc chuyển sang tuýp.'],
    goodFor: ['Da thiếu nước, da dầu thiếu ẩm.'],
    avoid: ['Không đắp dày trên da mụn viêm.'],
    phases: [
      { code: 'A', name: 'Pha nước có chất tạo gel', min: 85, max: 95, holds: 'Nước, glycerin 3–5 %, gôm sclerotium hoặc xanthan.' },
      { code: 'C', name: 'Pha nguội', min: 5, max: 15, holds: 'Niacinamide, panthenol, beta-glucan, HA, chất bảo quản.' },
    ],
    active: { min: 3, max: 10, note: 'Niacinamide 2–5 %, panthenol 1–5 %, beta-glucan 0,5–2 %.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol + ethylhexylglycerin.' },
    ph: [5, 6], phNote: 'Hợp niacinamide và pH da.',
    steps: ['Phân tán gôm trong glycerin, thêm nước, khuấy tới gel mịn.', 'Hoà từng hoạt chất, thêm chất bảo quản.', 'Đo pH, chỉnh; để yên cho hết bọt rồi đóng tuýp.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'F'], watch: ['Gel loãng hoặc chảy nước ở lọ nóng.', 'Vón sau đông–rã đông.'] },
    micro: MICRO_WATER,
    pao: 3, packaging: 'Tuýp hoặc chai bơm; tránh hũ.',
    starter: [
      { id: 'ing_glycerin', pct: 5 }, { id: 'ing_sclerotium', pct: 1 }, { id: 'ing_xanthan', pct: 0.2 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_niacinamide', pct: 3 }, { id: 'ing_panthenol', pct: 2 }, { id: 'ing_beta_glucan', pct: 1 }, { id: 'ing_sodium_hyaluronate', pct: 0.2 },
      { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'kem-tay',
    name: 'Kem tay',
    group: 'body', productType: 'leave_on', water: true, level: 'Trung bình',
    summary: 'Kem giàu hơn kem mặt, có urea và dimethicone tạo lớp bảo vệ, thấm nhanh để cầm đồ không trơn.',
    climate: [HOT_HUMID, 'Rửa tay, dùng nước rửa tay khô nhiều lần mỗi ngày: cần lớp bảo vệ bền.'],
    usage: ['Bôi nhiều lần mỗi ngày, sau khi rửa tay.', 'Hay mang theo trong túi, xe: thử lọ nóng 40–45 °C kỹ.'],
    goodFor: ['Tay khô, nứt, người làm việc tay ướt nhiều.'],
    avoid: ['Không dùng tinh dầu cam chanh liều cao (tay hay ra nắng).'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 65, max: 78, temp: [70, 75], holds: 'Nước, glycerin 3–6 %, gôm.' },
      { code: 'B', name: 'Pha dầu', min: 18, max: 28, temp: [70, 75], holds: 'Dầu, bơ 10–20 %, nhũ hoá 4–6 %, cồn béo 2–3 %, dimethicone 1–3 %.' },
      { code: 'C', name: 'Pha nguội', min: 3, max: 8, holds: 'Urea, panthenol, chất bảo quản.' },
    ],
    active: { min: 3, max: 8, note: 'Urea 2–5 % (thêm ở pha nguội), panthenol 1–2 %.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol + ethylhexylglycerin.' },
    ph: [5.5, 6.5], phNote: 'Urea bền hơn ở pH gần trung tính; tránh pH thấp.',
    steps: ['Như kem dưỡng ẩm: đun pha A, B tới 70–75 °C, nhũ hoá, khuấy nguội.', 'Urea thêm dưới 40 °C (urea phân huỷ khi đun lâu).', 'Chỉnh pH, đóng tuýp.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_stick_blender', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'F'], watch: ['Mùi khai, pH tăng dần: urea phân huỷ; giảm urea hoặc thêm đệm.', 'Tách lớp ở lọ nóng.'] },
    micro: MICRO_WATER,
    pao: 6, packaging: 'Tuýp.',
    starter: [
      { id: 'ing_glycerin', pct: 5 }, { id: 'ing_xanthan', pct: 0.2 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_olivate_blend', pct: 5 }, { id: 'ing_cetearyl_alcohol', pct: 2 }, { id: 'ing_shea', pct: 5 }, { id: 'ing_sunflower', pct: 8 }, { id: 'ing_dimethicone', pct: 2 }, { id: 'ing_tocopherol', pct: 0.5 },
      { id: 'ing_urea', pct: 3 }, { id: 'ing_panthenol', pct: 1 }, { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'bo-duong-the',
    name: 'Bơ dưỡng thể (khan)',
    group: 'body', productType: 'leave_on', water: false, level: 'Dễ',
    summary: 'Bơ thực vật đánh bông, không nước. Ở Việt Nam bơ hạt mỡ chảy từ khoảng 32–35 °C nên phải tính chuyện để mát.',
    climate: ['Phòng không máy lạnh mùa hè dễ trên 32 °C: bơ chảy rồi đông lại thành hạt sạn. Để nơi mát hoặc tăng bơ ca cao.', 'Không cần chất bảo quản nếu giữ khô.'],
    usage: ['Bôi lượng nhỏ lên da ẩm sau tắm, xoa kỹ.', 'Lấy bằng tay ướt từ hũ: nước lọt vào, nên dùng thìa.'],
    goodFor: ['Da thân rất khô, gót chân, khuỷu tay.'],
    avoid: ['Da dễ nổi mụn lưng, ngực: dùng lượng ít hoặc chọn lotion.'],
    phases: [
      { code: 'A', name: 'Bơ', min: 55, max: 75, temp: [70, 75], holds: 'Bơ hạt mỡ, bơ xoài, bơ ca cao.' },
      { code: 'B', name: 'Dầu lỏng', min: 20, max: 40, holds: 'Dầu hạnh nhân, hướng dương, jojoba.' },
      { code: 'C', name: 'Bột giảm nhờn và chống oxy hoá', min: 1, max: 8, holds: 'Tinh bột ngô 3–5 %, vitamin E.' },
    ],
    active: { min: 0, max: 2, note: 'Có thể thêm chiết xuất tan dầu.' },
    preservative: { min: 0, max: 0, note: 'Không cần nếu giữ khô; vitamin E chống ôi.' },
    ph: null, phNote: 'Không đo pH.',
    steps: ['Đun chảy bơ ở 70–75 °C, giữ 15–20 phút để tránh hạt sạn sau này.', 'Thêm dầu, để nguội rồi cho vào ngăn mát tới khi đặc như sáp mềm.', 'Thêm tinh bột, vitamin E, đánh bằng máy đánh trứng 5–10 phút tới bông xốp.', 'Cho vào hũ sạch, khô.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_hand_mixer', 'eq_spatula', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'C'], watch: ['Lọ nóng chảy lỏng rồi đông lại sạn: tăng bơ ca cao hoặc ghi rõ "bảo quản dưới 30 °C".', 'Mùi ôi sau 2–3 tháng.'] },
    micro: MICRO_ANHYDROUS,
    pao: 6, packaging: 'Hũ kín kèm thìa.',
    starter: [
      { id: 'ing_shea', pct: 40 }, { id: 'ing_mango_butter', pct: 20 }, { id: 'ing_cocoa_butter', pct: 10 },
      { id: 'ing_almond', pct: 25 }, { id: 'ing_zea_mays_starch', pct: 4.5 }, { id: 'ing_tocopherol', pct: 0.5 },
    ],
  },
  {
    slug: 'tay-da-chet-duong',
    name: 'Tẩy da chết cơ thể bằng đường',
    group: 'body', productType: 'rinse_off', water: false, level: 'Dễ',
    summary: 'Hạt đường trong dầu, có chất nhũ hoá để dầu trôi khi tắm. Dùng cho thân, không dùng cho mặt.',
    climate: ['Mùa nồm, phòng tắm ẩm: đường hút ẩm, chảy nước, dễ mốc. Hũ kín, thìa khô.'],
    usage: ['Lấy bằng thìa khô, chà nhẹ lên da ướt rồi xả sạch, 1–2 lần mỗi tuần.', 'Dầu làm sàn nhà tắm trơn: cảnh báo trên nhãn.'],
    goodFor: ['Da thân sần, khô.'],
    avoid: ['Không dùng trên mặt, vùng da trầy xước, vừa cạo lông.', 'Không đổ nước vào hũ.'],
    phases: [
      { code: 'A', name: 'Hạt tẩy', min: 40, max: 60, holds: 'Đường kính (sucrose), có thể thay một phần bằng muối biển.' },
      { code: 'B', name: 'Dầu', min: 35, max: 55, holds: 'Dầu hướng dương, dừa, hạnh nhân.' },
      { code: 'C', name: 'Nhũ hoá và chống oxy hoá', min: 2, max: 8, holds: 'Polyglyceryl-4 oleate hoặc polysorbate 80 2–5 %, vitamin E.' },
    ],
    active: { min: 0, max: 2, note: 'Không cần hoạt chất.' },
    preservative: { min: 0, max: 0, note: 'Không cần nếu giữ khô; nếu khách hay để trong phòng tắm, cân nhắc thêm chất bảo quản tan dầu.' },
    ph: null, phNote: 'Không đo pH.',
    steps: ['Làm khô hoàn toàn dụng cụ, hũ.', 'Trộn dầu với chất nhũ hoá và vitamin E (dầu dừa đặc thì đun nhẹ cho chảy).', 'Trộn đường vào, đảo đều.', 'Cho vào hũ kín kèm thìa.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H'], watch: ['Dầu nổi lên trên: bình thường, khuấy trước khi dùng; nhiều quá thì thêm bột hoặc giảm dầu.', 'Đường chảy nước: hũ không kín.'] },
    micro: MICRO_ANHYDROUS,
    pao: 6, packaging: 'Hũ kín miệng rộng kèm thìa.',
    starter: [
      { id: 'ing_sucrose', pct: 50 }, { id: 'ing_sunflower', pct: 30 }, { id: 'ing_coconut', pct: 15.5 }, { id: 'ing_pg4_oleate', pct: 4 }, { id: 'ing_tocopherol', pct: 0.5 },
    ],
  },
  {
    slug: 'sua-tam',
    name: 'Sữa tắm dịu nhẹ',
    group: 'clean', productType: 'rinse_off', water: true, level: 'Trung bình',
    summary: 'Gel tắm từ chất làm sạch dịu, ít làm khô da khi tắm nhiều lần mỗi ngày trong mùa nóng.',
    climate: [HOT_HUMID, 'Tắm 2 lần mỗi ngày: chọn chất làm sạch dịu để da không khô căng.'],
    usage: ['Rửa trôi, lượng lớn, toàn thân.', 'Chai ở phòng tắm, hay bị nước vào.'],
    goodFor: ['Mọi loại da; da khô nên thêm glycerin.'],
    avoid: ['Không vượt 15 % chất hoạt động thực.', 'Hương liệu tối đa khoảng 0,5–1 %.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 55, max: 75, holds: 'Nước, glycerin, chất tạo đặc, chất tạo phức.' },
      { code: 'B', name: 'Chất hoạt động bề mặt', min: 20, max: 40, holds: 'Glucoside, betaine, isethionate.' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 5, holds: 'Panthenol, chất bảo quản, hương.' },
    ],
    active: { min: 0, max: 2, note: 'Panthenol 0,5–1 %.' },
    preservative: { min: 0.5, max: 1.2, note: 'Natri benzoat + kali sorbat ở pH ≤ 5,5.' },
    ph: [5, 5.5], phNote: 'Hạ pH glucoside bằng axit citric.',
    steps: ['Phân tán gôm trong glycerin, thêm nước.', 'Thêm từng chất hoạt động bề mặt, khuấy chậm tránh bọt.', 'Thêm pha nguội, đo pH, hạ về 5–5,5.', 'Để yên qua đêm rồi đóng chai.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_ph_meter', 'eq_pipette', 'eq_gloves', 'eq_goggles', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'C'], watch: ['Đục, tách ở lạnh.', 'Loãng dần ở nóng.'] },
    micro: MICRO_WATER,
    pao: 12, packaging: 'Chai vòi bơm.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_xanthan', pct: 0.5 }, { id: 'ing_sodium_phytate', pct: 0.1 },
      { id: 'ing_decyl_glucoside', pct: 15 }, { id: 'ing_capb', pct: 10 }, { id: 'ing_slmi', pct: 5 },
      { id: 'ing_panthenol', pct: 0.5 }, { id: 'ing_sodium_benzoate', pct: 0.4 }, { id: 'ing_potassium_sorbate', pct: 0.3 },
    ],
  },
  {
    slug: 'dau-duong-toc',
    name: 'Dầu dưỡng tóc (khan)',
    group: 'hair', productType: 'leave_on', water: false, level: 'Dễ',
    summary: 'Vài giọt cho ngọn tóc khô xơ, có dimethicone để bóng và không bết.',
    climate: ['Nóng ẩm làm tóc xù: dầu nhẹ, lượng ít.', 'Dầu dễ ôi khi để gần cửa sổ: chai tối màu.'],
    usage: ['1–3 giọt cho ngọn tóc ẩm hoặc khô, không bôi da đầu.'],
    goodFor: ['Tóc khô, xơ, uốn nhuộm.'],
    avoid: ['Da đầu dầu, gàu: không bôi lên chân tóc.'],
    phases: [
      { code: 'A', name: 'Dầu và este', min: 90, max: 99, holds: 'Dầu argan, trà (camellia), este nhẹ.' },
      { code: 'B', name: 'Silicone hoặc thay thế', min: 0, max: 8, holds: 'Dimethicone 2–5 %.' },
      { code: 'C', name: 'Chống oxy hoá', min: 0.2, max: 1, holds: 'Vitamin E.' },
    ],
    active: { min: 0, max: 2, note: 'Không cần hoạt chất.' },
    preservative: { min: 0, max: 0, note: 'Không cần (không nước).' },
    ph: null, phNote: 'Không đo pH.',
    steps: ['Làm khô dụng cụ, chai.', 'Cân và trộn dầu, este, dimethicone.', 'Thêm vitamin E, đóng chai nhỏ giọt hoặc vòi bơm.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_spatula', 'eq_pipette', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'L'], watch: ['Mùi ôi.', 'Đục ở lạnh: bình thường với một số dầu.'] },
    micro: MICRO_ANHYDROUS,
    pao: 12, packaging: 'Chai thuỷ tinh tối, vòi bơm nhỏ.',
    starter: [
      { id: 'ing_argan', pct: 30 }, { id: 'ing_camellia_oleifera_seed_oil', pct: 25 }, { id: 'ing_coco_caprylate', pct: 15 }, { id: 'ing_cct', pct: 20 },
      { id: 'ing_dimethicone', pct: 5 }, { id: 'ing_jojoba', pct: 4.5 }, { id: 'ing_tocopherol', pct: 0.5 },
    ],
  },
  {
    slug: 'kem-u-toc',
    name: 'Kem ủ tóc (rửa trôi)',
    group: 'hair', productType: 'rinse_off', water: true, level: 'Trung bình',
    summary: 'Đặc và giàu hơn dầu xả: ủ 5–15 phút cho tóc hư tổn.',
    climate: [HOT_HUMID],
    usage: ['Thoa thân và ngọn tóc, ủ 5–15 phút, xả sạch; 1–2 lần mỗi tuần.'],
    goodFor: ['Tóc khô, hư tổn do nhuộm, uốn, nắng.'],
    avoid: ['Không thoa da đầu dầu.', 'Behentrimonium gây cay mắt: đeo kính khi cân.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 72, max: 85, temp: [70, 75], holds: 'Nước, glycerin.' },
      { code: 'B', name: 'Pha dầu cation', min: 10, max: 20, temp: [75, 80], holds: 'Behentrimonium methosulfat 3–5 %, cồn béo 4–6 %, bơ và dầu 3–8 %.' },
      { code: 'C', name: 'Pha nguội', min: 2, max: 6, holds: 'Protein thuỷ phân, panthenol, chất bảo quản.' },
    ],
    active: { min: 1, max: 5, note: 'Protein thuỷ phân 1–3 %, panthenol 1 %.' },
    preservative: { min: 0.5, max: 1.2, note: 'Phenoxyethanol + ethylhexylglycerin.' },
    ph: [4, 5], phNote: 'pH thấp hợp chất dưỡng cation.',
    steps: ['Đun pha A, B tới 75–80 °C.', 'Đổ B vào A, đánh nhũ, khuấy tới nguội (kem sẽ đặc dần).', 'Dưới 40 °C thêm pha C, chỉnh pH.'],
    tools: ['eq_scale', 'eq_beaker', 'eq_water_bath', 'eq_thermometer', 'eq_stick_blender', 'eq_spatula', 'eq_ph_meter', 'eq_gloves', 'eq_goggles', 'eq_mask', 'eq_ethanol70', 'eq_jars'],
    stability: { codes: ['R', 'H', 'F'], watch: ['Đặc cứng sau vài ngày: giảm cồn béo.', 'Tách nước ở lọ nóng.'] },
    micro: MICRO_WATER,
    pao: 6, packaging: 'Tuýp hoặc hũ kèm thìa.',
    starter: [
      { id: 'ing_glycerin', pct: 3 }, { id: 'ing_behentrimonium_methosulfate', pct: 4 }, { id: 'ing_cetearyl_alcohol', pct: 5 }, { id: 'ing_shea', pct: 3 }, { id: 'ing_argan', pct: 2 },
      { id: 'ing_hydrolyzed_wheat_protein', pct: 2 }, { id: 'ing_panthenol', pct: 1 }, { id: 'ing_phenoxyethanol', pct: 0.9 }, { id: 'ing_ehg', pct: 0.2 },
    ],
  },
  {
    slug: 'san-pham-tre-nho',
    name: 'Sản phẩm cho trẻ dưới 3 tuổi',
    group: 'special', productType: 'leave_on', water: true, level: 'Nâng cao',
    notRecommended:
      'Không nên tự làm mỹ phẩm cho trẻ dưới 3 tuổi để dùng thường xuyên hay để bán. Da trẻ mỏng và hấp thu nhiều hơn theo cân nặng; giới hạn vi sinh cho nhóm này chặt hơn sản phẩm thông thường; nhiều tinh dầu, hương liệu, chất bảo quản phải tránh hoặc có giới hạn riêng (ví dụ salicylic acid không dùng cho trẻ dưới 3 tuổi trừ dầu gội). Dùng sản phẩm đã có kiểm nghiệm vi sinh và đánh giá an toàn.',
    summary: 'Chỉ để tham khảo vì sao cần thận trọng; không có công thức khởi điểm.',
    climate: ['Nóng ẩm làm trẻ dễ rôm sảy, hăm: ưu tiên giữ khô, thoáng hơn là bôi nhiều sản phẩm.'],
    usage: ['Trẻ hay đưa tay lên miệng, mắt: một phần sản phẩm bị nuốt hoặc vào mắt.'],
    goodFor: ['Học yêu cầu an toàn; hỏi bác sĩ nhi khoa, da liễu khi trẻ có vấn đề da.'],
    avoid: ['Không dùng tinh dầu, hương liệu.', 'Không tự làm kem trị hăm, kem chống nắng cho trẻ.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 70, max: 90, holds: 'Nước, chất giữ ẩm.' },
      { code: 'B', name: 'Pha dầu', min: 8, max: 25, holds: 'Dầu ít gây dị ứng, chất nhũ hoá dịu.' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 5, holds: 'Chất bảo quản phù hợp trẻ nhỏ.' },
    ],
    active: { min: 0, max: 2, note: 'Hạn chế tối đa hoạt chất.' },
    preservative: { min: 0.5, max: 1, note: 'Chỉ chất có đánh giá an toàn cho trẻ dưới 3 tuổi; không tự chọn.' },
    ph: [5, 6.5], phNote: 'Gần pH da trẻ.',
    steps: ['Không đưa ra cách làm.'],
    tools: [],
    stability: { codes: ['R', 'H', 'F'], watch: ['Bắt buộc thử nghiệm tại phòng kiểm nghiệm.'] },
    micro: MICRO_WATER,
    pao: 3, packaging: 'Tuýp hoặc chai bơm.',
    starter: [],
  },
  {
    slug: 'kem-chong-nang',
    name: 'Kem chống nắng',
    group: 'special', productType: 'leave_on', water: true, level: 'Nâng cao',
    notRecommended:
      'Không nên tự làm kem chống nắng để dùng thay sản phẩm thương mại. Chỉ số SPF, PA phụ thuộc cách hạt kẽm oxit, titan dioxit phân tán và phải đo bằng thiết bị (ISO 24444, ISO 24443); kem tự làm thường chỉ đạt một phần nhỏ SPF tính trên giấy, dễ gây cháy nắng và tăng nguy cơ ung thư da. Bán kem chống nắng không có kết quả đo SPF là ghi nhãn sai.',
    summary: 'Chỉ để tham khảo cấu trúc; không có công thức khởi điểm.',
    climate: ['Chỉ số UV ở Việt Nam thường 10–12 (rất cao) vào buổi trưa: chống nắng là việc không thể đoán.'],
    usage: ['Bôi 2 mg/cm² (khoảng 1/4 thìa cà phê cho mặt), bôi lại sau 2 giờ hoặc khi ra mồ hôi.'],
    goodFor: ['Học cấu trúc công thức; làm kem dưỡng có kẽm oxit không ghi SPF.'],
    avoid: ['Không ghi SPF, PA khi chưa đo.', 'Không dùng kem tự làm làm lớp chống nắng duy nhất.'],
    phases: [
      { code: 'A', name: 'Pha nước', min: 50, max: 70, holds: 'Nước, chất giữ ẩm, chất tạo đặc.' },
      { code: 'B', name: 'Pha dầu và màng lọc', min: 25, max: 45, holds: 'Dầu phân tán tốt, chất nhũ hoá, kẽm oxit / titan dioxit 15–25 % (đã bọc, phân tán sẵn).' },
      { code: 'C', name: 'Pha nguội', min: 1, max: 5, holds: 'Chất bảo quản.' },
    ],
    active: { min: 15, max: 25, note: 'Màng lọc vô cơ; giới hạn pháp lý: kẽm oxit, titan dioxit tối đa 25 % (EU).' },
    preservative: { min: 0.5, max: 1.2, note: 'Như kem dưỡng.' },
    ph: [6, 7.5], phNote: 'Kẽm oxit tan một phần ở pH thấp.',
    steps: ['Không đưa ra cách làm để tránh hiểu là có thể tự làm kem đạt SPF.'],
    tools: [],
    stability: { codes: ['R', 'H', 'F'], watch: ['Bột kết tụ, vệt trắng không đều: phân tán kém, SPF thực thấp hơn nhiều.'] },
    micro: MICRO_WATER,
    pao: 6, packaging: 'Tuýp.',
    starter: [],
  },
]

export const templateBySlug = (slug: string) => FORMULA_TEMPLATES.find((t) => t.slug === slug) ?? null

/** Tổng % khởi điểm (không tính nước) */
export const starterFixed = (t: FormulaTemplate) => Math.round(t.starter.reduce((s, x) => s + x.pct, 0) * 1000) / 1000

/** Công thức khởi điểm đầy đủ: thêm nước phần còn lại cho sản phẩm có nước */
export function starterRows(t: FormulaTemplate): { id: string; pct: number }[] {
  if (!t.starter.length) return []
  const fixed = starterFixed(t)
  const rest = Math.round((100 - fixed) * 1000) / 1000
  return t.water && rest > 0 ? [{ id: 'ing_aqua', pct: rest }, ...t.starter] : t.starter
}

/** Chuỗi ?f= cho phòng pha chế (id bỏ tiền tố ing_) */
export const labParam = (rows: { id: string; pct: number }[]) => rows.map((r) => `${r.id.replace(/^ing_/, '')}:${r.pct}`).join(',')
