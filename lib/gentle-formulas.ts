/**
 * Công thức dịu nhẹ: biến thể nhẹ của các mẫu công thức và công thức mở, cùng vài món dựng mới.
 * Quy tắc chung: không hương liệu, không chất từ lúa mì, lúa mạch, yến mạch; ít dầu và bơ cho trời nóng ẩm; dùng dạng êm của hoạt chất
 * (không retinol, không axit đậm). Bản trên giấy, chưa pha thử, nên trang luôn ghi rõ.
 *
 * Bản dịu nhẹ của một Công thức Pro cũng chỉ thành viên Pro xem được (lib/gentle-list.ts).
 * Không nhập giá trị nào để kiểm thử chạy thẳng bằng Node: scripts/check-gentle-formulas.mts.
 */
import type { TemplateCategory } from './formula-templates.ts'

/** [mã nguyên liệu, %, tên ghi trong bảng nếu là dung dịch pha sẵn] */
export type GentleItem = [id: string, pct: number, name?: string]
export type GentleFormula = {
  slug: string
  name: string
  category: TemplateCategory
  productType: 'leave_on' | 'rinse_off'
  /** bản gốc: mẫu công thức, công thức trong thư viện mở, hoặc bài nên đọc nếu là món dựng mới */
  from: { template: string } | { recipe: string; title: string } | { read: string; title: string }
  ph: [number, number] | null
  /** hạn sau mở nắp (tháng) */
  pao: number
  /** cỡ mẻ gợi ý (g) */
  batch: number
  /** một dòng ở danh sách; với bản Pro thì ai cũng thấy nên không ghi tỷ lệ */
  summary: string
  /** khác bản gốc ở đâu */
  change: string
  use: string
  caution?: string
  phases: { name: string; items: GentleItem[] }[]
  /** tỷ lệ mở trong phòng pha chế khi bảng ghi dung dịch pha sẵn: quy về chất thật */
  lab?: GentleItem[]
  steps: string[]
}

/** Mẫu đã dịu sẵn, không cần bản riêng: danh sách nối thẳng sang mẫu gốc */
export const ALREADY_GENTLE = [
  'son-duong-hat-dieu-mau', 'son-tint-gel-nuoc-it-kho-moi', 'son-bong', 'mat-na-ngu-moi-nguoi-ngu-ha-mieng', 'son-duong-co-mau-tu-nhien-cho-nam', 'xit-diu-da-dau-toc-tet',
]

export const GENTLE_FORMULAS: GentleFormula[] = [
  {
    slug: 'serum-vitamin-c-dang-diu', name: 'Serum vitamin C dạng dịu',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'serum-vitamin-c' }, ph: [6.5, 7], pao: 3, batch: 30,
    summary: 'Natri ascorbyl phosphat 3%, pH gần trung tính nên ít rát hơn vitamin C dạng axit.',
    change: 'Thay 10% vitamin C dạng axit bằng 3% natri ascorbyl phosphat. Dạng mới bền và êm hơn, đổi lại làm sáng chậm hơn. Bỏ axit ferulic vì chỉ cần khi dùng vitamin C dạng axit.',
    use: 'Buổi sáng, 3–4 giọt, trước kem chống nắng.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 87.3], ['ing_propanediol', 5], ['ing_glycerin', 3], ['ing_hec', 0.5], ['ing_sodium_phytate', 0.1]] },
      { name: 'Nguội', items: [['ing_sodium_ascorbyl_phosphate', 3], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc HEC vào glycerin và propanediol, khuấy ướt đều rồi đổ nước, khuấy tới khi gel trong.',
      'Thêm natri phytat và natri ascorbyl phosphat, khuấy tan, không đun.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 6,5–7.',
      'Đóng chai tối màu, ghi ngày pha.',
    ],
  },
  {
    slug: 'kem-phuc-hoi-ban-mong', name: 'Kem phục hồi hàng rào da, bản mỏng',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'kem-phuc-hoi' }, ph: [5, 5.5], pao: 3, batch: 50,
    summary: 'Đủ ceramide và cholesterol, bớt dầu và bơ để da không bí khi trời nóng.',
    change: 'Bỏ 4% bơ hạt mỡ và axit stearic, bớt dầu và cồn béo. Vitamin B3 tăng lên 4%.',
    use: 'Buổi tối, khi da căng hoặc bong nhẹ. Vùng chữ T thoa thật mỏng.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 74.2], ['ing_glycerin', 3], ['ing_xanthan', 0.2], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetearyl_alcohol', 1.5], ['ing_squalane', 5], ['ing_cct', 4], ['ing_ceramide_np', 0.2], ['ing_ceramide_ap', 0.1], ['ing_cholesterol', 0.2], ['ing_phytosphingosine', 0.1], ['ing_tocopherol', 0.3]] },
      { name: 'C. Nguội', items: [['ing_niacinamide', 4], ['ing_panthenol', 2], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Ceramide nóng chảy ở khoảng 90 °C: đun riêng ceramide, cholesterol trong một phần dầu tới trong, rồi gộp vào pha B.',
      'Đun pha A tới 75 °C, pha B tới 80–85 °C, nhũ hoá.',
      'Khuấy nguội, thêm pha C dưới 40 °C, chỉnh pH.',
    ],
  },
  {
    slug: 'kem-cho-ngay-lanh-ban-nhe', name: 'Kem cho ngày lạnh, bản nhẹ',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'kem-duong-vung-cao' }, ph: [5, 6], pao: 3, batch: 30,
    summary: 'Kem đủ dày cho chuyến đi vùng lạnh, khô, nhưng không nặng mặt.',
    change: 'Chất béo từ gần 28% còn khoảng 15%: bơ hạt mỡ từ 8% còn 2%, dầu hướng dương từ 6% còn 3%.',
    use: 'Dùng khi đi nơi lạnh, khô. Ở nơi nóng ẩm thì chọn kem mỏng hơn.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 76.2], ['ing_glycerin', 5], ['ing_xanthan', 0.3], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetearyl_alcohol', 1.5], ['ing_shea', 2], ['ing_sunflower', 3], ['ing_squalane', 4], ['ing_ceramide_np', 0.2], ['ing_cholesterol', 0.2], ['ing_tocopherol', 0.3]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 2], ['ing_sodium_hyaluronate', 0.2], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Hoà ceramide NP, cholesterol vào pha dầu, đun 80–85 °C tới tan.',
      'Đun pha nước 75 °C, đổ pha dầu vào, đánh máy cầm tay 3 phút.',
      'Khuấy tay tới 40 °C, thêm panthenol, natri hyaluronat, chất bảo quản.',
      'Đo pH, đóng tuýp.',
    ],
  },
  {
    slug: 'son-duong-khong-bo-ca-cao', name: 'Son dưỡng môi không bơ ca cao',
    category: 'moi', productType: 'leave_on', from: { template: 'son-duong-moi' }, ph: null, pao: 12, batch: 20,
    summary: 'Sáp ong, bơ hạt mỡ, dầu thầu dầu và jojoba. Không hương liệu.',
    change: 'Bỏ bơ ca cao vì dễ gây bít tắc quanh viền môi. Đổi dầu hạnh nhân sang jojoba, nhẹ hơn và lâu ôi hơn.',
    use: 'Thoa gọn trong viền môi, ngày vài lần.',
    phases: [
      { name: 'Sáp', items: [['ing_beeswax', 25]] },
      { name: 'Bơ, dầu', items: [['ing_shea', 22], ['ing_ricinus_communis_seed_oil', 22], ['ing_jojoba', 30.5]] },
      { name: 'Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Sát khuẩn, làm khô dụng cụ và thỏi son.',
      'Đun cách thuỷ sáp cho chảy hẳn, thêm bơ và dầu, khuấy tới trong.',
      'Nhấc khỏi nồi, thêm vitamin E.',
      'Rót nhanh vào thỏi khi còn lỏng, để nguội ở nhiệt độ phòng (không cho vào tủ đông ngay, dễ nứt).',
    ],
  },
  {
    slug: 'nuoc-duong-len-men-b3', name: 'Nước dưỡng lên men, thêm vitamin B3',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/blog/hoat-chat-len-men-duong-da', title: 'Hoạt chất lên men dưỡng da' }, ph: [5, 6], pao: 3, batch: 100,
    summary: 'Dịch men 10% đi cùng vitamin B3 4%, dành phần chính cho chất có bằng chứng rõ hơn.',
    change: 'Dịch men giảm từ 30% còn 10% vì bằng chứng còn mỏng mà lại đắt nhất. Vitamin B3 tăng từ 2% lên 4%.',
    use: 'Sau rửa mặt, vỗ bằng tay sạch.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 80.8], ['ing_glycerin', 3], ['ing_niacinamide', 4], ['ing_panthenol', 1], ['ing_sodium_phytate', 0.1]] },
      { name: 'Nguội', items: [['ing_galactomyces', 10], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Hoà glycerin, natri phytat, vitamin B3, B5 vào nước, khuấy tan.',
      'Thêm dịch men đã lọc sạch, rồi thêm chất bảo quản.',
      'Đo pH, chỉnh về 5–6, đóng chai nắp nhỏ. Không dùng nước gạo tự ủ.',
    ],
  },
  {
    slug: 'kem-mat-nhe', name: 'Kem mắt nhẹ',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'kem-mat' }, ph: [5.5, 6.5], pao: 3, batch: 30,
    summary: 'Ít dầu, có caffeine 1% và vitamin B5 2%.',
    change: 'Dầu giảm từ 10% còn 6%, vitamin B5 tăng lên 2%.',
    use: 'Chấm quanh hốc mắt, tránh sát bờ mi. Kem dưỡng mặt mỏng cũng dùng thay được.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 82.3], ['ing_glycerin', 3], ['ing_xanthan', 0.2], ['ing_sodium_phytate', 0.1], ['ing_caffeine', 1]] },
      { name: 'B. Dầu', items: [['ing_glyceryl_stearate_citrate', 3], ['ing_cetyl_alcohol', 1], ['ing_squalane', 3], ['ing_cct', 3], ['ing_tocopherol', 0.3]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 2], ['ing_sodium_hyaluronate', 0.1], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Đun pha A và pha B tới 70–75 °C, nhũ hoá, khuấy nguội.',
      'Caffeine hoà tan trong pha nước khi còn ấm (tan chậm ở nước lạnh).',
      'Dưới 40 °C thêm pha C, chỉnh pH.',
    ],
  },
  {
    slug: 'sua-rua-mat-gel-diu', name: 'Sữa rửa mặt gel, bản dịu nhẹ',
    category: 'lam-sach', productType: 'rinse_off', from: { template: 'sua-rua-mat' }, ph: [5, 5.2], pao: 3, batch: 100,
    summary: 'Ít chất làm sạch, nhiều glycerin, rửa xong đỡ căng rít.',
    change: 'Nguyên liệu làm sạch giảm từ 25% còn 18%, glycerin tăng lên 5%. Gôm tăng nhẹ vì ít chất làm sạch thì gel loãng hơn.',
    use: 'Tối nào cũng rửa. Buổi sáng da không bóng dầu thì rửa bằng nước là đủ.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 74.4], ['ing_glycerin', 5], ['ing_xanthan', 0.8], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Làm sạch', items: [['ing_coco_glucoside', 10], ['ing_capb', 8]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 1], ['ing_sodium_benzoate', 0.4], ['ing_potassium_sorbate', 0.3]] },
    ],
    steps: [
      'Sát khuẩn dụng cụ.',
      'Phân tán chất tạo đặc trong glycerin, thêm nước.',
      'Thêm từng chất hoạt động bề mặt, khuấy chậm bằng đũa (không dùng máy xay, sẽ ra bọt).',
      'Thêm pha nguội, đo pH, hạ về 5–5,2.',
      'Để yên qua đêm cho hết bọt rồi đóng chai.',
    ],
  },
  {
    slug: 'dau-duong-da-nhe', name: 'Dầu dưỡng da nhẹ',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'dau-duong-da' }, ph: null, pao: 6, batch: 30,
    summary: 'Jojoba, squalane, hướng dương và tầm xuân, không hương liệu.',
    change: 'Bỏ dầu MCT, tăng jojoba và dầu hướng dương giàu axit linoleic.',
    use: 'Buổi tối, 1–2 giọt vào chỗ khô. Tránh vùng hay bóng dầu.',
    phases: [
      { name: 'Dầu', items: [['ing_jojoba', 45], ['ing_squalane', 20], ['ing_sunflower', 24.5], ['ing_rosehip', 10]] },
      { name: 'Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Sát khuẩn và làm khô hoàn toàn dụng cụ, chai.',
      'Cân từng dầu vào cốc khô, khuấy nhẹ.',
      'Thêm vitamin E, trộn đều.',
      'Đóng chai nhỏ giọt tối màu.',
    ],
  },
  {
    slug: 'kem-u-toc-khong-lua-mi', name: 'Kem ủ tóc không lúa mì',
    category: 'toc', productType: 'rinse_off', from: { template: 'kem-u-toc' }, ph: [4, 5], pao: 3, batch: 100,
    summary: 'Protein gạo thay protein lúa mì, ít bơ để tóc không bết.',
    change: 'Đổi protein lúa mì sang protein gạo, giảm bơ hạt mỡ.',
    use: 'Từ tai xuống ngọn, 5–10 phút, tuần một lần. Xả sạch.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 79.9], ['ing_glycerin', 3]] },
      { name: 'B. Dầu', items: [['ing_behentrimonium_methosulfate', 4], ['ing_cetearyl_alcohol', 5], ['ing_shea', 2], ['ing_argan', 2]] },
      { name: 'C. Nguội', items: [['ing_hydrolyzed_rice_protein', 2], ['ing_panthenol', 1], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Đun pha A, B tới 75–80 °C.',
      'Đổ B vào A, đánh nhũ, khuấy tới nguội (kem sẽ đặc dần).',
      'Dưới 40 °C thêm pha C, chỉnh pH.',
    ],
  },
  {
    slug: 'kem-tay-cho-nguoi-rua-tay-nhieu', name: 'Kem tay cho người rửa tay nhiều',
    category: 'duong-the', productType: 'leave_on', from: { template: 'kem-tay' }, ph: [5.5, 6.5], pao: 3, batch: 50,
    summary: 'Thấm nhanh, có 3% urê, 2% dimethicone và 2% vitamin B5.',
    change: 'Giảm bơ và dầu cho đỡ nhờn tay, vitamin B5 tăng lên 2%.',
    use: 'Sau mỗi lần rửa tay. Tránh chỗ đang xước vì urê có thể xót.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 71.3], ['ing_glycerin', 5], ['ing_xanthan', 0.2], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetearyl_alcohol', 2], ['ing_shea', 3], ['ing_sunflower', 6], ['ing_dimethicone', 2], ['ing_tocopherol', 0.3]] },
      { name: 'C. Nguội', items: [['ing_urea', 3], ['ing_panthenol', 2], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Đun pha A và pha B tới 70–75 °C, nhũ hoá, khuấy nguội.',
      'Urea thêm dưới 40 °C (urea phân huỷ khi đun lâu).',
      'Chỉnh pH, đóng tuýp.',
    ],
  },
  {
    slug: 'xit-duong-da-khong-huong', name: 'Xịt dưỡng da không nước hoa hồng',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'xit-khoang' }, ph: [5, 6], pao: 3, batch: 100,
    summary: 'Glycerin, trehalose, vitamin B5 và allantoin trong nước cất.',
    change: 'Bỏ 30% nước cất hoa hồng vì mùi thơm tự nhiên cũng là hương liệu. Thêm 0,1% allantoin, vitamin B5 tăng lên 1%.',
    use: 'Khi da khô nóng, xịt rồi vỗ cho thấm. Không thay được kem chống nắng.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 93.7], ['ing_glycerin', 2], ['ing_sodium_pca', 1], ['ing_trehalose', 1], ['ing_sodium_phytate', 0.1], ['ing_panthenol', 1], ['ing_allantoin', 0.1]] },
      { name: 'Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Sát khuẩn chai xịt kỹ (cả vòi).',
      'Hoà tất cả vào pha nước.',
      'Thêm chất bảo quản, đo pH, lọc nếu có cặn rồi đóng chai.',
    ],
  },
  {
    slug: 'dau-goi-diu-khong-lua-mi', name: 'Dầu gội dịu không lúa mì',
    category: 'toc', productType: 'rinse_off', from: { template: 'dau-goi' }, ph: [4.8, 5.2], pao: 3, batch: 200,
    summary: 'Làm sạch đủ cho tóc nhiều dầu, dùng protein gạo.',
    change: 'Đổi protein lúa mì sang protein gạo. Phần làm sạch giữ nguyên.',
    use: 'Gội xong mới rửa mặt để dầu gội không đọng trên trán.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 61.9], ['ing_polyquaternium_10', 0.3], ['ing_glycerin', 2], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Làm sạch', items: [['ing_coco_glucoside', 15], ['ing_capb', 12], ['ing_sodium_lauroyl_sarcosinate', 6]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 1], ['ing_hydrolyzed_rice_protein', 1], ['ing_sodium_benzoate', 0.4], ['ing_potassium_sorbate', 0.3]] },
    ],
    steps: [
      'Phân tán chất dưỡng cation vào nước, khuấy tới tan.',
      'Thêm chất hoạt động bề mặt, khuấy chậm.',
      'Thêm pha nguội, đo pH, hạ về 4,8–5,2.',
      'Chỉnh độ đặc bằng muối hoặc gôm, để yên cho hết bọt.',
    ],
  },
  {
    slug: 'serum-b3-cho-da-dau-vet-tham', name: 'Serum vitamin B3 cho da dầu, vết thâm',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'serum-goc-nuoc' }, ph: [5, 6], pao: 3, batch: 30,
    summary: 'Vitamin B3 4%, thêm 2% dẫn chất tan của axit azelaic.',
    change: 'Vitamin B3 từ 5% còn 4%, vẫn trong khoảng có tác dụng mà êm hơn. Thêm 2% kali azeloyl diglycinat, không mua được thì thay bằng nước.',
    use: 'Sáng và tối, 3–4 giọt. Dùng đều 8–12 tuần mới đánh giá.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 82.1], ['ing_glycerin', 3], ['ing_propanediol', 3], ['ing_hec', 0.5], ['ing_sodium_phytate', 0.1]] },
      { name: 'Nguội', items: [['ing_niacinamide', 4], ['ing_potassium_azeloyl_diglycinate', 2], ['ing_panthenol', 2], ['ing_centella', 2], ['ing_sodium_hyaluronate', 0.2], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Sát khuẩn dụng cụ.',
      'Hoà tan chất tạo đặc trong glycerin rồi thêm nước.',
      'Hoà tan từng hoạt chất, đợi tan hết rồi mới thêm chất sau.',
      'Thêm chất bảo quản, đo pH và chỉnh.',
      'Lọc qua vải lọc mịn nếu còn cặn, đóng chai nhỏ giọt tối màu.',
    ],
  },
  {
    slug: 'serum-hai-lop-it-dau', name: 'Serum hai lớp, ít dầu hơn',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'serum-hai-lop' }, ph: [5, 5.2], pao: 3, batch: 30,
    summary: 'Lắc lên mới hoà vào nhau: lớp nước có vitamin B3, lớp dầu mỏng hơn mẫu gốc.',
    change: 'Lớp dầu giảm từ 20% còn 12%, đổi dầu MCT sang coco-caprylate thấm nhanh. Vitamin B3 tăng lên 4%.',
    use: 'Lắc kỹ trước khi nhỏ. Tối nào da khô thì dùng thay serum và kem.',
    phases: [
      { name: 'A. Lớp nước', items: [['ing_aqua', 79], ['ing_glycerin', 3], ['ing_niacinamide', 4], ['ing_panthenol', 1], ['ing_sodium_phytate', 0.1], ['ing_sodium_benzoate', 0.4], ['ing_potassium_sorbate', 0.3]] },
      { name: 'B. Lớp dầu', items: [['ing_squalane', 8], ['ing_coco_caprylate', 4], ['ing_tocopherol', 0.2]] },
    ],
    steps: [
      'Pha lớp nước, đo pH, chỉnh.',
      'Pha lớp dầu riêng.',
      'Rót lớp nước vào chai trước, lớp dầu sau.',
      'Lắc thử: phải tách lại rõ trong 1–5 phút.',
    ],
  },
  {
    slug: 'sap-tay-trang-diu', name: 'Sáp tẩy trang, ít chất dễ bít tắc',
    category: 'lam-sach', productType: 'rinse_off', from: { template: 'sap-tay-trang-san-khau' }, ph: null, pao: 12, batch: 50,
    summary: 'Sáp chảy trên da, gặp nước thành sữa rồi trôi đi.',
    change: 'PEG-7 glyceryl cocoate giảm từ 5% còn 2% vì dễ gây bít tắc, polysorbate 80 tăng lên 5% để vẫn trôi với nước.',
    use: 'Khi trang điểm đậm. Rửa lại ngay bằng sữa rửa mặt.',
    phases: [
      { name: 'Sáp', items: [['ing_beeswax', 8]] },
      { name: 'Bơ, dầu', items: [['ing_sunflower', 66.5], ['ing_cct', 18]] },
      { name: 'Rửa trôi', items: [['ing_peg7_glyceryl_cocoate', 2], ['ing_polysorbate80', 5]] },
      { name: 'Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Đun cách thuỷ sáp ong với dầu tới chảy.',
      'Nhấc ra, khuấy, khi còn 55 °C thêm PEG-7 glyceryl cocoate, polysorbate 80, tocopherol.',
      'Rót vào hũ, để đông ở nhiệt độ phòng.',
      'Thử: xoa lên mu bàn tay đã kẻ chì, thêm nước, phải thành sữa trắng và trôi hết.',
    ],
  },
  {
    slug: 'phan-phu-mau-it-hut-kho', name: 'Phấn phủ màu, ít hút khô',
    category: 'trang-diem-nen', productType: 'leave_on', from: { template: 'phan-phu-mau-da-ngam' }, ph: null, pao: 12, batch: 20,
    summary: 'Bớt đất sét và silica để má không khô mốc.',
    change: 'Đất sét giảm từ 16% còn 8%, silica từ 6% còn 4%. Thêm 5% lauroyl lysin cho mịn.',
    use: 'Dặm vùng bóng dầu, bỏ qua hai má nếu da khô.',
    phases: [
      { name: 'A. Bột', items: [['ing_sericite', 50], ['ing_oryza_sativa_starch', 25], ['ing_kaolin', 8], ['ing_silica', 4], ['ing_zinc_stearate', 5], ['ing_lauroyl_lysine', 5]] },
      { name: 'B. Màu', items: [['ing_ci_77492', 2], ['ing_ci_77491', 0.7], ['ing_ci_77499', 0.3]] },
    ],
    steps: [
      'Đeo khẩu trang, găng tay; cân oxit sắt bằng cân 0,01 g.',
      'Nghiền oxit sắt với khoảng 10 g sericite trong cối hoặc máy xay khô cho tới khi không còn vệt màu.',
      'Trộn với phần còn lại, rây ba lần qua lưới thật mịn.',
      'Thử màu trên da quai hàm; muốn sáng hơn giảm tổng màu còn 1,5–2 %, muốn ngăm hơn tăng tới 4–5 % (thêm vàng, đỏ trước, đen rất ít vì đen dễ làm xám).',
      'Ghi lại tỷ lệ từng màu cho mỗi tông để làm lại cho đúng.',
    ],
  },
  {
    slug: 'dau-duong-toc-nhe', name: 'Dầu dưỡng tóc nhẹ',
    category: 'toc', productType: 'leave_on', from: { template: 'dau-duong-toc' }, ph: null, pao: 12, batch: 30,
    summary: 'Argan và jojoba là chính, lỡ dính trán cũng ít bí.',
    change: 'Dầu hạt trà giảm từ 25% còn 10%, bù bằng argan và jojoba.',
    use: '2–3 giọt ở ngọn tóc, không thoa da đầu.',
    phases: [
      { name: 'Dầu', items: [['ing_argan', 40], ['ing_camellia_oleifera_seed_oil', 10], ['ing_coco_caprylate', 15], ['ing_cct', 20], ['ing_dimethicone', 5], ['ing_jojoba', 9.5]] },
      { name: 'Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Làm khô dụng cụ, chai.',
      'Cân và trộn dầu, este, dimethicone.',
      'Thêm vitamin E, đóng chai nhỏ giọt hoặc vòi bơm.',
    ],
  },
  {
    slug: 'kem-nen-long-bot-kho', name: 'Kem nền lỏng mỏng, bớt khô',
    category: 'trang-diem-nen', productType: 'leave_on', from: { template: 'kem-nen-long-mong-da-dau-nong-am' }, ph: [5.5, 7], pao: 3, batch: 30,
    summary: 'Kem nền mỏng cho da vừa bóng dầu vừa dễ mốc.',
    change: 'Bột hút dầu giảm một nửa, glycerin tăng lên 5%. Màu giữ nguyên.',
    use: 'Thoa mỏng khi cần. Titan trong công thức chỉ tạo màu, không tính là chống nắng.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 67.53], ['ing_glycerin', 5], ['ing_butylene_glycol', 3], ['ing_xanthan', 0.3], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetearyl_alcohol', 1], ['ing_dicaprylyl_carbonate', 5], ['ing_dimethicone', 2], ['ing_tocopherol', 0.3]] },
      { name: 'C. Màu, bột', items: [['ing_ci_77891', 7], ['ing_ci_77492', 1.2], ['ing_ci_77491', 0.35], ['ing_ci_77499', 0.12], ['ing_silica', 1], ['ing_nylon_12', 1]] },
      { name: 'D. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Sát khuẩn dụng cụ, chai lọ bằng cồn 70%, để khô.',
      'Cân bột màu (cân 0,01 g), cho vào cối cùng khoảng 3 % glycerin, nghiền thật mịn tới khi không còn hạt, vệt màu đều khi miết trên giấy trắng.',
      'Pha A: rắc xanthan vào phần glycerin còn lại và butylene glycol, khuấy tan rồi đổ nước, thêm natri phytat. Đun A và B riêng tới 70–75 °C.',
      'Đổ B vào A, đánh máy xay cầm tay 1–2 phút từng đợt ngắn; cho hồ màu và silica, nylon-12 vào, đánh tiếp 1 phút cho màu đều.',
      'Khuấy nhẹ tới khi nguội; dưới 40 °C thêm chất bảo quản, đo pH.',
      'Chỉnh tông: thử trên quai hàm dưới ánh sáng ban ngày. Ngả xám: giảm titan dioxit; ngả hồng: giảm oxit đỏ; quá vàng: thêm chút oxit đỏ. Mỗi lần chỉnh 0,05–0,1 % và ghi lại vào nhật ký mẻ.',
      'Đóng chai bơm hoặc chai có vòi nhỏ giọt.',
    ],
  },
  {
    slug: 'kem-dem-mong-khong-retinol', name: 'Kem đêm mỏng, không retinol',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'kem-ngu-may-lanh' }, ph: [5, 6], pao: 3, batch: 50,
    summary: 'Kem cho đêm nằm máy lạnh, có vitamin B3, không retinol.',
    change: 'Bỏ bơ hạt mỡ, thêm 3% vitamin B3, ít dầu hướng dương và vitamin E.',
    use: 'Buổi tối, bước cuối cùng.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 76.7], ['ing_glycerin', 5], ['ing_xanthan', 0.3], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetyl_alcohol', 1], ['ing_squalane', 4], ['ing_sunflower', 1.5], ['ing_tocopherol', 0.2]] },
      { name: 'C. Nguội', items: [['ing_sodium_pca', 1], ['ing_sodium_hyaluronate', 0.2], ['ing_niacinamide', 3], ['ing_panthenol', 2], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Đun pha nước và pha dầu riêng tới 70–75 °C, đổ dầu vào nước, đánh máy 2 phút.',
      'Khuấy tay tới 40 °C, thêm natri PCA, natri hyaluronat đã ngâm nở, vitamin B3, B5 và chất bảo quản.',
      'Đo pH, chỉnh về 5–6, đóng chai bơm.',
    ],
  },
  {
    slug: 'kem-duong-am-mong-nhe', name: 'Kem dưỡng ẩm mỏng nhẹ',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'kem-duong-am' }, ph: [5, 6], pao: 3, batch: 50,
    summary: 'Tổng dầu 10%, glycerin và vitamin B5 cao hơn, vitamin B3 4%.',
    change: 'Tổng dầu giảm từ 12% còn 10%, bớt dầu MCT, thêm coco-caprylate thấm nhanh. Glycerin và vitamin B5 tăng.',
    use: 'Kem chính buổi tối. Ban ngày trời nóng thì dùng gel không dầu.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 72.7], ['ing_glycerin', 4], ['ing_xanthan', 0.3], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetearyl_alcohol', 1.5], ['ing_cct', 3], ['ing_coco_caprylate', 3], ['ing_squalane', 4], ['ing_tocopherol', 0.3]] },
      { name: 'C. Nguội', items: [['ing_niacinamide', 4], ['ing_panthenol', 2], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Sát khuẩn dụng cụ, chai lọ bằng cồn 70%, để khô.',
      'Cân pha A; rắc gôm vào glycerin cho tan đều rồi mới đổ nước.',
      'Cân pha B. Đun cách thuỷ cả hai pha tới 70–75 °C, giữ 20 phút.',
      'Đổ pha B vào pha A, đánh máy xay cầm tay 1–2 phút từng đợt ngắn.',
      'Khuấy nhẹ tới khi nguội; dưới 40 °C thêm pha C, khuấy đều.',
      'Đo pH trên mẫu pha loãng 1:10, chỉnh về 5–6.',
      'Chia mẻ: một phần đóng chai dùng, một phần chia lọ thử ổn định.',
    ],
  },
  {
    slug: 'tonic-da-dau-khong-bac-ha', name: 'Nước dưỡng da đầu không bạc hà',
    category: 'toc', productType: 'leave_on', from: { template: 'tonic-da-dau-mu-bao-hiem' }, ph: [5, 6], pao: 3, batch: 100,
    summary: 'Kẽm PCA và piroctone olamin cho da đầu hay bí mũ.',
    change: 'Bỏ menthol và nước cất bạc hà vì là chất thơm, lại dễ rát. Vitamin B5 tăng lên 1%.',
    use: 'Xịt chân tóc khi da đầu bóng dầu, tránh mắt.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 93.4], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Hoà riêng', items: [['ing_propanediol', 3], ['ing_polysorbate20', 1], ['ing_piroctone_olamine', 0.3]] },
      { name: 'C. Nguội', items: [['ing_zinc_pca', 0.3], ['ing_panthenol', 1], ['ing_phenoxyethanol', 0.7], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Hoà piroctone olamin trong propanediol, thêm polysorbate 20, khuấy trong.',
      'Đổ từ từ vào nước, thêm natri phytat, kẽm PCA, vitamin B5, chất bảo quản.',
      'Đo pH, chỉnh về 5–6, đóng chai xịt vòi dài. Có cặn trắng thì bỏ natri phytat ở mẻ sau.',
    ],
  },
  {
    slug: 'kem-dem-ceramide-ban-nhe', name: 'Kem đêm có ceramide, bản nhẹ',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'kem-ngu-ngay-cho-nguoi-lam-ca-dem' }, ph: [5, 6], pao: 3, batch: 50,
    summary: 'Ceramide, beta-glucan và vitamin B3 trên nền ít dầu.',
    change: 'Bỏ dầu hạt trà, chỉ còn 5% squalane. Vitamin B3 tăng lên 4%, B5 lên 2%.',
    use: 'Buổi tối, khi da khô căng. Tránh gluten thì mua beta-glucan từ nấm men, không lấy loại từ yến mạch.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 77.5], ['ing_glycerin', 4], ['ing_xanthan', 0.3], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetyl_alcohol', 1], ['ing_squalane', 5], ['ing_ceramide_np', 0.2], ['ing_cholesterol', 0.2], ['ing_tocopherol', 0.2]] },
      { name: 'C. Nguội', items: [['ing_niacinamide', 4], ['ing_panthenol', 2], ['ing_beta_glucan', 0.5], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Hoà ceramide NP, cholesterol vào pha dầu, đun 80–85 °C tới tan.',
      'Đun pha nước 75 °C, đổ pha dầu vào, đánh máy cầm tay 2 phút.',
      'Khuấy tay tới 40 °C, thêm niacinamide, panthenol, beta-glucan, chất bảo quản.',
      'Đo pH, đóng chai bơm.',
    ],
  },
  {
    slug: 'mat-na-ngu-gel-khong-dau', name: 'Mặt nạ ngủ dạng gel',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'mat-na-ngu' }, ph: [5, 6], pao: 3, batch: 50,
    summary: 'Không dầu, vitamin B5 3% và allantoin.',
    change: 'Vitamin B3 giảm còn 2%, B5 tăng lên 3%, thêm allantoin.',
    use: 'Tuần 2–3 tối, lớp cuối cùng, thay cho kem. Tránh gluten thì mua beta-glucan từ nấm men.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 86.2], ['ing_glycerin', 5], ['ing_sclerotium', 1], ['ing_xanthan', 0.2], ['ing_sodium_phytate', 0.1]] },
      { name: 'Nguội', items: [['ing_niacinamide', 2], ['ing_panthenol', 3], ['ing_beta_glucan', 1], ['ing_allantoin', 0.2], ['ing_sodium_hyaluronate', 0.2], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Phân tán gôm trong glycerin, thêm nước, khuấy tới gel mịn.',
      'Hoà từng hoạt chất, thêm chất bảo quản.',
      'Đo pH, chỉnh; để yên cho hết bọt rồi đóng tuýp.',
    ],
  },
  {
    slug: 'nuoc-tay-trang-them-b5', name: 'Nước tẩy trang thêm vitamin B5',
    category: 'lam-sach', productType: 'leave_on', from: { template: 'nuoc-tay-trang' }, ph: [5.5, 6.5], pao: 3, batch: 200,
    summary: 'Ít chất làm sạch, không hương liệu, không cồn khô.',
    change: 'Chỉ tăng vitamin B5 lên 1%.',
    use: 'Mỗi tối, lau xong rửa lại bằng sữa rửa mặt.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 91.3], ['ing_glycerin', 3], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Làm sạch', items: [['ing_poloxamer_184', 2], ['ing_caprylyl_capryl_glucoside', 1.5]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 1], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Sát khuẩn dụng cụ.',
      'Hoà chất làm sạch vào nước, khuấy nhẹ (tránh bọt).',
      'Thêm glycerin, panthenol, chất bảo quản.',
      'Đo pH, chỉnh về 5,5–6,5; đóng chai nắp nhấn.',
    ],
  },
  {
    slug: 'mat-na-nghe-it-dat-set', name: 'Mặt nạ nghệ, ít đất sét',
    category: 'duong-mat', productType: 'rinse_off', from: { template: 'mat-na-nghe-khong-o-vang' }, ph: null, pao: 6, batch: 50,
    summary: 'Tetrahydrocurcumin không ố vàng, trộn với nước ngay trước khi đắp.',
    change: 'Bỏ bentonite vì hút rất mạnh, giảm kaolin còn 50%, bù bằng tinh bột ngô.',
    use: 'Mười ngày một lần, 5–8 phút. Trộn với nước và vài giọt glycerin, rửa khi còn ẩm.',
    phases: [
      { name: 'A. Bột', items: [['ing_kaolin', 50], ['ing_rice_powder', 20], ['ing_zea_mays_starch', 29.5], ['ing_tetrahydrocurcumin', 0.5]] },
    ],
    steps: [
      'Đeo khẩu trang, cân bột.',
      'Nghiền tetrahydrocurcumin với 1 thìa tinh bột ngô cho tơi, rồi trộn với phần bột còn lại.',
      'Rây hai lần, đóng hũ kín kèm gói hút ẩm.',
    ],
  },
  {
    slug: 'nuoc-can-bang-tra-xanh', name: 'Nước cân bằng trà xanh',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'nuoc-can-bang' }, ph: [4.7, 5.2], pao: 3, batch: 100,
    summary: 'Glycerin 3%, chiết xuất trà xanh 1% và allantoin.',
    change: 'Glycerin tăng lên 3%, còn lại giữ nguyên.',
    use: 'Sau rửa mặt, sáng và tối, vỗ bằng tay sạch.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 92], ['ing_glycerin', 3], ['ing_butylene_glycol', 2], ['ing_sodium_phytate', 0.1], ['ing_panthenol', 1], ['ing_allantoin', 0.2], ['ing_green_tea', 1]] },
      { name: 'Nguội', items: [['ing_sodium_benzoate', 0.4], ['ing_potassium_sorbate', 0.3]] },
    ],
    steps: [
      'Sát khuẩn dụng cụ.',
      'Trộn tất cả vào pha nước, khuấy tan.',
      'Thêm chất bảo quản, đo pH, chỉnh.',
      'Đóng chai xịt hoặc chai nắp nhỏ.',
    ],
  },
  {
    slug: 'tinh-chat-dap-mat-na-giay', name: 'Tinh chất đắp mặt nạ giấy',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'tinh-chat-mat-na-nen-dung-mot-lan' }, ph: [5, 6], pao: 1, batch: 60,
    summary: 'Rót vào mặt nạ nén, dùng một lần rồi bỏ.',
    change: 'Thêm 0,1% allantoin, còn lại giữ nguyên.',
    use: 'Tuần một lần, 10 phút. Lọ đã mở thì dùng hết trong ngày.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 91.6], ['ing_glycerin', 3], ['ing_xanthan', 0.1], ['ing_sodium_phytate', 0.1], ['ing_sodium_hyaluronate', 0.1], ['ing_trehalose', 1]] },
      { name: 'Nguội', items: [['ing_niacinamide', 2], ['ing_panthenol', 1], ['ing_allantoin', 0.1], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Ngâm natri hyaluronat trong một phần nước cho nở.',
      'Hoà glycerin, xanthan, natri phytat vào nước còn lại, gộp lại.',
      'Thêm niacinamide, panthenol, trehalose, chất bảo quản; đo pH.',
      'Rót vào lọ nhỏ 15–20 ml đã sát khuẩn, đậy kín ngay.',
    ],
  },
  {
    slug: 'dau-xa-khong-lua-mi', name: 'Dầu xả không lúa mì',
    category: 'toc', productType: 'rinse_off', from: { template: 'dau-xa' }, ph: [4, 5], pao: 3, batch: 200,
    summary: 'Protein gạo và coco-caprylate, tóc nhẹ hơn.',
    change: 'Đổi protein lúa mì sang protein gạo, đổi dầu hạnh nhân sang coco-caprylate.',
    use: 'Từ giữa tóc xuống ngọn, xả kỹ phần gáy và lưng.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 85.9], ['ing_glycerin', 2]] },
      { name: 'B. Dầu', items: [['ing_behentrimonium_methosulfate', 3], ['ing_cetearyl_alcohol', 4], ['ing_coco_caprylate', 2]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 1], ['ing_hydrolyzed_rice_protein', 1], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Đun pha A và pha B tới 75–80 °C (behentrimonium cần nóng để tan).',
      'Đổ pha B vào pha A, đánh nhũ.',
      'Khuấy tới nguội, thêm pha C, chỉnh pH.',
    ],
  },
  {
    slug: 'gel-duong-am-khong-dau', name: 'Gel dưỡng ẩm không dầu',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'gel-duong-am' }, ph: [4.8, 5.2], pao: 3, batch: 50,
    summary: 'Nha đam 20%, glycerin 4%, vitamin B5 3%.',
    change: 'Glycerin tăng lên 4%, vitamin B5 lên 3%.',
    use: 'Buổi sáng, trước kem chống nắng. Má vẫn căng thì thêm lớp kem mỏng.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 71.3], ['ing_glycerin', 4], ['ing_xanthan', 0.5], ['ing_sodium_phytate', 0.1], ['ing_aloe', 20]] },
      { name: 'Nguội', items: [['ing_panthenol', 3], ['ing_allantoin', 0.2], ['ing_sodium_hyaluronate', 0.2], ['ing_sodium_benzoate', 0.4], ['ing_potassium_sorbate', 0.3]] },
    ],
    steps: [
      'Sát khuẩn dụng cụ.',
      'Trộn chất tạo gel với glycerin cho ướt đều, rồi đổ nước vào và khuấy tới khi gel trong (10–20 phút, không cần đun).',
      'Thêm hoạt chất, chiết xuất, chất bảo quản.',
      'Đo pH, chỉnh về 4,8–5,2 bằng axit citric hoặc lactic pha loãng.',
      'Để yên 1–2 giờ cho bọt khí thoát rồi đóng chai.',
    ],
  },
  {
    slug: 'bot-rua-mat-gao-khong-yen-mach', name: 'Bột rửa mặt gạo, không yến mạch',
    category: 'lam-sach', productType: 'rinse_off', from: { template: 'bot-rua-mat-gao' }, ph: null, pao: 12, batch: 50,
    summary: 'Bột khô, gặp nước tạo bọt mịn.',
    change: 'Bỏ 10% bột yến mạch. Đất sét giảm từ 30% còn 20%, bù bằng tinh bột ngô cho bớt khô.',
    use: 'Tuần 1–2 lần. Tạo bọt trên tay rồi mới lên mặt, không chà.',
    phases: [
      { name: 'A. Bột', items: [['ing_sci', 30], ['ing_rice_powder', 20], ['ing_kaolin', 20], ['ing_zea_mays_starch', 30]] },
    ],
    steps: [
      'Đeo khẩu trang, cân các bột.',
      'Trộn đều, rây hai lần.',
      'Đóng hũ kín kèm thìa khô.',
    ],
  },
  {
    slug: 'son-duong-mem-khong-huong', name: 'Son dưỡng mềm, không hương vani',
    category: 'moi', productType: 'leave_on', from: { template: 'son-duong-huong-vani-khong-tinh-dau-bat-nang' }, ph: null, pao: 12, batch: 20,
    summary: 'Mềm nhờ squalane và bơ xoài, gần như không mùi.',
    change: 'Bỏ dầu ngâm vani, bỏ bơ ca cao vì dễ bít tắc.',
    use: 'Thoa trong viền môi, buổi tối thoa dày hơn.',
    phases: [
      { name: 'Sáp', items: [['ing_beeswax', 15], ['ing_candelilla_wax', 5]] },
      { name: 'Bơ, dầu', items: [['ing_shea', 20], ['ing_mango_butter', 10], ['ing_jojoba', 30], ['ing_squalane', 19.5]] },
      { name: 'Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Đun cách thuỷ sáp ong và candelilla tới 75–85 °C cho tan.',
      'Hạ còn khoảng 70 °C, thêm bơ hạt mỡ, bơ xoài, khuấy tan rồi nhấc ra.',
      'Thêm jojoba, squalane, vitamin E, khuấy đều, rót vào ống son, để ngăn mát 15 phút.',
    ],
  },
  {
    slug: 'serum-cap-am-bot-dinh', name: 'Serum cấp ẩm, bớt dính',
    category: 'duong-mat', productType: 'leave_on', from: { recipe: 'serum-cap-am-hyaluronic', title: 'Serum cấp ẩm natri hyaluronat' }, ph: [5, 6], pao: 3, batch: 30,
    summary: 'Natri hyaluronat 0,5%, đỡ dính mặt khi trời ẩm.',
    change: 'Natri hyaluronat giảm từ 0,8% còn 0,5%, còn lại giữ nguyên.',
    use: 'Sau rửa mặt, khi da còn ẩm.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 90.3], ['ing_glycerin', 3], ['ing_sodium_hyaluronate', 0.5], ['ing_panthenol', 2], ['ing_betaine', 2], ['ing_sodium_pca', 1], ['ing_allantoin', 0.2]] },
      { name: 'Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.1]] },
    ],
    steps: [
      'Rắc từ từ natri hyaluronat vào glycerin, khuấy cho thấm đều.',
      'Thêm nước, vitamin B5, betain, natri PCA, allantoin, khuấy rồi để yên 1–2 giờ cho nở hết.',
      'Thêm hai chất bảo quản, khuấy kỹ. Đo pH, chỉnh về 5–6 bằng axit citric.',
      'Đóng chai nhỏ giọt đã sát khuẩn.',
    ],
  },
  {
    slug: 'phan-mat-nau-li-it-bit-tac', name: 'Phấn mắt nâu lì, ít chất dễ bít tắc',
    category: 'trang-diem-mat', productType: 'leave_on', from: { template: 'phan-mat-nau-li-mi-mat-dau' }, ph: null, pao: 12, batch: 10,
    summary: 'Màu nâu lì từ oxit sắt, chất kết dính nhẹ.',
    change: 'Đổi isononyl isononanoate sang dimethicone vì chất cũ dễ gây bít tắc. Màu giữ nguyên.',
    use: 'Thử màu trên mu bàn tay trước. Tẩy sạch mí mắt trước khi ngủ.',
    phases: [
      { name: 'A. Bột', items: [['ing_sericite', 40], ['ing_mica', 25], ['ing_lauroyl_lysine', 6], ['ing_zinc_stearate', 7], ['ing_polymethylsilsesquioxane', 5]] },
      { name: 'B. Màu', items: [['ing_ci_77491', 3], ['ing_ci_77492', 3], ['ing_ci_77499', 2]] },
      { name: 'C. Kết dính', items: [['ing_caprylyl_methicone', 5], ['ing_dimethicone', 4]] },
    ],
    steps: [
      'Đeo khẩu trang, găng tay; cân oxit sắt bằng cân 0,01 g.',
      'Nghiền oxit sắt với mica tới khi đều màu nâu.',
      'Thêm các bột còn lại, rây hai lần; nhỏ chất kết dính, nghiền đều.',
      'Thử màu trên mí và mu bàn tay; nâu đỏ hơn thì tăng oxit đỏ, nâu xám hơn thì tăng đen.',
      'Ép vào khay nhỏ; để 24 giờ.',
    ],
  },
  {
    slug: 'dau-goi-rat-diu-khong-lua-mi', name: 'Dầu gội rất dịu, không lúa mì',
    category: 'toc', productType: 'rinse_off', from: { template: 'dau-goi-diu-me-sau-sinh' }, ph: [4.8, 5.2], pao: 3, batch: 200,
    summary: 'Ít chất làm sạch, hợp ngày gội thêm giữa tuần.',
    change: 'Đổi protein lúa mì sang protein gạo, vitamin B5 tăng lên 1%.',
    use: 'Ngày tóc không quá bẩn. Tóc nhiều dầu thì dùng dầu gội dịu không lúa mì.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 75.3], ['ing_glycerin', 2], ['ing_polyquaternium_10', 0.3], ['ing_xanthan', 0.5], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Làm sạch', items: [['ing_coco_glucoside', 10], ['ing_capb', 6], ['ing_sodium_cocoyl_glutamate', 3]] },
      { name: 'C. Nguội', items: [['ing_hydrolyzed_rice_protein', 1], ['ing_panthenol', 1], ['ing_sodium_benzoate', 0.5], ['ing_potassium_sorbate', 0.3]] },
    ],
    steps: [
      'Rắc polyquaternium-10, xanthan vào glycerin, đổ vào nước, khuấy tới trong.',
      'Thêm chất làm sạch, khuấy chậm.',
      'Thêm protein, panthenol, chất bảo quản; chỉnh pH.',
    ],
  },
  {
    slug: 'mat-na-dat-set-bot-kho', name: 'Mặt nạ đất sét, bớt khô',
    category: 'duong-mat', productType: 'rinse_off', from: { template: 'mat-na-dat-set' }, ph: null, pao: 12, batch: 50,
    summary: 'Vẫn hút dầu vùng mũi mà má đỡ căng.',
    change: 'Bentonite giảm từ 20% còn 5%, kaolin từ 60% còn 50%, bù bằng tinh bột ngô.',
    use: 'Tuần một lần, chỉ mũi, trán, cằm, 5–8 phút. Trộn với nước và vài giọt glycerin, rửa khi còn ẩm.',
    phases: [
      { name: 'A. Bột', items: [['ing_kaolin', 50], ['ing_bentonite', 5], ['ing_rice_powder', 20], ['ing_zea_mays_starch', 25]] },
    ],
    steps: [
      'Sấy khô dụng cụ, hũ (không dùng cồn còn ướt).',
      'Cân và trộn các bột, rây qua lưới mịn cho đều.',
      'Đóng hũ kín kèm thìa nhựa khô.',
    ],
  },
  {
    slug: 'nuoc-tay-te-bao-chet-pha', name: 'Nước tẩy tế bào chết PHA dịu',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'toner-aha' }, ph: [3.8, 4.2], pao: 3, batch: 100,
    summary: 'Gluconolacton 2%, êm hơn axit glycolic.',
    change: 'Đổi 5% axit glycolic sang 2% gluconolacton. Dịu hơn nhiều nên tác dụng cũng nhẹ hơn.',
    use: 'Buổi tối, tuần 2 lần, khác hôm đắp đất sét. Ban ngày phải có kem chống nắng.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 93.1], ['ing_glycerin', 3], ['ing_sodium_phytate', 0.1], ['ing_gluconolactone', 2]] },
      { name: 'Nguội', items: [['ing_panthenol', 1], ['ing_allantoin', 0.2], ['ing_sodium_benzoate', 0.4], ['ing_potassium_sorbate', 0.2]] },
    ],
    steps: [
      'Hoà gluconolacton, glycerin, natri phytat vào nước, khuấy tan.',
      'Thêm vitamin B5, allantoin, chất bảo quản.',
      'Để yên một ngày vì gluconolacton làm pH tụt dần, rồi đo. Thấp hơn 3,8 thì nhỏ từng giọt muối nở pha loãng (1 g muối nở trong 10 g nước) cho lên 3,8–4,2; sủi bọt nhẹ là bình thường.',
      'Đóng chai nhựa, ghi pH lên nhãn.',
    ],
  },
  {
    slug: 'son-li-do-gach-do-kho-moi', name: 'Son lì đỏ gạch, đỡ khô môi',
    category: 'moi', productType: 'leave_on', from: { template: 'son-li-do-gach-da-vang' }, ph: null, pao: 12, batch: 20,
    summary: 'Bớt silica, thêm squalane, màu giữ nguyên.',
    change: 'Silica giảm từ 4% còn 2% vì làm môi khô, bù bằng squalane. Son bớt lì một chút.',
    use: 'Thoa son dưỡng trước 10 phút.',
    phases: [
      { name: 'Sáp', items: [['ing_candelilla_wax', 10], ['ing_carnauba_wax', 4]] },
      { name: 'Bơ, dầu', items: [['ing_ricinus_communis_seed_oil', 30], ['ing_octyldodecanol', 15], ['ing_jojoba', 10], ['ing_squalane', 12], ['ing_shea', 8.5]] },
      { name: 'Màu', items: [['ing_ci_77491', 4], ['ing_ci_15850', 2], ['ing_ci_77492', 1], ['ing_ci_77891', 1], ['ing_silica', 2]] },
      { name: 'Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Đeo khẩu trang, găng tay; cân chất màu bằng cân 0,01 g.',
      'Nghiền chất màu với khoảng một nửa lượng dầu thầu dầu trên đĩa sứ bằng chày hoặc dao trộn màu tới khi miết mỏng lên giấy trắng không thấy hạt (10–15 phút).',
      'Đun cách thuỷ candelilla, carnauba với các dầu, bơ còn lại tới 85–90 °C cho sáp tan hết.',
      'Cho phần màu đã nghiền và silica vào, khuấy kỹ 3–5 phút, giữ 80 °C.',
      'Thêm tocopherol, khuấy lại, rót ngay vào khuôn son đã làm ấm; để nguội, cho vào ngăn mát 15 phút rồi lấy khỏi khuôn.',
      'Thử màu trên môi; đỏ hơn thì tăng CI 15850, nâu hơn thì tăng oxit sắt đỏ, thêm chút oxit đen.',
    ],
  },
  {
    slug: 'nuoc-can-bang-la-sen', name: 'Nước cân bằng lá sen',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'nuoc-can-bang-hoa-sen' }, ph: [5, 6], pao: 3, batch: 100,
    summary: 'Chiết xuất lá sen và vitamin B5, bỏ nước cất hoa nên không mùi.',
    change: 'Bỏ 40% nước cất hoa sen vì có mùi thơm tự nhiên. Tăng chiết xuất lá sen và vitamin B5 lên 2%.',
    use: 'Sau rửa mặt, sáng và tối.',
    phases: [
      { name: 'Nước', items: [['ing_aqua', 91.7], ['ing_glycerin', 3], ['ing_sodium_phytate', 0.1]] },
      { name: 'Nguội', items: [['ing_nelumbo_nucifera_leaf_extract', 2], ['ing_panthenol', 2], ['ing_allantoin', 0.2], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Hoà glycerin, natri phytat vào nước. Allantoin hoà trong phần nước ấm rồi cho vào.',
      'Thêm chiết xuất lá sen, vitamin B5, chất bảo quản.',
      'Đo pH, chỉnh về 5–6, lọc nếu đục.',
    ],
  },
  {
    slug: 'kem-duong-co-mau-it-dau', name: 'Kem dưỡng có màu, ít dầu hơn',
    category: 'trang-diem-nen', productType: 'leave_on', from: { template: 'kem-duong-co-mau-tong-da-viet' }, ph: [5.5, 6.5], pao: 3, batch: 30,
    summary: 'Che nhẹ, có vitamin B3 và B5.',
    change: 'Dầu MCT giảm từ 6% còn 4%, glycerin tăng lên 4%, thêm vitamin B5 và vitamin E.',
    use: 'Khi cần che nhẹ. Có titan nhưng chưa đo SPF, vẫn phải dùng kem chống nắng mua sẵn.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 74.25], ['ing_glycerin', 4], ['ing_xanthan', 0.3], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cct', 4], ['ing_squalane', 4], ['ing_titanium_dioxide', 4], ['ing_ci_77492', 0.8], ['ing_ci_77491', 0.25], ['ing_ci_77499', 0.1], ['ing_tocopherol', 0.2]] },
      { name: 'C. Nguội', items: [['ing_niacinamide', 2], ['ing_panthenol', 1], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Đeo khẩu trang. Nghiền titan dioxit, oxit sắt với dầu MCT trên mặt kính tới mịn, không còn hạt.',
      'Thử màu: chấm hỗn hợp lên quai hàm; thêm oxit vàng nếu quá hồng, oxit đen từng 0,02 % nếu quá sáng.',
      'Đun pha A, pha B (gồm hỗn hợp màu) tới 70–75 °C, nhũ hoá 3 phút.',
      'Khuấy tay tới 40 °C, thêm niacinamide, vitamin B5, chất bảo quản; đo pH.',
    ],
  },
  {
    slug: 'kem-duong-tay-bot-nhon', name: 'Kem dưỡng tay bơ hạt mỡ, bớt nhờn',
    category: 'duong-the', productType: 'leave_on', from: { recipe: 'kem-duong-tay', title: 'Kem dưỡng tay bơ hạt mỡ' }, ph: [5, 6], pao: 3, batch: 50,
    summary: 'Bơ hạt mỡ 4%, vitamin B5 2%, thấm nhanh.',
    change: 'Bơ hạt mỡ giảm từ 8% còn 4%, vitamin B5 tăng lên 2%.',
    use: 'Sau khi rửa tay, lượng bằng hạt đậu.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 75.3], ['ing_glycerin', 5], ['ing_xanthan', 0.2], ['ing_allantoin', 0.2]] },
      { name: 'B. Dầu', items: [['ing_shea', 4], ['ing_sunflower', 6], ['ing_olivate_blend', 4], ['ing_cetyl_alcohol', 2], ['ing_tocopherol', 0.3]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 2], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.1]] },
    ],
    steps: [
      'Phân tán xanthan trong glycerin, cho vào nước cùng allantoin (pha A).',
      'Đun riêng pha A và pha B tới 70–75 °C, giữ 20 phút.',
      'Đổ pha B vào pha A, xay 1–2 phút, khuấy trong lúc nguội.',
      'Dưới 40 °C thêm pha C. Đo pH, chỉnh về 5–6 bằng axit citric, đóng tuýp.',
    ],
  },
  {
    slug: 'kem-mong-cho-da-bong-dau', name: 'Kem mỏng cho da bóng dầu',
    category: 'duong-mat', productType: 'leave_on', from: { recipe: 'kem-duong-am-da-dau', title: 'Kem dưỡng ẩm mỏng nhẹ cho da dầu' }, ph: [5, 6], pao: 3, batch: 50,
    summary: 'Vitamin B3 4%, trà xanh 1%, dầu nhẹ.',
    change: 'Glycerin tăng lên 4%, vitamin B5 lên 2%, thêm ít vitamin E.',
    use: 'Sáng hoặc tối, bước cuối cùng.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 75.5], ['ing_glycerin', 4], ['ing_xanthan', 0.3]] },
      { name: 'B. Dầu', items: [['ing_squalane', 5], ['ing_cct', 3], ['ing_montanov68_blend', 3], ['ing_cetyl_alcohol', 1], ['ing_tocopherol', 0.2]] },
      { name: 'C. Nguội', items: [['ing_niacinamide', 4], ['ing_panthenol', 2], ['ing_green_tea', 1], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.1]] },
    ],
    steps: [
      'Phân tán xanthan trong glycerin rồi cho vào nước (pha A).',
      'Đun riêng pha A và pha B tới 70–75 °C, giữ 20 phút.',
      'Đổ pha B vào pha A, xay 1–2 phút, khuấy nhẹ trong lúc nguội.',
      'Dưới 40 °C thêm pha C. Đo pH, chỉnh về 5–6 bằng axit citric, đóng chai bơm.',
    ],
  },
  {
    slug: 'serum-dna-ca-hoi', name: 'Serum DNA cá hồi',
    category: 'duong-mat', productType: 'leave_on', from: { recipe: 'serum-cap-am-hyaluronic', title: 'Serum cấp ẩm natri hyaluronat' }, ph: [5, 6], pao: 3, batch: 30,
    summary: 'Natri DNA 0,5% trên nền cấp ẩm. Da ẩm lên chủ yếu nhờ nền.',
    change: 'Thêm 0,5% natri DNA, natri hyaluronat giảm còn 0,3% cho đỡ dính. DNA cá hồi đắt mà bằng chứng dạng bôi còn ít.',
    use: 'Buổi tối, 3–4 giọt.',
    caution: 'Dị ứng cá thì bỏ. Tuyệt đối không lăn kim, không tiêm.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 90.9], ['ing_glycerin', 3], ['ing_betaine', 2], ['ing_allantoin', 0.2], ['ing_sodium_hyaluronate', 0.3], ['ing_panthenol', 2]] },
      { name: 'B. Hoạt chất', items: [['ing_sodium_dna', 0.5]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc natri hyaluronat vào glycerin, thêm nước, để yên 1–2 giờ cho nở.',
      'Thêm betain, allantoin, vitamin B5, khuấy tan.',
      'Rắc từ từ natri DNA, khuấy nhẹ tới khi tan hết.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5–6, cất ngăn mát.',
    ],
  },
  {
    slug: 'nuoc-cap-am-collagen', name: 'Nước cấp ẩm collagen',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/ingredients/ing_hydrolyzed_collagen', title: 'Collagen thuỷ phân' }, ph: [5, 6], pao: 3, batch: 100,
    summary: 'Collagen thuỷ phân 1%, giữ ẩm trên bề mặt da.',
    change: 'Dựng mới theo mức 0,5–5% collagen thuỷ phân trong thư viện nguyên liệu. Collagen bôi chỉ giữ ẩm, không bù được collagen trong da.',
    use: 'Sau rửa mặt, vỗ bằng tay sạch.',
    caution: 'Collagen thường làm từ da cá hoặc da bò, ai dị ứng thì bỏ.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 93.8], ['ing_glycerin', 3], ['ing_sodium_phytate', 0.1], ['ing_sodium_hyaluronate', 0.1]] },
      { name: 'B. Hoạt chất', items: [['ing_hydrolyzed_collagen', 1], ['ing_panthenol', 1]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc natri hyaluronat vào glycerin, thêm nước và natri phytat, để yên một giờ cho nở.',
      'Thêm collagen thuỷ phân, vitamin B5, khuấy tan, không đun.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5–6, đóng chai nắp nhỏ.',
    ],
  },
  {
    slug: 'serum-peptide-mot-loai', name: 'Serum peptide, một loại peptide',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/blog/cach-lam-serum-peptide-tai-nha', title: 'Cách làm serum peptide tại nhà' }, ph: [5.5, 6.5], pao: 2, batch: 30,
    summary: '3% dung dịch palmitoyl pentapeptide-4 pha sẵn trên nền cấp ẩm.',
    change: 'Chỉ dùng một loại peptide thay vì hai, vitamin B5 tăng lên 2%.',
    use: 'Buổi tối, không cùng buổi với món có axit.',
    caution: 'Chất chống nhăn, da trẻ chưa cần.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 86.3], ['ing_glycerin', 4], ['ing_propanediol', 3], ['ing_hec', 0.5]] },
      { name: 'B. Hoạt chất', items: [['ing_sodium_phytate', 0.1], ['ing_palmitoyl_pentapeptide4', 3, 'Dung dịch palmitoyl pentapeptide-4 (pha sẵn)'], ['ing_panthenol', 2]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    lab: [['ing_aqua', 89.2997], ['ing_glycerin', 4], ['ing_propanediol', 3], ['ing_hec', 0.5], ['ing_sodium_phytate', 0.1], ['ing_palmitoyl_pentapeptide4', 0.0003], ['ing_panthenol', 2], ['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]],
    steps: [
      'Rắc HEC vào glycerin và propanediol thành hồ mịn, đổ nước từ từ, khuấy tới sánh.',
      'Dưới 30 °C thêm natri phytat, vitamin B5, dung dịch peptide, khuấy nhẹ.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5,5–6,5, đóng chai tối màu, cất ngăn mát.',
    ],
  },
  {
    slug: 'gel-azelaic-dang-tan', name: 'Gel azelaic dạng tan',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/ingredients/ing_potassium_azeloyl_diglycinate', title: 'Kali azeloyl diglycinat' }, ph: [5.5, 6.5], pao: 3, batch: 30,
    summary: 'Kali azeloyl diglycinat 5%, tan trong nước nên không sạn.',
    change: 'Dựng mới. Bột axit azelaic gần như không tan, dễ sạn và hay châm chích, nên dùng dẫn chất tan. Đổi lại, bằng chứng của dạng tan mỏng hơn.',
    use: 'Buổi tối, tuần 3–4 lần. Dùng đều 8 tuần mới đánh giá.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 85], ['ing_glycerin', 3], ['ing_propanediol', 3], ['ing_hec', 0.6]] },
      { name: 'B. Hoạt chất', items: [['ing_sodium_phytate', 0.1], ['ing_potassium_azeloyl_diglycinate', 5], ['ing_panthenol', 2], ['ing_allantoin', 0.2]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc HEC vào glycerin và propanediol, đổ nước từ từ, khuấy tới khi gel trong.',
      'Thêm natri phytat, allantoin, kali azeloyl diglycinat, vitamin B5, khuấy tan.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5,5–6,5, đóng chai bơm.',
    ],
  },
  {
    slug: 'dau-duong-astaxanthin', name: 'Dầu dưỡng astaxanthin',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/ingredients/ing_astaxanthin', title: 'Astaxanthin' }, ph: null, pao: 3, batch: 30,
    summary: '1% dầu astaxanthin 5% trong squalane và jojoba.',
    change: 'Dựng mới. Chất thật chỉ 0,05%, giữa mức 0,01–0,1% trong thư viện. Bằng chứng dạng bôi còn yếu.',
    use: 'Buổi tối, 1–2 giọt vào chỗ khô.',
    caution: 'Dầu màu đỏ cam, dính gối và khăn.',
    phases: [
      { name: 'A. Dầu', items: [['ing_squalane', 60], ['ing_jojoba', 38.5]] },
      { name: 'B. Thêm cuối', items: [['ing_astaxanthin', 1, 'Dầu astaxanthin 5%'], ['ing_tocopherol', 0.5]] },
    ],
    lab: [['ing_squalane', 60], ['ing_jojoba', 39.45], ['ing_astaxanthin', 0.05], ['ing_tocopherol', 0.5]],
    steps: [
      'Cân squalane và jojoba vào cốc khô.',
      'Thêm dầu astaxanthin 5% và vitamin E, khuấy tới khi màu đều.',
      'Đóng chai tối màu, tránh nắng. Màu nhạt đi là dầu đã hỏng.',
    ],
  },
  {
    slug: 'serum-tranexamic', name: 'Serum tranexamic cho vết thâm',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/ingredients/ing_tranexamic_acid', title: 'Axit tranexamic' }, ph: [5.5, 6.5], pao: 3, batch: 30,
    summary: 'Axit tranexamic 3% trên nền gel nhẹ, dễ thấm.',
    change: 'Dựng mới, 3% là mức cao nhất trong thư viện nguyên liệu. Nghiên cứu chủ yếu làm trên người lớn bị nám.',
    use: 'Buổi tối, 3–4 giọt. Ban ngày phải có kem chống nắng.',
    caution: 'Mua bột dùng cho mỹ phẩm, không nghiền viên thuốc. Từng bị cục máu đông thì hỏi bác sĩ trước.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 88.2], ['ing_glycerin', 3], ['ing_propanediol', 2], ['ing_hec', 0.5], ['ing_sodium_hyaluronate', 0.1]] },
      { name: 'B. Hoạt chất', items: [['ing_sodium_phytate', 0.1], ['ing_tranexamic_acid', 3], ['ing_panthenol', 2]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc HEC và natri hyaluronat vào glycerin và propanediol, đổ nước từ từ, khuấy tới khi gel trong.',
      'Thêm natri phytat, axit tranexamic, vitamin B5, khuấy tan, không đun.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5,5–6,5, đóng chai nhỏ giọt.',
    ],
  },
  {
    slug: 'gel-kem-b3', name: 'Gel kẽm và vitamin B3',
    category: 'duong-mat', productType: 'leave_on', from: { template: 'gel-da-mun' }, ph: [5, 6], pao: 3, batch: 30,
    summary: 'Kẽm PCA 0,5% và vitamin B3 4% cho vùng nhiều dầu, đầu đen.',
    change: 'Bỏ 10% nước cây phỉ vì làm khô da, thêm 2% vitamin B5.',
    use: 'Sáng và tối, chấm vùng bóng dầu.',
    caution: 'Mụn li ti, đều nhau mà ngứa có thể là nấm, nên đi khám.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 87.4], ['ing_glycerin', 4], ['ing_hec', 0.8]] },
      { name: 'B. Hoạt chất', items: [['ing_niacinamide', 4], ['ing_zinc_pca', 0.5], ['ing_panthenol', 2], ['ing_allantoin', 0.2]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc HEC vào glycerin, đổ nước từ từ, khuấy tới khi gel trong.',
      'Thêm vitamin B3, kẽm PCA, allantoin, vitamin B5, khuấy tan. Gel loãng đi một chút là do kẽm.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5–6, đóng chai bơm. Để pH trên 6,5 kẽm sẽ kết cặn.',
    ],
  },
  {
    slug: 'serum-b5-5-phan-tram', name: 'Serum vitamin B5 5%',
    category: 'duong-mat', productType: 'leave_on', from: { recipe: 'serum-cap-am-hyaluronic', title: 'Serum cấp ẩm natri hyaluronat' }, ph: [5, 6], pao: 3, batch: 30,
    summary: 'Vitamin B5 5%, natri hyaluronat 0,2% cho đỡ dính.',
    change: 'Vitamin B5 tăng từ 2% lên 5%, natri hyaluronat giảm từ 0,8% còn 0,2%.',
    use: 'Hôm da rát, hoặc tối vừa dùng món có axit.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 88.5], ['ing_glycerin', 3], ['ing_sodium_hyaluronate', 0.2]] },
      { name: 'B. Hoạt chất', items: [['ing_betaine', 2], ['ing_allantoin', 0.2], ['ing_panthenol', 5]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc natri hyaluronat vào glycerin, thêm nước, để yên một giờ cho nở.',
      'Thêm betain, allantoin, vitamin B5, khuấy tan.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5–6, đóng chai nhỏ giọt.',
    ],
  },
  {
    slug: 'dau-squalane-mot-chat', name: 'Dầu squalane một chất',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/ingredients/ing_squalane', title: 'Squalane' }, ph: null, pao: 12, batch: 30,
    summary: 'Một loại dầu nhẹ, thêm vitamin E, không pha gì khác.',
    change: 'Dựng mới. Mức 1–20% trong thư viện tính cho kem, còn dùng thẳng thì một, hai giọt là đủ.',
    use: 'Buổi tối, 1–2 giọt vào chỗ khô, sau kem.',
    caution: 'Khi mua, nhìn đúng chữ squalane, không phải squalene.',
    phases: [
      { name: 'A. Dầu', items: [['ing_squalane', 99.5]] },
      { name: 'B. Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Lau khô chai, vì dính nước là dầu mau hỏng.',
      'Cân squalane, thêm vitamin E, khuấy đều.',
      'Đóng chai nhỏ giọt, ghi ngày.',
    ],
  },
  {
    slug: 'serum-peptide-dong', name: 'Serum peptide đồng',
    category: 'duong-mat', productType: 'leave_on', from: { read: '/blog/cach-lam-serum-peptide-tai-nha', title: 'Cách làm serum peptide tại nhà' }, ph: [5.5, 6.5], pao: 2, batch: 50,
    summary: 'GHK-Cu 0,1%, serum có màu xanh lam tự nhiên.',
    change: 'Dựng mới, 0,1% nằm giữa mức 0,01–0,2% trong thư viện. Không có natri phytat vì chất đó lấy mất đồng.',
    use: 'Buổi tối, không cùng buổi với vitamin C hoặc axit.',
    caution: 'Ngả xanh lục hoặc nâu thì bỏ. Không tiêm, không lăn kim. Da trẻ chưa cần.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 89.3], ['ing_glycerin', 4], ['ing_propanediol', 3], ['ing_hec', 0.5]] },
      { name: 'B. Hoạt chất', items: [['ing_copper_tripeptide_1', 0.1], ['ing_panthenol', 2]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Rắc HEC vào glycerin và propanediol, đổ nước từ từ, khuấy tới khi gel trong.',
      'Dưới 30 °C thêm vitamin B5 và peptide đồng, khuấy nhẹ tới khi xanh đều.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5,5–6,5, đóng chai tối màu, cất ngăn mát.',
    ],
  },
  {
    slug: 'sua-duong-the-ure-5', name: 'Sữa dưỡng thể urê 5%',
    category: 'duong-the', productType: 'leave_on', from: { template: 'lotion-da-ga-canh-tay' }, ph: [6, 7], pao: 3, batch: 100,
    summary: 'Kéo nước cho da khô, ít dầu nên không bết.',
    change: 'Urê giảm từ 10% còn 5%, dầu từ 10% còn 7%, thêm vitamin E.',
    use: 'Tay, chân sau khi tắm. Không bôi mặt, không bôi chỗ đang xước.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 75.4], ['ing_glycerin', 4], ['ing_xanthan', 0.2], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Dầu', items: [['ing_olivate_blend', 4], ['ing_cetearyl_alcohol', 2], ['ing_sunflower', 5], ['ing_cct', 2], ['ing_tocopherol', 0.3]] },
      { name: 'C. Nguội', items: [['ing_urea', 5], ['ing_panthenol', 1], ['ing_phenoxyethanol', 0.8], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Đun riêng pha A và pha B tới 70–75 °C.',
      'Đổ pha B vào pha A, đánh máy 2 phút, khuấy tay tới dưới 40 °C.',
      'Hoà urê với ít nước nguội để riêng từ pha A, vì urê không chịu nóng. Cho vào cùng vitamin B5 và chất bảo quản.',
      'Đo pH, chỉnh về 6–7, đóng chai bơm. Mùi khai là urê đã hỏng.',
    ],
  },
  {
    slug: 'dau-toc-hemisqualane', name: 'Dầu tóc hemisqualane, không silicone',
    category: 'toc', productType: 'leave_on', from: { recipe: 'dau-duong-toc', title: 'Dầu dưỡng tóc argan và hoa trà' }, ph: null, pao: 12, batch: 30,
    summary: 'Rất mỏng, trơn tóc mà không cần silicone.',
    change: 'Bỏ dầu hoa trà và jojoba, thêm 30% hemisqualane và tăng squalane.',
    use: '2–3 giọt ở ngọn tóc.',
    caution: 'Dầu rất loãng, cất xa trẻ nhỏ vì nuốt nhầm dễ tràn vào phổi.',
    phases: [
      { name: 'A. Dầu', items: [['ing_hemisqualane', 30], ['ing_argan', 30], ['ing_squalane', 20], ['ing_cct', 19.5]] },
      { name: 'B. Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Lau khô chai và cốc.',
      'Cân lần lượt các loại dầu, thêm vitamin E, khuấy nhẹ.',
      'Đóng chai có vòi nhỏ giọt.',
    ],
  },
  {
    slug: 'serum-caffeine-mat-them-b5', name: 'Serum caffeine vùng mắt, thêm vitamin B5',
    category: 'duong-mat', productType: 'leave_on', from: { recipe: 'serum-caffeine-vung-mat', title: 'Serum caffeine cho vùng mắt' }, ph: [5, 6], pao: 3, batch: 20,
    summary: 'Caffeine 1,5%, vitamin B5 2%, cất ngăn mát rồi lăn.',
    change: 'Giữ 1,5% caffeine, vitamin B5 tăng lên 2%. Đỡ sưng phần lớn là nhờ hơi lạnh.',
    use: 'Chấm quanh hốc mắt buổi sáng, tránh sát bờ mi.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 91.9], ['ing_caffeine', 1.5]] },
      { name: 'B. Tạo sánh', items: [['ing_glycerin', 3], ['ing_xanthan', 0.3], ['ing_sodium_hyaluronate', 0.2], ['ing_panthenol', 2]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Làm ấm nước tới 40–50 °C, hoà tan hết caffeine.',
      'Rắc xanthan và natri hyaluronat vào glycerin, đổ vào phần nước cùng vitamin B5, khuấy tới khi sánh.',
      'Dưới 35 °C thêm chất bảo quản. Đo pH, chỉnh về 5–6, đóng chai đầu lăn.',
    ],
  },
  {
    slug: 'gel-rau-ma-nhe', name: 'Gel rau má, bản nhẹ',
    category: 'duong-mat', productType: 'leave_on', from: { recipe: 'gel-rau-ma-lam-diu', title: 'Gel rau má làm dịu da' }, ph: [5, 6], pao: 3, batch: 50,
    summary: 'Rau má 3%, nha đam 20%, ít gôm nên nhẹ mặt.',
    change: 'Glycerin tăng lên 4%, vitamin B5 lên 2%, gôm giảm từ 0,8% còn 0,6%.',
    use: 'Buổi sáng trước kem chống nắng, hoặc lúc đi nắng về. Không có tác dụng chống nắng.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 69.1], ['ing_allantoin', 0.2], ['ing_aloe', 20], ['ing_centella', 3], ['ing_panthenol', 2]] },
      { name: 'B. Tạo gel', items: [['ing_glycerin', 4], ['ing_xanthan', 0.6]] },
      { name: 'C. Nguội', items: [['ing_phenoxyethanol', 0.9], ['ing_ehg', 0.2]] },
    ],
    steps: [
      'Hoà allantoin và vitamin B5 trong nước ấm, để nguội, thêm nước nha đam và chiết xuất rau má.',
      'Rắc xanthan vào glycerin, đổ vào, khuấy tới khi thành gel.',
      'Thêm chất bảo quản. Đo pH, chỉnh về 5–6, đóng tuýp hoặc chai bơm.',
    ],
  },
  {
    slug: 'sua-tam-diu-la-hong', name: 'Sữa tắm dịu, có lá hồng',
    category: 'duong-the', productType: 'rinse_off', from: { template: 'sua-tam' }, ph: [5, 5.2], pao: 3, batch: 200,
    summary: 'Chất làm sạch vừa đủ, glycerin 5%, chiết xuất lá hồng 1%.',
    change: 'Nguyên liệu làm sạch giảm từ 30% còn 26%, glycerin tăng lên 5%. Lá hồng chỉ là phần thêm, chưa chứng minh được là khử mùi.',
    use: 'Tắm hằng ngày, xả kỹ phần lưng.',
    phases: [
      { name: 'A. Nước', items: [['ing_aqua', 65.6], ['ing_glycerin', 5], ['ing_xanthan', 0.6], ['ing_sodium_phytate', 0.1]] },
      { name: 'B. Làm sạch', items: [['ing_decyl_glucoside', 12], ['ing_capb', 10], ['ing_slmi', 4]] },
      { name: 'C. Nguội', items: [['ing_panthenol', 1], ['ing_diospyros_kaki_leaf_extract', 1], ['ing_sodium_benzoate', 0.4], ['ing_potassium_sorbate', 0.3]] },
    ],
    steps: [
      'Rắc xanthan vào glycerin, thêm nước và natri phytat, khuấy tới khi sánh.',
      'Thêm từng chất làm sạch, khuấy chậm cho ít bọt.',
      'Thêm vitamin B5, chiết xuất lá hồng, chất bảo quản.',
      'Đo pH. Decyl glucoside có tính kiềm nên phải hạ về 5–5,2 bằng dung dịch axit citric.',
      'Để yên qua đêm cho tan bọt rồi đóng chai.',
    ],
  },
  {
    slug: 'dau-u-ngon-toc-batana', name: 'Dầu ủ ngọn tóc batana',
    category: 'toc', productType: 'rinse_off', from: { read: '/ingredients/ing_american_palm_kernel_oil', title: 'Dầu batana' }, ph: null, pao: 6, batch: 50,
    summary: 'Dầu dừa 40%, batana 15%, argan và MCT, ủ trước khi gội.',
    change: 'Dựng mới theo mức tối đa 15% dầu batana trong thư viện. Dầu dừa là phần chính vì giữ được đạm trong tóc. Không làm tóc mọc nhanh hơn.',
    use: 'Tuần một lần, vuốt từ tai xuống ngọn, để 30 phút rồi gội sạch. Đừng để dính trán và lưng.',
    phases: [
      { name: 'A. Dầu', items: [['ing_american_palm_kernel_oil', 15], ['ing_coconut', 40], ['ing_argan', 24.5], ['ing_cct', 20]] },
      { name: 'B. Thêm cuối', items: [['ing_tocopherol', 0.5]] },
    ],
    steps: [
      'Trời lạnh dầu dừa đông thì ngâm lọ vào nước ấm cho chảy.',
      'Cân các loại dầu vào cốc khô, thêm vitamin E, khuấy đều.',
      'Đóng hũ kín, tránh nắng.',
    ],
  },
]
