/**
 * Dạng nền của mỹ phẩm: nền quyết định cảm giác trên da, lượng dầu, cách bảo quản
 * và pha nào mang được hoạt chất nào. Trang /nen dùng bảng này để gợi ý nền theo hồ sơ da
 * và theo hoạt chất muốn dùng; mẫu công thức và khung công thức của hồ sơ da cũng gọi tên nền ở đây.
 *
 * Số liệu biên tập từ tài liệu dược mỹ phẩm về dạng bào chế dùng ngoài da (tỷ lệ nước, độ khoá ẩm,
 * vùng da và loại da phù hợp) và thực hành pha chế thủ công; xem phần "Nguồn" ở trang /nen.
 * File này không gọi mạng và không import dữ liệu động để kiểm thử chạy thẳng bằng Node
 * (scripts/check-bases.mts).
 */
import { ACTIVES, type ActivePhase, type ProfileInput } from './skin-research.ts'
import type { FormulaTemplate } from './formula-templates.ts'
import { foldName } from './ingredient-names.ts'

export type BaseFamily = 'nuoc' | 'nhu-tuong' | 'hai-pha' | 'khan' | 'rua-troi'
export const FAMILY: Record<BaseFamily, { label: string; hint: string }> = {
  nuoc: { label: 'Gốc nước, không dầu', hint: 'Chỉ có pha nước: nhẹ, thấm nhanh, cần chất bảo quản.' },
  'nhu-tuong': { label: 'Nhũ tương (dầu trong nước)', hint: 'Có cả dầu và nước, cần chất nhũ hoá và đun hai pha.' },
  'hai-pha': { label: 'Hai lớp tách rời', hint: 'Có nước và dầu nhưng không trộn thành một khối: lắc trước khi dùng.' },
  khan: { label: 'Khan (không nước)', hint: 'Không có nước nên ít nguy cơ vi sinh, nhưng nhờn và khó mang hoạt chất tan trong nước.' },
  'rua-troi': { label: 'Rửa trôi', hint: 'Có chất hoạt động bề mặt, chỉ ở trên da vài chục giây.' },
}

export type SkinKey = 'dry' | 'oily' | 'combination' | 'normal' | 'sensitive'

export type BaseForm = {
  id: string
  name: string
  family: BaseFamily
  /** Một câu: nền này là gì */
  one: string
  water: boolean
  /** Cần chất nhũ hoá và đun hai pha */
  emulsifier: boolean
  /** Khoảng % dầu, bơ, sáp */
  oil: [number, number]
  /** Cảm giác ước lượng 0–10: độ dày, độ nhờn, mức khoá ẩm */
  feel: { body: number; greasy: number; occl: number }
  /** Pha mang được hoạt chất: water (tan trong nước), cool (cho lúc nguội), oil (tan trong dầu), solvent (phải hoà dung môi trước) */
  carries: ActivePhase[]
  /** Khoảng pH làm được; null khi nền khan, không đo pH */
  ph: [number, number] | null
  /** Hợp với loại da nào: −3 nên tránh … +3 rất hợp */
  skin: Record<SkinKey, number>
  /** Hợp khí hậu nào (mã CLIMATE_ZONE trong lib/labels) */
  climate: Partial<Record<'hot_humid' | 'hot_dry' | 'temperate' | 'cold_dry' | 'air_conditioned', number>>
  level: 'Dễ' | 'Trung bình' | 'Nâng cao'
  /** Dụng cụ, kỹ thuật bắt buộc */
  needs: string[]
  pros: string[]
  cons: string[]
  /** Bảo quản, bao bì, hạn dùng sau mở nắp */
  keep: string
  /** Mẫu hồ sơ công thức tiêu biểu (slug trong lib/formula-templates) */
  example: string
}

/** Thứ tự hiển thị: từ nhẹ tới dày, rồi tới nền khan và nền rửa trôi */
export const BASES: BaseForm[] = [
  {
    id: 'nuoc', name: 'Nước (toner, xịt khoáng)', family: 'nuoc',
    one: 'Dung dịch nước trong suốt, không dầu, không làm đặc: thấm tức thì và bay hơi nhanh.',
    water: true, emulsifier: false, oil: [0, 0], feel: { body: 0, greasy: 0, occl: 0 },
    carries: ['water'], ph: [3.5, 6.5],
    skin: { oily: 2, combination: 2, normal: 1, dry: -1, sensitive: 1 },
    climate: { hot_humid: 2, air_conditioned: -1, cold_dry: -2 },
    level: 'Dễ',
    needs: ['Cân 0,01 g', 'Máy đo pH'],
    pros: ['Dễ làm nhất, không cần đun', 'Hợp bước đầu cho da dầu và ngày nóng', 'Mang tốt hoạt chất tan trong nước'],
    cons: ['Không giữ ẩm lâu, luôn cần bước khoá ẩm sau đó', 'Toàn nước nên vi sinh phát triển rất nhanh nếu thiếu chất bảo quản'],
    keep: 'Chai xịt hoặc chai bóp, để tủ mát, dùng trong 2–3 tháng. Bắt buộc có chất bảo quản phổ rộng.',
    example: 'nuoc-can-bang',
  },
  {
    id: 'gel', name: 'Gel nước', family: 'nuoc',
    one: 'Nước được làm đặc bằng gôm hoặc polymer, không có dầu: mát, khô ráo, không bóng.',
    water: true, emulsifier: false, oil: [0, 2], feel: { body: 3, greasy: 0, occl: 1 },
    carries: ['water', 'solvent'], ph: [3.5, 6.5],
    skin: { oily: 3, combination: 2, normal: 1, dry: -2, sensitive: 1 },
    climate: { hot_humid: 3, temperate: 1, air_conditioned: -1, cold_dry: -2 },
    level: 'Dễ',
    needs: ['Cân 0,01 g', 'Máy đo pH', 'Khuấy hoặc máy xay cầm tay'],
    pros: ['Không nhờn, không bít tắc: hợp da dầu, da mụn và vùng nhiều lông', 'Không cần đun, không cần nhũ hoá', 'Nhìn thấy ngay khi hỏng: gel đục, chảy nước, nổi váng'],
    cons: ['Không mang được hoạt chất tan trong dầu (retinol, vitamin E)', 'Thiếu lớp khoá ẩm nên da khô vẫn thấy căng sau 1–2 giờ', 'Gôm quá tay thì vón, nhớt và vo thành ghét khi thoa'],
    keep: 'Chai bơm hoặc tuýp, tránh hũ mở. Dùng trong 3 tháng, luôn có chất bảo quản.',
    example: 'gel-duong-am',
  },
  {
    id: 'serum', name: 'Serum gốc nước', family: 'nuoc',
    one: 'Gel rất loãng, dồn phần lớn công thức cho hoạt chất và chất giữ ẩm, hầu như không có dầu.',
    water: true, emulsifier: false, oil: [0, 3], feel: { body: 2, greasy: 1, occl: 1 },
    carries: ['water', 'cool', 'solvent'], ph: [3, 6.5],
    skin: { oily: 2, combination: 2, normal: 2, dry: 0, sensitive: 1 },
    climate: { hot_humid: 2, temperate: 1, cold_dry: -1 },
    level: 'Trung bình',
    needs: ['Cân 0,01 g', 'Máy đo pH'],
    pros: ['Chở được nồng độ hoạt chất cao nhất trong các nền thường gặp', 'Chỉnh pH dễ vì không có pha dầu che khuất', 'Lớp mỏng nên thoa trước kem dưỡng được'],
    cons: ['Hoạt chất mạnh ở nồng độ cao dễ châm chích hơn khi không có pha dầu đệm', 'Vẫn cần kem hoặc dầu phủ lên để giữ ẩm', 'Mỗi hoạt chất một khoảng pH: nhiều hoạt chất cùng lúc thường phải tách sản phẩm'],
    keep: 'Chai bơm hoặc nhỏ giọt tối màu, tủ mát, luôn có chất bảo quản. Hoạt chất dễ oxy hoá thì làm mẻ nhỏ, dùng trong 4–8 tuần.',
    example: 'serum-goc-nuoc',
  },
  {
    id: 'gel-kem', name: 'Gel-kem (nhũ tương rất nhẹ)', family: 'nhu-tuong',
    one: 'Nhũ tương chỉ 3–8% dầu, trông như gel nhưng có một lớp dầu mỏng để giữ nước lại.',
    water: true, emulsifier: true, oil: [3, 8], feel: { body: 4, greasy: 2, occl: 3 },
    carries: ['water', 'cool', 'oil', 'solvent'], ph: [4.5, 6.5],
    skin: { oily: 2, combination: 3, normal: 3, dry: 0, sensitive: 2 },
    climate: { hot_humid: 3, temperate: 2, air_conditioned: 1, cold_dry: -1 },
    level: 'Trung bình',
    needs: ['Cân 0,01 g', 'Nồi cách thuỷ', 'Nhiệt kế', 'Máy xay cầm tay', 'Máy đo pH'],
    pros: ['Giữ ẩm hơn hẳn gel mà vẫn khô ráo: hợp khí hậu nóng ẩm', 'Mang được cả hoạt chất tan trong nước và tan trong dầu', 'Thoa dưới kem chống nắng không bị vón'],
    cons: ['Ít dầu nên nhũ tương kém bền: dễ tách lớp khi nóng', 'Phải đun hai pha và đánh nhũ hoá', 'Cần đủ chất nhũ hoá, khoảng 20–25% so với lượng dầu'],
    keep: 'Chai bơm hoặc tuýp, nơi mát, bắt buộc có chất bảo quản phổ rộng. Dùng trong 3 tháng; theo dõi lọ nóng 40–45 °C xem có tách lớp.',
    example: 'kem-ngu-may-lanh',
  },
  {
    id: 'lotion', name: 'Lotion (sữa dưỡng)', family: 'nhu-tuong',
    one: 'Nhũ tương dầu trong nước loãng, 8–15% dầu: rót được, dàn nhanh trên diện rộng.',
    water: true, emulsifier: true, oil: [8, 15], feel: { body: 5, greasy: 3, occl: 4 },
    carries: ['water', 'cool', 'oil', 'solvent'], ph: [4.5, 6.5],
    skin: { oily: 0, combination: 2, normal: 3, dry: 2, sensitive: 2 },
    climate: { hot_humid: 2, temperate: 3, air_conditioned: 2, cold_dry: 1 },
    level: 'Trung bình',
    needs: ['Cân 0,01 g', 'Nồi cách thuỷ', 'Nhiệt kế', 'Máy xay cầm tay', 'Máy đo pH'],
    pros: ['Nền cân bằng nhất: hợp hầu hết loại da và cả thân mình', 'Dàn nhanh nên tiết kiệm, hợp dưỡng thể', 'Chở được bộ hoạt chất đầy đủ của một sản phẩm dưỡng'],
    cons: ['Loãng nên dễ chảy nước nếu gôm và cồn béo chưa đủ', 'Chai bơm là bắt buộc nếu không muốn nhiễm khuẩn khi lấy bằng tay'],
    keep: 'Chai bơm, bắt buộc có chất bảo quản phổ rộng. Dùng trong 3 tháng, để nơi mát, tránh để trong xe.',
    example: 'sua-duong-the',
  },
  {
    id: 'kem', name: 'Kem dưỡng', family: 'nhu-tuong',
    one: 'Nhũ tương dầu trong nước đặc, 15–25% dầu: dạng nền phổ biến nhất cho kem mặt và kem tay.',
    water: true, emulsifier: true, oil: [15, 25], feel: { body: 7, greasy: 5, occl: 6 },
    carries: ['water', 'cool', 'oil', 'solvent'], ph: [4.5, 6.5],
    skin: { oily: -1, combination: 1, normal: 3, dry: 3, sensitive: 2 },
    climate: { hot_humid: 0, temperate: 3, air_conditioned: 3, cold_dry: 3 },
    level: 'Trung bình',
    needs: ['Cân 0,01 g', 'Nồi cách thuỷ', 'Nhiệt kế', 'Máy xay cầm tay', 'Máy đo pH'],
    pros: ['Giữ ẩm lâu, lớp dầu đủ dày để giảm mất nước qua da', 'Bền hơn gel-kem vì nhiều dầu và cồn béo', 'Chở được hoạt chất ở cả ba pha'],
    cons: ['Bí và bóng với da dầu trong ngày nóng ẩm', 'Nhiều dầu thực vật thì dễ ôi, cần vitamin E và chất tạo phức'],
    keep: 'Tuýp hoặc chai bơm, bắt buộc có chất bảo quản phổ rộng; hũ phải có thìa riêng. Dùng trong 3 tháng.',
    example: 'kem-duong-am',
  },
  {
    id: 'kem-giau', name: 'Kem giàu dưỡng, kem đêm', family: 'nhu-tuong',
    one: 'Nhũ tương đặc trên 25% dầu, thường thêm bơ và chất khoá ẩm: lớp dưỡng dày cho da khô.',
    water: true, emulsifier: true, oil: [25, 40], feel: { body: 9, greasy: 7, occl: 8 },
    carries: ['water', 'cool', 'oil', 'solvent'], ph: [4.5, 6.5],
    skin: { oily: -3, combination: -1, normal: 1, dry: 3, sensitive: 2 },
    climate: { hot_humid: -2, temperate: 1, air_conditioned: 2, cold_dry: 3 },
    level: 'Nâng cao',
    needs: ['Cân 0,01 g', 'Nồi cách thuỷ', 'Nhiệt kế', 'Máy xay cầm tay', 'Máy đo pH'],
    pros: ['Phục hồi da rất khô, da nứt nẻ, vùng cao lạnh gió', 'Lớp khoá ẩm dày nên dùng ban đêm hoặc trước khi ra lạnh'],
    cons: ['Dễ gây bít tắc với da dầu, da mụn', 'Khó đánh mịn: cần đủ nhũ hoá, cồn béo và thời gian khuấy khi nguội', 'Nặng mặt khi trời nóng'],
    keep: 'Hũ có thìa hoặc tuýp, bắt buộc có chất bảo quản phổ rộng. Dùng trong 3 tháng; thử lọ nóng và lọ đông–rã đông trước khi làm mẻ lớn.',
    example: 'kem-duong-vung-cao',
  },
  {
    id: 'dau', name: 'Dầu dưỡng (khan)', family: 'khan',
    one: 'Hỗn hợp dầu và este, không có nước: chỉ cần cân và khuấy, không đo pH.',
    water: false, emulsifier: false, oil: [100, 100], feel: { body: 4, greasy: 7, occl: 7 },
    carries: ['oil'], ph: null,
    skin: { oily: -1, combination: 0, normal: 2, dry: 3, sensitive: 2 },
    climate: { hot_humid: -1, temperate: 2, air_conditioned: 2, cold_dry: 3 },
    level: 'Dễ',
    needs: ['Cân 0,01 g'],
    pros: ['Không có nước nên không cần chất bảo quản và ít nguy cơ vi sinh', 'Làm trong 10 phút, hỏng thì thấy ngay bằng mùi ôi', 'Nền duy nhất mang được nhiều hoạt chất tan trong dầu cùng lúc'],
    cons: ['Không mang được hoạt chất tan trong nước (niacinamide, panthenol…)', 'Nhờn và bóng, da dầu khó dùng ban ngày', 'Dầu nhiều nối đôi (hạt nho, gấc, sachi) ôi nhanh ở 30 °C'],
    keep: 'Chai tối màu, nhỏ giọt hoặc bơm, tránh nắng. Dùng trong 6–12 tháng, thêm vitamin E.',
    example: 'dau-duong-da',
  },
  {
    id: 'serum-2-lop', name: 'Serum hai lớp (lắc trước khi dùng)', family: 'hai-pha',
    one: 'Một lớp nước và một lớp dầu nằm riêng trong cùng chai, không dùng chất nhũ hoá; lắc là trộn tạm.',
    water: true, emulsifier: false, oil: [20, 50], feel: { body: 2, greasy: 4, occl: 4 },
    carries: ['water', 'oil'], ph: [4.5, 6.5],
    skin: { oily: 0, combination: 1, normal: 2, dry: 2, sensitive: 1 },
    climate: { hot_humid: 1, temperate: 2, cold_dry: 1 },
    level: 'Trung bình',
    needs: ['Cân 0,01 g', 'Máy đo pH'],
    pros: ['Không cần chất nhũ hoá mà vẫn có cả hoạt chất nước và dầu', 'Lớp dầu nổi lên che bớt không khí cho lớp nước'],
    cons: ['Lớp nước vẫn cần chất bảo quản đầy đủ', 'Phải lắc đều mỗi lần, liều mỗi lần không đều nhau', 'Không hợp người muốn thoa nhanh'],
    keep: 'Chai trong, cổ hẹp để thấy ranh giới hai lớp. Dùng trong 3 tháng.',
    example: 'serum-hai-lop',
  },
  {
    id: 'sap', name: 'Sáp, thỏi, son (khan)', family: 'khan',
    one: 'Sáp và bơ nấu chảy rồi để đông thành khối cứng: thỏi, hũ sáp, son dưỡng.',
    water: false, emulsifier: false, oil: [100, 100], feel: { body: 9, greasy: 7, occl: 9 },
    carries: ['oil'], ph: null,
    skin: { oily: -2, combination: -1, normal: 1, dry: 3, sensitive: 2 },
    climate: { hot_humid: -2, temperate: 2, cold_dry: 3 },
    level: 'Dễ',
    needs: ['Cân 0,01 g', 'Nồi cách thuỷ', 'Nhiệt kế'],
    pros: ['Khoá ẩm mạnh nhất: hợp môi, gót chân, vùng cọ xát, chắn gió bụi', 'Không nước nên để được lâu, mang theo tiện'],
    cons: ['Mềm và chảy ở 35 °C, mùa nóng cần tăng sáp', 'Chỉ mang hoạt chất tan trong dầu', 'Thoa lên mặt thì nặng và bóng'],
    keep: 'Ống xoay hoặc hộp thiếc, tránh để trong xe. Dùng trong 6–12 tháng.',
    example: 'son-duong-moi',
  },
  {
    id: 'bo', name: 'Bơ đánh bông (khan)', family: 'khan',
    one: 'Bơ thực vật và dầu đánh bông lên cho xốp, không có nước.',
    water: false, emulsifier: false, oil: [100, 100], feel: { body: 7, greasy: 8, occl: 8 },
    carries: ['oil'], ph: null,
    skin: { oily: -3, combination: -2, normal: 0, dry: 3, sensitive: 2 },
    climate: { hot_humid: -3, temperate: 1, cold_dry: 3 },
    level: 'Dễ',
    needs: ['Cân 0,01 g', 'Nồi cách thuỷ', 'Máy đánh trứng'],
    pros: ['Dưỡng rất sâu cho da thân mình khô, nứt nẻ', 'Không nước nên không cần chất bảo quản'],
    cons: ['Trên 28 °C thì chảy và mất độ xốp: không hợp mùa hè miền Nam nếu không có tủ mát', 'Nhờn lâu, dính quần áo', 'Bơ hạt mỡ dễ sạn nếu làm nguội chậm'],
    keep: 'Hũ rộng miệng, nơi mát dưới 25 °C. Dùng trong 6 tháng.',
    example: 'bo-duong-the',
  },
  {
    id: 'bot', name: 'Bột, phấn (khan)', family: 'khan',
    one: 'Bột khô trộn sẵn: pha với nước khi dùng, hoặc rắc trực tiếp lên da và tóc.',
    water: false, emulsifier: false, oil: [0, 10], feel: { body: 1, greasy: 1, occl: 1 },
    carries: ['oil'], ph: null,
    skin: { oily: 3, combination: 2, normal: 1, dry: -1, sensitive: 0 },
    climate: { hot_humid: 3, temperate: 1, cold_dry: 0 },
    level: 'Dễ',
    needs: ['Cân 0,01 g', 'Khẩu trang chống bụi mịn', 'Rây bột'],
    pros: ['Hút dầu và mồ hôi, hợp ngày nóng ẩm', 'Không nước nên để được lâu, không cần chất bảo quản', 'Pha khi dùng nên hoạt chất không kịp phân huỷ'],
    cons: ['Bụi mịn hít phải không tốt: luôn đeo khẩu trang khi trộn và tránh dạng xịt bột', 'Không giữ ẩm; da khô dùng thấy khô hơn', 'Bột thực vật, đất sét có thể mang sẵn vi sinh: giữ tuyệt đối khô'],
    keep: 'Hộp kín, hút ẩm, tránh phòng tắm. Dùng trong 6–12 tháng; dính nước một lần là bỏ.',
    example: 'mat-na-dat-set',
  },
  {
    id: 'rua-troi', name: 'Nền rửa trôi (gel, sữa rửa)', family: 'rua-troi',
    one: 'Nước và chất hoạt động bề mặt: làm sạch rồi xả đi, chỉ ở trên da vài chục giây.',
    water: true, emulsifier: false, oil: [0, 10], feel: { body: 4, greasy: 1, occl: 1 },
    carries: ['water', 'cool', 'solvent'], ph: [4.5, 6],
    skin: { oily: 2, combination: 2, normal: 2, dry: 1, sensitive: 1 },
    climate: { hot_humid: 2, temperate: 1 },
    level: 'Trung bình',
    needs: ['Cân 0,01 g', 'Máy đo pH'],
    pros: ['Hoạt chất rửa trôi an toàn hơn vì tiếp xúc ngắn', 'Dễ làm đặc bằng muối hoặc gôm', 'Hợp da dầu, da lưng ngực và da đầu'],
    cons: ['Hoạt chất gần như không kịp tác dụng: đừng kỳ vọng như sản phẩm lưu trên da', 'pH trên 6 làm da căng rát; xà phòng tự nấu luôn ở pH 9–10', 'Chất hoạt động bề mặt mạnh làm hỏng hàng rào da nếu dùng nhiều lần mỗi ngày'],
    keep: 'Chai bơm hoặc chai nắp lật. Dùng trong 3–6 tháng, luôn có chất bảo quản.',
    example: 'sua-rua-mat',
  },
  {
    id: 'dau-tay-trang', name: 'Dầu tẩy trang (khan, tự nhũ hoá)', family: 'khan',
    one: 'Dầu khan có thêm chất nhũ hoá gặp nước thì hoá sữa, dùng để lấy đi lớp trang điểm và kem chống nắng.',
    water: false, emulsifier: true, oil: [85, 95], feel: { body: 3, greasy: 6, occl: 4 },
    carries: ['oil'], ph: null,
    skin: { oily: 1, combination: 2, normal: 2, dry: 2, sensitive: 2 },
    climate: { hot_humid: 2, temperate: 2, cold_dry: 2 },
    level: 'Trung bình',
    needs: ['Cân 0,01 g'],
    pros: ['Lấy được lớp chống nắng và phấn mà không chà xát mạnh', 'Không nước nên không cần chất bảo quản'],
    cons: ['Thiếu chất nhũ hoá thì rửa không sạch, để lại màng dầu gây bí', 'Dầu nhiều nối đôi ôi nhanh', 'Vào mắt gây mờ tạm thời'],
    keep: 'Chai bơm, tránh nắng. Dùng trong 6 tháng.',
    example: 'dau-tay-trang',
  },
]

export const baseById = (id: string) => BASES.find((b) => b.id === id)
export const BASE_IDS = BASES.map((b) => b.id)

/** Tên pha mang hoạt chất, để nói cho người đọc hiểu */
export const PHASE_NAME: Record<ActivePhase, string> = {
  water: 'tan trong nước',
  cool: 'cho vào lúc nguội',
  oil: 'tan trong dầu',
  solvent: 'phải hoà dung môi trước',
  none: 'cần sản phẩm riêng',
}

/**
 * Nền có mang được một chất với pha hoà tan và khoảng pH như vậy không, và vì sao không.
 * Nhận thẳng pha và khoảng pH nên dùng được cho cả hoạt chất chưa có trong bảng ACTIVES.
 */
export function phaseFit(b: BaseForm, a: { phase: ActivePhase; phMin?: number | null; phMax?: number | null }): { ok: boolean; why?: string } {
  if (a.phase === 'none') return { ok: false, why: 'Hoạt chất này cần sản phẩm riêng, không đưa vào nền chung' }
  if (!b.carries.includes(a.phase)) {
    if (a.phase === 'oil') return { ok: false, why: 'Tan trong dầu, nền không có pha dầu' }
    if (a.phase === 'solvent') return { ok: false, why: 'Phải hoà dung môi rồi cho vào pha nước, nền không có pha nước' }
    if (a.phase === 'cool') return { ok: false, why: 'Tan trong nước, nền không có nước' }
    return { ok: false, why: 'Tan trong nước, nền không có nước' }
  }
  if (b.ph && a.phMin != null && a.phMax != null && (a.phMax < b.ph[0] || a.phMin > b.ph[1]))
    return { ok: false, why: `Cần pH ${a.phMin}–${a.phMax}, ngoài khoảng pH ${b.ph[0]}–${b.ph[1]} của nền này` }
  return { ok: true }
}

/** Nền có mang được hoạt chất này không, và vì sao không */
export function activeFit(baseId: string, activeId: string): { ok: boolean; why?: string } {
  const b = baseById(baseId)
  const a = ACTIVES[activeId]
  if (!b || !a) return { ok: false, why: 'Không có trong thư viện' }
  return phaseFit(b, a)
}

/** Các nền mang được một hoạt chất */
export const basesForActive = (activeId: string) => BASES.filter((b) => activeFit(b.id, activeId).ok)

// ---------------------------------------------------------------------------
// Chọn nền theo hồ sơ da
// ---------------------------------------------------------------------------
export type BaseScore = {
  base: BaseForm
  score: number
  pros: string[]
  cons: string[]
  /** Không dùng được với hoạt chất đã chọn: lý do */
  blocked: string | null
}

const SKIN_WHY: Record<SkinKey, string> = {
  dry: 'da khô cần dầu và lớp khoá ẩm',
  oily: 'da dầu hợp nền ít dầu',
  combination: 'da hỗn hợp hợp nền mỏng nhẹ',
  normal: 'da thường dùng được nhiều nền',
  sensitive: 'da nhạy cảm cần nền đơn giản, ít chất',
}
const CLIMATE_WHY: Record<string, string> = {
  hot_humid: 'khí hậu nóng ẩm',
  hot_dry: 'khí hậu nóng khô, nhiều gió',
  temperate: 'khí hậu ôn hoà',
  cold_dry: 'khí hậu lạnh khô',
  air_conditioned: 'ở phòng máy lạnh nhiều',
}

/**
 * Xếp hạng dạng nền cho một hồ sơ da, kèm danh sách hoạt chất muốn dùng.
 * Điểm chỉ để xếp thứ tự, không phải điểm chất lượng của nền.
 */
export function rankBases(p: ProfileInput, actives: string[] = []): BaseScore[] {
  const want = actives.filter((id) => ACTIVES[id])
  const skin = (['dry', 'oily', 'combination', 'normal', 'sensitive'] as SkinKey[]).includes(p.skin_type as SkinKey) ? (p.skin_type as SkinKey) : 'normal'
  const out = BASES.map((base) => {
    const pros: string[] = []
    const cons: string[] = []
    let score = 0
    const add = (n: number, text: string) => {
      score += n
      if (n > 0) pros.push(text)
      else if (n < 0) cons.push(text)
    }

    const s = base.skin[skin] ?? 0
    if (s !== 0) add(s * 3, `${SKIN_WHY[skin]}${s > 0 ? '' : ', nền này ngược lại'}`)
    const cz = p.climate_zone && base.climate[p.climate_zone as keyof typeof base.climate]
    if (cz) add(cz * 2, `${CLIMATE_WHY[p.climate_zone!] ?? 'khí hậu của bạn'}${cz > 0 ? ' hợp nền này' : ' không hợp nền này'}`)

    // Vấn đề da
    const c = (x: string) => p.concerns.includes(x)
    if ((c('acne') || c('oiliness') || c('blackheads') || c('pores')) && base.feel.occl >= 6) add(-3, 'da đang nhiều dầu hoặc mụn: nền khoá ẩm dày dễ bít tắc')
    if ((c('acne') || c('oiliness')) && base.feel.greasy <= 2) add(2, 'ít nhờn nên không làm nặng thêm tình trạng dầu, mụn')
    if ((c('eczema_prone') || c('redness')) && base.feel.occl >= 6) add(2, 'da cơ địa, da đỏ cần lớp khoá ẩm dày để phục hồi hàng rào')
    if (c('dehydration') && base.carries.includes('water')) add(1, 'mang được chất hút ẩm tan trong nước')
    if (c('dehydration') && !base.water) add(-2, 'da thiếu nước cần nền có nước, nền khan chỉ khoá lại chứ không cấp')
    if (c('uneven_texture') && base.carries.includes('solvent')) add(1, 'đưa được axit tẩy da chết vào')

    // Độ nhạy cảm và thai kỳ
    if ((p.sensitivity === 'high' || skin === 'sensitive') && base.level === 'Nâng cao') add(-1, 'nền khó làm, nhiều chất hơn: da rất nhạy cảm nên bắt đầu từ nền đơn giản')
    if ((p.sensitivity === 'high' || skin === 'sensitive') && !base.water) add(1, 'không có nước nên không cần chất bảo quản, ít chất dễ kích ứng hơn')

    // Ưu tiên kết cấu
    // Mỏng nhẹ tính cả độ nhờn, giàu dưỡng tính cả mức khoá ẩm: dầu khan tuy mỏng nhưng vẫn nhờn
    const light = (base.feel.body + base.feel.greasy) / 2
    const rich = (base.feel.body + base.feel.occl) / 2
    if (p.preferences.includes('light_texture')) add(Math.round(((light <= 4 ? 2 : -2) + (5 - light) * 0.4) * 10) / 10, light <= 4 ? 'bạn thích kết cấu mỏng nhẹ' : 'bạn thích kết cấu mỏng nhẹ, nền này dày hoặc nhờn')
    if (p.preferences.includes('rich_texture')) add(Math.round(((rich >= 6 ? 2 : -1) + (rich - 5) * 0.4) * 10) / 10, rich >= 6 ? 'bạn thích kết cấu đặc, giàu dưỡng' : 'bạn thích kết cấu đặc, nền này mỏng')

    // Tuổi
    if ((p.age_group === '45_59' || p.age_group === '60_plus') && base.feel.occl >= 5) add(1, 'da lớn tuổi tiết ít bã nhờn nên cần khoá ẩm hơn')

    // Hoạt chất muốn dùng
    const bad = want.map((id) => ({ id, fit: activeFit(base.id, id) })).filter((x) => !x.fit.ok)
    const good = want.length - bad.length
    if (want.length) {
      if (good) add(good * 2, `mang được ${good}/${want.length} hoạt chất bạn chọn`)
      for (const x of bad) cons.push(`${ACTIVES[x.id].name}: ${x.fit.why!.toLowerCase()}`)
      score -= bad.length * 4
    }

    const blocked = bad.length === want.length && want.length > 0 ? `Không mang được hoạt chất bạn chọn: ${bad.map((x) => ACTIVES[x.id].name).join(', ')}` : null
    return { base, score: Math.round(score * 10) / 10, pros, cons, blocked }
  })
  return out.sort((a, b) => Number(!!a.blocked) - Number(!!b.blocked) || b.score - a.score || BASE_IDS.indexOf(a.base.id) - BASE_IDS.indexOf(b.base.id))
}

/** Nền dưỡng hằng ngày: bỏ nền rửa trôi, nền tẩy trang và nền chỉ dùng cho môi, thân mình hay một vùng nhỏ */
export const DAILY = ['nuoc', 'gel', 'serum', 'gel-kem', 'lotion', 'kem', 'kem-giau', 'dau']
export const bestBase = (p: ProfileInput, actives: string[] = []) =>
  rankBases(p, actives).filter((x) => !x.blocked && DAILY.includes(x.base.id))[0] ?? rankBases(p, actives)[0]

// ---------------------------------------------------------------------------
// Nhận ra dạng nền của một công thức hoặc một mẫu
// ---------------------------------------------------------------------------
/** Lượng dầu, bơ, sáp của một mẫu: giữa khoảng của pha dầu */
export function templateOil(t: FormulaTemplate): number {
  const oilPhase = t.phases.filter((x) => /dầu|béo|sáp|bơ/i.test(`${x.name} ${x.holds}`))
  if (!oilPhase.length) return t.water ? 0 : 100
  return oilPhase.reduce((s, x) => s + (x.min + x.max) / 2, 0)
}

/**
 * Dạng nền của một mẫu hồ sơ công thức. Đi theo tên trước (phấn, sáp, dầu…) vì tên nói đúng dạng bào chế,
 * sau đó mới tới lượng nước và lượng dầu.
 */
export function baseOfTemplate(t: FormulaTemplate): string {
  const n = foldName(t.name)
  const oil = templateOil(t)
  if (/\b(phan|bot)\b|dang bot|dat set/.test(n)) return 'bot'
  if (/\b(sap|thoi|son|but)\b|dang thoi|^lan |\blan khu/.test(n)) return t.water ? 'kem' : 'sap'
  if (/\bdau tay trang\b|tay trang khan/.test(n)) return 'dau-tay-trang'
  if (!t.water) {
    if (/\bbo\b|danh bong/.test(n)) return 'bo'
    if (/\bbot\b|\bphan\b/.test(n)) return 'bot'
    if (/tay da chet|muoi|duong/.test(n) && /\bbo\b/.test(n)) return 'bo'
    return 'dau'
  }
  if (/hai lop|2 lop/.test(n)) return 'serum-2-lop'
  if (t.productType === 'rinse_off') return 'rua-troi'
  if (/\bxit\b|mist/.test(n)) return 'nuoc'
  if (oil <= 0.5) {
    if (/\bserum\b|tinh chat/.test(n)) return 'serum'
    if (/\bgel\b/.test(n)) return 'gel'
    if (/\bnuoc\b|toner|tonic|\bxit\b/.test(n)) return 'nuoc'
    return 'gel'
  }
  if (oil <= 8) return 'gel-kem'
  if (oil <= 15) return 'lotion'
  if (oil <= 25) return 'kem'
  return 'kem-giau'
}
