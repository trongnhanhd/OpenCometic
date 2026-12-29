/**
 * Chất giữ ẩm: nhóm hút nước và giữ nước lại trong lớp sừng.
 *
 *  - Giữ ẩm không phải là khoá ẩm. Chất giữ ẩm hút nước, chất khoá ẩm (dầu, bơ, sáp) chặn nước bay hơi.
 *    Công thức chỉ toàn chất giữ ẩm thì trong không khí khô, nước hút được lại bay đi, thậm chí kéo theo
 *    nước từ lớp sừng ra ngoài. Ở Việt Nam độ ẩm cao nên chuyện này ít xảy ra, nhưng phòng máy lạnh và
 *    chuyến bay dài thì vẫn gặp.
 *  - Cho nhiều không tốt hơn. Glycerin trên khoảng 5% bắt đầu dính tay, và tổng chất giữ ẩm quá cao làm
 *    sản phẩm lâu thấm, bết trong thời tiết nóng ẩm.
 *  - Vài chất có giới hạn vật lý chứ không phải giới hạn pháp lý: allantoin chỉ tan 0,5% trong nước, cho
 *    quá mức đó thì nó kết tinh lại thành hạt lợn cợn khi mẻ nguội.
 *  - Vài chất kén pH và kén nhiệt: urê sinh mùi khai khi pH trôi lên trên 6, panthenol mất hoạt tính khi
 *    đun trên 70 °C.
 *
 * Nguồn số liệu chính: tài liệu nhà cung cấp (Lotioncrafter cho allantoin, hướng dẫn kỹ thuật D-panthenol,
 * tài liệu phát triển sữa dưỡng thể urê), và bảng phân loại khối lượng phân tử HA của nhà sản xuất.
 * Khoảng liều là mức thường dùng, không phải giới hạn pháp lý.
 */

/** Độ dính khi bôi lên da */
export type Tack = 0 | 1 | 2
export const TACK_VI: Record<Tack, string> = {
  0: 'không dính',
  1: 'hơi dính',
  2: 'dính rõ',
}

/** Việc thứ hai mà chất này làm, ngoài giữ ẩm */
export type Extra = 'làm dịu' | 'tăng lực bảo quản' | 'chỉnh pH' | 'dung môi' | 'tạo màng' | 'nuôi vi sinh'

export type Humectant = {
  id: string
  name: string
  inci: string
  /** % trong công thức, tính theo chất khô trừ khi ghi khác */
  min: number
  max: number
  tack: Tack
  /** nhiệt độ tối đa lúc cho vào, °C; null nghĩa là cho vào lúc nào cũng được */
  heat: number | null
  phMin: number
  phMax: number
  /** giới hạn tan trong nước tính theo %; null nghĩa là tan thoải mái ở mức hay dùng */
  solub: number | null
  natural: boolean
  extra: Extra[]
  how: string
  caution?: string
}

/** Xếp theo mức hay dùng, chất quen tay đứng trước */
export const HUMECTANTS: Humectant[] = [
  {
    id: 'ing_glycerin',
    name: 'Glycerin',
    inci: 'Glycerin',
    min: 2, max: 5, tack: 2, heat: null, phMin: 3, phMax: 10, solub: null, natural: true, extra: [],
    how: 'Chất giữ ẩm rẻ nhất và nhiều nghiên cứu nhất, cho vào pha nước, chịu được cả nhiệt độ đun.',
    caution: 'Trên khoảng 5% bắt đầu dính tay, và ở thời tiết nóng ẩm thì cảm giác bết rất rõ. Muốn giữ ẩm mạnh hơn thì trộn vài chất khác nhau chứ đừng dồn hết vào glycerin.',
  },
  {
    id: 'ing_propanediol',
    name: 'Propanediol (gốc ngô)',
    inci: 'Propanediol',
    min: 2, max: 10, tack: 0, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: ['dung môi', 'tăng lực bảo quản'],
    how: 'Nhẹ và ráo hơn glycerin hẳn, lại hoà tan được nhiều hoạt chất khó tan, nên hay dùng thay một phần glycerin trong serum.',
    caution: 'Đắt hơn glycerin vài lần. Dùng chung với chất bảo quản gốc acid hữu cơ thì làm chất bảo quản mạnh lên.',
  },
  {
    id: 'ing_butylene_glycol',
    name: 'Butylene glycol',
    inci: 'Butylene Glycol',
    min: 1, max: 10, tack: 0, heat: null, phMin: 3, phMax: 9, solub: null, natural: false, extra: ['dung môi'],
    how: 'Giữ ẩm nhẹ, ráo, và là dung môi quen thuộc của chiết xuất thực vật. Rất nhiều chiết xuất bán sẵn đã pha trong chất này.',
    caution: 'Gốc dầu mỏ, nên công thức muốn thuần thiên nhiên thì thay bằng propanediol.',
  },
  {
    id: 'ing_pentylene_glycol',
    name: 'Pentylene glycol',
    inci: 'Pentylene Glycol',
    min: 1, max: 5, tack: 0, heat: null, phMin: 3, phMax: 9, solub: null, natural: false, extra: ['dung môi', 'tăng lực bảo quản'],
    how: 'Vừa giữ ẩm vừa kìm vi sinh, nên 3–5% giúp hệ bảo quản nhẹ gánh hẳn. Hay thấy trong các sản phẩm ghi không chất bảo quản.',
    caution: 'Trên 5% có thể gây cảm giác châm chích trên da nhạy cảm.',
  },
  {
    id: 'ing_methylpropanediol',
    name: 'Methylpropanediol',
    inci: 'Methylpropanediol',
    min: 1, max: 10, tack: 0, heat: null, phMin: 3, phMax: 9, solub: null, natural: false, extra: ['dung môi'],
    how: 'Rất ráo, giúp hoạt chất thấm nhanh hơn, hay dùng trong serum trong suốt.',
  },
  {
    id: 'ing_betaine',
    name: 'Betaine',
    inci: 'Betaine',
    min: 1, max: 5, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: [],
    how: 'Bột trắng lấy từ củ cải đường, giữ ẩm gần bằng glycerin mà cảm giác mượt hơn nhiều. Thay 2% glycerin bằng 2% betaine là bớt dính thấy rõ.',
    caution: 'Là chất điện ly nhẹ nên làm loãng gel carbomer. Pha với nước rồi mới cho vào gel đã dựng.',
  },
  {
    id: 'ing_sodium_hyaluronate',
    name: 'Natri hyaluronat (HA)',
    inci: 'Sodium Hyaluronate',
    min: 0.05, max: 0.5, tack: 1, heat: 50, phMin: 4, phMax: 8, solub: null, natural: true, extra: ['tạo màng'],
    how: 'Loại phân tử lớn (trên 1 triệu Da) nằm lại trên bề mặt và tạo màng giữ nước. Rắc từ từ lên mặt nước lạnh rồi để yên vài giờ cho nở, đừng khuấy mạnh.',
    caution: 'Trên 0,5% tính theo bột thì dung dịch kéo sợi và khô lại thành màng căng khó chịu. Đun lâu ở pH thấp sẽ cắt ngắn mạch và mất độ nhớt.',
  },
  {
    id: 'ing_hydrolyzed_sodium_hyaluronate',
    name: 'HA thuỷ phân (phân tử thấp)',
    inci: 'Hydrolyzed Sodium Hyaluronate',
    min: 0.01, max: 0.5, tack: 0, heat: 50, phMin: 4, phMax: 8, solub: null, natural: true, extra: [],
    how: 'Mạch ngắn dưới 100 nghìn Da, tan nhanh, không kéo sợi, thấm được xuống lớp sừng nên cảm giác căng mọng ngay. Cho vào khi mẻ đã nguội dưới 50 °C.',
    caution: 'Không tạo được màng giữ nước như loại phân tử lớn, nên hai loại bổ cho nhau chứ không thay nhau. Đun trên 50 °C ở pH thấp thì mạch càng bị cắt ngắn.',
  },
  {
    id: 'ing_panthenol',
    name: 'Panthenol (pro-vitamin B5)',
    inci: 'Panthenol',
    min: 0.5, max: 5, tack: 1, heat: 40, phMin: 4, phMax: 7, solub: null, natural: false, extra: ['làm dịu'],
    how: 'Vừa giữ ẩm vừa làm dịu, 1–5% cho sản phẩm bôi lưu và 2–5% cho da sau thủ thuật. Cho vào lúc nguội dưới 40 °C.',
    caution: 'Trên 70 °C thì chuyển dạng và cắt thành pantolacton cùng aminopropanol, đều không còn tác dụng. Ngoài khoảng pH 4–7 cũng kém bền.',
  },
  {
    id: 'ing_allantoin',
    name: 'Allantoin',
    inci: 'Allantoin',
    min: 0.1, max: 0.5, tack: 0, heat: 50, phMin: 3, phMax: 8, solub: 0.5, natural: false, extra: ['làm dịu'],
    how: 'Làm dịu da rát, 0,1–0,5% là đủ. Hoà vào nước ấm dưới 50 °C rồi mới trộn vào mẻ.',
    caution: 'Chỉ tan 0,5% trong nước. Cho quá mức đó, hoặc hoà trong nước nóng rồi để nguội, nó kết tinh lại thành hạt lợn cợn sờ thấy khi bôi.',
  },
  {
    id: 'ing_urea',
    name: 'Urê',
    inci: 'Urea',
    min: 2, max: 10, tack: 1, heat: 40, phMin: 4.5, phMax: 5.5, solub: null, natural: false, extra: ['làm dịu'],
    how: 'Giữ ẩm mạnh và làm mềm da dày, 2–10% cho sữa dưỡng thể, trên 10% là mức làm bong sừng cho gót chân.',
    caution: 'Phân huỷ thành amoniac nên mẻ cũ dậy mùi khai. Muốn bền thì đệm pH dưới 5,5 bằng natri citrat hay natri lactat, cho vào lúc nguội dưới 40 °C, và tránh chất bảo quản nhả formaldehyd. Dưới pH 4,5 (hay gặp khi pha chung AHA) thì urê hỏng nhanh hơn.',
  },
  {
    id: 'ing_hydroxyethyl_urea',
    name: 'Hydroxyethyl urea',
    inci: 'Hydroxyethyl Urea',
    min: 1, max: 10, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: false, extra: [],
    how: 'Họ hàng bền của urê: giữ ẩm tương đương mà không sinh mùi khai, không kén pH, bán sẵn ở dạng dung dịch 50%.',
    caution: 'Tính theo chất khô, nên 4% dung dịch 50% chỉ là 2% chất thật.',
  },
  {
    id: 'ing_sodium_pca',
    name: 'Natri PCA',
    inci: 'Sodium PCA',
    min: 0.5, max: 2, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: [],
    how: 'Một trong những chất giữ ẩm tự nhiên của chính lớp sừng, hút nước rất mạnh ở liều thấp.',
    caution: 'Hút ẩm mạnh đến mức bột để ngoài không khí sẽ chảy nước. Cân xong đậy nắp ngay.',
  },
  {
    id: 'ing_sodium_lactate',
    name: 'Natri lactat',
    inci: 'Sodium Lactate',
    min: 0.5, max: 2.5, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: ['chỉnh pH'],
    how: 'Bán ở dạng dung dịch 60%, vừa giữ ẩm vừa đệm pH, và làm xà phòng cứng hơn.',
    caution: 'Nhiều nhà cung cấp khuyên không quá 2,5% trong sản phẩm bôi lưu vì muối lactat làm da nhạy nắng hơn. Là muối nên làm loãng gel carbomer và dễ phá nhũ tương dùng chất nhũ hoá ion.',
  },
  {
    id: 'ing_trehalose',
    name: 'Trehalose',
    inci: 'Trehalose',
    min: 0.5, max: 5, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: [],
    how: 'Đường đôi mà vài loài cây dùng để sống qua hạn, giữ ẩm êm và không dính bằng glycerin.',
  },
  {
    id: 'ing_inulin',
    name: 'Inulin',
    inci: 'Inulin',
    min: 0.5, max: 5, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: ['nuôi vi sinh'],
    how: 'Chất xơ từ rễ rau diếp xoăn, giữ ẩm nhẹ và nuôi hệ vi sinh có lợi trên da.',
    caution: 'Là đường nên cũng nuôi cả vi sinh gây hỏng. Công thức có inulin càng cần hệ bảo quản đủ mạnh.',
  },
  {
    id: 'ing_saccharide_isomerate',
    name: 'Saccharide isomerate',
    inci: 'Saccharide Isomerate',
    min: 1, max: 5, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: [],
    how: 'Bám vào lớp sừng và giữ ẩm kéo dài qua nhiều lần rửa, nên hay dùng cho sản phẩm hứa giữ ẩm 72 giờ.',
  },
  {
    id: 'ing_biosaccharide_gum1',
    name: 'Biosaccharide gum-1',
    inci: 'Biosaccharide Gum-1',
    min: 1, max: 5, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: ['tạo màng', 'làm dịu'],
    how: 'Polysaccharide lên men, tạo màng mượt như lụa và làm dịu cảm giác căng rát.',
  },
  {
    id: 'ing_sorbitol',
    name: 'Sorbitol',
    inci: 'Sorbitol',
    min: 1, max: 5, tack: 2, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: [],
    how: 'Rẻ, hay dùng trong xà phòng trong và kem đánh răng. Giữ ẩm gần bằng glycerin.',
    caution: 'Dính như glycerin và ở nồng độ cao có thể kết tinh lại trong lọ khi trời lạnh.',
  },
  {
    id: 'ing_xylitol',
    name: 'Xylitol',
    inci: 'Xylitol',
    min: 1, max: 5, tack: 1, heat: null, phMin: 3, phMax: 9, solub: null, natural: true, extra: [],
    how: 'Giữ ẩm nhẹ, cho cảm giác mát khi tan, nên hay đi cùng sản phẩm cho da đầu và khoang miệng.',
  },
  {
    id: 'ing_honey',
    name: 'Mật ong',
    inci: 'Honey',
    min: 0.5, max: 5, tack: 2, heat: 40, phMin: 3, phMax: 6, solub: null, natural: true, extra: ['nuôi vi sinh'],
    how: 'Giữ ẩm tốt và dễ kiếm, cho vào lúc nguội dưới 40 °C để giữ enzym.',
    caution: 'Rất dính, màu ngả nâu theo thời gian, và là đường nên nuôi vi sinh. Không hợp công thức thuần chay.',
  },
  {
    id: 'ing_aloe',
    name: 'Nước ép lá nha đam',
    inci: 'Aloe Barbadensis Leaf Juice',
    min: 5, max: 30, tack: 1, heat: 40, phMin: 3.5, phMax: 6, solub: null, natural: true, extra: ['làm dịu'],
    how: 'Thay một phần nước trong công thức, vừa giữ ẩm vừa làm dịu. Cho vào lúc nguội dưới 40 °C, vì hàng thương mại thường đã có sẵn chất bảo quản.',
    caution: 'Là nước ép nên rất dễ nhiễm khuẩn, và các chất điện ly trong đó làm loãng gel carbomer. Đun lâu thì mất hoạt tính.',
  },
]

export const HUM_BY_ID: Record<string, Humectant> = Object.fromEntries(HUMECTANTS.map((h) => [h.id, h]))

/** Tổng chất giữ ẩm mà trên mức này thì sản phẩm bắt đầu bết, tính theo % */
export const STICKY_TOTAL = 20
/** Riêng glycerin, trên mức này thì dính rõ ở thời tiết nóng ẩm */
export const GLYCERIN_TACK = 10
/** Các mã HA phân tử lớn, cộng lại để xem có kéo sợi không */
export const BIG_HA = ['ing_sodium_hyaluronate', 'ing_hyaluronic_acid', 'ing_sodium_hyaluronate_crosspolymer']

// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (n: number) => number.format(n)

export type Issue = { id: string; title: string; why: string; fix: string }

/** Tổng phần trăm chất giữ ẩm trong công thức. Nước ép nha đam gần như toàn nước, đứng thay nước chứ không gây bết, nên không tính. */
export function totalHumectant(rows: { id: string; pct: number }[]): number {
  return rows.reduce((s, r) => s + (HUM_BY_ID[r.id] && r.id !== 'ing_aloe' ? r.pct : 0), 0)
}

/**
 * Những lỗi hay gặp với chất giữ ẩm: dồn quá nhiều, vượt giới hạn tan, lệch pH,
 * và chuyện giữ ẩm mà không có gì khoá ẩm.
 */
export function humectantIssues(
  rows: { id: string; pct: number }[],
  opts: { ph?: number | null; use?: 'bôi lưu' | 'rửa trôi'; oilPct?: number | null } = {},
): Issue[] {
  const { ph = null, use = 'bôi lưu', oilPct = null } = opts
  const out: Issue[] = []
  const mine = rows.filter((r) => HUM_BY_ID[r.id])
  if (!mine.length) return out
  const total = totalHumectant(rows)

  if (use === 'bôi lưu' && total > STICKY_TOTAL)
    out.push({
      id: 'tong-giu-am',
      title: `Tổng chất giữ ẩm ${vn(total)}% là quá nhiều`,
      why: `Trên khoảng ${vn(STICKY_TOTAL)}% thì sản phẩm lâu thấm và bết, nhất là trong thời tiết nóng ẩm. Hút thêm nước cũng không giữ được nếu không có gì chặn nước bay hơi.`,
      fix: 'Giảm tổng xuống dưới 15% và bù bằng một chất khoá ẩm như bơ hạt mỡ hay squalane.',
    })

  const gly = mine.find((r) => r.id === 'ing_glycerin')
  if (gly && use === 'bôi lưu' && gly.pct > GLYCERIN_TACK)
    out.push({
      id: 'glycerin-dinh',
      title: `Glycerin ${vn(gly.pct)}% sẽ dính tay`,
      why: `Glycerin trên khoảng 5% đã bắt đầu dính, trên ${vn(GLYCERIN_TACK)}% thì ở khí hậu nóng ẩm cảm giác bết rất rõ.`,
      fix: 'Chia nhỏ: giữ glycerin quanh 3–5% rồi thêm betaine hoặc propanediol cho đủ lực giữ ẩm.',
    })

  for (const r of mine) {
    const h = HUM_BY_ID[r.id]
    if (h.solub != null && r.pct > h.solub)
      out.push({
        id: `tan-${h.id}`,
        title: `${h.name} ${vn(r.pct)}% vượt giới hạn tan trong nước`,
        why: `${h.name} chỉ tan ${vn(h.solub)}% trong nước. Phần thừa sẽ kết tinh lại khi mẻ nguội thành hạt lợn cợn sờ thấy khi bôi.`,
        fix: `Giảm về ${vn(h.solub)}% hoặc thấp hơn, hoà trong nước ấm dưới 50 °C rồi mới trộn vào mẻ.`,
      })
    if (ph != null && (ph < h.phMin || ph > h.phMax))
      out.push({
        id: `ph-${h.id}`,
        title: `${h.name} nằm ngoài khoảng pH bền`,
        why: `${h.name} bền trong khoảng pH ${vn(h.phMin)}–${vn(h.phMax)}, công thức đang ở pH ${vn(ph)}. ${h.caution ?? ''}`.trim(),
        fix: `Chỉnh pH về khoảng ${vn(h.phMin)}–${vn(h.phMax)}, hoặc đổi sang chất giữ ẩm chịu được pH này.`,
      })
  }

  const urea = mine.find((r) => r.id === 'ing_urea')
  if (urea && ph != null && ph > 6)
    out.push({
      id: 'ure-amoniac',
      title: 'Urê ở pH này sẽ dậy mùi khai',
      why: `Urê phân huỷ thành amoniac khi pH trôi lên trên 6, và công thức đang ở pH ${vn(ph)}. Mùi khai xuất hiện dần sau vài tuần chứ không thấy ngay lúc pha.`,
      fix: 'Đệm pH xuống dưới 5,5 bằng natri citrat hoặc natri lactat, cho urê vào lúc nguội dưới 40 °C, và tránh chất bảo quản nhả formaldehyd.',
    })

  const lactate = mine.find((r) => r.id === 'ing_sodium_lactate')
  if (lactate && use === 'bôi lưu' && lactate.pct > 2.5)
    out.push({
      id: 'lactat-nang',
      title: `Natri lactat ${vn(lactate.pct)}% là cao cho sản phẩm bôi lưu`,
      why: 'Muối lactat làm da nhạy nắng hơn, nên nhiều nhà cung cấp khuyên giữ dưới 2,5% trong sản phẩm để lại trên da. Nhớ tính theo chất khô: dung dịch 60% thì 4% chai mới là 2,4% chất thật.',
      fix: 'Giảm về 2,5% hoặc thấp hơn, hoặc chuyển phần giữ ẩm còn lại sang glycerin và betaine.',
    })

  const bigHa = rows.filter((r) => BIG_HA.includes(r.id)).reduce((s, r) => s + r.pct, 0)
  if (bigHa > 0.5)
    out.push({
      id: 'ha-keo-soi',
      title: `HA phân tử lớn ${vn(bigHa)}% sẽ kéo sợi`,
      why: 'Trên 0,5% tính theo bột, dung dịch HA phân tử lớn kéo sợi khi nhỏ giọt và khô lại thành màng căng. Thêm nữa cũng không giữ ẩm hơn.',
      fix: 'Giảm về 0,1–0,3% bột, hoặc chuyển phần thừa sang HA thuỷ phân phân tử thấp cho cảm giác nhẹ hơn.',
    })

  if (use === 'bôi lưu' && total >= 10 && (oilPct ?? 0) === 0)
    out.push({
      id: 'thieu-khoa-am',
      title: 'Giữ ẩm nhiều mà chưa có gì khoá ẩm',
      why: `Công thức có ${vn(total)}% chất giữ ẩm nhưng không có pha dầu. Chất giữ ẩm hút nước, còn giữ được nước hay không là việc của dầu và sáp. Trong phòng máy lạnh khô, nước hút được sẽ bay đi hết.`,
      fix: 'Thêm 2–5% squalane, bơ hạt mỡ hoặc dầu jojoba, hoặc chấp nhận đây là serum và bôi kem khoá ẩm lên trên.',
    })

  const hot = mine.filter((r) => HUM_BY_ID[r.id].heat != null)
  if (hot.length)
    out.push({
      id: 'cho-vao-nguoi',
      title: `${hot.length} chất phải cho vào lúc nguội`,
      why: hot.map((r) => `${HUM_BY_ID[r.id].name} dưới ${vn(HUM_BY_ID[r.id].heat!)} °C`).join(', ') + '. Cho vào lúc còn nóng thì mất hoạt tính hoặc kết tinh lại khi nguội.',
      fix: 'Đun pha nước và pha dầu trước, nhũ hoá xong, đợi nguội rồi mới cho nhóm này vào và khuấy đều.',
    })

  return out
}

/** Lọc chất giữ ẩm theo pH, độ dính và việc phụ cần có */
export function pickHumectants(
  opts: { ph?: number | null; natural?: boolean; maxTack?: Tack; extra?: Extra; limit?: number } = {},
): Humectant[] {
  const { ph = null, natural = false, maxTack, extra, limit } = opts
  const list = HUMECTANTS.filter((h) => {
    if (ph != null && (ph < h.phMin || ph > h.phMax)) return false
    if (natural && !h.natural) return false
    if (maxTack != null && h.tack > maxTack) return false
    if (extra && !h.extra.includes(extra)) return false
    return true
  })
  // giữ nguyên thứ tự trong bảng, vì bảng đã xếp theo mức hay dùng
  return limit ? list.slice(0, limit) : list
}

/** Một câu gợi ý bộ giữ ẩm cho công thức */
export function suggestHumectant(opts: { ph?: number | null; natural?: boolean; light?: boolean } = {}): string {
  const { ph = null, natural = false, light = false } = opts
  const picks = pickHumectants({ ph, natural, maxTack: light ? 0 : 1, limit: 2 })
  if (!picks.length) return 'Chưa có chất nào trong bảng khớp hết các yêu cầu này.'
  const parts = picks.map((h) => `${vn(h.max > 3 ? 3 : h.max)}% ${h.name.toLowerCase()}`)
  return `Thử ${parts.join(' và ')}, rồi thêm một chất khoá ẩm để giữ phần nước đó lại.`
}
