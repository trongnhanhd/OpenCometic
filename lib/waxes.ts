/**
 * Sáp và bơ: thứ quyết định một thỏi son đứng được hay chảy trong túi quần.
 *
 *  - Độ cứng của sản phẩm khan nước đến từ sáp, không phải từ bơ. Bơ chỉ làm đặc, còn sáp mới dựng khung.
 *    Mỗi loại sáp có lực làm cứng khác nhau, nên thay sáp ong bằng sáp candelilla theo tỷ lệ một đổi một là
 *    thành thỏi son cứng như nến.
 *  - Nhiệt độ nóng chảy quyết định sản phẩm sống được ở khí hậu nào. Sáp quả sơn chảy từ 48 °C nghe thì cao,
 *    nhưng một thỏi son để trong xe máy buổi trưa ở Việt Nam thừa sức đạt mức đó.
 *  - Bơ shea kết hạt không phải do hỏng mà do kết tinh lại. Phần stearic trong bơ chuyển dần sang dạng tinh
 *    thể bền hơn và nở to lên, nên mẻ để nguội chậm thì sờ thấy lạo xạo.
 *  - Bơ ca cao giòn và nở hoa trắng bề mặt nếu để nguội không đều, giống hệt chuyện xảy ra với sô cô la.
 *
 * Nguồn: điểm nóng chảy của từng sáp lấy từ bảng kỹ thuật của nhà bán nguyên liệu; lực làm cứng của sáp
 * candelilla gấp đôi sáp ong là con số được tài liệu nêu rõ, các hệ số còn lại là ước lượng theo hướng dẫn
 * của nhà cung cấp và phải thử mẻ nhỏ trước; cơ chế kết hạt của bơ shea theo tài liệu của nhà sản xuất bơ.
 */

export type WaxKind = 'sáp động vật' | 'sáp thực vật' | 'sáp khoáng'
/** Nguy cơ kết hạt khi để nguội chậm */
export type Grain = 0 | 1 | 2
export const GRAIN_VI: Record<Grain, string> = {
  0: 'không kết hạt',
  1: 'đôi khi kết hạt',
  2: 'hay kết hạt',
}

export type Wax = {
  id: string
  name: string
  inci: string
  kind: WaxKind
  /** nhiệt độ nóng chảy, °C */
  meltMin: number
  meltMax: number
  /** lực làm cứng, lấy sáp ong làm mốc 1 */
  power: number
  vegan: boolean
  min: number
  max: number
  feel: string
  how: string
  caution?: string
}

/** Sáp, xếp theo mức hay dùng */
export const WAXES: Wax[] = [
  {
    id: 'ing_beeswax', name: 'Sáp ong', inci: 'Cera Alba', kind: 'sáp động vật',
    meltMin: 62, meltMax: 65, power: 1, vegan: false, min: 5, max: 25,
    feel: 'Khung chắc, hơi bám, cho lớp màng thở được.',
    how: 'Mốc để so mọi loại sáp khác. Son thỏi thường dùng khoảng 20%, balm hũ khoảng 10%.',
    caution: 'Không thuần chay. Loại tẩy trắng ít mùi hơn loại vàng nhưng cũng mất chút tính bám.',
  },
  {
    id: 'ing_candelilla_wax', name: 'Sáp candelilla', inci: 'Candelilla Cera', kind: 'sáp thực vật',
    meltMin: 68, meltMax: 73, power: 2, vegan: true, min: 3, max: 15,
    feel: 'Bóng và cứng hơn sáp ong, bớt cảm giác bám.',
    how: 'Lựa chọn thuần chay quen thuộc nhất. Lực làm cứng gấp đôi sáp ong, nên thay thì chỉ dùng một nửa lượng và bù phần còn lại bằng dầu hoặc bơ.',
    caution: 'Thay một đổi một với sáp ong là thỏi son cứng như nến, kéo không ra màu.',
  },
  {
    id: 'ing_carnauba_wax', name: 'Sáp carnauba', inci: 'Copernicia Cerifera Wax', kind: 'sáp thực vật',
    meltMin: 80, meltMax: 86, power: 3, vegan: true, min: 1, max: 8,
    feel: 'Rất cứng và rất bóng, cho bề mặt nhẵn như đánh xi.',
    how: 'Sáp thực vật cứng nhất. Dùng 1–3% để nâng nhiệt độ chảy của thỏi son cho hợp khí hậu nóng, thường phối chung chứ ít khi dùng một mình.',
    caution: 'Phải đun pha dầu trên 85 °C cho tan hết, không thì còn lợn cợn hạt sáp. Quá 5% thì thỏi son kéo không ra màu.',
  },
  {
    id: 'ing_rice_bran_wax', name: 'Sáp cám gạo', inci: 'Oryza Sativa Bran Wax', kind: 'sáp thực vật',
    meltMin: 77, meltMax: 82, power: 2.5, vegan: true, min: 1, max: 8,
    feel: 'Cứng và mượt, ít bóng hơn carnauba.',
    how: 'Thay được carnauba, lại giữ dầu rất tốt nên hay dùng cho son và sáp vuốt tóc.',
    caution: 'Cũng cần đun trên 80 °C. Nguội nhanh thì bề mặt dễ rỗ.',
  },
  {
    id: 'ing_sunflower_wax', name: 'Sáp hướng dương', inci: 'Helianthus Annuus Seed Cera', kind: 'sáp thực vật',
    meltMin: 74, meltMax: 77, power: 2, vegan: true, min: 1, max: 8,
    feel: 'Mượt, ít bóng, cảm giác nhẹ nhất trong nhóm sáp cứng.',
    how: 'Giữ dầu rất mạnh nên chỉ cần 2–3% đã làm đặc được cả pha dầu. Hợp với balm cho khí hậu nóng.',
  },
  {
    id: 'ing_japan_wax', name: 'Sáp quả sơn (Japan wax)', inci: 'Rhus Succedanea Fruit Cera', kind: 'sáp thực vật',
    meltMin: 48, meltMax: 54, power: 0.6, vegan: true, min: 1, max: 10,
    feel: 'Mềm, dẻo và dính nhẹ, cho cảm giác mượt đặc biệt.',
    how: 'Làm sản phẩm dẻo chứ không cứng, hay dùng trong son dưỡng cao cấp của Nhật để tạo độ bám.',
    caution: 'Chảy từ 48 °C nên không tự đứng được thành thỏi. Ở Việt Nam phải phối thêm sáp cứng, nếu không thỏi son sẽ mềm nhũn trong túi.',
  },
  {
    id: 'ing_urushi_wax', name: 'Sáp vỏ quả sơn ta', inci: 'Rhus Verniciflua Peel Cera', kind: 'sáp thực vật',
    meltMin: 50, meltMax: 56, power: 0.7, vegan: true, min: 1, max: 10,
    feel: 'Dẻo và mượt như sáp quả sơn.',
    how: 'Cùng họ với Japan wax, dùng để lấy độ dẻo và độ bám cho son.',
    caution: 'Nhiệt độ chảy thấp, phải đi kèm sáp cứng.',
  },
  {
    id: 'ing_mimosa_wax', name: 'Sáp hoa mimosa', inci: 'Acacia Decurrens Flower Cera', kind: 'sáp thực vật',
    meltMin: 58, meltMax: 65, power: 0.8, vegan: true, min: 0.5, max: 5,
    feel: 'Mềm, thơm nhẹ mùi hoa, cho lớp màng mỏng.',
    how: 'Dùng ở mức thấp để tạo cảm giác mượt và giữ hương, không dùng làm khung chính.',
  },
  {
    id: 'ing_hydrogenated_jojoba_oil', name: 'Dầu jojoba hydro hoá', inci: 'Hydrogenated Jojoba Oil', kind: 'sáp thực vật',
    meltMin: 60, meltMax: 70, power: 1.2, vegan: true, min: 0.5, max: 10,
    feel: 'Khô ráo, không bám, tan trên da rất nhanh.',
    how: 'Làm cứng mà vẫn cho cảm giác nhẹ, hợp với son không muốn bị bết.',
  },
  {
    id: 'ing_jojoba_esters', name: 'Este jojoba', inci: 'Jojoba Esters', kind: 'sáp thực vật',
    meltMin: 55, meltMax: 70, power: 0.8, vegan: true, min: 1, max: 10,
    feel: 'Mượt như nhung, tan ngay khi chạm da.',
    how: 'Bán theo nhiều mức nóng chảy khác nhau, dùng để chỉnh cảm giác chứ không phải để lấy độ cứng.',
    caution: 'Mỗi lô ghi một khoảng nóng chảy riêng, nên phải đọc bảng kỹ thuật của chính lô đó.',
  },
  {
    id: 'ing_ozokerite', name: 'Sáp khoáng ozokerit', inci: 'Ozokerite', kind: 'sáp khoáng',
    meltMin: 60, meltMax: 93, power: 1.5, vegan: true, min: 2, max: 15,
    feel: 'Khung chắc, giữ dầu tốt, cảm giác hơi nặng.',
    how: 'Sáp chủ lực của son môi công nghiệp vì giữ dầu không rỉ và cho thỏi bền.',
    caution: 'Gốc dầu mỏ. Mỗi mã hàng một khoảng nóng chảy khác nhau, chênh nhau tới 30 °C.',
  },
  {
    id: 'ing_ceresin', name: 'Sáp ceresin', inci: 'Ceresin', kind: 'sáp khoáng',
    meltMin: 54, meltMax: 71, power: 1.2, vegan: true, min: 2, max: 15,
    feel: 'Trung tính, không mùi, cảm giác trơn.',
    how: 'Rẻ và ổn định, dùng trong son và sáp tạo kiểu tóc.',
    caution: 'Gốc dầu mỏ, không hợp công thức thuần thiên nhiên.',
  },
  {
    id: 'ing_microcrystalline_wax', name: 'Sáp vi tinh thể', inci: 'Cera Microcristallina', kind: 'sáp khoáng',
    meltMin: 88, meltMax: 96, power: 1.5, vegan: true, min: 1, max: 10,
    feel: 'Dẻo dai, bám dính, cho thỏi khó gãy.',
    how: 'Tinh thể nhỏ nên giữ dầu rất mạnh và chống rỉ dầu tốt nhất nhóm này.',
    caution: 'Phải đun trên 95 °C mới tan hết, cao hơn mức an toàn của phần lớn hoạt chất.',
  },
  {
    id: 'ing_paraffin', name: 'Sáp paraffin', inci: 'Paraffin', kind: 'sáp khoáng',
    meltMin: 50, meltMax: 68, power: 0.8, vegan: true, min: 1, max: 20,
    feel: 'Trơn, không mùi, không bám.',
    how: 'Rẻ nhất, dùng cho nến và vài loại sáp công nghiệp.',
    caution: 'Tinh thể lớn nên dễ rỉ dầu khi trời nóng, và gốc dầu mỏ.',
  },
  {
    id: 'ing_lanolin', name: 'Lanolin (mỡ lông cừu)', inci: 'Lanolin', kind: 'sáp động vật',
    meltMin: 38, meltMax: 44, power: 0.2, vegan: false, min: 1, max: 20,
    feel: 'Dính, nặng, bám rất lâu trên môi nứt nẻ.',
    how: 'Không dựng khung mà để giữ ẩm cho môi và núm vú nứt. Hút được cả nước nên hay đi với sáp ong.',
    caution: 'Không thuần chay, mùi đặc trưng, và là một trong số ít nguyên liệu gây dị ứng tiếp xúc có ghi nhận rõ.',
  },
]

export type Butter = {
  id: string
  name: string
  inci: string
  meltMin: number
  meltMax: number
  grain: Grain
  vegan: boolean
  min: number
  max: number
  feel: string
  how: string
  caution?: string
}

/** Bơ, xếp từ mềm đến cứng */
export const BUTTERS: Butter[] = [
  {
    id: 'ing_cupuacu_butter', name: 'Bơ cupuaçu', inci: 'Theobroma Grandiflorum Seed Butter',
    meltMin: 30, meltMax: 33, grain: 0, vegan: true, min: 1, max: 15,
    feel: 'Mềm, hút nước, cho cảm giác mượt và ẩm lâu.',
    how: 'Giữ nước gấp nhiều lần lanolin mà vẫn thuần chay, nên hay dùng cho son dưỡng và kem tay.',
  },
  {
    id: 'ing_shea', name: 'Bơ hạt mỡ (shea)', inci: 'Butyrospermum Parkii Butter',
    meltMin: 31, meltMax: 38, grain: 2, vegan: true, min: 2, max: 30,
    feel: 'Mềm, phủ dày, hơi có mùi hạt nếu chưa khử mùi.',
    how: 'Bơ phổ biến nhất và rẻ nhất. Phần không xà phòng hoá cao nên làm dịu da rất tốt.',
    caution: 'Hay kết hạt: phần stearic kết tinh lại và nở to khi mẻ nguội chậm hoặc khi sản phẩm bị nóng lạnh thất thường. Đun tan hẳn tới khoảng 75 °C rồi làm nguội nhanh, và tránh trộn tỷ lệ lớn với dầu dừa hay babassu vì mạch béo lệch nhau càng dễ sinh hạt.',
  },
  {
    id: 'ing_mango_butter', name: 'Bơ xoài', inci: 'Mangifera Indica Seed Butter',
    meltMin: 30, meltMax: 36, grain: 1, vegan: true, min: 1, max: 20,
    feel: 'Khô ráo hơn shea, thấm nhanh, gần như không mùi.',
    how: 'Thay shea khi muốn bớt cảm giác nặng mặt. Cứng hơn shea một chút nên cho balm chắc tay hơn.',
    caution: 'Cũng kết hạt được nếu nguội chậm, tuy ít hơn shea.',
  },
  {
    id: 'ing_murumuru_butter', name: 'Bơ murumuru', inci: 'Astrocaryum Murumuru Seed Butter',
    meltMin: 30, meltMax: 35, grain: 0, vegan: true, min: 1, max: 10,
    feel: 'Tan ngay trên da, cảm giác nhẹ và trơn như lụa.',
    how: 'Nhiều axit lauric nên tan nhanh, hợp với sản phẩm cho tóc và son bóng.',
  },
  {
    id: 'ing_cocoa_butter', name: 'Bơ ca cao', inci: 'Theobroma Cacao Seed Butter',
    meltMin: 34, meltMax: 38, grain: 1, vegan: true, min: 2, max: 25,
    feel: 'Cứng, giòn, thơm mùi sô cô la nếu chưa khử mùi.',
    how: 'Cho balm độ cứng mà không cần thêm sáp, và tạo lớp màng chắn nước tốt.',
    caution: 'Giòn nên thỏi dễ gãy, và nở hoa trắng bề mặt khi nguội không đều, y như sô cô la. Quá 20% trong balm thì vừa cứng vừa dễ nứt.',
  },
  {
    id: 'ing_sal_butter', name: 'Bơ sal', inci: 'Shorea Robusta Seed Butter',
    meltMin: 33, meltMax: 39, grain: 1, vegan: true, min: 2, max: 20,
    feel: 'Cứng, khô ráo, ổn định ở nhiệt độ phòng nóng.',
    how: 'Hay dùng thay một phần bơ ca cao trong son thỏi vì ít giòn hơn.',
  },
  {
    id: 'ing_illipe_butter', name: 'Bơ illipe', inci: 'Shorea Stenoptera Seed Butter',
    meltMin: 34, meltMax: 38, grain: 1, vegan: true, min: 2, max: 20,
    feel: 'Cứng và rất lâu tan, phủ dày.',
    how: 'Cứng gần bằng bơ ca cao, dùng cho son thỏi và balm cần chịu nóng.',
  },
  {
    id: 'ing_garcinia_indica_seed_butter', name: 'Bơ kokum', inci: 'Garcinia Indica Seed Butter',
    meltMin: 38, meltMax: 40, grain: 0, vegan: true, min: 1, max: 20,
    feel: 'Cứng nhất nhóm bơ, nhưng tan hết trên da và không để lại cảm giác nặng.',
    how: 'Nâng độ cứng cho balm mà không làm bết, lại gần như không kết hạt nên hay dùng chung với shea để giữ mẻ mịn.',
    caution: 'Bở và vụn khi cầm, phải trộn với dầu lỏng mới dễ làm.',
  },
  {
    id: 'ing_hydrogenated_vegetable_oil', name: 'Dầu thực vật hydro hoá', inci: 'Hydrogenated Vegetable Oil',
    meltMin: 40, meltMax: 60, grain: 0, vegan: true, min: 1, max: 20,
    feel: 'Trung tính, không mùi, cho khung chắc.',
    how: 'Bơ nhân tạo từ dầu thực vật, dùng khi cần độ cứng ổn định mà không muốn mùi của bơ tự nhiên.',
    caution: 'Mỗi mã hàng một mức nóng chảy khác nhau, phải đọc bảng kỹ thuật.',
  },
]

export const WAX_BY_ID: Record<string, Wax> = Object.fromEntries(WAXES.map((w) => [w.id, w]))
export const BUTTER_BY_ID: Record<string, Butter> = Object.fromEntries(BUTTERS.map((b) => [b.id, b]))

/** Dạng sản phẩm khan nước và lượng sáp quy đổi ra sáp ong mà nó cần, % */
export const FORMS: { name: string; min: number; max: number; note: string }[] = [
  { name: 'Son thỏi, lăn khử mùi dạng thỏi', min: 18, max: 30, note: 'Phải tự đứng được khi rút khỏi khuôn.' },
  { name: 'Balm trong hũ, son hũ', min: 8, max: 15, note: 'Múc được bằng ngón tay mà không chảy.' },
  { name: 'Sáp vuốt tóc', min: 10, max: 25, note: 'Dẻo và bám, thường phối thêm sáp dẻo như Japan wax.' },
  { name: 'Kem đặc đánh bông (body butter)', min: 0, max: 8, note: 'Chủ yếu là bơ, sáp chỉ để giữ dáng.' },
  { name: 'Dầu dưỡng đặc, balm tẩy trang', min: 3, max: 10, note: 'Đủ đặc để không rỉ dầu, vẫn tan ngay trên da.' },
]

/** Bơ mạch dài dễ sinh hạt khi trộn nhiều với dầu mạch ngắn */
export const SHORT_CHAIN_OILS = ['ing_coconut', 'ing_babassu_oil']

// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (n: number) => number.format(n)

export type Issue = { id: string; title: string; why: string; fix: string }

/** Tổng lực làm cứng, quy ra phần trăm sáp ong tương đương */
export function waxPower(rows: { id: string; pct: number }[]): number {
  const total = rows.reduce((s, r) => s + (WAX_BY_ID[r.id] ? r.pct * WAX_BY_ID[r.id].power : 0), 0)
  return Math.round(total * 100) / 100
}

/** Nhiệt độ nóng chảy cao nhất trong các sáp của công thức, °C */
export function hardestMelt(rows: { id: string; pct: number }[]): number | null {
  const melts = rows.filter((r) => WAX_BY_ID[r.id]).map((r) => WAX_BY_ID[r.id].meltMax)
  return melts.length ? Math.max(...melts) : null
}

/** Đổi từ sáp này sang sáp kia mà giữ nguyên độ cứng */
export function waxSwap(fromId: string, toId: string, pct: number): { pct: number; fill: number; line: string } | null {
  const a = WAX_BY_ID[fromId]
  const b = WAX_BY_ID[toId]
  if (!a || !b) return null
  const need = Math.round((pct * a.power) / b.power * 100) / 100
  const fill = Math.round((pct - need) * 100) / 100
  const line = fill > 0
    ? `Thay ${vn(pct)}% ${a.name.toLowerCase()} bằng ${vn(need)}% ${b.name.toLowerCase()}, và bù ${vn(fill)}% bằng dầu hoặc bơ cho đủ khối lượng.`
    : `Thay ${vn(pct)}% ${a.name.toLowerCase()} bằng ${vn(need)}% ${b.name.toLowerCase()}, tức là phải bớt ${vn(-fill)}% dầu hoặc bơ đi.`
  return { pct: need, fill, line }
}

/** Dạng sản phẩm hợp với lượng sáp quy đổi đang có */
export function formFor(power: number): string[] {
  return FORMS.filter((f) => power >= f.min && power <= f.max).map((f) => f.name)
}

/**
 * Những lỗi hay gặp của sản phẩm khan nước: quá cứng, quá mềm, chảy trong túi,
 * bơ kết hạt, bơ ca cao giòn, và nước lọt vào sản phẩm khan.
 */
export function waxIssues(
  rows: { id: string; pct: number }[],
  opts: { waterPct?: number; hasEmulsifier?: boolean } = {},
): Issue[] {
  const { waterPct = 0, hasEmulsifier = false } = opts
  const out: Issue[] = []
  const waxes = rows.filter((r) => WAX_BY_ID[r.id])
  const butters = rows.filter((r) => BUTTER_BY_ID[r.id])
  if (!waxes.length && !butters.length) return out
  const anhydrous = waterPct === 0
  const power = waxPower(rows)

  if (anhydrous && waxes.length) {
    if (power > 35)
      out.push({
        id: 'cung-qua',
        title: `Lượng sáp tương đương ${vn(power)}% sáp ong là quá cứng`,
        why: 'Son thỏi cần khoảng 18–30% sáp quy đổi. Trên mức đó thì thỏi kéo không ra màu, còn balm thì múc không lên.',
        fix: 'Giảm sáp và bù bằng dầu hoặc bơ. Nhớ rằng sáp candelilla cứng gấp đôi và carnauba gấp ba sáp ong, nên 10% candelilla đã bằng 20% sáp ong.',
      })
    else if (power < 5)
      out.push({
        id: 'mem-qua',
        title: `Lượng sáp tương đương ${vn(power)}% sáp ong là quá ít để đứng thành thỏi`,
        why: 'Dưới khoảng 5% sáp quy đổi thì hỗn hợp chỉ đặc như dầu dưỡng, rút khỏi khuôn là đổ.',
        fix: `Nâng lên theo dạng bạn định làm: ${FORMS[0].name.toLowerCase()} cần ${vn(FORMS[0].min)}–${vn(FORMS[0].max)}%, ${FORMS[1].name.toLowerCase()} cần ${vn(FORMS[1].min)}–${vn(FORMS[1].max)}%.`,
      })
  }

  const melt = hardestMelt(rows)
  if (anhydrous && melt != null && power >= 15 && melt < 60)
    out.push({
      id: 'chay-trong-tui',
      title: 'Sáp mềm nhất không chịu nổi nắng Việt Nam',
      why: `Sáp cứng nhất trong công thức chỉ chảy tới ${vn(melt)} °C. Một thỏi son để trong túi quần hay cốp xe buổi trưa dễ dàng vượt mức đó, nên thỏi sẽ mềm nhũn rồi đổ.`,
      fix: 'Thêm 1–3% sáp carnauba hoặc sáp cám gạo để nâng nhiệt độ chảy lên trên 75 °C, vẫn giữ được độ dẻo của sáp cũ.',
    })

  const grainy = butters.filter((b) => BUTTER_BY_ID[b.id].grain === 2 && b.pct >= 10)
  if (grainy.length && anhydrous) {
    const b = BUTTER_BY_ID[grainy[0].id]
    const short = rows.filter((r) => SHORT_CHAIN_OILS.includes(r.id)).reduce((s, r) => s + r.pct, 0)
    out.push({
      id: 'bo-ket-hat',
      title: `${b.name} ${vn(grainy[0].pct)}% sẽ kết hạt nếu nguội chậm`,
      why: `Phần stearic trong bơ kết tinh lại và nở to dần, nên mẻ sờ thấy lạo xạo sau vài tuần dù không hề hỏng.${short > 0 ? ` Công thức còn có ${vn(short)}% dầu mạch ngắn, mà mạch béo lệch nhau thì càng dễ sinh hạt.` : ''}`,
      fix: 'Đun tan hẳn tới khoảng 75 °C, giữ 15 phút cho tan hết mầm tinh thể, rồi làm nguội nhanh trong tủ lạnh. Thêm một phần bơ kokum cũng giúp mẻ mịn lâu hơn.',
    })
  }

  const cocoa = rows.find((r) => r.id === 'ing_cocoa_butter')
  if (cocoa && anhydrous && cocoa.pct > 20)
    out.push({
      id: 'ca-cao-gion',
      title: `Bơ ca cao ${vn(cocoa.pct)}% làm thỏi giòn và nứt`,
      why: 'Bơ ca cao cứng nhưng giòn, và nở hoa trắng bề mặt khi nguội không đều, giống hệt sô cô la.',
      fix: 'Giữ dưới 20% và bù độ cứng bằng bơ sal, bơ kokum hoặc 1–2% sáp carnauba.',
    })

  const fatty = [...waxes, ...butters].reduce((s, r) => s + r.pct, 0)
  if (fatty >= 40 && waterPct > 0 && waterPct <= 25 && !hasEmulsifier)
    out.push({
      id: 'nuoc-trong-khan',
      title: `Balm toàn sáp và bơ mà có ${vn(waterPct)}% nước`,
      why: 'Không có chất nhũ hoá thì nước không trộn vào pha dầu, nên sẽ đọng thành giọt và bắn ra khi dùng. Nguy hơn nữa là chỉ cần một giọt nước đọng là nấm mốc mọc được, trong khi balm thường không có chất bảo quản.',
      fix: 'Bỏ phần mang nước ra để giữ sản phẩm khan, hoặc thêm chất nhũ hoá cùng hệ bảo quản đủ mạnh và làm hẳn thành kem.',
    })

  const hotWax = waxes.filter((r) => WAX_BY_ID[r.id].meltMax >= 80)
  if (hotWax.length)
    out.push({
      id: 'dun-du-nong',
      title: `${WAX_BY_ID[hotWax[0].id].name} cần đun nóng hơn bình thường`,
      why: hotWax.map((r) => `${WAX_BY_ID[r.id].name} chảy ở ${vn(WAX_BY_ID[r.id].meltMin)}–${vn(WAX_BY_ID[r.id].meltMax)} °C`).join(', ') + '. Đun chưa tới thì còn hạt sáp chưa tan, đổ khuôn xong mới thấy lợn cợn.',
      fix: 'Đun pha dầu cho tan hết hẳn rồi mới hạ nhiệt, và cho hoạt chất hay tinh dầu vào lúc đã nguội dưới 50 °C.',
    })

  return out
}

/** Lọc sáp theo yêu cầu thuần chay và nhiệt độ chảy tối thiểu */
export function pickWaxes(opts: { vegan?: boolean; minMelt?: number; limit?: number } = {}): Wax[] {
  const { vegan = false, minMelt, limit } = opts
  const list = WAXES.filter((w) => {
    if (vegan && !w.vegan) return false
    if (minMelt != null && w.meltMax < minMelt) return false
    return true
  })
  // giữ nguyên thứ tự trong bảng, vì bảng đã xếp theo mức hay dùng
  return limit ? list.slice(0, limit) : list
}

/** Một câu gợi ý khung sáp cho dạng sản phẩm muốn làm */
export function suggestWax(form: string, vegan = false): string {
  const f = FORMS.find((x) => x.name === form) ?? FORMS[0]
  const mid = Math.round(((f.min + f.max) / 2) * 10) / 10
  const w = pickWaxes({ vegan, limit: 1 })[0]
  const need = Math.round((mid / w.power) * 10) / 10
  return `${f.name} cần khoảng ${vn(mid)}% sáp quy đổi, tức là ${vn(need)}% ${w.name.toLowerCase()}. ${f.note}`
}
