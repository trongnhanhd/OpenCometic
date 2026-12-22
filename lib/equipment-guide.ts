/**
 * Hướng dẫn trực quan về dụng cụ và thao tác khi tự làm mỹ phẩm.
 * Nội dung biên tập theo thực hành pha chế thủ công phổ biến (cân theo gam, đun cách thuỷ 70–75 °C,
 * nhũ hoá bằng máy xay cầm tay, thêm pha nguội dưới 40 °C, đo pH trên mẫu pha loãng).
 * Bảng equipment trong cơ sở dữ liệu giữ tên và ghi chú ngắn; phần cách dùng chi tiết nằm ở đây.
 */

export type EquipGuide = {
  id: string
  use: string[]
  mistakes: string[]
  /** Mua gì: thông số tối thiểu nên có */
  buy?: string
  /** Bắt buộc với mọi công thức có nước, hoặc với mọi công thức */
  essential?: 'all' | 'water'
}

export const EQUIP_GUIDE: Record<string, EquipGuide> = {
  eq_scale: {
    id: 'eq_scale', essential: 'all',
    use: ['Đặt cân trên mặt phẳng, bật và chờ trở về 0.', 'Đặt cốc lên, bấm TARE để trừ bì.', 'Cân từng nguyên liệu, trừ bì lại trước mỗi nguyên liệu mới.'],
    mistakes: ['Đong theo thìa hoặc ml thay vì gam.', 'Dùng cân bếp bước 1 g cho nguyên liệu dưới 1 g (bảo quản, hoạt chất).', 'Cân gần quạt hoặc điều hoà làm số nhảy.'],
    buy: 'Bước 0,01 g, tải tối đa 200–500 g; mẻ nhỏ dùng thêm cân 0,001 g cho tinh dầu, hoạt chất.',
  },
  eq_beaker: {
    id: 'eq_beaker', essential: 'all',
    use: ['Mỗi pha một cốc riêng, dán nhãn A, B, C.', 'Chọn cốc có dung tích gấp 2–3 lần lượng pha để máy xay không bắn.'],
    mistakes: ['Dùng cốc nhựa thường để đun.', 'Đổ nước lạnh vào cốc đang nóng (dễ nứt).'],
    buy: 'Thuỷ tinh borosilicate có vạch chia, 100–250 ml.',
  },
  eq_water_bath: {
    id: 'eq_water_bath',
    use: ['Cho nước vào nồi khoảng 3–4 cm, đun lửa nhỏ.', 'Đặt cốc pha vào nồi, mực nước ngoài cao hơn mực pha bên trong.', 'Đun đến nhiệt độ yêu cầu và giữ 20 phút nếu công thức ghi.'],
    mistakes: ['Đặt cốc trực tiếp lên bếp làm cháy cục bộ.', 'Để nước sôi trào vào cốc pha.', 'Đun pha nước và pha dầu chênh nhiệt độ nhau (dễ tách lớp).'],
  },
  eq_thermometer: {
    id: 'eq_thermometer', essential: 'all',
    use: ['Nhúng đầu đo vào giữa pha, không chạm đáy cốc.', 'Lau sạch bằng cồn khi chuyển sang pha khác.', 'Theo dõi khi nguội để thêm pha nguội dưới 40 °C.'],
    mistakes: ['Đo nhiệt độ nước trong nồi thay vì trong cốc pha.', 'Thêm chất bảo quản, hoạt chất khi còn trên 40 °C.'],
    buy: 'Nhiệt kế điện tử đầu que, 0–100 °C trở lên.',
  },
  eq_ph_meter: {
    id: 'eq_ph_meter', essential: 'water',
    use: ['Hiệu chuẩn bằng dung dịch chuẩn pH 4 và 7 trước mỗi buổi.', 'Sản phẩm đặc: lấy 1 g pha với 9 g nước cất rồi đo.', 'Chỉnh từng giọt axit citric hoặc natri hydroxit loãng, khuấy và đo lại.'],
    mistakes: ['Không hiệu chuẩn nên đo sai 0,5–1 đơn vị.', 'Nhúng bút vào cả mẻ (dễ nhiễm khuẩn).', 'Đổ nhiều chất chỉnh pH một lần.'],
    buy: 'Bút đo pH có hiệu chuẩn 2 điểm, hoặc giấy pH dải hẹp 0,5 đơn vị.',
  },
  eq_pipette: {
    id: 'eq_pipette',
    use: ['Lấy tinh dầu, chất chỉnh pH, chiết xuất lỏng từng giọt.', 'Mỗi nguyên liệu một pipet riêng.'],
    mistakes: ['Đếm giọt thay cho cân: 1 giọt khác nhau theo độ nhớt.'],
  },
  eq_spatula: {
    id: 'eq_spatula', essential: 'all',
    use: ['Khuấy nhẹ theo hình số 8 khi nhũ tương nguội.', 'Vét sạch thành cốc để không hao nguyên liệu.'],
    mistakes: ['Khuấy mạnh tạo nhiều bọt khí.', 'Dùng thìa gỗ (khó sát khuẩn).'],
  },
  eq_stick_blender: {
    id: 'eq_stick_blender',
    use: ['Nhúng đầu xay ngập hẳn trong pha trước khi bật.', 'Xay từng đợt 15–30 giây, tổng 1–3 phút.', 'Nghiêng cốc nhẹ để không hút khí.'],
    mistakes: ['Bật máy khi đầu xay chưa ngập làm sủi bọt.', 'Xay quá lâu khi đã thêm gôm hoặc polyme làm sản phẩm loãng đi.'],
  },
  eq_hand_mixer: {
    id: 'eq_hand_mixer',
    use: ['Đánh bơ, kem whipped ở tốc độ thấp rồi tăng dần.'],
    mistakes: ['Dùng thay máy xay cho nhũ tương lỏng (không đủ lực cắt).'],
  },
  eq_jars: {
    id: 'eq_jars', essential: 'all',
    use: ['Rửa, phun cồn 70% và để khô tự nhiên trước khi rót.', 'Dán nhãn: tên, ngày làm, hạn dùng, mã mẻ.'],
    mistakes: ['Dùng hũ miệng rộng cho sản phẩm có nước (tay nhúng vào dễ nhiễm khuẩn).'],
    buy: 'Chai bơm, tuýp hoặc chai nhỏ giọt cho sản phẩm có nước.',
  },
  eq_goggles: { id: 'eq_goggles', essential: 'all', use: ['Đeo khi đun nóng, xay, và khi pha natri hydroxit, axit.'], mistakes: ['Bỏ kính vì "chỉ làm mẻ nhỏ".'] },
  eq_gloves: { id: 'eq_gloves', essential: 'all', use: ['Đeo suốt buổi, phun cồn lên găng trước khi chạm dụng cụ sạch.'], mistakes: ['Dùng găng latex (dễ dị ứng, kém bền với dầu).'] },
  eq_mask: { id: 'eq_mask', use: ['Đeo khi cân bột mịn: xanthan, đất sét, chất nhũ hoá dạng hạt.'], mistakes: ['Cân bột cạnh quạt.'] },
  eq_ethanol70: {
    id: 'eq_ethanol70', essential: 'all',
    use: ['Rửa dụng cụ bằng xà phòng, tráng sạch, rồi phun cồn 70% và để bay hơi.', 'Lau mặt bàn trước khi bày dụng cụ.'],
    mistakes: ['Dùng cồn 90–96% (bay hơi quá nhanh, diệt khuẩn kém hơn 70%).', 'Lau khô bằng khăn sau khi phun cồn.'],
  },
}

export const EQUIP_CATEGORY: Record<string, string> = {
  safety: 'Bảo hộ', hygiene: 'Vệ sinh', measuring: 'Cân đo', container: 'Đựng và đun', heating: 'Gia nhiệt', mixing: 'Khuấy trộn', packaging: 'Đóng gói',
}
export const EQUIP_CATEGORY_ORDER = ['safety', 'hygiene', 'measuring', 'container', 'heating', 'mixing', 'packaging']

// ---------------------------------------------------------------------------
// Thao tác
// ---------------------------------------------------------------------------
export type Technique = {
  id: string
  name: string
  when: string
  steps: string[]
  mistakes: string[]
  equipment: string[]
  /** Nhiệt độ mục tiêu, để vẽ thước nhiệt */
  temp?: [number, number]
}

export const TECHNIQUES: Technique[] = [
  {
    id: 't_sanitize', name: 'Vệ sinh và sát khuẩn', when: 'Trước mọi công thức.',
    steps: ['Rửa dụng cụ bằng xà phòng, tráng nước nóng.', 'Phun cồn 70% lên mọi bề mặt tiếp xúc sản phẩm.', 'Để khô tự nhiên trên khăn giấy sạch.'],
    mistakes: ['Lau khô bằng khăn vải.', 'Bỏ qua đầu máy xay, nhiệt kế, bút pH.'],
    equipment: ['eq_ethanol70', 'eq_gloves'],
  },
  {
    id: 't_weigh', name: 'Cân theo gam từng pha', when: 'Ngay sau khi sát khuẩn, trước khi đun.',
    steps: ['Tính lượng gam theo cỡ mẻ (% × khối lượng mẻ ÷ 100).', 'Mỗi pha một cốc, trừ bì trước mỗi nguyên liệu.', 'Đánh dấu nguyên liệu đã cân để không cân trùng.'],
    mistakes: ['Cân nước "vừa đủ" trước, rồi quên bù phần bay hơi.', 'Đổ thẳng từ chai lớn, lỡ tay quá lượng.'],
    equipment: ['eq_scale', 'eq_beaker'],
  },
  {
    id: 't_disperse', name: 'Phân tán gôm, bột', when: 'Khi có xanthan, natri hyaluronat, bột hút dầu.',
    steps: ['Trộn bột với glycerin hoặc dầu thành hồ sệt.', 'Đổ hồ vào nước trong khi khuấy liên tục.', 'Để nghỉ 10–15 phút cho gôm nở hẳn.'],
    mistakes: ['Rắc bột thẳng vào nước gây vón cục "mắt cá".'],
    equipment: ['eq_spatula', 'eq_beaker', 'eq_mask'],
  },
  {
    id: 't_heat', name: 'Đun cách thuỷ và giữ nhiệt', when: 'Pha nước và pha dầu của nhũ tương, sáp, bơ.',
    steps: ['Đun cả pha nước và pha dầu đến cùng khoảng nhiệt.', 'Giữ 20 phút ở 70–75 °C nếu công thức yêu cầu (diệt khuẩn pha nước, tan hết sáp).', 'Cân lại pha nước, bù nước bay hơi.'],
    mistakes: ['Pha dầu nóng hơn pha nước nhiều, gặp nhau làm sáp đông hạt.', 'Đun hoạt chất kém bền với nhiệt.'],
    equipment: ['eq_water_bath', 'eq_thermometer', 'eq_beaker'], temp: [70, 75],
  },
  {
    id: 't_emulsify', name: 'Nhũ hoá', when: 'Khi đổ pha dầu vào pha nước (hoặc ngược lại theo công thức).',
    steps: ['Đổ từ từ pha này vào pha kia khi cả hai còn nóng.', 'Xay bằng máy xay cầm tay 1–3 phút theo từng đợt.', 'Chuyển sang khuấy nhẹ bằng spatula khi bắt đầu đặc.'],
    mistakes: ['Xay khi đầu máy chưa ngập.', 'Để nguội rồi mới gộp hai pha.'],
    equipment: ['eq_stick_blender', 'eq_beaker'], temp: [65, 75],
  },
  {
    id: 't_cool', name: 'Hạ nhiệt và thêm pha nguội', when: 'Chất bảo quản, hoạt chất, chiết xuất, tinh dầu.',
    steps: ['Khuấy nhẹ trong lúc nguội, có thể đặt cốc vào chậu nước mát.', 'Đo nhiệt độ trong cốc, dưới 40 °C mới thêm pha nguội.', 'Khuấy đều 1–2 phút sau mỗi nguyên liệu.'],
    mistakes: ['Thêm chất bảo quản khi còn nóng làm bay hơi hoặc phân huỷ.', 'Làm lạnh quá nhanh trong tủ lạnh khi chưa khuấy đều.'],
    equipment: ['eq_thermometer', 'eq_spatula'], temp: [25, 40],
  },
  {
    id: 't_ph', name: 'Đo và chỉnh pH', when: 'Mọi sản phẩm có nước, sau khi đã thêm pha nguội.',
    steps: ['Hiệu chuẩn bút pH bằng dung dịch chuẩn.', 'Lấy mẫu nhỏ (pha loãng 10% nếu sản phẩm đặc) để đo.', 'Thêm chất chỉnh pH từng giọt, khuấy 1 phút rồi đo lại.'],
    mistakes: ['Nhúng bút vào cả mẻ.', 'Chỉnh quá đà rồi phải chỉnh ngược.'],
    equipment: ['eq_ph_meter', 'eq_pipette'],
  },
  {
    id: 't_pack', name: 'Đóng chai và ghi nhãn', when: 'Ngay sau khi pH đạt.',
    steps: ['Cân lại cả mẻ, bù nước bay hơi nếu thiếu.', 'Rót vào chai đã sát khuẩn, đậy kín.', 'Ghi tên, ngày làm, hạn dùng; để riêng một mẫu nhỏ theo dõi.'],
    mistakes: ['Rót khi còn ấm vào chai kín làm đọng hơi nước trên nắp.'],
    equipment: ['eq_jars'],
  },
  {
    id: 't_test', name: 'Thử trên da và theo dõi', when: 'Trước khi dùng thường xuyên.',
    steps: ['Thoa một lượng nhỏ lên mặt trong cánh tay, để 24–48 giờ.', 'Theo dõi mẫu 2–4 tuần: tách lớp, đổi màu, đổi mùi, nấm mốc.'],
    mistakes: ['Dùng ngay lên mặt cho cả mẻ đầu tiên.'],
    equipment: [],
  },
]

export const techniqueById = (id: string) => TECHNIQUES.find((t) => t.id === id)
