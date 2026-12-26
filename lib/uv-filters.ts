/**
 * Bộ lọc chống nắng: bộ lọc nào phủ bước sóng nào, bền sáng tới đâu, được phép ở đâu.
 *
 * Bảng này để ĐỌC NHÃN sản phẩm mua sẵn, không phải để tự pha kem chống nắng.
 * SPF và chỉ số UVA phải đo trên người hoặc đo trong phòng thí nghiệm theo ISO 24444 và ISO 24443;
 * ở nhà không có cách nào biết một lớp kem tự pha chắn được bao nhiêu, và bột khoáng phân tán không
 * đều sẽ để lại vệt trống mà mắt thường không thấy.
 *
 * Nguồn: giới hạn EU lấy từ Phụ lục VI Quy định (EC) 1223/2009 (data/catalog/eu_annex_entries.csv);
 * khoảng bước sóng và tính bền sáng theo tài liệu tổng quan về bộ lọc UV; tình trạng ở Mỹ theo
 * chuyên luận OTC M020 của FDA.
 * Tệp này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-uv-filters.mts).
 */

/** UVB 290–320 nm cháy nắng; UVA2 320–340 nm; UVA1 340–400 nm đi sâu nhất, gây lão hoá và nám */
export type Band = 'uvb' | 'uva2' | 'uva1'
/** 0 không phủ, 1 phủ một phần, 2 phủ mạnh */
export type Cover = 0 | 1 | 2

export const BAND_VI: Record<Band, string> = { uvb: 'UVB', uva2: 'UVA2', uva1: 'UVA1' }
export const BAND_NOTE: Record<Band, string> = {
  uvb: 'UVB 290–320 nm: gây cháy nắng, quyết định chỉ số SPF.',
  uva2: 'UVA2 320–340 nm: gây sạm và góp phần vào nám.',
  uva1: 'UVA1 340–400 nm: đi sâu nhất, gây lão hoá và nám, xuyên được kính.',
}

export type UvFilter = {
  /** Mã nguyên liệu trong thư viện nếu có, hoặc mã riêng */
  id: string
  inci: string
  /** Tên quen gọi trên nhãn và trong giới công thức */
  name: string
  kind: 'khoáng' | 'hữu cơ'
  cover: Record<Band, Cover>
  /** Khoảng bước sóng hấp thụ, nm */
  range: [number, number]
  /** Đỉnh hấp thụ, nm */
  peak?: number
  /** Mức tối đa theo Phụ lục VI của EU, % */
  maxEu: number | null
  euRef?: string
  /** Tình trạng ở Mỹ theo chuyên luận OTC */
  usa: string
  photostable: boolean
  phase: 'oil' | 'water' | 'powder'
  note: string
  caution?: string
}

export const FILTERS: UvFilter[] = [
  {
    id: 'uv_zinc_oxide', inci: 'Zinc Oxide', name: 'Kẽm oxit', kind: 'khoáng',
    cover: { uvb: 2, uva2: 2, uva1: 1 }, range: [290, 400],
    maxEu: 25, euRef: 'VI/30', usa: 'được phép, tối đa 25%', photostable: true, phase: 'powder',
    note: 'Bộ lọc khoáng duy nhất phủ được tới tận UVA1; dịu, hợp da nhạy cảm và trẻ em.',
    caution: 'Để lại vệt trắng, càng rõ trên da sẫm màu. Phân tán bột không đều là lỗ hổng lớn nhất của kem khoáng tự pha.',
  },
  {
    id: 'uv_titanium_dioxide', inci: 'Titanium Dioxide', name: 'Titan dioxit', kind: 'khoáng',
    cover: { uvb: 2, uva2: 1, uva1: 0 }, range: [290, 350],
    maxEu: 25, euRef: 'VI/27', usa: 'được phép, tối đa 25%', photostable: true, phase: 'powder',
    note: 'Chắn UVB tốt hơn kẽm oxit nhưng gần như không phủ UVA1, nên hiếm khi đứng một mình.',
    caution: 'Trắng bệt rõ. Dạng bột hít phải có hại, không dùng cho sản phẩm dạng xịt tự pha.',
  },
  {
    id: 'uv_avobenzone', inci: 'Butyl Methoxydibenzoylmethane', name: 'Avobenzone', kind: 'hữu cơ',
    cover: { uvb: 0, uva2: 1, uva1: 2 }, range: [310, 400], peak: 357,
    maxEu: 5, euRef: 'VI/8', usa: 'được phép, tối đa 3%', photostable: false, phase: 'oil',
    note: 'Bộ lọc UVA1 phổ biến nhất thế giới, và gần như là lựa chọn UVA1 duy nhất ở Mỹ.',
    caution: 'Tự phân huỷ dưới nắng: phải đi kèm chất ổn định như octocrylene hoặc bemotrizinol. Gặp octinoxate thì hỏng nhanh hơn.',
  },
  {
    id: 'uv_octocrylene', inci: 'Octocrylene', name: 'Octocrylene', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 1, uva1: 0 }, range: [287, 323], peak: 303,
    maxEu: 9, euRef: 'VI/10a', usa: 'được phép, tối đa 10%', photostable: true, phase: 'oil',
    note: 'Vừa chắn UVB vừa giữ cho avobenzone không hỏng, nên có mặt trong rất nhiều công thức.',
    caution: 'Là chất gây dị ứng tiếp xúc hay gặp; để lâu sinh ra một lượng nhỏ benzophenone.',
  },
  {
    id: 'uv_octinoxate', inci: 'Ethylhexyl Methoxycinnamate', name: 'Octinoxate', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 0, uva1: 0 }, range: [280, 320], peak: 310,
    maxEu: 10, euRef: 'VI/12', usa: 'được phép, tối đa 7,5%', photostable: false, phase: 'oil',
    note: 'Bộ lọc UVB nhẹ, trong, rẻ; rất phổ biến ở mỹ phẩm châu Á.',
    caution: 'Mất tác dụng dần dưới nắng và phá luôn avobenzone đi cùng. Một số nơi cấm vì lý do rạn san hô.',
  },
  {
    id: 'uv_octisalate', inci: 'Ethylhexyl Salicylate', name: 'Octisalate', kind: 'hữu cơ',
    cover: { uvb: 1, uva2: 0, uva1: 0 }, range: [290, 315], peak: 307,
    maxEu: 5, euRef: 'VI/20', usa: 'được phép, tối đa 5%', photostable: true, phase: 'oil',
    note: 'Chắn UVB yếu nhưng hoà tan tốt các bộ lọc dạng bột, nên hay đóng vai dung môi trong công thức.',
  },
  {
    id: 'uv_homosalate', inci: 'Homosalate', name: 'Homosalate', kind: 'hữu cơ',
    cover: { uvb: 1, uva2: 0, uva1: 0 }, range: [290, 315], peak: 306,
    maxEu: 7.34, euRef: 'VI/3', usa: 'được phép, tối đa 15%', photostable: true, phase: 'oil',
    note: 'Bộ lọc UVB kiêm dung môi, cho kết cấu nhẹ.',
    caution: 'EU hạ mức từ 10% xuống 7,34% năm 2022 sau đánh giá nội tiết, nên công thức Mỹ và EU khác nhau rõ ở chất này.',
  },
  {
    id: 'uv_oxybenzone', inci: 'Benzophenone-3', name: 'Oxybenzone', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 2, uva1: 0 }, range: [270, 350], peak: 288,
    maxEu: 6, euRef: 'VI/4a', usa: 'được phép, tối đa 6%', photostable: true, phase: 'oil',
    note: 'Bộ lọc cũ, phủ cả UVB và UVA2.',
    caution: 'EU hạ mức năm 2022 (6% cho sản phẩm mặt và tay, 2,2% cho sản phẩm toàn thân). Hay gây dị ứng ánh sáng và bị cấm ở vài vùng biển.',
  },
  {
    id: 'uv_ensulizole', inci: 'Phenylbenzimidazole Sulfonic Acid', name: 'Ensulizole', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 0, uva1: 0 }, range: [290, 320], peak: 310,
    maxEu: 8, euRef: 'VI/6', usa: 'được phép, tối đa 4%', photostable: true, phase: 'water',
    note: 'Bộ lọc tan trong nước nên cho kết cấu nhẹ như gel; hay gặp trong kem chống nắng dưỡng ẩm.',
    caution: 'Cần kiềm để hoà tan, kéo pH công thức lên.',
  },
  {
    id: 'uv_bemotrizinol', inci: 'Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine', name: 'Bemotrizinol (Tinosorb S)', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 2, uva1: 2 }, range: [280, 400], peak: 310,
    maxEu: 10, euRef: 'VI/25', usa: 'được phép từ 2026, tối đa 6%', photostable: true, phase: 'oil',
    note: 'Phủ gần hết dải UV, rất bền sáng và còn giữ cho avobenzone không hỏng. Tháng 6/2026 FDA Mỹ duyệt chất này, bộ lọc mới đầu tiên của Mỹ sau hơn hai mươi năm.',
  },
  {
    id: 'uv_bisoctrizole', inci: 'Methylene Bis-Benzotriazolyl Tetramethylbutylphenol', name: 'Bisoctrizole (Tinosorb M)', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 2, uva1: 2 }, range: [280, 400], peak: 305,
    maxEu: 10, euRef: 'VI/23', usa: 'chưa được phép', photostable: true, phase: 'water',
    note: 'Vừa hấp thụ vừa tán xạ như bộ lọc khoáng; dạng huyền phù nước nên cho cảm giác nhẹ.',
    caution: 'Là hạt phân tán: lắng theo thời gian nếu công thức không đủ đặc. Bản nano phải ghi \'nano\' sau tên trên nhãn.',
  },
  {
    id: 'uv_uvinul_a_plus', inci: 'Diethylamino Hydroxybenzoyl Hexyl Benzoate', name: 'Uvinul A Plus', kind: 'hữu cơ',
    cover: { uvb: 0, uva2: 1, uva1: 2 }, range: [320, 400], peak: 354,
    maxEu: 10, euRef: 'VI/28', usa: 'chưa được phép', photostable: true, phase: 'oil',
    note: 'Bộ lọc UVA1 bền sáng, thay avobenzone trong nhiều công thức châu Á và châu Âu.',
  },
  {
    id: 'uv_uvinul_t150', inci: 'Ethylhexyl Triazone', name: 'Uvinul T 150', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 0, uva1: 0 }, range: [280, 330], peak: 314,
    maxEu: 5, euRef: 'VI/15', usa: 'chưa được phép', photostable: true, phase: 'oil',
    note: 'Bộ lọc UVB mạnh nhất tính theo lượng dùng, giúp đạt SPF cao mà kết cấu vẫn nhẹ.',
  },
  {
    id: 'uv_iscotrizinol', inci: 'Diethylhexyl Butamido Triazone', name: 'Iscotrizinol (Uvasorb HEB)', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 1, uva1: 0 }, range: [280, 340], peak: 312,
    maxEu: 10, euRef: 'VI/17', usa: 'chưa được phép', photostable: true, phase: 'oil',
    note: 'Bộ lọc UVB bền sáng, hay đi cùng bemotrizinol trong kem chống nắng châu Âu.',
  },
  {
    id: 'uv_ecamsule', inci: 'Terephthalylidene Dicamphor Sulfonic Acid', name: 'Mexoryl SX', kind: 'hữu cơ',
    cover: { uvb: 0, uva2: 2, uva1: 1 }, range: [290, 390], peak: 345,
    maxEu: 10, euRef: 'VI/7', usa: 'chỉ trong vài sản phẩm được duyệt riêng', photostable: true, phase: 'water',
    note: 'Bộ lọc UVA tan trong nước của L\'Oréal, bền sáng, cho cảm giác nhẹ.',
  },
  {
    id: 'uv_drometrizole', inci: 'Drometrizole Trisiloxane', name: 'Mexoryl XL', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 2, uva1: 1 }, range: [290, 390], peak: 344,
    maxEu: 15, euRef: 'VI/16', usa: 'chưa được phép', photostable: true, phase: 'oil',
    note: 'Bộ lọc gốc silicone phủ rộng, đi cặp với Mexoryl SX trong các dòng chống nắng Pháp.',
  },
  {
    id: 'uv_tris_biphenyl_triazine', inci: 'Tris-Biphenyl Triazine', name: 'Tinosorb A2B', kind: 'hữu cơ',
    cover: { uvb: 1, uva2: 2, uva1: 1 }, range: [280, 400], peak: 310,
    maxEu: 10, euRef: 'VI/29', usa: 'chưa được phép', photostable: true, phase: 'water',
    note: 'Dạng hạt phân tán trong nước, lấp đúng khoảng UVA2 mà nhiều công thức còn yếu.',
    caution: 'EU cấm dùng trong sản phẩm dạng xịt.',
  },
  {
    id: 'uv_triasorb', inci: 'Phenylene Bis-Diphenyltriazine', name: 'TriAsorB', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 2, uva1: 2 }, range: [280, 400], peak: 340,
    maxEu: 5, euRef: 'VI/31', usa: 'chưa được phép', photostable: true, phase: 'oil',
    note: 'Bộ lọc mới của Pháp, phủ cả dải UV và một phần ánh sáng xanh nhìn thấy.',
    caution: 'EU cấm dùng ở dạng có thể hít vào phổi, nên không có trong sản phẩm xịt.',
  },
  {
    id: 'uv_mce', inci: 'Methoxypropylamino Cyclohexenylidene Ethoxyethylcyanoacetate', name: 'Mexoryl 400', kind: 'hữu cơ',
    cover: { uvb: 0, uva2: 0, uva1: 2 }, range: [350, 400], peak: 385,
    maxEu: 3, euRef: 'VI/32', usa: 'chưa được phép', photostable: true, phase: 'oil',
    note: 'Bộ lọc mới nhắm riêng vào UVA1 bước sóng dài, khoảng mà hầu hết bộ lọc cũ bỏ trống.',
  },
  {
    id: 'uv_neo_heliopan_ap', inci: 'Disodium Phenyl Dibenzimidazole Tetrasulfonate', name: 'Neo Heliopan AP', kind: 'hữu cơ',
    cover: { uvb: 0, uva2: 2, uva1: 1 }, range: [320, 390], peak: 335,
    maxEu: 10, euRef: 'VI/24', usa: 'chưa được phép', photostable: true, phase: 'water',
    note: 'Bộ lọc UVA tan trong nước, hay dùng trong kem chống nắng dạng gel và xịt.',
  },
  {
    id: 'uv_polysilicone_15', inci: 'Polysilicone-15', name: 'Parsol SLX', kind: 'hữu cơ',
    cover: { uvb: 2, uva2: 0, uva1: 0 }, range: [280, 320], peak: 312,
    maxEu: 10, euRef: 'VI/26', usa: 'chưa được phép', photostable: true, phase: 'oil',
    note: 'Polymer gốc silicone, không thấm vào da nên hợp da nhạy cảm; chỉ phủ UVB.',
  },
  {
    id: 'uv_benzophenone_4', inci: 'Benzophenone-4', name: 'Sulisobenzone', kind: 'hữu cơ',
    cover: { uvb: 1, uva2: 1, uva1: 0 }, range: [280, 340], peak: 324,
    maxEu: 5, euRef: 'VI/22', usa: 'được phép, tối đa 10%', photostable: true, phase: 'water',
    note: 'Tan trong nước, phần lớn dùng để bảo vệ màu và hương trong công thức hơn là để chống nắng.',
  },
]

export const FILTER_BY_ID: Record<string, UvFilter> = Object.fromEntries(FILTERS.map((f) => [f.id, f]))
export const BANDS: Band[] = ['uvb', 'uva2', 'uva1']

export type Coverage = {
  /** Mức phủ tốt nhất của cả nhóm bộ lọc theo từng dải */
  cover: Record<Band, Cover>
  /** Dải còn trống hoặc mới phủ một phần */
  gaps: Band[]
  /** Điều cần nói thêm: ổn định sáng, cặp đôi kỵ nhau */
  notes: string[]
  broad: boolean
}

/** Gộp phổ của các bộ lọc trong một sản phẩm, và chỉ ra chỗ còn hở */
export function coverageOf(ids: string[]): Coverage {
  const list = ids.map((id) => FILTER_BY_ID[id]).filter((f): f is UvFilter => !!f)
  const cover = { uvb: 0, uva2: 0, uva1: 0 } as Record<Band, Cover>
  for (const f of list) for (const b of BANDS) if (f.cover[b] > cover[b]) cover[b] = f.cover[b]
  const notes: string[] = []
  const has = (id: string) => list.some((f) => f.id === id)
  if (has('uv_avobenzone')) {
    const stab = ['uv_octocrylene', 'uv_bemotrizinol', 'uv_bisoctrizole', 'uv_iscotrizinol'].filter(has)
    if (!stab.length) notes.push('Có avobenzone mà không thấy chất giữ cho nó bền sáng (octocrylene, bemotrizinol, bisoctrizole): khả năng chắn UVA tụt nhanh sau khi ra nắng.')
    if (has('uv_octinoxate')) notes.push('Avobenzone đi cùng octinoxate: hai chất này phá nhau, phần UVA hỏng nhanh hơn bình thường.')
  }
  if (list.length && list.every((f) => f.kind === 'khoáng') && !has('uv_zinc_oxide'))
    notes.push('Chỉ có bộ lọc khoáng titan dioxit: gần như không phủ UVA1, nên thêm kẽm oxit hoặc chọn sản phẩm khác.')
  const gaps = BANDS.filter((b) => cover[b] < 2)
  return { cover, gaps, notes, broad: gaps.length === 0 }
}

/** Câu nhắc cố định: bảng này để đọc nhãn, không phải để tự pha kem chống nắng */
export const DIY_WARNING =
  'Đừng tự pha kem chống nắng tại nhà. SPF và chỉ số UVA phải đo theo ISO 24444 và ISO 24443, ở nhà không có cách nào biết lớp kem của mình chắn được bao nhiêu; bột khoáng phân tán không đều còn để lại vệt trống mà mắt thường không thấy. Bảng dưới là để đọc nhãn sản phẩm mua sẵn và hiểu mình đang được che chắn tới đâu.'
