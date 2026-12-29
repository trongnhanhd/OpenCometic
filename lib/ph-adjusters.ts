/**
 * Chỉnh pH và hệ đệm: đưa công thức về đúng pH, rồi giữ nó ở đó.
 *
 *  - Chỉnh pH là việc một lần, giữ pH là việc cả vòng đời sản phẩm. Nhỏ vài giọt xút vào cho đủ pH 5,5
 *    thì hôm nay đúng, nhưng urê phân huỷ, acid béo sinh ra, chiết xuất lên men, và sau hai tháng pH đã
 *    trôi. Hệ đệm là một cặp acid yếu cùng muối của nó, giữ pH đứng yên khi có thứ sinh acid hay sinh kiềm.
 *  - Một cặp đệm chỉ làm việc trong khoảng pKa ± 1. Ngoài khoảng đó nó chỉ còn là muối, không đệm được gì,
 *    mà muối thì làm loãng gel.
 *  - Giới hạn pháp lý của EU cho nhóm này rất cụ thể: xút và kali hydroxit chỉ được dùng làm chất chỉnh pH
 *    nếu thành phẩm có pH dưới 11, còn triethanolamine tối đa 2,5% trong sản phẩm bôi lưu.
 *  - Luôn pha acid và kiềm thành dung dịch loãng rồi mới nhỏ từng giọt. Cân thẳng bột xút vào mẻ là cách
 *    nhanh nhất để vừa hỏng mẻ vừa bỏng tay.
 *
 * Nguồn: Quy định (EC) 1223/2009 Annex III mục 15a (kali và natri hydroxit) và mục 62 (trialkanolamine),
 * cùng giá trị pKa chuẩn ở 25 °C của từng acid.
 * Tệp này import bảng chất làm đặc để biết gel nào hỏng khi gặp muối.
 */

import { THICKENERS } from './thickeners.ts'

export type Kind = 'acid' | 'kiềm'
/** Mức cẩn thận khi cầm: mạnh là ăn da, nhẹ là gần như vô hại */
export type Care = 'mạnh' | 'vừa' | 'nhẹ'

export type Adjuster = {
  id: string
  name: string
  inci: string
  kind: Kind
  care: Care
  /** % trong thành phẩm, mức hay dùng khi chỉ để chỉnh pH */
  min: number
  max: number
  /** nồng độ dung dịch mẹ nên pha sẵn, %; null nghĩa là dùng thẳng */
  stock: number | null
  /** giới hạn pháp lý của EU, nếu có */
  legal?: string
  how: string
  caution?: string
}

/** Acid để hạ pH, xếp theo mức hay dùng */
export const ACIDS: Adjuster[] = [
  {
    id: 'ing_citric_acid', name: 'Axit citric', inci: 'Citric Acid', kind: 'acid', care: 'vừa',
    min: 0.05, max: 0.5, stock: 20,
    how: 'Lựa chọn mặc định để hạ pH. Pha dung dịch mẹ 20% trong nước cất, nhỏ từng giọt rồi đo lại. Dư ra một ít còn làm chất chelat nhẹ.',
    caution: 'Là acid ba nấc nên cũng là muối đệm sẵn, nhưng ở liều cao thì citrat làm loãng gel carbomer.',
  },
  {
    id: 'ing_lactic_acid', name: 'Axit lactic', inci: 'Lactic Acid', kind: 'acid', care: 'vừa',
    min: 0.05, max: 1, stock: 80,
    how: 'Bán sẵn ở dạng dung dịch 80%, hạ pH êm hơn axit citric và không để lại vị chát của citrat. Hợp với công thức có urê vì cặp lactat đệm quanh pH 4.',
    caution: 'Trên 2% nó bắt đầu là hoạt chất tẩy da chết chứ không còn chỉ là chất chỉnh pH, và khi đó phải tính pH tối thiểu 3,5 theo khuyến cáo AHA.',
  },
  {
    id: 'ing_acetic_acid', name: 'Axit acetic', inci: 'Acetic Acid', kind: 'acid', care: 'vừa',
    min: 0.01, max: 0.5, stock: 10,
    how: 'Chính là thành phần của giấm, rẻ và sẵn. Cặp acetat đệm tốt quanh pH 4,8.',
    caution: 'Mùi chua rất rõ, nên hầu như chỉ dùng cho nước xả tóc.',
  },
  {
    id: 'ing_malic_acid', name: 'Axit malic', inci: 'Malic Acid', kind: 'acid', care: 'vừa',
    min: 0.05, max: 1, stock: 20,
    how: 'Acid từ táo, hạ pH tương đương axit citric mà ít làm loãng gel hơn một chút.',
  },
  {
    id: 'ing_tartaric_acid', name: 'Axit tartaric', inci: 'Tartaric Acid', kind: 'acid', care: 'vừa',
    min: 0.05, max: 0.5, stock: 20,
    how: 'Acid từ nho, hay dùng cho sản phẩm cần vị chua nhẹ hoặc cần hạ pH mà không muốn thêm citrat.',
  },
  {
    id: 'ing_succinic_acid', name: 'Axit succinic', inci: 'Succinic Acid', kind: 'acid', care: 'vừa',
    min: 0.1, max: 1, stock: 10,
    how: 'Đệm quanh pH 5,6 nên vá đúng khoảng mà citrat và lactat đều yếu. Còn là hoạt chất cho da dầu.',
  },
  {
    id: 'ing_gluconic_acid', name: 'Axit gluconic', inci: 'Gluconic Acid', kind: 'acid', care: 'nhẹ',
    min: 0.1, max: 1, stock: 50,
    how: 'Rất êm, vừa hạ pH vừa giữ ion kim loại. Hợp với công thức cho da nhạy cảm.',
  },
  {
    id: 'ing_phosphoric_acid', name: 'Axit phosphoric', inci: 'Phosphoric Acid', kind: 'acid', care: 'mạnh',
    min: 0.01, max: 0.3, stock: 10,
    how: 'Mạnh và rẻ, dùng trong sản xuất công nghiệp khi cần hạ pH nhiều mà không muốn thêm hữu cơ.',
    caution: 'Ăn da, phải pha loãng trước khi dùng. Người tự làm nên chọn axit citric hoặc axit lactic thay thế.',
  },
  {
    id: 'ing_hydrochloric_acid', name: 'Axit clohydric (loãng)', inci: 'Hydrochloric Acid', kind: 'acid', care: 'mạnh',
    min: 0.01, max: 0.2, stock: 5,
    how: 'Chỉ dùng khi cần hạ pH mà tuyệt đối không được thêm chất hữu cơ nào, ví dụ khi chuẩn hoá đệm tromethamin.',
    caution: 'Ăn da và bốc hơi cay mắt. Gần như không có lý do nào để người tự làm dùng chất này.',
  },
]

/** Kiềm để nâng pH, xếp theo mức hay dùng */
export const BASES: Adjuster[] = [
  {
    id: 'ing_sodium_hydroxide', name: 'Natri hydroxit (xút)', inci: 'Sodium Hydroxide', kind: 'kiềm', care: 'mạnh',
    min: 0.01, max: 0.5, stock: 10,
    legal: 'Dùng làm chất chỉnh pH thì thành phẩm phải có pH dưới 11, và nhãn phải ghi Chứa kiềm, tránh để dính vào mắt (Annex III mục 15a).',
    how: 'Kiềm mặc định để dựng gel carbomer và để nâng pH. Pha dung dịch mẹ 10% trong nước cất, luôn rắc xút vào nước chứ không đổ nước vào xút, rồi nhỏ từng giọt vào mẻ.',
    caution: 'Ăn da, và dung dịch nóng lên khi pha. Đeo kính bảo hộ và găng. Cân thẳng bột vào mẻ thì vừa hỏng mẻ vừa bỏng tay.',
  },
  {
    id: 'ing_potassium_hydroxide', name: 'Kali hydroxit', inci: 'Potassium Hydroxide', kind: 'kiềm', care: 'mạnh',
    min: 0.01, max: 0.5, stock: 10,
    legal: 'Cùng mục Annex III 15a với xút: pH thành phẩm phải dưới 11 khi dùng làm chất chỉnh pH.',
    how: 'Giống xút nhưng cho xà phòng mềm và nước xả tóc. Cũng pha dung dịch mẹ 10%.',
    caution: 'Ăn da như xút. Đừng quy đổi liều một đổi một với xút, vì khối lượng phân tử khác nhau.',
  },
  {
    id: 'ing_arginine', name: 'Arginine', inci: 'Arginine', kind: 'kiềm', care: 'nhẹ',
    min: 0.1, max: 2, stock: 10,
    how: 'Axit amin kiềm, nâng pH rất êm và còn giữ ẩm. Dựng được gel carbomer mà không cần xút, nên hợp với công thức tự làm tại nhà.',
    caution: 'Đắt hơn xút nhiều và chỉ nâng được đến khoảng pH 7, nên không dùng cho xà phòng.',
  },
  {
    id: 'ing_tromethamine', name: 'Tromethamine (Tris)', inci: 'Tromethamine', kind: 'kiềm', care: 'vừa',
    min: 0.1, max: 2, stock: 10,
    how: 'Vừa là kiềm vừa là chất đệm quanh pH 8, nên hay dùng cho sản phẩm cần pH trung tính đến hơi kiềm như vài loại kem chống nắng và serum ascorbyl phosphat.',
    caution: 'Là amin nên vẫn phải tránh dùng chung hệ sinh nitroso.',
  },
  {
    id: 'ing_aminomethyl_propanol', name: 'Aminomethyl propanol (AMP)', inci: 'Aminomethyl Propanol', kind: 'kiềm', care: 'vừa',
    min: 0.05, max: 1, stock: 10,
    how: 'Kiềm nhẹ hay dùng để dựng gel carbomer trong công nghiệp, cho gel trong và ít nhớt nhão hơn xút.',
    caution: 'Cũng là amin, tránh hệ sinh nitroso.',
  },
  {
    id: 'ing_aminomethyl_propanediol', name: 'Aminomethyl propanediol', inci: 'Aminomethyl Propanediol', kind: 'kiềm', care: 'vừa',
    min: 0.1, max: 1, stock: 10,
    how: 'Họ hàng của AMP, nâng pH êm và chịu được nhiệt khi đun pha nước.',
  },
  {
    id: 'ing_triethanolamine', name: 'Triethanolamine (TEA)', inci: 'Triethanolamine', kind: 'kiềm', care: 'vừa',
    min: 0.1, max: 2.5, stock: 10,
    legal: 'Tối đa 2,5% trong sản phẩm bôi lưu, độ tinh khiết từ 99%, amin bậc hai trong nguyên liệu không quá 0,5%, nitrosamin không quá 50 µg/kg, không dùng chung hệ sinh nitroso, và phải đựng trong bao bì không chứa nitrit (Annex III mục 62).',
    how: 'Kiềm cổ điển của ngành, dựng gel carbomer rất ổn định. Nay phần lớn công thức mới đã thay bằng arginine hoặc AMP.',
    caution: 'Dễ sinh nitrosamin khi gặp chất sinh nitroso như 2-bromo-2-nitropropane-1,3-diol. Nếu đã dùng chất bảo quản nhả formaldehyd thì đừng dùng chung TEA.',
  },
  {
    id: 'ing_sodium_bicarbonate', name: 'Natri bicarbonat (baking soda)', inci: 'Sodium Bicarbonate', kind: 'kiềm', care: 'nhẹ',
    min: 0.5, max: 2, stock: null,
    how: 'Kiềm nhẹ và an toàn, hay dùng cho viên sủi tắm và kem đánh răng. Cặp bicarbonat đệm quanh pH 10.',
    caution: 'Sinh khí CO₂ khi gặp acid nên không dùng để chỉnh pH cho kem hay serum. Nâng pH da lên khoảng 8 thì phá luôn màng acid tự nhiên.',
  },
  {
    id: 'ing_sodium_carbonate', name: 'Natri carbonat (soda)', inci: 'Sodium Carbonate', kind: 'kiềm', care: 'vừa',
    min: 0.1, max: 2, stock: 10,
    how: 'Mạnh hơn baking soda, dùng cho bột giặt và vài sản phẩm làm sạch bề mặt.',
    caution: 'Quá kiềm cho sản phẩm bôi lên da. Không dùng cho kem dưỡng.',
  },
  {
    id: 'ing_magnesium_hydroxide', name: 'Magie hydroxit', inci: 'Magnesium Hydroxide', kind: 'kiềm', care: 'nhẹ',
    min: 0.5, max: 5, stock: null,
    how: 'Kiềm rất ít tan nên nâng pH chậm và tự dừng quanh pH 9, hay thấy trong lăn khử mùi không nhôm.',
    caution: 'Không tan hết nên làm sản phẩm đục và lắng cặn. Phải lắc trước khi dùng hoặc phải treo bằng gel.',
  },
]

export const ADJUSTERS: Adjuster[] = [...ACIDS, ...BASES]
export const ADJ_BY_ID: Record<string, Adjuster> = Object.fromEntries(ADJUSTERS.map((a) => [a.id, a]))

export type Buffer = {
  id: string
  name: string
  /** mã acid và mã muối trong thư viện */
  acidId: string
  saltId: string
  /** pKa quyết định khoảng đệm */
  pKa: number
  /** tổng acid cộng muối thường dùng, % */
  min: number
  max: number
  note: string
  caution?: string
}

/** Các cặp đệm hay dùng, xếp theo pH từ thấp lên cao */
export const BUFFERS: Buffer[] = [
  {
    id: 'lactat', name: 'Lactat', acidId: 'ing_lactic_acid', saltId: 'ing_sodium_lactate', pKa: 3.86,
    min: 0.3, max: 2,
    note: 'Cặp đệm cho serum vitamin C, AHA và kem urê, vì nó giữ đúng khoảng pH 3–5 mà những thứ đó cần.',
    caution: 'Natri lactat là muối mạnh với gel carbomer, và trong sản phẩm bôi lưu nên giữ dưới 2,5%.',
  },
  {
    id: 'gluconat', name: 'Gluconat', acidId: 'ing_gluconic_acid', saltId: 'ing_sodium_gluconate', pKa: 3.86,
    min: 0.2, max: 1,
    note: 'Êm nhất trong nhóm, lại giữ thêm ion kim loại nên hợp với serum có chiết xuất dễ đổi màu.',
  },
  {
    id: 'citrat', name: 'Citrat', acidId: 'ing_citric_acid', saltId: 'ing_sodium_citrate', pKa: 4.76,
    min: 0.2, max: 1,
    note: 'Cặp đệm phổ biến nhất. Axit citric có ba nấc phân ly nên cặp này phủ được khoảng pH 3–6,5, rộng hơn mọi cặp khác.',
    caution: 'Citrat là muối, nên trên 0,5% thì gel carbomer loãng đi thấy rõ.',
  },
  {
    id: 'acetat', name: 'Acetat', acidId: 'ing_acetic_acid', saltId: 'ing_sodium_acetate', pKa: 4.76,
    min: 0.2, max: 1,
    note: 'Đệm chắc quanh pH 4,8, rẻ và dễ kiếm.',
    caution: 'Có mùi giấm, nên gần như chỉ dùng cho nước xả tóc.',
  },
  {
    id: 'succinat', name: 'Succinat', acidId: 'ing_succinic_acid', saltId: 'ing_sodium_succinate', pKa: 5.64,
    min: 0.2, max: 1,
    note: 'Vá đúng khoảng pH 5–6 của kem dưỡng và sữa rửa mặt dịu, nơi mà citrat và lactat đều đã yếu.',
  },
  {
    id: 'phosphat', name: 'Phosphat', acidId: 'ing_sodium_phosphate', saltId: 'ing_disodium_phosphate', pKa: 7.2,
    min: 0.2, max: 1,
    note: 'Đệm cho sản phẩm trung tính như serum natri ascorbyl phosphat hay kem cạo râu.',
    caution: 'Lượng muối lớn, phá gel carbomer rất nhanh và có thể kết tủa với canxi trong nước cứng.',
  },
  {
    id: 'tris', name: 'Tromethamin (Tris)', acidId: 'ing_hydrochloric_acid', saltId: 'ing_tromethamine', pKa: 8.07,
    min: 0.2, max: 1,
    note: 'Đệm cho sản phẩm hơi kiềm, chuẩn hoá bằng cách nhỏ acid loãng vào tromethamin cho tới pH cần.',
  },
  {
    id: 'bicarbonat', name: 'Bicarbonat', acidId: 'ing_sodium_bicarbonate', saltId: 'ing_sodium_carbonate', pKa: 10.33,
    min: 0.5, max: 3,
    note: 'Khoảng pH của xà phòng và sản phẩm làm sạch bề mặt, không dành cho kem dưỡng.',
  },
]

export const BUFFER_BY_ID: Record<string, Buffer> = Object.fromEntries(BUFFERS.map((b) => [b.id, b]))

/** Khoảng pH mà một cặp đệm còn làm việc: pKa ± 1 */
export const bufferRange = (b: Buffer): [number, number] => [Math.round((b.pKa - 1) * 100) / 100, Math.round((b.pKa + 1) * 100) / 100]

/** pH mục tiêu của những tình huống hay gặp */
export const TARGET_PH: { what: string; min: number; max: number; why: string }[] = [
  { what: 'Serum vitamin C dạng axit ascorbic', min: 2.5, max: 3.5, why: 'Trên pH 3,5 thì axit ascorbic thấm kém và oxy hoá nhanh hơn.' },
  { what: 'Serum AHA hoặc BHA tẩy da chết', min: 3.5, max: 4, why: 'Khuyến cáo chung cho AHA là pH không dưới 3,5; thấp hơn thì rát mà không hiệu quả hơn.' },
  { what: 'Kem urê', min: 4.5, max: 5.5, why: 'Trên pH 6 urê phân huỷ thành amoniac, dưới 4,5 urê hỏng nhanh hơn.' },
  { what: 'Kem dưỡng và serum thường ngày', min: 4.5, max: 5.5, why: 'Gần pH tự nhiên của màng acid trên da.' },
  { what: 'Serum niacinamide', min: 5, max: 6, why: 'Dưới pH 5 niacinamide thuỷ phân dần thành axit nicotinic gây đỏ bừng.' },
  { what: 'Sữa rửa mặt dịu', min: 4.5, max: 6, why: 'Giữ gần pH da thì hàng rào bảo vệ hồi nhanh hơn sau khi rửa.' },
  { what: 'Gel carbomer', min: 5, max: 7, why: 'Dưới pH 5 gel chưa nở hết, trên pH 7 gel bắt đầu loãng lại.' },
  { what: 'Xà phòng làm từ xút', min: 9, max: 10.5, why: 'Bản chất của xà phòng là muối kiềm của acid béo, không hạ pH được mà không phá xà phòng.' },
]

/** Nguyên liệu mà pH sẽ trôi theo thời gian nếu không có hệ đệm */
export const DRIFT_IDS: { id: string; name: string; why: string }[] = [
  { id: 'ing_urea', name: 'Urê', why: 'phân huỷ dần thành amoniac và đẩy pH lên' },
  { id: 'ing_ascorbic_acid', name: 'Vitamin C', why: 'oxy hoá dần và sinh acid dehydroascorbic' },
  { id: 'ing_glycolic_acid', name: 'Axit glycolic', why: 'là acid mạnh nên pH trôi theo mọi thứ được trung hoà' },
  { id: 'ing_lactic_acid', name: 'Axit lactic', why: 'cần giữ pH trên 3,5 suốt vòng đời sản phẩm' },
  { id: 'ing_mandelic_acid', name: 'Axit mandelic', why: 'như các AHA khác, cần giữ pH ổn định' },
  { id: 'ing_salicylic_acid', name: 'Axit salicylic', why: 'chỉ tan và chỉ hoạt động trong khoảng pH hẹp' },
  { id: 'ing_azelaic_acid', name: 'Axit azelaic', why: 'kết tinh lại khi pH đổi' },
  { id: 'ing_sodium_ascorbyl_phosphate', name: 'Natri ascorbyl phosphat', why: 'chỉ bền ở pH từ 6 trở lên' },
  { id: 'ing_aloe', name: 'Nước ép nha đam', why: 'lên men dần và sinh acid' },
  { id: 'ing_honey', name: 'Mật ong', why: 'là đường nên dễ lên men và hạ pH' },
]

/** Gel hỏng khi gặp muối, lấy thẳng từ bảng chất làm đặc */
export const SALT_SENSITIVE = THICKENERS.filter((t) => t.salt === 0).map((t) => t.id)

const SALT_IDS = new Set(BUFFERS.map((b) => b.saltId))
// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (n: number) => number.format(n)

export type Issue = { id: string; title: string; why: string; fix: string }

/** Cặp đệm hợp với pH mục tiêu, cặp hay dùng đứng trước */
export function bufferFor(ph: number): Buffer[] {
  return BUFFERS.filter((b) => {
    const [lo, hi] = bufferRange(b)
    return ph >= lo && ph <= hi
  })
}

/** Lọc acid hoặc kiềm theo mức cẩn thận khi cầm */
export function pickAdjusters(opts: { kind?: Kind; care?: Care; limit?: number } = {}): Adjuster[] {
  const { kind, care, limit } = opts
  const list = ADJUSTERS.filter((a) => {
    if (kind && a.kind !== kind) return false
    if (care && a.care !== care) return false
    return true
  })
  // giữ nguyên thứ tự trong bảng, vì bảng đã xếp theo mức hay dùng
  return limit ? list.slice(0, limit) : list
}

/** Một câu hướng dẫn đưa pH từ chỗ này về chỗ kia */
export function suggestPh(from: number, to: number): string {
  if (Math.abs(from - to) < 0.2) return `pH ${vn(from)} đã nằm trong khoảng cần, không phải chỉnh gì.`
  const kind: Kind = from > to ? 'acid' : 'kiềm'
  const a = pickAdjusters({ kind, care: kind === 'acid' ? 'vừa' : undefined, limit: 1 })[0]
  const pair = bufferFor(to)[0]
  const stock = a.stock ? `dung dịch ${vn(a.stock)}%` : 'bột đã rây mịn'
  const buffer = pair ? ` Muốn giữ pH ở đó thì thêm cặp đệm ${pair.name.toLowerCase()}, tổng ${vn(pair.min)}–${vn(pair.max)}%.` : ''
  return `Hạ hay nâng pH từ ${vn(from)} về ${vn(to)} bằng ${a.name.toLowerCase()}: pha ${stock}, nhỏ từng giọt, khuấy đều rồi đo lại sau mỗi lần nhỏ.${buffer}`
}

/**
 * Những lỗi hay gặp khi chỉnh pH: thiếu hệ đệm, chọn cặp đệm ngoài khoảng làm việc,
 * vượt giới hạn pháp lý, và muối đệm phá gel.
 */
export function phIssues(
  rows: { id: string; pct: number }[],
  opts: { ph?: number | null; use?: 'bôi lưu' | 'rửa trôi' } = {},
): Issue[] {
  const { ph = null, use = 'bôi lưu' } = opts
  const out: Issue[] = []
  const has = new Set(rows.map((r) => r.id))
  const buffers = BUFFERS.filter((b) => has.has(b.saltId))
  const drift = DRIFT_IDS.filter((d) => has.has(d.id))

  if (drift.length && !buffers.length)
    out.push({
      id: 'thieu-dem',
      title: `${drift[0].name} cần hệ đệm mà công thức chưa có`,
      why: `${drift.map((d) => `${d.name} ${d.why}`).join('; ')}. Chỉnh pH một lần lúc pha chỉ đúng cho hôm đó, sau vài tuần pH sẽ trôi và hoạt chất hỏng theo.`,
      fix: ph != null && bufferFor(ph).length
        ? `Thêm cặp đệm ${bufferFor(ph)[0].name.toLowerCase()}, tổng ${vn(bufferFor(ph)[0].min)}–${vn(bufferFor(ph)[0].max)}%.`
        : 'Thêm 0,2–0,5% natri citrat cùng axit citric, hoặc cặp lactat nếu công thức ở pH dưới 5.',
    })

  if (ph != null)
    for (const b of buffers) {
      const [lo, hi] = bufferRange(b)
      if (ph < lo || ph > hi)
        out.push({
          id: `dem-lech-${b.id}`,
          title: `Cặp đệm ${b.name.toLowerCase()} không làm việc ở pH ${vn(ph)}`,
          why: `Một cặp đệm chỉ giữ được pH trong khoảng pKa ± 1, với ${b.name.toLowerCase()} là pH ${vn(lo)}–${vn(hi)}. Ngoài khoảng đó nó chỉ còn là muối, không đệm được gì mà vẫn làm loãng gel.`,
          fix: bufferFor(ph).length
            ? `Đổi sang cặp ${bufferFor(ph)[0].name.toLowerCase()}, vốn đệm quanh pH ${vn(bufferFor(ph)[0].pKa)}.`
            : `Chỉnh pH về khoảng ${vn(lo)}–${vn(hi)}, hoặc bỏ cặp đệm này đi.`,
        })
    }

  const tea = rows.find((r) => r.id === 'ing_triethanolamine')
  if (tea && use === 'bôi lưu' && tea.pct > 2.5)
    out.push({
      id: 'tea-qua-lieu',
      title: `Triethanolamine ${vn(tea.pct)}% vượt giới hạn 2,5%`,
      why: 'EU giới hạn nhóm trialkanolamine ở 2,5% trong sản phẩm bôi lưu, kèm yêu cầu độ tinh khiết từ 99% và không dùng chung hệ sinh nitroso (Annex III mục 62).',
      fix: 'Giảm về 2,5% hoặc thấp hơn, hoặc đổi sang arginine, vốn nâng pH êm hơn mà không thuộc nhóm bị giới hạn.',
    })

  const lye = rows.find((r) => r.id === 'ing_sodium_hydroxide' || r.id === 'ing_potassium_hydroxide')
  if (lye && ph != null && ph >= 11)
    out.push({
      id: 'kiem-qua-cao',
      title: `pH ${vn(ph)} vượt mức cho phép của xút và kali hydroxit`,
      why: 'EU chỉ cho dùng natri hoặc kali hydroxit làm chất chỉnh pH khi thành phẩm có pH dưới 11 (Annex III mục 15a). Riêng sản phẩm tẩy lông được tới pH 12,7.',
      fix: 'Hạ pH xuống dưới 11, và nhớ ghi nhãn Chứa kiềm, tránh để dính vào mắt.',
    })

  const strong = rows.filter((r) => ADJ_BY_ID[r.id]?.care === 'mạnh' && ADJ_BY_ID[r.id].kind === 'acid')
  if (strong.length)
    out.push({
      id: 'acid-manh',
      title: `${ADJ_BY_ID[strong[0].id].name} là acid ăn da`,
      why: 'Nhóm acid vô cơ mạnh ăn da và bốc hơi cay mắt, trong khi để chỉnh pH thì acid citric hay acid lactic làm được y như vậy.',
      fix: 'Đổi sang dung dịch axit citric 20% hoặc axit lactic 80%, nhỏ từng giọt.',
    })

  const saltBuffer = rows.filter((r) => SALT_IDS.has(r.id)).reduce((s, r) => s + r.pct, 0)
  const weakGel = rows.find((r) => SALT_SENSITIVE.includes(r.id))
  if (saltBuffer >= 0.3 && weakGel)
    out.push({
      id: 'muoi-pha-gel',
      title: 'Muối đệm sẽ làm loãng gel',
      why: `Công thức có ${vn(saltBuffer)}% muối đệm cùng một chất làm đặc hỏng khi gặp muối. Gel sẽ loãng dần trong vài ngày đầu chứ không loãng ngay lúc pha, nên dễ tưởng là pha đúng.`,
      fix: 'Đổi sang gôm xanthan hoặc sclerotium, vốn chịu được muối, hoặc giảm muối đệm xuống dưới 0,2%.',
    })

  const soda = rows.find((r) => r.id === 'ing_sodium_bicarbonate' || r.id === 'ing_sodium_carbonate')
  if (soda && use === 'bôi lưu' && ph != null && ph > 7.5)
    out.push({
      id: 'soda-kiem',
      title: 'Baking soda đẩy pH lên quá cao cho da',
      why: `Công thức đang ở pH ${vn(ph)}. Da khoẻ có màng acid quanh pH 5, nên sản phẩm bôi lưu ở pH trên 7,5 làm hàng rào bảo vệ lâu hồi và da dễ khô căng.`,
      fix: 'Chỉnh về pH 4,5–5,5 bằng axit citric hoặc axit lactic, và giữ baking soda cho viên sủi tắm.',
    })

  return out
}
