/**
 * Dầu nền và bơ thực vật: thành phần axit béo, độ bền với oxy hoá, cảm giác trên da.
 *
 * Vì sao cần bảng này: dầu nhiều nối đôi (linoleic, linolenic) hút oxy và ôi nhanh, sinh mùi ngai ngái
 * cùng aldehyd gây kích ứng. Khí hậu nóng ẩm làm quá trình đó nhanh hơn, nên một mẻ kem tự làm có thể
 * hỏng trước hạn chất bảo quản. Chỉ số iod đo số nối đôi: càng cao càng mau ôi.
 *
 * Hai ngoại lệ đáng nhớ: dầu jojoba và dầu meadowfoam có chỉ số iod khá cao nhưng vẫn rất bền,
 * vì nối đôi nằm trên sáp este và mạch dài C20–C22 chứ không nằm trên triglyceride thường.
 *
 * Số liệu axit béo là khoảng điển hình, thay đổi theo giống cây, vùng trồng và cách ép;
 * hạn dùng tính cho dầu chưa mở nắp, để nơi mát, tránh sáng.
 * Tệp này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-carrier-oils.mts).
 */

/** Cảm giác trên da: nhẹ thấm nhanh, nặng đọng lâu */
export type Feel = 'nhẹ' | 'vừa' | 'nặng'
/** Độ bền với oxy hoá */
export type Keep = 'bền' | 'vừa' | 'mau ôi'

export const KEEP_NOTE: Record<Keep, string> = {
  'bền': 'Giữ được lâu, hợp để làm phần lớn pha dầu.',
  'vừa': 'Dùng trong hạn, cất nơi mát là đủ.',
  'mau ôi': 'Hút oxy nhanh: để tủ lạnh, mua chai nhỏ, thêm vitamin E, và chỉ cho một phần nhỏ vào công thức.',
}

export type Fat = { oleic: number; linoleic: number; linolenic: number; sat: number; other: number }

export type CarrierOil = {
  /** Mã nguyên liệu trong thư viện */
  id: string
  name: string
  inci: string
  kind: 'dầu' | 'bơ' | 'chế biến'
  /** Phần trăm điển hình các nhóm axit béo */
  fat: Fat
  /** Axit béo hoặc chất đi kèm đáng chú ý, giải thích phần "khác" */
  special?: string
  /** Chỉ số iod, g iod trên 100 g */
  iodine: [number, number]
  keep: Keep
  /** Hạn dùng khi chưa mở nắp, tháng */
  months: [number, number]
  feel: Feel
  how: string
  caution?: string
  /** Nên cất tủ lạnh */
  chill?: boolean
}

export const OILS: CarrierOil[] = [
  // --- Bền nhất: không hoặc gần như không có nối đôi trên triglyceride ---
  { id: 'ing_squalane', name: 'Squalane', inci: 'Squalane', kind: 'chế biến',
    fat: { oleic: 0, linoleic: 0, linolenic: 0, sat: 100, other: 0 }, special: 'Hydrocarbon no, không có nối đôi nên không ôi.',
    iodine: [0, 2], keep: 'bền', months: [36, 60], feel: 'nhẹ',
    how: 'Thấm nhanh, không mùi, không nhờn. Hợp mọi loại da và là lựa chọn an toàn cho người mới.' },
  { id: 'ing_cct', name: 'Triglyceride caprylic/capric', inci: 'Caprylic/Capric Triglyceride', kind: 'chế biến',
    fat: { oleic: 0, linoleic: 0, linolenic: 0, sat: 100, other: 0 }, special: 'Tách từ dầu dừa, chỉ giữ phần axit béo mạch trung bình.',
    iodine: [0, 1], keep: 'bền', months: [24, 36], feel: 'nhẹ',
    how: 'Dầu nền trung tính, giúp hoà tan hoạt chất tan dầu và làm nhẹ các dầu nặng.' },
  { id: 'ing_coconut', name: 'Dầu dừa', inci: 'Cocos Nucifera Oil', kind: 'dầu',
    fat: { oleic: 6, linoleic: 2, linolenic: 0, sat: 92, other: 0 }, special: 'Gần một nửa là axit lauric.',
    iodine: [6, 11], keep: 'bền', months: [18, 24], feel: 'nặng',
    how: 'Rẻ, dễ mua, giữ ẩm mạnh. Hợp thân mình, tẩy trang, dưỡng tóc.',
    caution: 'Dễ gây bít tắc với nhiều người, không nên dùng cho da mặt dễ mụn. Đông đặc dưới 24 °C.' },
  { id: 'ing_babassu_oil', name: 'Dầu babassu', inci: 'Orbignya Oleifera Seed Oil', kind: 'dầu',
    fat: { oleic: 11, linoleic: 3, linolenic: 0, sat: 86, other: 0 },
    iodine: [15, 20], keep: 'bền', months: [18, 24], feel: 'vừa',
    how: 'Giống dầu dừa nhưng nhẹ hơn và ít gây bít tắc hơn; tan ngay trên da.' },
  { id: 'ing_jojoba', name: 'Dầu jojoba', inci: 'Simmondsia Chinensis Seed Oil', kind: 'dầu',
    fat: { oleic: 12, linoleic: 5, linolenic: 0, sat: 2, other: 81 }, special: 'Thực ra là sáp lỏng (este), nên nối đôi khó bị oxy hoá.',
    iodine: [80, 85], keep: 'bền', months: [24, 60], feel: 'vừa',
    how: 'Gần giống bã nhờn của da nên thấm êm, hợp cả da dầu. Để được rất lâu mà không cần tủ lạnh.' },
  { id: 'ing_meadowfoam_oil', name: 'Dầu meadowfoam', inci: 'Limnanthes Alba Seed Oil', kind: 'dầu',
    fat: { oleic: 2, linoleic: 1, linolenic: 0, sat: 2, other: 95 }, special: 'Hơn 95% là axit béo mạch dài C20–C22.',
    iodine: [88, 98], keep: 'bền', months: [24, 36], feel: 'vừa',
    how: 'Bền hiếm có, lại kéo dài hạn của các dầu mau ôi khi pha chung 10–20%.' },
  { id: 'ing_moringa_oleifera_seed_oil', name: 'Dầu chùm ngây', inci: 'Moringa Oleifera Seed Oil', kind: 'dầu',
    fat: { oleic: 72, linoleic: 1, linolenic: 0, sat: 22, other: 5 }, special: 'Nhiều axit behenic, dầu bám lâu trên da.',
    iodine: [65, 75], keep: 'bền', months: [18, 24], feel: 'vừa',
    how: 'Oleic cao, bền, ít mùi. Hợp dưỡng ẩm và làm dầu dẫn cho tinh dầu.' },
  { id: 'ing_sclerocarya_birrea_seed_oil', name: 'Dầu marula', inci: 'Sclerocarya Birrea Seed Oil', kind: 'dầu',
    fat: { oleic: 72, linoleic: 7, linolenic: 0, sat: 18, other: 3 },
    iodine: [70, 80], keep: 'bền', months: [18, 24], feel: 'vừa',
    how: 'Mềm da rõ, bền hơn hầu hết dầu hạt nhờ oleic cao. Thấm vừa phải.' },
  { id: 'ing_camellia_oleifera_seed_oil', name: 'Dầu hạt trà', inci: 'Camellia Oleifera Seed Oil', kind: 'dầu',
    fat: { oleic: 80, linoleic: 8, linolenic: 0, sat: 10, other: 2 },
    iodine: [80, 90], keep: 'bền', months: [12, 24], feel: 'nhẹ',
    how: 'Dầu dưỡng truyền thống Đông Á, oleic rất cao, thấm nhanh và ít mùi.' },
  { id: 'ing_high_oleic_sunflower_oil', name: 'Dầu hướng dương giàu oleic', inci: 'Helianthus Annuus Hybrid Oil', kind: 'dầu',
    fat: { oleic: 82, linoleic: 9, linolenic: 0, sat: 8, other: 1 },
    iodine: [80, 90], keep: 'bền', months: [18, 24], feel: 'nhẹ',
    how: 'Giống dầu hướng dương thường nhưng bền gấp nhiều lần. Nên chọn bản này cho công thức giữ lâu.' },
  { id: 'ing_ricinus_communis_seed_oil', name: 'Dầu thầu dầu', inci: 'Ricinus Communis Seed Oil', kind: 'dầu',
    fat: { oleic: 4, linoleic: 5, linolenic: 1, sat: 2, other: 88 }, special: 'Gần 90% là axit ricinoleic, có nhóm OH nên dầu rất nhớt.',
    iodine: [82, 88], keep: 'bền', months: [12, 24], feel: 'nặng',
    how: 'Tạo màng bóng, giữ màu cho son và dầu tẩy trang; hoà được vài chất mà dầu khác không hoà.',
    caution: 'Rất nhớt và dính, hiếm khi dùng quá 10% trong kem.' },
  { id: 'ing_crambe_abyssinica_seed_oil', name: 'Dầu crambe', inci: 'Crambe Abyssinica Seed Oil', kind: 'dầu',
    fat: { oleic: 17, linoleic: 9, linolenic: 6, sat: 4, other: 64 }, special: 'Phần lớn là axit erucic mạch dài.',
    iodine: [90, 100], keep: 'bền', months: [18, 24], feel: 'vừa',
    how: 'Cảm giác mượt như silicone, hay dùng cho tóc và dầu dưỡng thấm chậm.' },

  // --- Bền vừa: nhiều oleic, ít linoleic ---
  { id: 'ing_olea_europaea_fruit_oil', name: 'Dầu ô liu', inci: 'Olea Europaea Fruit Oil', kind: 'dầu',
    fat: { oleic: 71, linoleic: 10, linolenic: 1, sat: 16, other: 2 },
    iodine: [75, 94], keep: 'vừa', months: [12, 24], feel: 'nặng',
    how: 'Rẻ và dễ mua, hợp xà phòng, dầu massage và kem cho da rất khô.',
    caution: 'Nặng và hơi dính, có nghiên cứu cho thấy dầu ô liu làm hàng rào da nhạy cảm yếu đi, nên tránh cho da chàm và trẻ sơ sinh.' },
  { id: 'ing_almond', name: 'Dầu hạnh nhân ngọt', inci: 'Prunus Amygdalus Dulcis Oil', kind: 'dầu',
    fat: { oleic: 68, linoleic: 24, linolenic: 0, sat: 7, other: 1 },
    iodine: [95, 105], keep: 'vừa', months: [12, 18], feel: 'vừa',
    how: 'Dầu nền phổ thông, dịu, hợp massage và kem toàn thân.',
    caution: 'Là hạt cây: tránh cho người dị ứng hạt.' },
  { id: 'ing_apricot_kernel_oil', name: 'Dầu hạt mơ', inci: 'Prunus Armeniaca Kernel Oil', kind: 'dầu',
    fat: { oleic: 65, linoleic: 28, linolenic: 0, sat: 6, other: 1 },
    iodine: [95, 105], keep: 'vừa', months: [12, 18], feel: 'nhẹ',
    how: 'Nhẹ hơn dầu hạnh nhân, thấm nhanh, hợp da hỗn hợp và da nhạy cảm.' },
  { id: 'ing_argan', name: 'Dầu argan', inci: 'Argania Spinosa Kernel Oil', kind: 'dầu',
    fat: { oleic: 45, linoleic: 35, linolenic: 0, sat: 18, other: 2 }, special: 'Nhiều tocopherol tự nhiên nên bền hơn mức chỉ số iod gợi ý.',
    iodine: [95, 105], keep: 'vừa', months: [12, 24], feel: 'vừa',
    how: 'Cân giữa oleic và linoleic nên hợp hầu hết loại da; dùng cho mặt, tóc và móng.' },
  { id: 'ing_avocado_oil', name: 'Dầu bơ', inci: 'Persea Gratissima Oil', kind: 'dầu',
    fat: { oleic: 60, linoleic: 13, linolenic: 1, sat: 20, other: 6 },
    iodine: [75, 95], keep: 'vừa', months: [12, 18], feel: 'nặng',
    how: 'Giàu chất không xà phòng hoá, làm mềm da khô và nứt nẻ rất tốt.',
    caution: 'Nặng, dễ bết trên da dầu.' },
  { id: 'ing_macadamia_oil', name: 'Dầu mắc ca', inci: 'Macadamia Ternifolia Seed Oil', kind: 'dầu',
    fat: { oleic: 58, linoleic: 2, linolenic: 0, sat: 14, other: 26 }, special: 'Khoảng 20% axit palmitoleic, giống lớp lipid của da trẻ.',
    iodine: [70, 80], keep: 'bền', months: [18, 24], feel: 'vừa',
    how: 'Mượt, thấm khá nhanh, hợp da khô và da lớn tuổi.',
    caution: 'Là hạt cây: tránh cho người dị ứng hạt.' },
  { id: 'ing_oryza_sativa_bran_oil', name: 'Dầu cám gạo', inci: 'Oryza Sativa Bran Oil', kind: 'dầu',
    fat: { oleic: 42, linoleic: 36, linolenic: 1, sat: 20, other: 1 }, special: 'Có sẵn gamma-oryzanol và tocotrienol chống oxy hoá.',
    iodine: [95, 108], keep: 'vừa', months: [12, 18], feel: 'vừa',
    how: 'Dễ mua ở Việt Nam, giá tốt, hợp kem dưỡng và dầu tẩy trang.' },
  { id: 'ing_sesamum_indicum_seed_oil', name: 'Dầu mè', inci: 'Sesamum Indicum Seed Oil', kind: 'dầu',
    fat: { oleic: 40, linoleic: 44, linolenic: 0, sat: 14, other: 2 }, special: 'Sesamol và sesamin giữ dầu lâu hỏng hơn mức chỉ số iod gợi ý.',
    iodine: [103, 116], keep: 'vừa', months: [12, 24], feel: 'vừa',
    how: 'Dầu massage truyền thống, ấm da, hợp mùa lạnh.',
    caution: 'Mùi rõ; chọn loại ép nguội không rang nếu không muốn mùi.' },
  { id: 'ing_baobab_oil', name: 'Dầu baobab', inci: 'Adansonia Digitata Seed Oil', kind: 'dầu',
    fat: { oleic: 35, linoleic: 30, linolenic: 1, sat: 32, other: 2 },
    iodine: [65, 85], keep: 'vừa', months: [12, 24], feel: 'vừa',
    how: 'Cân bằng, thấm vừa, hợp da khô và tóc.' },
  { id: 'ing_tamanu_oil', name: 'Dầu mù u (tamanu)', inci: 'Calophyllum Inophyllum Seed Oil', kind: 'dầu',
    fat: { oleic: 38, linoleic: 30, linolenic: 0, sat: 28, other: 4 },
    iodine: [70, 100], keep: 'vừa', months: [12, 18], feel: 'nặng',
    how: 'Dầu dân gian Việt Nam cho vết thương và sẹo; thường dùng 1–10% vì mùi và màu rất mạnh.',
    caution: 'Mùi hăng, màu xanh nâu sẫm. Là hạt cây, tránh cho người dị ứng hạt.' },
  { id: 'ing_nigella_sativa_seed_oil', name: 'Dầu hạt thì là đen', inci: 'Nigella Sativa Seed Oil', kind: 'dầu',
    fat: { oleic: 24, linoleic: 56, linolenic: 0, sat: 15, other: 5 }, special: 'Thymoquinone cho hoạt tính kháng viêm nhưng cũng dễ kích ứng.',
    iodine: [110, 130], keep: 'vừa', months: [6, 12], feel: 'vừa',
    how: 'Hay dùng 1–5% cho da mụn và da viêm.',
    caution: 'Mùi cay nồng, có thể gây châm chích; thử trên vùng nhỏ trước.' },
  { id: 'ing_cucurbita_pepo_seed_oil', name: 'Dầu hạt bí ngô', inci: 'Cucurbita Pepo Seed Oil', kind: 'dầu',
    fat: { oleic: 30, linoleic: 48, linolenic: 1, sat: 18, other: 3 },
    iodine: [110, 130], keep: 'vừa', months: [6, 12], feel: 'vừa',
    how: 'Giàu kẽm và vitamin E, hay dùng cho da đầu và da dầu.',
    caution: 'Màu xanh sẫm, dễ làm kem ngả màu.' },
  { id: 'ing_citrullus_lanatus_seed_oil', name: 'Dầu hạt dưa hấu', inci: 'Citrullus Lanatus Seed Oil', kind: 'dầu',
    fat: { oleic: 18, linoleic: 60, linolenic: 0, sat: 20, other: 2 },
    iodine: [115, 125], keep: 'vừa', months: [6, 12], feel: 'nhẹ',
    how: 'Rất nhẹ, không bết, hợp da dầu và kem ban ngày.' },

  // --- Mau ôi: nhiều linoleic và linolenic ---
  { id: 'ing_sunflower', name: 'Dầu hướng dương', inci: 'Helianthus Annuus Seed Oil', kind: 'dầu',
    fat: { oleic: 25, linoleic: 63, linolenic: 0, sat: 11, other: 1 },
    iodine: [118, 141], keep: 'mau ôi', months: [6, 12], feel: 'nhẹ',
    how: 'Linoleic cao, giúp phục hồi hàng rào da, hợp da dầu mụn vốn thiếu linoleic.',
    caution: 'Bản thường ôi nhanh: nếu cần giữ lâu thì chọn bản giàu oleic.' },
  { id: 'ing_vitis_vinifera_seed_oil', name: 'Dầu hạt nho', inci: 'Vitis Vinifera Seed Oil', kind: 'dầu',
    fat: { oleic: 16, linoleic: 70, linolenic: 0, sat: 11, other: 3 },
    iodine: [128, 150], keep: 'mau ôi', months: [6, 9], feel: 'nhẹ',
    how: 'Mỏng nhẹ, khô ráo, hợp da dầu và massage mặt.',
    caution: 'Hạn ngắn, mua chai nhỏ và dùng trong vài tháng.' },
  { id: 'ing_carthamus_tinctorius_seed_oil', name: 'Dầu rum (safflower)', inci: 'Carthamus Tinctorius Seed Oil', kind: 'dầu',
    fat: { oleic: 14, linoleic: 75, linolenic: 0, sat: 9, other: 2 },
    iodine: [136, 148], keep: 'mau ôi', months: [6, 12], feel: 'nhẹ',
    how: 'Một trong những dầu nhiều linoleic nhất, hay dùng cho da mụn.',
    caution: 'Rất mau ôi; bản giàu oleic bền hơn nhiều nhưng ít linoleic.' },
  { id: 'ing_passionfruit_oil', name: 'Dầu hạt chanh dây', inci: 'Passiflora Edulis Seed Oil', kind: 'dầu',
    fat: { oleic: 15, linoleic: 70, linolenic: 0, sat: 12, other: 3 },
    iodine: [130, 145], keep: 'mau ôi', months: [6, 12], feel: 'nhẹ',
    how: 'Khô ráo, thấm nhanh, nguyên liệu sẵn có ở Việt Nam.',
    caution: 'Linoleic cao nên ôi khá nhanh: mua chai nhỏ và giữ chỗ mát.' },
  { id: 'ing_evening_primrose_oil', name: 'Dầu hoa anh thảo', inci: 'Oenothera Biennis Oil', kind: 'dầu',
    fat: { oleic: 8, linoleic: 72, linolenic: 0, sat: 8, other: 12 }, special: 'Khoảng 10% axit gamma-linolenic (GLA).',
    iodine: [145, 165], keep: 'mau ôi', months: [3, 6], feel: 'nhẹ', chill: true,
    how: 'Dùng 1–10% cho da chàm, da khô ngứa, da viêm.',
    caution: 'Ôi rất nhanh: để tủ lạnh và thêm vitamin E ngay khi mở nắp.' },
  { id: 'ing_borago_officinalis_seed_oil', name: 'Dầu hạt lưu ly', inci: 'Borago Officinalis Seed Oil', kind: 'dầu',
    fat: { oleic: 16, linoleic: 38, linolenic: 0, sat: 14, other: 32 }, special: 'Khoảng 20% GLA, cao nhất trong các dầu thực vật thông dụng.',
    iodine: [150, 160], keep: 'mau ôi', months: [3, 6], feel: 'nhẹ', chill: true,
    how: 'Dùng 1–10% cho da viêm và da chàm, thường pha chung dầu bền hơn.',
    caution: 'Ôi rất nhanh và mùi dễ nhận ra khi đã hỏng.' },
  { id: 'ing_rosehip', name: 'Dầu tầm xuân', inci: 'Rosa Canina Fruit Oil', kind: 'dầu',
    fat: { oleic: 15, linoleic: 45, linolenic: 33, sat: 5, other: 2 }, special: 'Nhiều axit alpha-linolenic và một lượng nhỏ tretinoin tự nhiên.',
    iodine: [165, 185], keep: 'mau ôi', months: [3, 6], feel: 'nhẹ', chill: true,
    how: 'Được dùng cho sẹo, thâm và nếp nhăn; thường 5–20% trong dầu dưỡng đêm.',
    caution: 'Ôi rất nhanh, mùi tanh khi hỏng. Mua chai nhỏ, để tủ lạnh, dùng trong vài tháng.' },
  { id: 'ing_cannabis_sativa_seed_oil', name: 'Dầu hạt gai dầu', inci: 'Cannabis Sativa Seed Oil', kind: 'dầu',
    fat: { oleic: 12, linoleic: 56, linolenic: 20, sat: 10, other: 2 },
    iodine: [150, 167], keep: 'mau ôi', months: [3, 6], feel: 'nhẹ', chill: true,
    how: 'Tỉ lệ omega-6 và omega-3 cân, hợp da dầu và da viêm.',
    caution: 'Màu xanh, mùi cỏ, ôi nhanh.' },
  { id: 'ing_kukui_oil', name: 'Dầu hạt lai (kukui)', inci: 'Aleurites Moluccanus Seed Oil', kind: 'dầu',
    fat: { oleic: 20, linoleic: 42, linolenic: 29, sat: 9, other: 0 },
    iodine: [160, 175], keep: 'mau ôi', months: [3, 6], feel: 'nhẹ', chill: true,
    how: 'Thấm rất nhanh, truyền thống dùng cho da cháy nắng và da khô.' },
  { id: 'ing_plukenetia_volubilis_seed_oil', name: 'Dầu sacha inchi', inci: 'Plukenetia Volubilis Seed Oil', kind: 'dầu',
    fat: { oleic: 9, linoleic: 34, linolenic: 48, sat: 8, other: 1 }, special: 'Gần một nửa là axit alpha-linolenic, cao nhất trong các dầu nền thông dụng.',
    iodine: [190, 200], keep: 'mau ôi', months: [3, 6], feel: 'nhẹ', chill: true,
    how: 'Dùng ít, 1–5%, như phần bổ sung omega-3 cho dầu dưỡng.',
    caution: 'Ôi nhanh nhất bảng này: luôn để tủ lạnh và thêm vitamin E.' },
  { id: 'ing_punica_granatum_seed_oil', name: 'Dầu hạt lựu', inci: 'Punica Granatum Seed Oil', kind: 'dầu',
    fat: { oleic: 6, linoleic: 7, linolenic: 0, sat: 5, other: 82 }, special: 'Khoảng 80% axit punicic, một omega-5 có ba nối đôi liền nhau.',
    iodine: [180, 200], keep: 'mau ôi', months: [6, 12], feel: 'vừa',
    how: 'Đắt nên thường dùng 1–5% cho da khô và da lớn tuổi.',
    caution: 'Nhiều nối đôi, cần đóng chai tối và thêm chất chống oxy hoá.' },

  // --- Bơ thực vật ---
  { id: 'ing_shea', name: 'Bơ hạt mỡ (shea)', inci: 'Butyrospermum Parkii Butter', kind: 'bơ',
    fat: { oleic: 48, linoleic: 6, linolenic: 0, sat: 44, other: 2 }, special: '5–10% phần không xà phòng hoá, nguồn gốc của phần lớn tác dụng làm dịu.',
    iodine: [55, 71], keep: 'vừa', months: [18, 24], feel: 'nặng',
    how: 'Bơ phổ thông nhất, làm mềm da rất khô, nứt gót, khuỷu tay.',
    caution: 'Dễ bị hạt sạn nếu làm nguội chậm: đun chảy rồi làm lạnh nhanh.' },
  { id: 'ing_cocoa_butter', name: 'Bơ ca cao', inci: 'Theobroma Cacao Seed Butter', kind: 'bơ',
    fat: { oleic: 35, linoleic: 3, linolenic: 0, sat: 60, other: 2 },
    iodine: [33, 42], keep: 'bền', months: [24, 36], feel: 'nặng',
    how: 'Cứng, tạo màng giữ ẩm; hợp son dưỡng, thanh dưỡng thể và kem mùa lạnh.',
    caution: 'Dễ gây bít tắc trên da mặt; mùi sô cô la khó át.' },
  { id: 'ing_mango_butter', name: 'Bơ xoài', inci: 'Mangifera Indica Seed Butter', kind: 'bơ',
    fat: { oleic: 45, linoleic: 5, linolenic: 0, sat: 48, other: 2 },
    iodine: [40, 51], keep: 'bền', months: [18, 24], feel: 'vừa',
    how: 'Ít mùi, mịn hơn bơ shea, hợp kem dưỡng mặt và thể.' },
  { id: 'ing_murumuru_butter', name: 'Bơ murumuru', inci: 'Astrocaryum Murumuru Seed Butter', kind: 'bơ',
    fat: { oleic: 10, linoleic: 3, linolenic: 0, sat: 85, other: 2 }, special: 'Nhiều axit lauric và myristic như dầu dừa.',
    iodine: [10, 16], keep: 'bền', months: [24, 36], feel: 'vừa',
    how: 'Tan ngay ở nhiệt độ da, cho lớp màng mượt; rất hợp tóc xoăn và dưỡng môi.' },
  { id: 'ing_cupuacu_butter', name: 'Bơ cupuaçu', inci: 'Theobroma Grandiflorum Seed Butter', kind: 'bơ',
    fat: { oleic: 38, linoleic: 4, linolenic: 0, sat: 55, other: 3 }, special: 'Hút và giữ nước tốt hơn phần lớn bơ khác.',
    iodine: [40, 48], keep: 'bền', months: [18, 24], feel: 'vừa',
    how: 'Thay thế lanolin cho công thức thuần chay; hợp son và kem dưỡng ẩm sâu.' },
  { id: 'ing_garcinia_indica_seed_butter', name: 'Bơ kokum', inci: 'Garcinia Indica Seed Butter', kind: 'bơ',
    fat: { oleic: 38, linoleic: 2, linolenic: 0, sat: 58, other: 2 }, special: 'Rất nhiều axit stearic, điểm chảy 34–40 °C.',
    iodine: [34, 40], keep: 'bền', months: [24, 36], feel: 'vừa',
    how: 'Bơ cứng nhưng không bết, giúp thanh dưỡng và son giữ dáng ở xứ nóng.' },
]

export const OIL_BY_ID: Record<string, CarrierOil> = Object.fromEntries(OILS.map((o) => [o.id, o]))

/** Chất chống oxy hoá và cách cất giữ để dầu lâu hỏng */
export const KEEPERS: { name: string; inci: string; pct: string; note: string }[] = [
  { name: 'Vitamin E (hỗn hợp tocopherol)', inci: 'Tocopherol', pct: '0,2–0,5%', note: 'Thêm vào pha dầu khi đã nguội dưới 40 °C. Nhiều hơn 1% có thể phản tác dụng.' },
  { name: 'Chiết xuất hương thảo', inci: 'Rosmarinus Officinalis Leaf Extract', pct: '0,1–0,5%', note: 'Giữ dầu lâu hỏng, nhưng có màu và mùi riêng.' },
  { name: 'Natri phytat', inci: 'Sodium Phytate', pct: '0,1–0,2%', note: 'Tạo phức với sắt và đồng, hai kim loại khơi mào phản ứng ôi. Cho vào pha nước.' },
  { name: 'Axit ascorbic palmitat', inci: 'Ascorbyl Palmitate', pct: '0,05–0,1%', note: 'Hợp lực với vitamin E; cần hoà nóng vào dầu.' },
]

export const STORAGE: string[] = [
  'Mua chai nhỏ vừa đủ dùng trong một quý, nhất là với dầu mau ôi.',
  'Chai thuỷ tinh tối màu hoặc nhựa đục, đậy kín, để chỗ mát tránh nắng. Dầu mau ôi để ngăn mát tủ lạnh.',
  'Ghi ngày mở nắp lên chai; sau khi mở, hạn thực tế ngắn hơn hạn in trên nhãn.',
  'Đun dầu càng ít càng tốt: cho dầu mau ôi và vitamin E vào lúc nguội.',
  'Ngửi trước khi dùng. Mùi chua, ngái, tanh hay giống sơn dầu là đã ôi, không nên dùng tiếp dù còn hạn.',
]

const r1 = (x: number) => Math.round(x * 10) / 10

export type BlendResult = {
  /** Tổng phần trăm pha dầu được tính */
  pct: number
  fat: Fat
  /** Chỉ số iod trung bình theo trọng số */
  iodine: number
  /** Hạn ngắn nhất trong các dầu đã chọn */
  months: number | null
  /** Dầu quyết định hạn đó */
  limiting: CarrierOil | null
  feel: Feel | null
  notes: string[]
  missing: string[]
}

/** Gộp một pha dầu: thành phần axit béo, chỉ số iod, hạn ngắn nhất và lời khuyên */
export function blendProfile(items: { id: string; pct: number }[]): BlendResult {
  const known = items.filter((i) => OIL_BY_ID[i.id] && i.pct > 0)
  const missing = items.filter((i) => !OIL_BY_ID[i.id]).map((i) => i.id)
  const pct = known.reduce((s, i) => s + i.pct, 0)
  const fat: Fat = { oleic: 0, linoleic: 0, linolenic: 0, sat: 0, other: 0 }
  let iodine = 0
  let limiting: CarrierOil | null = null
  let feelScore = 0
  for (const i of known) {
    const o = OIL_BY_ID[i.id]
    const w = i.pct / pct
    for (const k of Object.keys(fat) as (keyof Fat)[]) fat[k] += o.fat[k] * w
    iodine += o.iodine[0] * w * 0.5 + o.iodine[1] * w * 0.5
    feelScore += (o.feel === 'nhẹ' ? 0 : o.feel === 'vừa' ? 1 : 2) * w
    if (!limiting || o.months[0] < limiting.months[0]) limiting = o
  }
  for (const k of Object.keys(fat) as (keyof Fat)[]) fat[k] = r1(fat[k])
  const notes: string[] = []
  if (!known.length) return { pct: 0, fat, iodine: 0, months: null, limiting: null, feel: null, notes, missing }
  const risky = known.map((i) => OIL_BY_ID[i.id]).filter((o) => o.keep === 'mau ôi')
  if (risky.length)
    notes.push(`Pha dầu có ${risky.map((o) => o.name.toLowerCase()).join(', ')} thuộc nhóm mau ôi. Thêm vitamin E 0,2–0,5%, natri phytat trong pha nước, đóng chai tối và giữ mát.`)
  if (iodine >= 130) notes.push('Chỉ số iod trung bình rất cao: mẻ này nên làm nhỏ và dùng trong vài tháng.')
  else if (iodine >= 100) notes.push('Chỉ số iod trung bình ở mức vừa: giữ nơi mát và dùng trong hạn của dầu ngắn hạn nhất.')
  if (fat.linoleic >= 40) notes.push('Nhiều axit linoleic: hợp da dầu và da mụn, vốn thường thiếu axit này trong bã nhờn.')
  if (fat.sat >= 50) notes.push('Phần lớn là axit béo no: pha dầu đặc, giữ ẩm mạnh nhưng dễ bết và dễ gây bít tắc trên da mặt.')
  if (limiting) notes.push(`Hạn của pha dầu lấy theo ${limiting.name.toLowerCase()}: khoảng ${limiting.months[0]}–${limiting.months[1]} tháng khi chưa mở nắp.`)
  const feel: Feel = feelScore < 0.67 ? 'nhẹ' : feelScore < 1.34 ? 'vừa' : 'nặng'
  return { pct: r1(pct), fat, iodine: r1(iodine), months: limiting ? limiting.months[0] : null, limiting, feel, notes, missing }
}

/** Gợi ý dầu theo cảm giác mong muốn và yêu cầu độ bền, xếp dầu bền lên trước */
export function pickOils(opts: { feel?: Feel; keep?: Keep } = {}): CarrierOil[] {
  const order: Record<Keep, number> = { 'bền': 0, 'vừa': 1, 'mau ôi': 2 }
  return OILS
    .filter((o) => (!opts.feel || o.feel === opts.feel) && (!opts.keep || o.keep === opts.keep))
    .sort((a, b) => order[a.keep] - order[b.keep] || b.months[1] - a.months[1])
}
