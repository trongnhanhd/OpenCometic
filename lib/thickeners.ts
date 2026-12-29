/**
 * Chất làm đặc và tạo gel: chọn theo pH, theo lượng muối trong công thức và theo cảm giác muốn có.
 *
 * Vì sao cần bảng riêng: thư viện nguyên liệu chỉ biết một chất có làm đặc hay không, không biết
 * gel đó sống được ở pH nào và có chịu được muối hay không. Hai tai nạn hay gặp nhất khi tự làm là
 * gel carbomer chảy nước sau khi thêm natri benzoat hay chiết xuất giàu điện giải, và gôm xanthan
 * bị vón thành hạt vì rắc thẳng vào nước.
 *
 * Số liệu lấy từ tài liệu kỹ thuật của nhà cung cấp (Lubrizol, Seppic, Ashland, Jungbunzlauer)
 * và từ các sách công thức mỹ phẩm; liều là khoảng thường dùng, không phải giới hạn pháp lý.
 * Tệp này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-thickeners.mts).
 */

/** Mức chịu muối và điện giải: 0 hỏng ngay, 1 chịu được ít, 2 gần như không ảnh hưởng */
export type Salt = 0 | 1 | 2
export type Kind = 'polymer tổng hợp' | 'gôm tự nhiên' | 'cellulose' | 'khoáng' | 'tinh bột' | 'sáp và cồn béo'
export type Phase = 'nước' | 'dầu'

export const SALT_VI: Record<Salt, string> = {
  0: 'hỏng khi gặp muối',
  1: 'chịu được ít muối',
  2: 'chịu muối tốt',
}

export type Thickener = {
  /** Mã nguyên liệu trong thư viện */
  id: string
  name: string
  inci: string
  kind: Kind
  phase: Phase
  /** % thường dùng trong thành phẩm */
  min: number
  max: number
  /** Khoảng pH mà gel còn giữ được độ đặc */
  phMin: number
  phMax: number
  salt: Salt
  /** Cho gel trong suốt */
  clear: boolean
  /** Cảm giác khi thoa */
  feel: string
  /** Cách phân tán và những điều phải làm đúng */
  how: string
  caution?: string
  /** Phải đun nóng mới tan hoặc mới tạo gel */
  heat?: boolean
  /** Phải trung hoà bằng kiềm mới đặc */
  neutralize?: boolean
}

export const THICKENERS: Thickener[] = [
  // --- Polymer tổng hợp ---
  {
    id: 'ing_carbomer', name: 'Carbomer', inci: 'Carbomer', kind: 'polymer tổng hợp', phase: 'nước',
    min: 0.2, max: 1, phMin: 5, phMax: 9, salt: 0, clear: true, neutralize: true,
    feel: 'Gel trong, mượt, không kéo sợi; tan nhanh trên da.',
    how: 'Rắc từ từ lên mặt nước, để ngậm 20–30 phút cho hết hạt, rồi trung hoà bằng natri hydroxit loãng, arginin hoặc trietanolamin tới pH 5,5–7 thì gel mới đặc.',
    caution: 'Gặp muối, natri benzoat, kali sorbat hay chiết xuất giàu điện giải là loãng ra ngay. Dưới pH 5 gel cũng chảy.',
  },
  {
    id: 'ing_sodium_carbomer', name: 'Natri carbomer', inci: 'Sodium Carbomer', kind: 'polymer tổng hợp', phase: 'nước',
    min: 0.2, max: 1, phMin: 5, phMax: 9, salt: 0, clear: true,
    feel: 'Giống carbomer: trong và mượt.',
    how: 'Bản đã trung hoà sẵn, chỉ rắc vào nước và khuấy nên hợp người mới. Vẫn cần thời gian ngậm nước.',
    caution: 'Nhạy với muối và điện giải đúng như carbomer thường.',
  },
  {
    id: 'ing_acrylates_c10_30_alkyl_acrylate_crosspolymer', name: 'Acrylates/C10-30 alkyl acrylate crosspolymer',
    inci: 'Acrylates/C10-30 Alkyl Acrylate Crosspolymer', kind: 'polymer tổng hợp', phase: 'nước',
    min: 0.2, max: 0.8, phMin: 4.5, phMax: 9, salt: 1, clear: true, neutralize: true,
    feel: 'Gel trong, nhẹ hơn carbomer, hơi có màng.',
    how: 'Dùng như carbomer nhưng chịu axit tốt hơn và giữ được một ít dầu lơ lửng, nên hay dùng cho gel có tinh dầu hoặc serum nhiều axit.',
    caution: 'Vẫn phải trung hoà, và vẫn loãng dần khi công thức nhiều muối.',
  },
  {
    id: 'ing_aristoflex_avc', name: 'Ammonium polyacryloyldimethyl taurat', inci: 'Ammonium Polyacryloyldimethyl Taurate',
    kind: 'polymer tổng hợp', phase: 'nước',
    min: 0.5, max: 2, phMin: 4, phMax: 9, salt: 1, clear: true,
    feel: 'Gel mịn, nhẹ, khô ráo, không dính.',
    how: 'Làm lạnh hoàn toàn: rắc vào nước là đặc ngay trong vài phút, không cần trung hoà, không cần đun.',
    caution: 'Chịu muối khá hơn carbomer nhưng vẫn loãng khi công thức nhiều điện giải. Giá cao hơn gôm.',
  },
  {
    id: 'ing_polyacrylate_crosspolymer6', name: 'Polyacrylate crosspolymer-6', inci: 'Polyacrylate Crosspolymer-6',
    kind: 'polymer tổng hợp', phase: 'nước',
    min: 0.5, max: 2, phMin: 3, phMax: 9, salt: 2, clear: false,
    feel: 'Kem gel mềm như sữa chua, mượt, không dính.',
    how: 'Rắc vào nước, không cần trung hoà; chịu được cả công thức nhiều muối, nhiều axit hoặc nhiều hoạt chất ion.',
    caution: 'Gel hơi đục nên không hợp sản phẩm cần trong vắt.',
  },
  {
    id: 'ing_sodium_polyacrylate', name: 'Natri polyacrylat', inci: 'Sodium Polyacrylate', kind: 'polymer tổng hợp', phase: 'nước',
    min: 0.2, max: 1, phMin: 4, phMax: 9, salt: 1, clear: true,
    feel: 'Trơn, hơi nhớt, cho cảm giác trượt.',
    how: 'Làm đặc nhanh ở liều thấp, hay dùng trong mặt nạ và gel lô hội.',
    caution: 'Nhiều muối thì mất độ đặc; liều cao để lại cảm giác trơn như nhựa.',
  },

  // --- Gôm tự nhiên ---
  {
    id: 'ing_xanthan', name: 'Gôm xanthan', inci: 'Xanthan Gum', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.2, max: 1, phMin: 3, phMax: 11, salt: 2, clear: false,
    feel: 'Hơi đục và kéo sợi, nhất là trên 0,5%.',
    how: 'Trộn trước với glycerin hoặc propanediol thành hồ rồi mới cho vào nước, hoặc rắc vào xoáy nước mạnh, nếu không sẽ vón hạt.',
    caution: 'Kéo sợi là nhược điểm lớn nhất: giữ dưới 0,4% cho serum, hoặc pha chung gôm sclerotium.',
  },
  {
    id: 'ing_sclerotium', name: 'Gôm sclerotium', inci: 'Sclerotium Gum', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.1, max: 0.5, phMin: 3, phMax: 11, salt: 2, clear: false,
    feel: 'Mượt như lụa, ít kéo sợi hơn xanthan nhiều.',
    how: 'Phân tán như xanthan nhưng liều thấp hơn; hay dùng chung xanthan theo tỉ lệ 1 phần sclerotium 2 phần xanthan.',
    caution: 'Đắt hơn xanthan và khó mua lẻ ở Việt Nam hơn.',
  },
  {
    id: 'ing_gellan_gum', name: 'Gôm gellan', inci: 'Gellan Gum', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.1, max: 0.5, phMin: 3.5, phMax: 10, salt: 1, clear: true, heat: true,
    feel: 'Gel giòn, đứng khối, cắt được.',
    how: 'Đun 80–90 °C cho tan rồi để nguội; có ion canxi hoặc magie thì gel chắc hơn.',
    caution: 'Gel giòn nên dễ tách nước khi khuấy mạnh; hợp mặt nạ và gel trang trí hơn kem dưỡng.',
  },
  {
    id: 'ing_guar_gum', name: 'Gôm guar', inci: 'Cyamopsis Tetragonoloba Gum', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.2, max: 1, phMin: 4, phMax: 10, salt: 1, clear: false,
    feel: 'Đặc, hơi nhớt và đục.',
    how: 'Phân tán trong glycerin trước; làm đặc mạnh ở liều thấp, rẻ và dễ mua.',
    caution: 'Dễ hỏng mùi theo thời gian và là môi trường tốt cho vi sinh, nên cần hệ bảo quản chắc.',
  },
  {
    id: 'ing_ceratonia_siliqua_gum', name: 'Gôm hạt carob', inci: 'Ceratonia Siliqua Gum', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.2, max: 1, phMin: 4, phMax: 10, salt: 1, clear: false, heat: true,
    feel: 'Đặc, mềm, hơi đục.',
    how: 'Cần đun khoảng 80 °C mới tan hết; đi cùng xanthan thì tạo gel chắc hơn hẳn từng gôm riêng.',
  },
  {
    id: 'ing_carrageenan', name: 'Carrageenan', inci: 'Carrageenan', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.2, max: 1, phMin: 4, phMax: 10, salt: 1, clear: true, heat: true,
    feel: 'Gel đàn hồi, mát khi thoa.',
    how: 'Đun 70–80 °C cho tan rồi để nguội mới đông; ion kali hoặc canxi làm gel chắc hơn.',
    caution: 'Không bền ở pH dưới 4 khi còn nóng: gel sẽ bị thuỷ phân và không đông nữa.',
  },
  {
    id: 'ing_agar', name: 'Thạch agar', inci: 'Agar', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.5, max: 2, phMin: 4, phMax: 9, salt: 2, clear: false, heat: true,
    feel: 'Gel cứng, cắt miếng được.',
    how: 'Phải đun sôi 90 °C mới tan, đông lại khi nguội dưới 40 °C; dùng cho mặt nạ thạch dùng ngay.',
    caution: 'Gel cứng và dễ chảy nước khi để lâu, không hợp sản phẩm cần để nhiều tháng.',
  },
  {
    id: 'ing_pectin', name: 'Pectin', inci: 'Pectin', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.5, max: 2, phMin: 3, phMax: 5, salt: 1, clear: false, heat: true,
    feel: 'Gel mềm, hơi dính.',
    how: 'Đun 80 °C cho tan, cần môi trường axit hoặc ion canxi với loại pectin ít methoxyl; thường dùng cho mặt nạ trái cây.',
    caution: 'Chỉ sống trong khoảng pH hẹp quanh 3–5.',
  },
  {
    id: 'ing_sodium_alginate', name: 'Natri alginat', inci: 'Sodium Alginate', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.5, max: 2, phMin: 4, phMax: 10, salt: 0, clear: false,
    feel: 'Nhớt, đông thành màng khi gặp canxi.',
    how: 'Nguyên liệu của mặt nạ lột dẻo: trộn với nước ngay trước khi dùng, gặp muối canxi là đông lại.',
    caution: 'Gặp canxi hay nước cứng là đông ngay, nên không giữ được dạng gel lâu trong hũ.',
  },
  {
    id: 'ing_konjac_powder', name: 'Bột nưa (konjac)', inci: 'Amorphophallus Konjac Root Powder', kind: 'gôm tự nhiên', phase: 'nước',
    min: 0.5, max: 2, phMin: 4, phMax: 10, salt: 1, clear: false, heat: true,
    feel: 'Gel dai, mát.',
    how: 'Ngâm nở rồi đun; hay dùng cho mặt nạ và bông rửa mặt.',
    caution: 'Rất dễ vón nếu đổ nhanh vào nước nóng.',
  },

  // --- Cellulose ---
  {
    id: 'ing_hec', name: 'Hydroxyethylcellulose', inci: 'Hydroxyethylcellulose', kind: 'cellulose', phase: 'nước',
    min: 0.5, max: 2, phMin: 2, phMax: 12, salt: 2, clear: true,
    feel: 'Gel trong, trơn, không kéo sợi.',
    how: 'Rắc vào nước lạnh rồi khuấy, hoặc rắc vào nước 60 °C cho tan nhanh; chịu được gần như mọi pH nên hợp gel axit và gel tẩy tế bào chết.',
    caution: 'Cảm giác trơn như nhớt nếu dùng trên 1,5%.',
  },
  {
    id: 'ing_hpmc', name: 'HPMC', inci: 'Hydroxypropyl Methylcellulose', kind: 'cellulose', phase: 'nước',
    min: 0.5, max: 2, phMin: 3, phMax: 11, salt: 2, clear: true,
    feel: 'Gel trong, nhẹ hơn HEC.',
    how: 'Phân tán vào nước nóng rồi làm lạnh mới tan: ngược với phần lớn gôm. Hay dùng cho gel rửa mặt.',
    caution: 'Đặc lại khi đun nóng và loãng ra khi nguội, nên đo độ đặc ở nhiệt độ phòng.',
  },
  {
    id: 'ing_cellulose_gum', name: 'Cellulose gum (CMC)', inci: 'Cellulose Gum', kind: 'cellulose', phase: 'nước',
    min: 0.3, max: 1, phMin: 4, phMax: 10, salt: 1, clear: true,
    feel: 'Nhớt nhẹ, hơi dính.',
    how: 'Rẻ và dễ mua, hay dùng cho mặt nạ và gel rửa; phân tán trong glycerin trước cho đỡ vón.',
    caution: 'Dưới pH 4 thì mất độ nhớt nhanh.',
  },
  {
    id: 'ing_cetyl_hec', name: 'Cetyl hydroxyethylcellulose', inci: 'Cetyl Hydroxyethylcellulose', kind: 'cellulose', phase: 'nước',
    min: 0.5, max: 1.5, phMin: 3, phMax: 11, salt: 2, clear: false,
    feel: 'Đặc kiểu kem, mềm, có độ bám.',
    how: 'Loại cellulose gắn thêm đuôi béo nên vừa làm đặc vừa giữ dầu lơ lửng, hợp sữa tắm và dầu gội.',
  },

  // --- Khoáng ---
  {
    id: 'ing_magnesium_aluminum_silicate', name: 'Magie nhôm silicat', inci: 'Magnesium Aluminum Silicate', kind: 'khoáng', phase: 'nước',
    min: 0.5, max: 2, phMin: 4, phMax: 11, salt: 2, clear: false,
    feel: 'Đục, mịn, hơi phấn.',
    how: 'Rắc vào nước và khuấy mạnh 15 phút cho nở; giữ bột và hạt lơ lửng rất tốt nên hợp kem chống nắng khoáng và mặt nạ.',
    caution: 'Phải khuấy mạnh, khuấy tay thường không đủ.',
  },
  {
    id: 'ing_sodium_magnesium_silicate', name: 'Natri magie silicat (Laponite)', inci: 'Sodium Magnesium Silicate', kind: 'khoáng', phase: 'nước',
    min: 0.5, max: 2, phMin: 6, phMax: 11, salt: 0, clear: true,
    feel: 'Gel trong, mát, hơi phấn khi khô.',
    how: 'Rắc vào nước cất đang khuấy mạnh, để nở vài giờ sẽ thành gel trong.',
    caution: 'Chỉ sống ở pH trên 6 và hỏng ngay khi gặp muối; phải dùng nước cất, không dùng nước máy.',
  },
  {
    id: 'ing_bentonite', name: 'Đất sét bentonite', inci: 'Bentonite', kind: 'khoáng', phase: 'nước',
    min: 1, max: 5, phMin: 5, phMax: 11, salt: 1, clear: false,
    feel: 'Đặc, bám, khô lại thành lớp mặt nạ.',
    how: 'Ngâm nở trong nước trước khi dùng; chủ yếu cho mặt nạ đất sét và sản phẩm hút dầu.',
    caution: 'Không dùng dụng cụ kim loại khi trộn vì làm giảm khả năng trao đổi ion của đất sét.',
  },

  // --- Tinh bột ---
  {
    id: 'ing_tapioca_starch', name: 'Tinh bột sắn', inci: 'Tapioca Starch', kind: 'tinh bột', phase: 'nước',
    min: 1, max: 5, phMin: 4, phMax: 9, salt: 2, clear: false, heat: true,
    feel: 'Mềm, mịn như phấn, làm kem bớt nhờn.',
    how: 'Đun với nước tới khoảng 70 °C cho hồ hoá, hoặc rắc vào pha nguội để lấy cảm giác khô ráo.',
    caution: 'Là thức ăn của vi sinh: công thức có tinh bột cần hệ bảo quản chắc hơn.',
  },
  {
    id: 'ing_hydroxypropyl_starch_phosphate', name: 'Hydroxypropyl starch phosphat', inci: 'Hydroxypropyl Starch Phosphate',
    kind: 'tinh bột', phase: 'nước',
    min: 0.5, max: 3, phMin: 3, phMax: 9, salt: 2, clear: false,
    feel: 'Mượt và khô ráo, giấu được cảm giác nhờn của dầu.',
    how: 'Tinh bột biến tính tan trong nước lạnh, không cần đun; hay dùng để chỉnh cảm giác cho kem.',
  },

  // --- Sáp và cồn béo: làm đặc pha dầu ---
  {
    id: 'ing_cetearyl_alcohol', name: 'Cồn béo cetearyl', inci: 'Cetearyl Alcohol', kind: 'sáp và cồn béo', phase: 'dầu',
    min: 2, max: 6, phMin: 3, phMax: 10, salt: 2, clear: false, heat: true,
    feel: 'Kem đặc, mềm, hơi phủ.',
    how: 'Đun chảy cùng pha dầu ở 70 °C; làm đặc và giữ nhũ tương ổn định, gần như luôn có trong kem dưỡng.',
    caution: 'Quá tay thì kem bết và nặng.',
  },
  {
    id: 'ing_behenyl_alcohol', name: 'Cồn béo behenyl', inci: 'Behenyl Alcohol', kind: 'sáp và cồn béo', phase: 'dầu',
    min: 1, max: 4, phMin: 3, phMax: 10, salt: 2, clear: false, heat: true,
    feel: 'Đặc và mượt hơn cetearyl, ít phủ hơn.',
    how: 'Đun chảy cùng pha dầu ở 75 °C; cho kem cảm giác cao cấp hơn ở cùng độ đặc.',
  },
  {
    id: 'ing_stearic_acid', name: 'Axit stearic', inci: 'Stearic Acid', kind: 'sáp và cồn béo', phase: 'dầu',
    min: 1, max: 5, phMin: 5, phMax: 10, salt: 1, clear: false, heat: true,
    feel: 'Kem đặc, hơi phấn khi khô.',
    how: 'Đun chảy trong pha dầu ở 75 °C; nếu trung hoà một phần bằng kiềm sẽ tạo xà phòng stearat làm kem đặc và trắng hơn.',
    caution: 'Khi đã trung hoà thì công thức không hạ pH xuống dưới 5 được nữa.',
  },
  {
    id: 'ing_candelilla_wax', name: 'Sáp candelilla', inci: 'Candelilla Cera', kind: 'sáp và cồn béo', phase: 'dầu',
    min: 1, max: 10, phMin: 3, phMax: 10, salt: 2, clear: false, heat: true,
    feel: 'Cứng, bóng, giữ dáng.',
    how: 'Đun 75–80 °C; làm cứng son thỏi, thanh dưỡng và sáp vuốt tóc; thuần chay, thay được sáp ong.',
    caution: 'Cứng hơn sáp ong ở cùng tỉ lệ, nên giảm khoảng một phần ba khi thay.',
  },
  {
    id: 'ing_silica', name: 'Silica', inci: 'Silica', kind: 'khoáng', phase: 'dầu',
    min: 0.5, max: 3, phMin: 3, phMax: 10, salt: 2, clear: false,
    feel: 'Khô ráo, mịn như phấn.',
    how: 'Làm đặc dầu và sản phẩm khan, giữ bột lơ lửng, hút dầu thừa cho da dầu.',
    caution: 'Bụi mịn: đeo khẩu trang khi cân, không dùng cho sản phẩm dạng xịt.',
  },
]

export const THICKENER_BY_ID: Record<string, Thickener> = Object.fromEntries(THICKENERS.map((t) => [t.id, t]))

/**
 * Chất mang điện giải hay gặp trong công thức tự làm: muối, muối của axit hữu cơ, chất giữ ẩm dạng muối.
 * Chúng là nguyên nhân số một làm gel carbomer và gel khoáng chảy nước.
 */
export const ELECTROLYTES: { id: string; name: string }[] = [
  { id: 'ing_sodium_chloride', name: 'Muối ăn' },
  { id: 'ing_sea_salt', name: 'Muối biển' },
  { id: 'ing_magnesium_sulfate', name: 'Magie sulfat' },
  { id: 'ing_sodium_benzoate', name: 'Natri benzoat' },
  { id: 'ing_potassium_sorbate', name: 'Kali sorbat' },
  { id: 'ing_sodium_levulinate', name: 'Natri levulinat' },
  { id: 'ing_sodium_anisate', name: 'Natri anisat' },
  { id: 'ing_sodium_lactate', name: 'Natri lactat' },
  { id: 'ing_sodium_pca', name: 'Natri PCA' },
  { id: 'ing_zinc_pca', name: 'Kẽm PCA' },
  { id: 'ing_sodium_gluconate', name: 'Natri gluconat' },
  { id: 'ing_disodium_edta', name: 'Dinatri EDTA' },
  { id: 'ing_sodium_phytate', name: 'Natri phytat' },
  { id: 'ing_magnesium_ascorbyl_phosphate', name: 'Magie ascorbyl phosphat' },
  { id: 'ing_sodium_ascorbyl_phosphate', name: 'Natri ascorbyl phosphat' },
  { id: 'ing_tranexamic_acid', name: 'Axit tranexamic' },
]

const ELECTROLYTE_IDS = new Set(ELECTROLYTES.map((e) => e.id))
export const isElectrolyte = (id: string) => ELECTROLYTE_IDS.has(id)

export type ThickenerPick = { t: Thickener; why: string }

/**
 * Chọn chất làm đặc hợp công thức.
 * salty: công thức có muối hoặc chất mang điện giải. clear: cần gel trong. natural: chỉ lấy gôm, cellulose, khoáng.
 */
export function pickThickeners(o: { ph?: number | null; salty?: boolean; clear?: boolean; natural?: boolean; phase?: Phase } = {}): ThickenerPick[] {
  const ph = o.ph ?? null
  const ok = THICKENERS.filter((t) => {
    if (o.phase && t.phase !== o.phase) return false
    if (ph != null && (ph < t.phMin || ph > t.phMax)) return false
    if (o.salty && t.salt === 0) return false
    if (o.clear && !t.clear) return false
    if (o.natural && t.kind === 'polymer tổng hợp') return false
    return true
  })
  return ok
    .sort((a, b) => (o.salty ? b.salt - a.salt : 0) || a.min - b.min || a.name.localeCompare(b.name, 'vi'))
    .map((t) => ({
      t,
      why: [
        ph != null ? `giữ được độ đặc ở pH ${vn(ph)}` : `làm việc trong khoảng pH ${vn(t.phMin)}–${vn(t.phMax)}`,
        o.salty ? SALT_VI[t.salt] : null,
        o.clear ? 'cho gel trong' : null,
      ].filter(Boolean).join(', '),
    }))
}

export type ThickenerIssue = { id: string; title: string; why: string; fix: string }

/** Soi một công thức đã có: chất làm đặc nào sẽ hỏng vì pH hoặc vì muối */
export function thickenerIssues(ids: string[], o: { ph?: number | null; salts?: string[] } = {}): ThickenerIssue[] {
  const out: ThickenerIssue[] = []
  const ph = o.ph ?? null
  const salts = (o.salts ?? []).filter(isElectrolyte)
  for (const id of ids) {
    const t = THICKENER_BY_ID[id]
    if (!t) continue
    if (ph != null && (ph < t.phMin || ph > t.phMax))
      out.push({
        id,
        title: `${t.name} không giữ được độ đặc ở pH ${vn(ph)}`,
        why: `Gel của chất này chỉ đứng trong khoảng pH ${vn(t.phMin)}–${vn(t.phMax)}; ngoài khoảng đó công thức sẽ chảy nước sau vài giờ tới vài ngày.`,
        fix: `Đưa pH về khoảng ${vn(t.phMin)}–${vn(t.phMax)}, hoặc đổi sang chất làm đặc hợp pH này.${suggestThickener({ ph, salty: salts.length > 0 })}`,
      })
    if (salts.length && t.salt === 0)
      out.push({
        id,
        title: `${t.name} sẽ loãng vì công thức có ${names(salts)}`,
        why: 'Gel của chất này dựa vào lực đẩy giữa các nhóm mang điện; muối và các chất mang điện giải trung hoà lực đó nên gel xẹp xuống, thường thấy rõ sau một đêm.',
        fix: `Đổi sang chất làm đặc chịu muối.${suggestThickener({ ph, salty: true })}`,
      })
  }
  return out
}

const names = (ids: string[]) =>
  ids.map((id) => ELECTROLYTES.find((e) => e.id === id)?.name ?? id).join(', ')

// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (x: number) => number.format(x)

/** Một câu gợi ý ngắn, dùng chung cho Phòng pha chế và trang hướng dẫn */
export function suggestThickener(o: { ph?: number | null; salty?: boolean } = {}): string {
  const best = pickThickeners({ ...o, phase: 'nước' }).slice(0, 2)
  if (!best.length) return ''
  return ` Thử ${best.map((p) => `${p.t.name} ${vn(p.t.min)}–${vn(p.t.max)}%`).join(', hoặc ')}.`
}
