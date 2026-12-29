/**
 * Hệ nhũ hoá: chọn hệ cho từng loại kem và soi những lỗi làm kem tách lớp.
 *
 *  - Ở đây tính theo **hệ**, không theo từng chất, vì một hệ nhũ hoá thật sự gồm chất nhũ hoá chính cộng
 *    cồn béo hoặc sáp làm chất đồng nhũ hoá. Thiếu phần sau thì kem vẫn trắng lúc mới pha nhưng lỏng dần
 *    và tách nước sau vài ngày.
 *  - `fatty` là khoảng cồn béo cần thêm. `null` nghĩa là hệ đã có sẵn cồn béo trong nguyên liệu mua về.
 *  - `salt` là mức chịu điện giải: 0 là tách lớp khi gặp muối, 2 là dùng được cho công thức mặn.
 *  - `hot` là nhiệt độ pha hai pha. `null` nghĩa là hệ pha nguội được, không cần đun.
 *  - `oilMax` là lượng pha dầu hệ còn giữ nổi. Vượt quá thì nhũ tương đảo pha hoặc tách thành hai lớp.
 *  - Phần HLB (chỉ số cân bằng dầu nước) nằm ở lib/hlb.ts, file này lo phần còn lại: cồn béo, nhiệt độ,
 *    điện giải, sức chứa dầu và chuyện kỵ điện tích.
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-emulsifiers.mts).
 */

export type Kind = 'dầu trong nước' | 'nước trong dầu' | 'hoà tan tinh dầu' | 'xả tóc'
export const KIND_NOTE: Record<Kind, string> = {
  'dầu trong nước': 'Giọt dầu nằm trong nước. Thấm nhanh, rửa được bằng nước, là dạng của hầu hết kem dưỡng và sữa dưỡng.',
  'nước trong dầu': 'Giọt nước nằm trong dầu. Nặng và bám lâu, hợp với kem chống nắng chịu nước, kem bảo vệ tay và da rất khô.',
  'hoà tan tinh dầu': 'Không tạo kem, chỉ kéo tinh dầu hoặc hương vào nước trong để nước không bị váng dầu.',
  'xả tóc': 'Chất mang điện dương, bám vào tóc hư tổn mang điện âm. Dùng cho dầu xả và kem ủ, không dùng chung với chất tẩy rửa anion.',
}

export type Family =
  | 'tinh thể lỏng' | 'glucosid' | 'polyglyceryl' | 'ester đường' | 'anion gốc axit béo'
  | 'ester PEG' | 'lecithin' | 'cation' | 'sorbitan'
export type Salt = 0 | 1 | 2
export const SALT_VI: Record<Salt, string> = { 0: 'kỵ muối', 1: 'chịu ít muối', 2: 'chịu muối tốt' }

export type EmulSystem = {
  id: string
  name: string
  /** mã nguyên liệu trong thư viện, chất chính đứng đầu */
  ids: string[]
  inci: string
  kind: Kind
  family: Family
  /** % hệ chính trong công thức */
  min: number
  max: number
  /** khoảng cồn béo hoặc sáp cần thêm, null nếu nguyên liệu đã có sẵn */
  fatty: [number, number] | null
  phMin: number
  phMax: number
  salt: Salt
  /** nhiệt độ pha hai pha, null nếu pha nguội được */
  hot: number | null
  /** % pha dầu hệ còn giữ nổi */
  oilMax: number
  feel: string
  how: string
  caution?: string
}

export const EMULSIFIERS: EmulSystem[] = [
  // --- Dầu trong nước: tinh thể lỏng, nhóm dễ làm và ổn định nhất ---
  {
    id: 'olivem', name: 'Cetearyl olivat và sorbitan olivat', ids: ['ing_olivate_blend', 'ing_cetearyl_olivate', 'ing_sorbitan_olivate'],
    inci: 'Cetearyl Olivate (and) Sorbitan Olivate', kind: 'dầu trong nước', family: 'tinh thể lỏng',
    min: 3, max: 8, fatty: null, phMin: 3, phMax: 12, salt: 1, hot: 75, oilMax: 35,
    feel: 'Kem mịn như sữa, thấm vừa, không bóng dầu.',
    how: 'Đun hai pha tới 75 °C, rót pha nước vào pha dầu rồi khuấy mạnh 3–5 phút, hạ nhiệt chậm và khuấy lại lúc 40 °C.',
    caution: 'Khuấy quá nhanh lúc còn nóng sẽ cuốn khí, kem bị rỗ. Nếu khuấy không đủ lâu thì vài ngày sau nổi váng nước.',
  },
  {
    id: 'montanov68', name: 'Cetearyl alcohol và cetearyl glucosid', ids: ['ing_montanov68_blend', 'ing_cetearyl_glucoside', 'ing_cetearyl_alcohol'],
    inci: 'Cetearyl Alcohol (and) Cetearyl Glucoside', kind: 'dầu trong nước', family: 'glucosid',
    min: 2, max: 6, fatty: null, phMin: 3, phMax: 12, salt: 2, hot: 75, oilMax: 30,
    feel: 'Kem đặc hơn olivat, cảm giác mượt và hơi phủ.',
    how: 'Đun hai pha tới 75 °C rồi phối, khuấy đều trong lúc hạ nhiệt. Chịu được công thức có muối và chiết xuất đậm đặc.',
  },
  {
    id: 'arachidyl', name: 'Arachidyl alcohol, behenyl alcohol và arachidyl glucosid', ids: ['ing_arachidyl_glucoside', 'ing_arachidyl_alcohol', 'ing_behenyl_alcohol'],
    inci: 'Arachidyl Alcohol (and) Behenyl Alcohol (and) Arachidyl Glucoside', kind: 'dầu trong nước', family: 'glucosid',
    min: 3, max: 6, fatty: null, phMin: 3, phMax: 12, salt: 2, hot: 75, oilMax: 30,
    feel: 'Sữa dưỡng loãng, thấm nhanh, hợp cho thân và cho da dầu.',
    how: 'Đun 75 °C, phối rồi khuấy liên tục tới khi xuống 40 °C vì hệ này đặc dần khi nguội.',
  },
  // --- Dầu trong nước: nhóm cổ điển, rẻ và chịu muối ---
  {
    id: 'gms_peg100', name: 'Glyceryl stearat và PEG-100 stearat', ids: ['ing_glyceryl_stearate', 'ing_peg100_stearate'],
    inci: 'Glyceryl Stearate (and) PEG-100 Stearate', kind: 'dầu trong nước', family: 'ester PEG',
    min: 3, max: 7, fatty: [1, 3], phMin: 3, phMax: 10, salt: 2, hot: 75, oilMax: 30,
    feel: 'Kem trắng đục kiểu kem dưỡng tiệm thuốc, phủ nhẹ.',
    how: 'Đun 75 °C cùng cồn béo, phối rồi khuấy. Rất dễ tính, chịu được axit, muối và chiết xuất.',
    caution: 'Có nhóm PEG nên không dùng được cho nhãn hữu cơ. Thiếu cồn béo thì kem lỏng như nước gạo.',
  },
  {
    id: 'ewax', name: 'Sáp nhũ hoá NF (cetearyl alcohol và ceteareth-20)', ids: ['ing_cetearyl_alcohol', 'ing_ceteareth_20'],
    inci: 'Cetearyl Alcohol (and) Ceteareth-20', kind: 'dầu trong nước', family: 'ester PEG',
    min: 4, max: 8, fatty: null, phMin: 3, phMax: 10, salt: 2, hot: 70, oilMax: 30,
    feel: 'Kem đặc, phủ rõ, hợp cho kem tay và kem thân mùa lạnh.',
    how: 'Đun 70 °C, phối rồi khuấy tới khi nguội. Hệ dễ làm nhất cho người mới.',
    caution: 'Cho nhiều quá thì kem nặng và bết, giữ ở mức 5–6% là vừa.',
  },
  {
    id: 'gms_se', name: 'Glyceryl stearat SE', ids: ['ing_glyceryl_stearate_se'],
    inci: 'Glyceryl Stearate SE', kind: 'dầu trong nước', family: 'anion gốc axit béo',
    min: 3, max: 8, fatty: [1, 3], phMin: 5, phMax: 9, salt: 1, hot: 70, oilMax: 25,
    feel: 'Kem mềm, hơi bóng, dễ tán.',
    how: 'Đun 70 °C cùng cồn béo rồi phối. Bản SE đã có sẵn một phần xà phòng nên tự nhũ hoá được.',
    caution: 'Là hệ anion nên dưới pH 5 mất tác dụng, và không đi chung với chất xả cation.',
  },
  // --- Dầu trong nước: anion nhẹ, cảm giác mỏng ---
  {
    id: 'cetyl_phosphate', name: 'Kali cetyl phosphat', ids: ['ing_potassium_cetyl_phosphate'],
    inci: 'Potassium Cetyl Phosphate', kind: 'dầu trong nước', family: 'anion gốc axit béo',
    min: 1, max: 3, fatty: [2, 4], phMin: 5.5, phMax: 8, salt: 0, hot: 75, oilMax: 30,
    feel: 'Rất mỏng và ráo, là hệ hay gặp trong kem chống nắng.',
    how: 'Đun 75 °C cùng cồn béo. Giữ được bột khoáng chống nắng lơ lửng đều.',
    caution: 'Kỵ điện giải: chỉ cần ít muối hay nhiều chiết xuất giàu khoáng là kem tách. Dưới pH 5,5 cũng mất tác dụng, và vì mang điện âm nên không đi chung với chất xả cation.',
  },
  {
    id: 'stearoyl_glutamate', name: 'Natri stearoyl glutamat', ids: ['ing_sodium_stearoyl_glutamate'],
    inci: 'Sodium Stearoyl Glutamate', kind: 'dầu trong nước', family: 'anion gốc axit béo',
    min: 0.5, max: 2, fatty: [2, 5], phMin: 4.5, phMax: 8, salt: 1, hot: 75, oilMax: 25,
    feel: 'Nhẹ nhất trong các hệ dầu trong nước, gần như không để lại màng.',
    how: 'Đun 75 °C cùng cồn béo, khuấy mạnh lúc phối vì liều rất thấp.',
    caution: 'Liều thấp nên cân phải chính xác. Là hệ anion, không đi chung với chất xả cation.',
  },
  {
    id: 'stearate_citrate', name: 'Glyceryl stearat citrat', ids: ['ing_glyceryl_stearate_citrate'],
    inci: 'Glyceryl Stearate Citrate', kind: 'dầu trong nước', family: 'anion gốc axit béo',
    min: 2, max: 5, fatty: [2, 4], phMin: 4, phMax: 8, salt: 1, hot: 75, oilMax: 30,
    feel: 'Kem mượt, thấm vừa, hợp nhãn thiên nhiên.',
    how: 'Đun 75 °C cùng cồn béo rồi phối, khuấy tới 40 °C.',
    caution: 'Cũng là hệ anion nên kỵ chất xả cation.',
  },
  // --- Dầu trong nước: polyglyceryl và ester đường ---
  {
    id: 'pg3_methylglucose', name: 'Polyglyceryl-3 methylglucose distearat', ids: ['ing_pg3_methylglucose_distearate'],
    inci: 'Polyglyceryl-3 Methylglucose Distearate', kind: 'dầu trong nước', family: 'polyglyceryl',
    min: 2, max: 4, fatty: [1, 3], phMin: 3, phMax: 10, salt: 2, hot: 75, oilMax: 25,
    feel: 'Kem nhẹ và mát, thấm nhanh, không ion nên rất dễ phối.',
    how: 'Đun 75 °C cùng cồn béo. Chịu được axit mạnh nên hợp với kem có vitamin C hoặc axit trái cây.',
  },
  {
    id: 'pg6_distearate', name: 'Polyglyceryl-6 distearat', ids: ['ing_pg6_distearate', 'ing_polyglyceryl_3_distearate'],
    inci: 'Polyglyceryl-6 Distearate', kind: 'dầu trong nước', family: 'polyglyceryl',
    min: 2, max: 5, fatty: [1, 3], phMin: 3, phMax: 10, salt: 2, hot: 75, oilMax: 25,
    feel: 'Kem mịn, hơi bóng nhẹ, hợp cho kem mặt.',
    how: 'Đun 75 °C cùng cồn béo rồi phối, khuấy mạnh 3 phút rồi khuấy nhẹ cho tới khi kem xuống 40 °C.',
  },
  {
    id: 'pg4_laurate_nguoi', name: 'Polyglyceryl-4 laurat (pha nguội)', ids: ['ing_polyglyceryl_4_laurate', 'ing_pg10_laurate'],
    inci: 'Polyglyceryl-4 Laurate', kind: 'dầu trong nước', family: 'polyglyceryl',
    min: 2, max: 5, fatty: null, phMin: 3, phMax: 9, salt: 1, hot: null, oilMax: 12,
    feel: 'Sữa loãng, rất nhẹ, hợp cho xịt khoáng dưỡng và sữa tẩy trang.',
    how: 'Pha nguội: khuấy chất nhũ hoá vào pha dầu rồi rót từ từ vào pha nước, khuấy mạnh bằng máy đánh cầm tay.',
    caution: 'Chỉ giữ nổi được pha dầu mỏng. Trên 12% dầu thì phải chuyển sang hệ pha nóng.',
  },
  {
    id: 'sucrose_polystearate', name: 'Sucrose polystearat', ids: ['ing_sucrose_polystearate'],
    inci: 'Sucrose Polystearate', kind: 'dầu trong nước', family: 'ester đường',
    min: 2, max: 5, fatty: [1, 3], phMin: 4, phMax: 8, salt: 1, hot: 75, oilMax: 25,
    feel: 'Kem mềm như kem tươi, tan nhanh trên da.',
    how: 'Đun 75 °C cùng cồn béo rồi phối. Ester đường nên cảm giác rất sạch.',
    caution: 'Là ester nên hỏng dần ở pH ngoài 4–8.',
  },
  {
    id: 'inulin_lauryl', name: 'Inulin lauryl carbamat', ids: ['ing_inulin_lauryl_carbamate'],
    inci: 'Inulin Lauryl Carbamate', kind: 'dầu trong nước', family: 'polyglyceryl',
    min: 0.5, max: 2, fatty: [1, 3], phMin: 3, phMax: 10, salt: 2, hot: null, oilMax: 20,
    feel: 'Sữa nhẹ, không nhờn, giữ được cả công thức mặn.',
    how: 'Pha nguội được: hoà vào pha nước trước, rồi rót pha dầu vào trong lúc khuấy mạnh.',
    caution: 'Cần khuấy thật mạnh, máy khuấy cầm tay thường không đủ cho mẻ lớn.',
  },
  {
    id: 'lecithin', name: 'Lecithin và lysolecithin', ids: ['ing_lecithin', 'ing_lysolecithin'],
    inci: 'Lecithin', kind: 'dầu trong nước', family: 'lecithin',
    min: 1, max: 4, fatty: [1, 3], phMin: 4, phMax: 8, salt: 1, hot: null, oilMax: 20,
    feel: 'Kem mềm, thấm sâu, cảm giác nuôi dưỡng.',
    how: 'Ngâm vào pha nước cho nở rồi mới rót pha dầu, khuấy mạnh. Bản lysolecithin pha nguội dễ hơn.',
    caution: 'Màu vàng nâu và mùi đậu nành rõ, lại dễ ôi nên cần chống oxy hoá và hệ bảo quản mạnh.',
  },
  {
    id: 'polysorbate_sorbitan', name: 'Polysorbate 60 và sorbitan stearat', ids: ['ing_polysorbate60', 'ing_sorbitan_stearate'],
    inci: 'Polysorbate 60 (and) Sorbitan Stearate', kind: 'dầu trong nước', family: 'sorbitan',
    min: 3, max: 6, fatty: [1, 3], phMin: 3, phMax: 9, salt: 2, hot: 70, oilMax: 25,
    feel: 'Kem bóng nhẹ, dễ tán, rẻ.',
    how: 'Đun 70 °C. Chỉnh tỉ lệ hai chất để khớp chỉ số HLB của pha dầu, xem thêm phần HLB trong Phòng pha chế.',
    caution: 'Nhóm PEG nên không hợp nhãn hữu cơ, và cảm giác hơi bóng.',
  },
  // --- Hoà tan tinh dầu ---
  {
    id: 'solubilise', name: 'Polysorbate 20 hoặc dầu thầu dầu PEG hoá', ids: ['ing_polysorbate20', 'ing_peg60_hydrogenated_castor_oil'],
    inci: 'Polysorbate 20', kind: 'hoà tan tinh dầu', family: 'ester PEG',
    min: 0.5, max: 5, fatty: null, phMin: 3, phMax: 9, salt: 2, hot: null, oilMax: 2,
    feel: 'Nước vẫn trong, không váng dầu.',
    how: 'Trộn trước với tinh dầu theo tỉ lệ ba đến năm phần chất hoà tan cho một phần tinh dầu, khuấy cho trong rồi mới cho vào nước.',
    caution: 'Chỉ hoà được lượng tinh dầu rất nhỏ. Đổ thẳng tinh dầu vào nước thì váng nổi lên và gây rát da.',
  },
  // --- Nước trong dầu ---
  {
    id: 'pg2_dphs', name: 'Polyglyceryl-2 dipolyhydroxystearat', ids: ['ing_pg2_dipolyhydroxystearate'],
    inci: 'Polyglyceryl-2 Dipolyhydroxystearate', kind: 'nước trong dầu', family: 'polyglyceryl',
    min: 3, max: 6, fatty: [1, 3], phMin: 3, phMax: 9, salt: 2, hot: 75, oilMax: 60,
    feel: 'Kem nặng, bám lâu, chịu nước và mồ hôi.',
    how: 'Đun 75 °C, rót pha nước vào pha dầu thật chậm trong lúc khuấy mạnh. Thêm 0,5–1% magie sulfat vào pha nước để giọt nước không dính nhau.',
    caution: 'Rót nhanh là nhũ tương đảo pha ngay. Kem nước trong dầu cần khuấy lâu hơn kem thường.',
  },
  {
    id: 'pgpr', name: 'Polyglyceryl-3 polyricinoleat', ids: ['ing_pg3_polyricinoleate'],
    inci: 'Polyglyceryl-3 Polyricinoleate', kind: 'nước trong dầu', family: 'polyglyceryl',
    min: 1, max: 4, fatty: [1, 3], phMin: 3, phMax: 9, salt: 2, hot: 70, oilMax: 60,
    feel: 'Dầu nhẹ hơn nhóm dipolyhydroxystearat, hợp cho dầu tẩy trang nhũ hoá.',
    how: 'Đun 70 °C rồi rót pha nước vào pha dầu từ từ, hoặc pha nguội nếu pha dầu toàn dầu lỏng.',
  },
  {
    id: 'sorbitan_iso', name: 'Sorbitan isostearat và polyglyceryl-4 isostearat', ids: ['ing_sorbitan_isostearate', 'ing_pg4_isostearate', 'ing_sorbitan_sesquioleate'],
    inci: 'Sorbitan Isostearate', kind: 'nước trong dầu', family: 'sorbitan',
    min: 2, max: 5, fatty: [1, 3], phMin: 3, phMax: 9, salt: 2, hot: 70, oilMax: 60,
    feel: 'Kem bảo vệ dày, hợp cho kem tay mùa lạnh và kem chống nắng chịu nước.',
    how: 'Đun 70 °C, rót nước vào dầu thật chậm. Thêm sáp ong hoặc sáp candelilla để kem đứng.',
  },
  // --- Xả tóc ---
  {
    id: 'btms', name: 'Behentrimonium methosulfat (BTMS)', ids: ['ing_btms50_blend', 'ing_behentrimonium_methosulfate'],
    inci: 'Behentrimonium Methosulfate (and) Cetyl Alcohol (and) Butylene Glycol', kind: 'xả tóc', family: 'cation',
    min: 3, max: 7, fatty: null, phMin: 3.5, phMax: 6.5, salt: 1, hot: 70, oilMax: 20,
    feel: 'Dầu xả mượt, gỡ rối tốt, không nặng tóc.',
    how: 'Đun 70 °C, phối rồi khuấy tới khi nguội. Chỉnh pH về 4–5 để tóc khép lớp biểu bì.',
    caution: 'Không dùng chung với chất tẩy rửa anion trong cùng công thức, hai thứ kết tủa thành cặn.',
  },
  {
    id: 'sapdma', name: 'Stearamidopropyl dimethylamin', ids: ['ing_stearamidopropyl_dimethylamine'],
    inci: 'Stearamidopropyl Dimethylamine', kind: 'xả tóc', family: 'cation',
    min: 1.5, max: 4, fatty: [1, 3], phMin: 3.5, phMax: 5.5, salt: 1, hot: 70, oilMax: 15,
    feel: 'Nhẹ hơn BTMS, hợp cho tóc mảnh và da đầu dễ bết.',
    how: 'Đun 70 °C, phải thêm axit lactic hoặc axit citric để chất này tích điện dương thì mới bám được vào tóc.',
    caution: 'Không có axit thì hệ không hoạt động. Trên pH 5,5 là mất tác dụng.',
  },
]

export const EMUL_BY_ID: Record<string, EmulSystem> = Object.fromEntries(EMULSIFIERS.map((e) => [e.id, e]))

/** Cồn béo và sáp đóng vai chất đồng nhũ hoá: thiếu chúng thì kem lỏng và tách nước */
export const FATTY_IDS = [
  'ing_cetearyl_alcohol', 'ing_cetyl_alcohol', 'ing_stearyl_alcohol', 'ing_behenyl_alcohol', 'ing_arachidyl_alcohol',
  'ing_myristyl_alcohol', 'ing_c14_22_alcohols', 'ing_c20_22_alcohols', 'ing_glyceryl_behenate', 'ing_stearic_acid',
  'ing_beeswax', 'ing_candelilla_wax', 'ing_carnauba_wax',
]
export const isFatty = (id: string) => FATTY_IDS.includes(id)

/** Chất xả cation: kỵ hệ nhũ hoá anion trong cùng công thức */
export const CATION_IDS = [
  'ing_btms50_blend', 'ing_behentrimonium_methosulfate', 'ing_cetrimonium_chloride',
  'ing_behentrimonium_chloride', 'ing_cetrimonium_methosulfate',
]

/** Muối giúp kem nước trong dầu đứng vững, cho vào pha nước */
export const WO_SALTS = ['ing_magnesium_sulfate', 'ing_sodium_chloride']

const r2 = (x: number) => Math.round(x * 100) / 100
// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (x: number) => number.format(x)

export type Issue = { id: string; title: string; why: string; fix: string }

/**
 * Soi phần nhũ hoá của một công thức: thiếu cồn béo, pH ngoài khoảng hệ làm việc,
 * hệ kỵ muối mà công thức có muối, pha dầu vượt sức hệ, và hệ anion đi cùng chất xả cation.
 */
export function emulsifierIssues(
  ids: string[],
  opts: { ph?: number | null; salts?: string[]; oilPct?: number | null } = {},
): Issue[] {
  const { ph = null, salts = [], oilPct = null } = opts
  const out: Issue[] = []
  const has = new Set(ids)
  const used = EMULSIFIERS.filter((e) => e.ids.some((id) => has.has(id)))
  if (!used.length) return out

  for (const e of used) {
    if (e.fatty && !ids.some(isFatty))
      out.push({
        id: `fatty-${e.id}`,
        title: `${e.name} cần cồn béo đi kèm`,
        why: 'Chất nhũ hoá chỉ bọc lấy giọt dầu, còn cồn béo mới dựng nên khung tinh thể giữ các giọt đứng yên. Thiếu nó kem vẫn trắng lúc mới pha nhưng lỏng dần rồi tách nước sau vài ngày.',
        fix: `Thêm ${vn(e.fatty[0])}–${vn(e.fatty[1])}% cetearyl alcohol hoặc cetyl alcohol vào pha dầu.`,
      })

    if (ph != null && (ph < e.phMin || ph > e.phMax))
      out.push({
        id: `ph-${e.id}`,
        title: `${e.name} không làm việc ở pH ${vn(ph)}`,
        why: `Hệ này giữ được nhũ tương trong khoảng pH ${vn(e.phMin)}–${vn(e.phMax)}. Ra ngoài khoảng đó phần đầu ưa nước của chất nhũ hoá đổi trạng thái tích điện nên không bám được vào mặt giọt dầu nữa.`,
        fix: ph < e.phMin ? `Nâng pH lên ít nhất ${vn(e.phMin)}, hoặc đổi sang hệ không ion như polyglyceryl-3 methylglucose distearat.` : `Hạ pH xuống dưới ${vn(e.phMax)}.`,
      })

    if (e.salt === 0 && salts.length)
      out.push({
        id: `salt-${e.id}`,
        title: `${e.name} kỵ muối và chất mang điện giải`,
        why: 'Điện giải ép lớp điện tích quanh giọt dầu mỏng lại, các giọt dính vào nhau rồi nổi lên thành lớp kem trên mặt.',
        fix: 'Bỏ muối, hoặc đổi sang hệ chịu muối như cetearyl alcohol với cetearyl glucosid, hoặc polyglyceryl-3 methylglucose distearat.',
      })

    if (oilPct != null && oilPct > e.oilMax)
      out.push({
        id: `oil-${e.id}`,
        title: `Pha dầu ${vn(oilPct)}% vượt sức của ${e.name}`,
        why: `Hệ này giữ nổi được khoảng ${vn(e.oilMax)}% pha dầu. Nhiều dầu hơn thì không đủ chất nhũ hoá bọc hết mặt giọt, kem sẽ tách hoặc đảo pha.`,
        fix: e.kind === 'dầu trong nước' ? `Giảm pha dầu về ${vn(e.oilMax)}%, hoặc chuyển sang hệ nước trong dầu nếu bạn muốn một sản phẩm thật nặng.` : `Giảm pha dầu về ${vn(e.oilMax)}%.`,
      })

    if (e.family === 'anion gốc axit béo' && ids.some((id) => CATION_IDS.includes(id)))
      out.push({
        id: `cation-${e.id}`,
        title: `${e.name} kỵ chất xả cation`,
        why: 'Chất nhũ hoá mang điện âm gặp chất xả mang điện dương thì kết tủa thành cặn, kem lợn cợn và mất cấu trúc.',
        fix: 'Đổi sang hệ không ion, hoặc tách chất xả sang sản phẩm riêng.',
      })
  }
  return out
}

/** Lọc hệ nhũ hoá theo nhu cầu, xếp hệ dễ làm lên trước */
export function pickEmulsifiers(opts: {
  kind?: Kind
  ph?: number | null
  salty?: boolean
  cold?: boolean
  oil?: number | null
  limit?: number
} = {}): EmulSystem[] {
  const { kind, ph = null, salty = false, cold = false, oil = null, limit } = opts
  let list = EMULSIFIERS.filter((e) => {
    if (kind && e.kind !== kind) return false
    if (ph != null && (ph < e.phMin || ph > e.phMax)) return false
    if (salty && e.salt < 2) return false
    if (cold && e.hot !== null) return false
    if (oil != null && oil > e.oilMax) return false
    return true
  })
  list = [...list].sort((a, b) => b.salt - a.salt || b.oilMax - a.oilMax || a.name.localeCompare(b.name, 'vi'))
  return limit ? list.slice(0, limit) : list
}

/** Một câu gợi ý hệ cho người đang không biết chọn gì */
export function suggestEmulsifier(opts: { kind?: Kind; ph?: number | null; salty?: boolean; cold?: boolean; oil?: number | null } = {}): string {
  const list = pickEmulsifiers({ ...opts, limit: 2 })
  if (!list.length) return 'Chưa có hệ nào trong bảng khớp hết các yêu cầu này. Thử bớt một điều kiện, ví dụ cho phép pha nóng hoặc giảm pha dầu.'
  const one = (e: EmulSystem) => `${e.name} ${vn(e.min)}–${vn(e.max)}%${e.fatty ? ` kèm ${vn(e.fatty[0])}–${vn(e.fatty[1])}% cồn béo` : ''}`
  const tail = opts.oil != null && opts.oil > 0 ? ` Pha dầu ${vn(opts.oil)}% nằm trong sức của hệ này.` : ''
  return list.length === 1 ? `Thử ${one(list[0])}.${tail}` : `Thử ${one(list[0])}, hoặc ${one(list[1])}.${tail}`
}

/** Lượng chất hoà tan cần cho một lượng tinh dầu, theo tỉ lệ 3:1 tới 5:1 */
export function solubiliserFor(essentialOilPct: number): { min: number; max: number } {
  return { min: r2(essentialOilPct * 3), max: r2(essentialOilPct * 5) }
}
