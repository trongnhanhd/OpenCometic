/**
 * Chất chống oxy hoá và chất chelat: giữ cho công thức khỏi ôi, khỏi đổi màu.
 *
 *  - Chất chống oxy hoá bảo vệ **công thức**, không phải da. Chúng cắt chuỗi phản ứng gốc tự do trong pha
 *    dầu, nhờ đó dầu nhiều nối đôi lâu ôi hơn. Tocopheryl acetat là ngoại lệ hay bị hiểu nhầm: nó bền nên
 *    không bị oxy hoá, nhưng chính vì thế nó cũng không bảo vệ được dầu trong lọ.
 *  - Chất chelat giữ ion kim loại như sắt và đồng lại. Những ion này lẫn vào từ nước, từ nguyên liệu và
 *    từ dụng cụ, rồi xúc tác cho phản ứng oxy hoá. Thiếu chất chelat thì vitamin C và các chiết xuất giàu
 *    polyphenol ngả vàng rồi sang nâu chỉ trong vài tuần.
 *  - Hai nhóm này làm hai việc khác nhau và không thay được cho nhau. Công thức có cả dầu lẫn hoạt chất dễ
 *    oxy hoá thì cần cả hai.
 *  - Chất chelat còn làm chất bảo quản mạnh lên, vì nó phá lớp màng bảo vệ của vi khuẩn.
 * Tệp này chỉ import bảng dầu nền để biết dầu nào mau ôi (scripts/check-antioxidants.mts chạy thẳng bằng Node).
 */

import { OILS } from './carrier-oils.ts'

/** Pha mà chất tan vào */
export type Phase = 'dầu' | 'nước' | 'cả hai'
/** Thứ mà chất này thật sự bảo vệ */
export type Protects = 'dầu' | 'hoạt chất' | 'không'
export const PROTECTS_VI: Record<Protects, string> = {
  dầu: 'giữ pha dầu khỏi ôi',
  'hoạt chất': 'giữ hoạt chất khỏi đổi màu',
  không: 'không bảo vệ công thức',
}

export type Antioxidant = {
  id: string
  name: string
  inci: string
  phase: Phase
  protects: Protects
  min: number
  max: number
  natural: boolean
  how: string
  caution?: string
}

export const ANTIOXIDANTS: Antioxidant[] = [
  {
    id: 'ing_tocopherol', name: 'Tocopherol (vitamin E)', inci: 'Tocopherol', phase: 'dầu', protects: 'dầu',
    min: 0.05, max: 1, natural: true,
    how: 'Cho vào pha dầu lúc đã nguội dưới 40 °C. Mức 0,2% là đủ cho hầu hết công thức có dầu.',
    caution: 'Trên 1% thì nhờn, tốn tiền, và trong một số hệ còn quay sang thúc đẩy oxy hoá. Bản tocopherol hỗn hợp bảo vệ tốt hơn bản alpha tinh khiết.',
  },
  {
    id: 'ing_rosmarinus_officinalis_leaf_extract', name: 'Chiết xuất hương thảo', inci: 'Rosmarinus Officinalis Leaf Extract', phase: 'dầu', protects: 'dầu',
    min: 0.02, max: 0.5, natural: true,
    how: 'Dạng chiết xuất chống oxy hoá, thường pha sẵn trong dầu. Dùng chung với tocopherol thì hiệu quả cộng hưởng.',
    caution: 'Có màu nâu và mùi thảo mộc rõ, dùng nhiều sẽ nhuộm màu kem.',
  },
  {
    id: 'ing_ascorbyl_palmitate', name: 'Ascorbyl palmitat', inci: 'Ascorbyl Palmitate', phase: 'dầu', protects: 'dầu',
    min: 0.05, max: 0.5, natural: false,
    how: 'Tan trong dầu, hay dùng kèm tocopherol vì nó tái sinh lại tocopherol đã dùng hết.',
    caution: 'Một mình thì yếu, và dễ ngả vàng khi gặp nhiệt.',
  },
  {
    id: 'ing_bht', name: 'BHT', inci: 'BHT', phase: 'dầu', protects: 'dầu',
    min: 0.01, max: 0.1, natural: false,
    how: 'Chất tổng hợp, rẻ và rất hiệu quả, hay gặp trong sản phẩm công nghiệp và trong son.',
    caution: 'Nhiều nhãn hàng tránh vì lý do thị hiếu, không phải vì cấm. Liều rất thấp là đủ.',
  },
  {
    id: 'ing_ferulic_acid', name: 'Axit ferulic', inci: 'Ferulic Acid', phase: 'cả hai', protects: 'hoạt chất',
    min: 0.1, max: 0.5, natural: true,
    how: 'Dùng kèm vitamin C và vitamin E, giúp bộ ba này bền hơn và lâu đổi màu hơn.',
    caution: 'Khó tan, phải hoà trong cồn hoặc propanediol trước. Dung dịch vẫn ngả vàng dần theo thời gian.',
  },
  {
    id: 'ing_sodium_metabisulfite', name: 'Natri metabisulfit', inci: 'Sodium Metabisulfite', phase: 'nước', protects: 'hoạt chất',
    min: 0.05, max: 0.2, natural: false,
    how: 'Chất khử mạnh cho pha nước, hay dùng để giữ màu cho dung dịch vitamin C.',
    caution: 'Sinh mùi diêm sinh, và người hen suyễn có thể phản ứng với sulfit. Không dùng cho sản phẩm trẻ em.',
  },
  {
    id: 'ing_sodium_sulfite', name: 'Natri sulfit', inci: 'Sodium Sulfite', phase: 'nước', protects: 'hoạt chất',
    min: 0.05, max: 0.2, natural: false,
    how: 'Giống metabisulfit nhưng dịu hơn một chút, dùng cho pha nước.',
    caution: 'Cũng thuộc nhóm sulfit nên cùng lưu ý về người hen suyễn.',
  },
  {
    id: 'ing_green_tea', name: 'Chiết xuất trà xanh', inci: 'Camellia Sinensis Leaf Extract', phase: 'nước', protects: 'hoạt chất',
    min: 0.1, max: 2, natural: true,
    how: 'Giàu polyphenol, vừa là hoạt chất cho da vừa giúp pha nước bền hơn.',
    caution: 'Chính nó cũng ngả nâu khi gặp ion kim loại, nên phải đi cùng chất chelat.',
  },
  {
    id: 'ing_resveratrol', name: 'Resveratrol', inci: 'Resveratrol', phase: 'cả hai', protects: 'hoạt chất',
    min: 0.05, max: 1, natural: true,
    how: 'Polyphenol từ nho, dùng như hoạt chất chống oxy hoá cho da.',
    caution: 'Rất nhạy với ánh sáng, cần lọ tối màu và chất chelat đi kèm.',
  },
  {
    id: 'ing_tocopheryl_acetate', name: 'Tocopheryl acetat', inci: 'Tocopheryl Acetate', phase: 'dầu', protects: 'không',
    min: 0.1, max: 1, natural: false,
    how: 'Dạng vitamin E bền, dùng như hoạt chất cho da chứ không phải để giữ dầu khỏi ôi.',
    caution: 'Đây là hiểu nhầm hay gặp nhất: nhóm acetat bị khoá nên chất này không cắt được gốc tự do trong lọ. Muốn chống ôi thì phải dùng tocopherol thường.',
  },
]

export const AO_BY_ID: Record<string, Antioxidant> = Object.fromEntries(ANTIOXIDANTS.map((a) => [a.id, a]))

export type Chelator = {
  id: string
  name: string
  inci: string
  min: number
  max: number
  phMin: number
  phMax: number
  natural: boolean
  /** làm chất bảo quản mạnh lên */
  boost: boolean
  how: string
  caution?: string
}

export const CHELATORS: Chelator[] = [
  {
    id: 'ing_disodium_edta', name: 'Dinatri EDTA', inci: 'Disodium EDTA', min: 0.05, max: 0.2, phMin: 4, phMax: 9, natural: false, boost: true,
    how: 'Chất chelat mạnh nhất và rẻ nhất, hoà vào pha nước. Mức 0,1% là đủ cho hầu hết công thức.',
    caution: 'Khó phân huỷ sinh học nên nhiều nhãn thiên nhiên tránh. Dạng dinatri cần pH từ 4 trở lên mới tan tốt.',
  },
  {
    id: 'ing_tetrasodium_edta', name: 'Tetranatri EDTA', inci: 'Tetrasodium EDTA', min: 0.05, max: 0.2, phMin: 7, phMax: 11, natural: false, boost: true,
    how: 'Bản kiềm của EDTA, hợp với xà phòng và sản phẩm pH cao.',
    caution: 'Làm pH công thức nhích lên, nhớ đo lại sau khi cho vào.',
  },
  {
    id: 'ing_sodium_phytate', name: 'Natri phytat', inci: 'Sodium Phytate', min: 0.05, max: 0.2, phMin: 3, phMax: 9, natural: true, boost: true,
    how: 'Chiết từ cám gạo, là lựa chọn thiên nhiên thay EDTA, giữ ion sắt rất tốt.',
    caution: 'Ở pH thấp thì giữ kim loại kém hơn EDTA một chút, nên serum vitamin C cần liều cao hơn.',
  },
  {
    id: 'ing_phytic_acid', name: 'Axit phytic', inci: 'Phytic Acid', min: 0.05, max: 0.5, phMin: 3, phMax: 7, natural: true, boost: true,
    how: 'Bản axit của phytat, vừa chelat vừa hạ pH, hay dùng cho serum làm sáng da.',
    caution: 'Hạ pH rõ rệt nên phải đo lại và chỉnh.',
  },
  {
    id: 'ing_trisodium_edds', name: 'Trinatri EDDS', inci: 'Trisodium Ethylenediamine Disuccinate', min: 0.05, max: 0.3, phMin: 4, phMax: 10, natural: false, boost: true,
    how: 'Phân huỷ sinh học, thay EDTA được trong hầu hết công thức.',
    caution: 'Giá cao hơn EDTA và khó mua lẻ hơn.',
  },
  {
    id: 'ing_glda', name: 'Tetranatri glutamat diacetat', inci: 'Tetrasodium Glutamate Diacetate', min: 0.05, max: 0.5, phMin: 3, phMax: 11, natural: false, boost: true,
    how: 'Làm từ axit glutamic, phân huỷ sinh học, chịu được cả pH axit lẫn kiềm.',
    caution: 'Cũng làm pH nhích lên như các muối tetranatri khác.',
  },
  {
    id: 'ing_sodium_gluconate', name: 'Natri gluconat', inci: 'Sodium Gluconate', min: 0.1, max: 0.5, phMin: 3, phMax: 9, natural: true, boost: false,
    how: 'Chelat nhẹ từ đường, dịu và dễ mua, hợp cho sản phẩm da nhạy cảm.',
    caution: 'Yếu hơn EDTA và phytat nhiều, cần liều cao hơn và không đủ cho serum vitamin C.',
  },
  {
    id: 'ing_gluconolactone', name: 'Gluconolacton', inci: 'Gluconolactone', min: 0.5, max: 2, phMin: 3, phMax: 6, natural: true, boost: true,
    how: 'Vừa là axit tẩy da chết dịu vừa giữ ion kim loại, hay có sẵn trong hệ bảo quản Geogard Ultra.',
    caution: 'Thuỷ phân dần thành axit gluconic nên hạ pH theo thời gian.',
  },
  {
    id: 'ing_pentasodium_pentetate', name: 'Pentanatri pentetat', inci: 'Pentasodium Pentetate', min: 0.05, max: 0.2, phMin: 6, phMax: 11, natural: false, boost: true,
    how: 'Thường đi cùng pentanatri triphosphat trong sản phẩm tẩy tóc và dầu gội.',
    caution: 'Chỉ làm việc tốt ở pH trung tính trở lên.',
  },
  {
    id: 'ing_tetrasodium_iminodisuccinate', name: 'Tetranatri iminodisuccinat', inci: 'Tetrasodium Iminodisuccinate', min: 0.05, max: 0.3, phMin: 4, phMax: 11, natural: false, boost: true,
    how: 'Phân huỷ sinh học nhanh, hay dùng cho nhãn thân thiện môi trường.',
    caution: 'Hiệu lực kém EDTA chút ít ở pH thấp.',
  },
]

export const CHELATOR_BY_ID: Record<string, Chelator> = Object.fromEntries(CHELATORS.map((c) => [c.id, c]))

/** Hoạt chất dễ đổi màu vì ion kim loại: cần chất chelat đi kèm */
export const NEEDS_CHELATOR = [
  'ing_ascorbic_acid', 'ing_sodium_ascorbate', 'ing_ethyl_ascorbic_acid', 'ing_ascorbyl_glucoside',
  'ing_magnesium_ascorbyl_phosphate', 'ing_sodium_ascorbyl_phosphate', 'ing_green_tea', 'ing_resveratrol',
  'ing_ferulic_acid', 'ing_glutathione', 'ing_alpha_lipoic_acid', 'ing_coenzyme_q10',
]

/** Dầu nền mau ôi, lấy thẳng từ bảng dầu nền */
export const FAST_OILS = OILS.filter((o) => o.keep === 'mau ôi').map((o) => o.id)

// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (x: number) => number.format(x)

export type Issue = { id: string; title: string; why: string; fix: string }

/**
 * Soi phần chống oxy hoá của công thức: dầu mau ôi mà không có chất giữ dầu,
 * hoạt chất dễ đổi màu mà không có chất chelat, và chuyện dùng nhầm tocopheryl acetat.
 */
export function oxidationIssues(
  rows: { id: string; pct: number }[],
  opts: { oilPct?: number | null } = {},
): Issue[] {
  const out: Issue[] = []
  const ids = rows.map((r) => r.id)
  const has = new Set(ids)
  const oilGuards = ANTIOXIDANTS.filter((a) => a.protects === 'dầu' && has.has(a.id))
  const chelators = CHELATORS.filter((c) => has.has(c.id))

  const fast = FAST_OILS.filter((id) => has.has(id))
  if (fast.length && !oilGuards.length) {
    const name = OILS.find((o) => o.id === fast[0])!.name
    out.push({
      id: 'thieu-chong-oxy-hoa',
      title: `${name} mau ôi mà công thức chưa có chất chống oxy hoá`,
      why: 'Dầu nhiều nối đôi hút oxy rồi sinh mùi ngai ngái cùng các aldehyd gây kích ứng. Ở khí hậu nóng ẩm, một mẻ kem có thể ôi trước khi chất bảo quản hết hạn.',
      fix: 'Thêm 0,2% tocopherol vào pha dầu lúc đã nguội dưới 40 °C, hoặc 0,1% chiết xuất hương thảo.',
    })
  }

  const fragile = NEEDS_CHELATOR.filter((id) => has.has(id))
  if (fragile.length && !chelators.length)
    out.push({
      id: 'thieu-chelat',
      title: 'Hoạt chất dễ đổi màu mà công thức chưa có chất chelat',
      why: 'Ion sắt và đồng lẫn vào từ nước, từ nguyên liệu và từ dụng cụ sẽ xúc tác cho phản ứng oxy hoá. Thiếu chất chelat thì serum ngả vàng rồi sang nâu chỉ trong vài tuần, dù chất bảo quản vẫn còn tốt.',
      fix: 'Thêm 0,1% natri phytat hoặc 0,1% dinatri EDTA vào pha nước. Chất chelat còn làm chất bảo quản mạnh lên.',
    })

  const acetate = rows.find((r) => r.id === 'ing_tocopheryl_acetate')
  if (acetate && !oilGuards.length && (opts.oilPct ?? 0) > 0)
    out.push({
      id: 'nham-acetat',
      title: 'Tocopheryl acetat không giữ được dầu khỏi ôi',
      why: 'Nhóm acetat bị khoá nên chất này rất bền, nhưng cũng vì thế nó không cắt được gốc tự do trong lọ. Nó là hoạt chất cho da, không phải chất chống oxy hoá cho công thức.',
      fix: 'Giữ nguyên nếu bạn muốn hiệu quả trên da, nhưng thêm 0,2% tocopherol thường để bảo vệ pha dầu.',
    })

  for (const r of rows) {
    const a = AO_BY_ID[r.id]
    if (a && r.pct > a.max)
      out.push({
        id: `lieu-${a.id}`,
        title: `${a.name} ${vn(r.pct)}% cao hơn khoảng thường dùng`,
        why: `Khoảng thường dùng là ${vn(a.min)}–${vn(a.max)}%. ${a.caution ?? ''}`.trim(),
        fix: `Giảm về ${vn(a.max)}% hoặc thấp hơn.`,
      })
    const c = CHELATOR_BY_ID[r.id]
    if (c && r.pct > c.max)
      out.push({
        id: `lieu-${c.id}`,
        title: `${c.name} ${vn(r.pct)}% cao hơn khoảng thường dùng`,
        why: `Khoảng thường dùng là ${vn(c.min)}–${vn(c.max)}%. Cho thừa không giữ thêm được ion kim loại nào mà có thể làm công thức lợn cợn.`,
        fix: `Giảm về ${vn(c.max)}%.`,
      })
  }

  return out
}

/** Lọc chất chống oxy hoá theo pha và theo yêu cầu thiên nhiên */
export function pickAntioxidants(opts: { phase?: Phase; protects?: Protects; natural?: boolean; limit?: number } = {}): Antioxidant[] {
  const { phase, protects, natural = false, limit } = opts
  const list = ANTIOXIDANTS.filter((a) => {
    if (a.protects === 'không') return false
    if (protects && a.protects !== protects) return false
    if (phase && a.phase !== phase && a.phase !== 'cả hai') return false
    if (natural && !a.natural) return false
    return true
  })
  // giữ nguyên thứ tự trong bảng, vì bảng đã xếp theo mức hay dùng
  return limit ? list.slice(0, limit) : list
}

/** Lọc chất chelat theo pH và theo yêu cầu thiên nhiên */
export function pickChelators(opts: { ph?: number | null; natural?: boolean; limit?: number } = {}): Chelator[] {
  const { ph = null, natural = false, limit } = opts
  const list = CHELATORS.filter((c) => {
    if (ph != null && (ph < c.phMin || ph > c.phMax)) return false
    if (natural && !c.natural) return false
    return true
  })
  // giữ nguyên thứ tự trong bảng, vì bảng đã xếp theo mức hay dùng
  return limit ? list.slice(0, limit) : list
}

/** Một câu gợi ý bộ bảo vệ cho công thức */
export function suggestProtection(opts: { oil?: boolean; fragile?: boolean; ph?: number | null; natural?: boolean } = {}): string {
  const { oil = false, fragile = false, ph = null, natural = false } = opts
  if (!oil && !fragile) return 'Công thức này chưa có gì dễ oxy hoá, nên chưa cần thêm chất bảo vệ.'
  const parts: string[] = []
  if (oil) {
    const a = pickAntioxidants({ phase: 'dầu', protects: 'dầu', natural, limit: 1 })[0]
    if (a) parts.push(`${vn(a.min * 4 > a.max ? a.max : 0.2)}% ${a.name.toLowerCase()} cho pha dầu`)
  }
  if (fragile || oil) {
    const c = pickChelators({ ph, natural, limit: 1 })[0]
    if (c) parts.push(`${vn(c.min * 2)}% ${c.name.toLowerCase()} cho pha nước`)
  }
  return parts.length ? `Thử ${parts.join(' và ')}.` : 'Chưa có chất nào trong bảng khớp hết các yêu cầu này.'
}
