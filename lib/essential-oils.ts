/**
 * Tinh dầu và hương liệu: mức dùng an toàn trên da, chuyện quang độc, và chất gây dị ứng phải ghi nhãn.
 *
 *  - `maxSkin` là mức tối đa của riêng tinh dầu đó trong sản phẩm bôi lưu, theo giới hạn IFRA hoặc theo
 *    tài liệu an toàn tinh dầu phổ thông. `null` nghĩa là không có giới hạn riêng, cứ theo mức chung.
 *  - `photo` là giới hạn vì quang độc: tinh dầu ép lạnh từ vỏ cam chanh chứa furocoumarin, dính lên da rồi
 *    ra nắng thì cháy nắng thành vệt và để lại vết thâm lâu. Giới hạn này chỉ áp cho sản phẩm bôi lưu;
 *    sản phẩm rửa trôi coi như không đáng lo.
 *  - `parts` là phần trăm điển hình của từng chất gây dị ứng trong tinh dầu. Nhân với lượng tinh dầu trong
 *    công thức là ra nồng độ chất đó trong thành phẩm, để biết có phải ghi riêng lên nhãn hay không.
 *    Ngưỡng ghi nhãn của EU là 0,001% với sản phẩm bôi lưu và 0,01% với sản phẩm rửa trôi.
 *  - Lô tinh dầu khác nhau thì thành phần khác nhau, nên `parts` là khoảng điển hình, không phải số đo lô bạn mua.
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-essential-oils.mts).
 */

export type Use = 'bôi lưu' | 'rửa trôi'
/** Ngưỡng phải ghi riêng chất gây dị ứng lên nhãn, theo quy định EU */
export const LABEL_THRESHOLD: Record<Use, number> = { 'bôi lưu': 0.001, 'rửa trôi': 0.01 }
/** Mức tổng tinh dầu thường dùng, tính trên thành phẩm */
export const CAPS: { key: string; label: string; use: Use; max: number; note: string }[] = [
  { key: 'mat', label: 'Sản phẩm cho mặt, bôi lưu', use: 'bôi lưu', max: 0.5, note: 'Da mặt mỏng và hay tiếp xúc nắng, nên để tổng tinh dầu thấp.' },
  { key: 'than', label: 'Sản phẩm cho thân, bôi lưu', use: 'bôi lưu', max: 1.5, note: 'Kem thân và dầu massage chịu được mức cao hơn kem mặt.' },
  { key: 'rua', label: 'Sản phẩm rửa trôi', use: 'rửa trôi', max: 3, note: 'Tiếp xúc ngắn rồi rửa đi nên mức cho phép cao hơn.' },
  { key: 'be', label: 'Sản phẩm cho trẻ dưới 3 tuổi', use: 'bôi lưu', max: 0.2, note: 'Tốt nhất là không dùng tinh dầu. Nếu dùng thì tránh hẳn nhóm bạc hà và khuynh diệp.' },
]

export type Allergen =
  | 'limonene' | 'linalool' | 'citral' | 'geraniol' | 'citronellol' | 'eugenol' | 'isoeugenol'
  | 'benzyl_benzoate' | 'benzyl_salicylate' | 'farnesol' | 'cinnamal' | 'linalyl_acetate' | 'beta_caryophyllene'
export const ALLERGEN_VI: Record<Allergen, string> = {
  limonene: 'Limonene', linalool: 'Linalool', citral: 'Citral', geraniol: 'Geraniol', citronellol: 'Citronellol',
  eugenol: 'Eugenol', isoeugenol: 'Isoeugenol', benzyl_benzoate: 'Benzyl benzoate', benzyl_salicylate: 'Benzyl salicylate',
  farnesol: 'Farnesol', cinnamal: 'Cinnamal', linalyl_acetate: 'Linalyl acetate', beta_caryophyllene: 'Beta-caryophyllene',
}

/** 0: tránh cho trẻ dưới 3 tuổi, 1: thận trọng, 2: dùng được ở liều thấp */
export type Kids = 0 | 1 | 2
export const KIDS_VI: Record<Kids, string> = { 0: 'tránh cho trẻ nhỏ', 1: 'thận trọng', 2: 'dùng được' }
/** 0: rất mau oxy hoá, 1: trung bình, 2: bền */
export type Oxid = 0 | 1 | 2
export const OXID_VI: Record<Oxid, string> = { 0: 'mau oxy hoá', 1: 'trung bình', 2: 'bền' }

export type EssentialOil = {
  id: string
  name: string
  inci: string
  /** mức tối đa của riêng tinh dầu này trong sản phẩm bôi lưu, null nếu không có giới hạn riêng */
  maxSkin: number | null
  /** giới hạn vì quang độc trong sản phẩm bôi lưu, null nếu không quang độc */
  photo: number | null
  /** nguồn con số: IFRA hoặc tài liệu an toàn tinh dầu phổ thông */
  src: 'IFRA' | 'tài liệu an toàn tinh dầu' | null
  parts: Partial<Record<Allergen, number>>
  kids: Kids
  oxid: Oxid
  /** hạn dùng sau khi mở nắp, tính bằng tháng */
  months: number
  note: string
  caution?: string
}

export const ESSENTIAL_OILS: EssentialOil[] = [
  // --- Vỏ cam chanh ép lạnh: nhóm quang độc ---
  {
    id: 'ing_citrus_aurantium_bergamia_peel_oil_expressed', name: 'Cam bergamot ép lạnh', inci: 'Citrus Aurantium Bergamia Peel Oil Expressed',
    maxSkin: 0.4, photo: 0.4, src: 'IFRA', parts: { limonene: 35, linalool: 12, linalyl_acetate: 30 }, kids: 1, oxid: 0, months: 12,
    note: 'Mùi dễ chịu nhất nhóm cam chanh, nhưng cũng quang độc mạnh nhất.',
    caution: 'Trên 0,4% trong sản phẩm bôi lưu là có thể gây cháy nắng thành vệt. Bản đã tách furocoumarin, ghi là FCF hoặc bergapten-free, thì không bị giới hạn này.',
  },
  {
    id: 'ing_citrus_limon_peel_oil_expressed', name: 'Chanh vàng ép lạnh', inci: 'Citrus Limon Peel Oil Expressed',
    maxSkin: 2, photo: 2, src: 'tài liệu an toàn tinh dầu', parts: { limonene: 65, citral: 3 }, kids: 1, oxid: 0, months: 12,
    note: 'Mùi tươi, hay dùng cho sản phẩm làm sạch.',
    caution: 'Quang độc trên 2% trong sản phẩm bôi lưu. Bản cất hơi nước thì không quang độc.',
  },
  {
    id: 'ing_citrus_aurantifolia_peel_oil_expressed', name: 'Chanh xanh ép lạnh', inci: 'Citrus Aurantifolia Peel Oil Expressed',
    maxSkin: 0.7, photo: 0.7, src: 'tài liệu an toàn tinh dầu', parts: { limonene: 50, citral: 2 }, kids: 1, oxid: 0, months: 12,
    note: 'Quang độc mạnh gần bằng bergamot.',
    caution: 'Quang độc: giữ dưới 0,7% trong sản phẩm bôi lưu, hoặc dùng bản cất hơi nước.',
  },
  {
    id: 'ing_citrus_paradisi_peel_oil_expressed', name: 'Bưởi chùm ép lạnh', inci: 'Citrus Paradisi Peel Oil Expressed',
    maxSkin: 4, photo: 4, src: 'tài liệu an toàn tinh dầu', parts: { limonene: 90 }, kids: 1, oxid: 0, months: 12,
    note: 'Quang độc nhẹ nhất nhóm ép lạnh.',
    caution: 'Quang độc nhẹ, giữ dưới 4% trong sản phẩm bôi lưu. Limonene rất cao nên oxy hoá nhanh, dầu cũ gây kích ứng rõ hơn dầu mới.',
  },
  {
    id: 'ing_citrus_aurantium_amara_peel_oil', name: 'Cam đắng ép lạnh', inci: 'Citrus Aurantium Amara Peel Oil',
    maxSkin: 1.25, photo: 1.25, src: 'tài liệu an toàn tinh dầu', parts: { limonene: 92 }, kids: 1, oxid: 0, months: 12,
    note: 'Mùi cam đậm hơn cam ngọt.',
    caution: 'Quang độc trên 1,25% trong sản phẩm bôi lưu, da sẽ cháy nắng thành vệt nếu ra nắng ngay sau khi bôi.',
  },
  {
    id: 'ing_citrus_reticulata_peel_oil', name: 'Quýt', inci: 'Citrus Reticulata Peel Oil',
    maxSkin: null, photo: null, src: null, parts: { limonene: 70 }, kids: 2, oxid: 0, months: 12,
    note: 'Lượng furocoumarin quá nhỏ nên không tính là quang độc. Mùi dịu, hợp sản phẩm cho trẻ em.',
  },
  {
    id: 'ing_sweet_orange_oil', name: 'Cam ngọt', inci: 'Citrus Aurantium Dulcis Peel Oil',
    maxSkin: null, photo: null, src: null, parts: { limonene: 92, linalool: 0.5, citral: 0.5 }, kids: 2, oxid: 0, months: 12,
    note: 'Không quang độc, rẻ và dễ ưa, là tinh dầu hay dùng nhất cho sản phẩm tắm gội.',
    caution: 'Limonene gần như toàn phần nên mau oxy hoá, giữ lạnh và dùng trong một năm.',
  },
  // --- Nhóm phenol: thơm mạnh, giới hạn rất thấp ---
  {
    id: 'ing_cinnamomum_zeylanicum_bark_oil', name: 'Quế vỏ', inci: 'Cinnamomum Zeylanicum Bark Oil',
    maxSkin: 0.07, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { cinnamal: 65, eugenol: 8, linalool: 3 }, kids: 0, oxid: 1, months: 24,
    note: 'Giới hạn thấp nhất trong các tinh dầu thông dụng.',
    caution: 'Cinnamal gây dị ứng tiếp xúc mạnh. Trên 0,07% trong sản phẩm bôi lưu là rát và dễ gây mẫn cảm lâu dài.',
  },
  {
    id: 'ing_cinnamomum_zeylanicum_leaf_oil', name: 'Quế lá', inci: 'Cinnamomum Zeylanicum Leaf Oil',
    maxSkin: 0.6, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { eugenol: 75 }, kids: 0, oxid: 1, months: 24,
    note: 'Chủ yếu là eugenol nên dịu hơn quế vỏ nhiều, mùi gần đinh hương.',
    caution: 'Vẫn là nhóm phenol, không dùng cho trẻ nhỏ và không bôi lên da mặt.',
  },
  {
    id: 'ing_eugenia_caryophyllus_flower_oil', name: 'Đinh hương', inci: 'Eugenia Caryophyllus Flower Oil',
    maxSkin: 0.5, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { eugenol: 80, beta_caryophyllene: 10 }, kids: 0, oxid: 1, months: 24,
    note: 'Mùi ấm, hay dùng cho sản phẩm mùa lạnh và kem xoa bóp.',
    caution: 'Eugenol đậm đặc ăn mòn niêm mạc. Giữ dưới 0,5% và không dùng cho trẻ dưới 3 tuổi.',
  },
  {
    id: 'ing_origanum_vulgare_leaf_oil', name: 'Kinh giới cay (oregano)', inci: 'Origanum Vulgare Leaf Oil',
    maxSkin: 1.1, photo: null, src: 'tài liệu an toàn tinh dầu', parts: {}, kids: 0, oxid: 1, months: 24,
    note: 'Giàu carvacrol, hay được nhắc tới vì khả năng kháng khuẩn.',
    caution: 'Carvacrol làm bỏng rát da ở nồng độ cao. Không phải chất bảo quản thay thế được hệ bảo quản thật.',
  },
  {
    id: 'ing_thymus_vulgaris_leaf_oil', name: 'Húng tây (thyme)', inci: 'Thymus Vulgaris Leaf Oil',
    maxSkin: 1.3, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { linalool: 5 }, kids: 0, oxid: 1, months: 24,
    note: 'Bản giàu thymol rát hơn bản giàu linalool, xem kỹ nhãn ghi loại hoá học nào.',
    caution: 'Nhóm phenol, tránh cho trẻ nhỏ và da mặt.',
  },
  // --- Nhóm citral và geraniol ---
  {
    id: 'ing_cymbopogon_flexuosus_oil', name: 'Sả chanh', inci: 'Cymbopogon Flexuosus Oil',
    maxSkin: 0.7, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { citral: 75, geraniol: 4, limonene: 2 }, kids: 1, oxid: 1, months: 18,
    note: 'Mùi sả quen thuộc, hay dùng cho xịt phòng và sản phẩm đuổi muỗi.',
    caution: 'Citral rất cao nên dễ gây mẫn cảm, giữ dưới 0,7% trong sản phẩm bôi lưu.',
  },
  {
    id: 'ing_litsea_oil', name: 'Màng tang (litsea)', inci: 'Litsea Cubeba Fruit Oil',
    maxSkin: 0.8, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { citral: 70, limonene: 10, geraniol: 2, linalool: 1 }, kids: 1, oxid: 1, months: 18,
    note: 'Mùi chanh ngọt, bền hơn tinh dầu chanh ép lạnh và không quang độc.',
    caution: 'Cũng giàu citral nên có giới hạn thấp.',
  },
  {
    id: 'ing_palmarosa_oil', name: 'Sả hoa hồng (palmarosa)', inci: 'Cymbopogon Martini Oil',
    maxSkin: null, photo: null, src: null, parts: { geraniol: 75, linalool: 3 }, kids: 2, oxid: 1, months: 24,
    note: 'Mùi hoa hồng nhẹ, giá mềm, hay thay hoa hồng thật trong công thức.',
    caution: 'Geraniol rất cao nên gần như chắc chắn phải ghi riêng lên nhãn.',
  },
  {
    id: 'ing_geranium_oil', name: 'Phong lữ', inci: 'Pelargonium Graveolens Flower Oil',
    maxSkin: null, photo: null, src: null, parts: { citronellol: 30, geraniol: 15, linalool: 5 }, kids: 2, oxid: 1, months: 24,
    note: 'Mùi hoa tươi, cân bằng, hợp cho kem dưỡng và nước hoa hồng.',
  },
  // --- Nhóm bạc hà và khuynh diệp: vấn đề nằm ở trẻ nhỏ ---
  {
    id: 'ing_mentha_piperita_oil', name: 'Bạc hà cay (peppermint)', inci: 'Mentha Piperita Oil',
    maxSkin: 5.4, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { limonene: 2 }, kids: 0, oxid: 2, months: 36,
    note: 'Cảm giác mát rõ, hay dùng cho dầu gội và kem xoa bóp.',
    caution: 'Menthol có thể làm trẻ nhỏ ngưng thở phản xạ. Không dùng cho trẻ dưới 3 tuổi, nhất là vùng mặt và mũi.',
  },
  {
    id: 'ing_cornmint_oil', name: 'Bạc hà Á (cornmint)', inci: 'Mentha Arvensis Leaf Oil',
    maxSkin: 5.4, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { limonene: 2 }, kids: 0, oxid: 2, months: 36,
    note: 'Nhiều menthol hơn bạc hà cay, giá rẻ hơn, mùi gắt hơn.',
    caution: 'Cùng cảnh báo với bạc hà cay về trẻ nhỏ.',
  },
  {
    id: 'ing_spearmint_oil', name: 'Bạc hà lục (spearmint)', inci: 'Mentha Viridis Leaf Oil',
    maxSkin: null, photo: null, src: null, parts: { limonene: 15 }, kids: 1, oxid: 2, months: 36,
    note: 'Không có menthol nên dịu hơn hai loại trên, mùi kẹo cao su.',
  },
  {
    id: 'ing_eucalyptus_oil', name: 'Khuynh diệp', inci: 'Eucalyptus Globulus Leaf/Twig Oil',
    maxSkin: 20, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { limonene: 8 }, kids: 0, oxid: 1, months: 24,
    note: 'Mức dùng trên da khá rộng, nhưng vấn đề nằm ở đường hô hấp của trẻ.',
    caution: '1,8-cineole gây co thắt đường thở ở trẻ nhỏ. Không dùng cho trẻ dưới 3 tuổi và không xông gần mặt trẻ.',
  },
  {
    id: 'ing_rosemary_oil', name: 'Hương thảo', inci: 'Rosmarinus Officinalis Leaf Oil',
    maxSkin: null, photo: null, src: null, parts: { limonene: 5, linalool: 2 }, kids: 0, oxid: 1, months: 24,
    note: 'Hay dùng cho sản phẩm da đầu và tóc.',
    caution: 'Bản giàu long não không dùng cho trẻ nhỏ và người có tiền sử co giật.',
  },
  // --- Nhóm dịu, dùng được rộng ---
  {
    id: 'ing_lavender_oil', name: 'Oải hương', inci: 'Lavandula Angustifolia Oil',
    maxSkin: null, photo: null, src: null, parts: { linalool: 35, limonene: 1 }, kids: 2, oxid: 1, months: 24,
    note: 'Tinh dầu dễ dùng nhất, hợp hầu hết sản phẩm.',
    caution: 'Linalool oxy hoá thành chất gây dị ứng, nên giữ chai kín và mát.',
  },
  {
    id: 'ing_tea_tree_oil', name: 'Tràm trà', inci: 'Melaleuca Alternifolia Leaf Oil',
    maxSkin: null, photo: null, src: null, parts: { limonene: 1, linalool: 1 }, kids: 1, oxid: 0, months: 12,
    note: 'Hay dùng cho sản phẩm chấm mụn ở mức 1–5%.',
    caution: 'Oxy hoá rất nhanh, dầu cũ gây viêm da tiếp xúc rõ rệt. Mua chai nhỏ, giữ lạnh, bỏ sau một năm.',
  },
  {
    id: 'ing_ylang_ylang_oil', name: 'Ngọc lan tây (ylang ylang)', inci: 'Cananga Odorata Flower Oil',
    maxSkin: 0.8, photo: null, src: 'IFRA', parts: { linalool: 10, benzyl_benzoate: 7, benzyl_salicylate: 2, geraniol: 1, farnesol: 1, isoeugenol: 0.1 }, kids: 1, oxid: 1, months: 24,
    note: 'Mùi hoa đậm, chỉ cần rất ít là đủ.',
    caution: 'Chứa isoeugenol nên có giới hạn riêng. Nhiều người thấy nhức đầu khi dùng đậm.',
  },
  {
    id: 'ing_rose_oil', name: 'Hoa hồng', inci: 'Rosa Centifolia Flower Oil',
    maxSkin: null, photo: null, src: null, parts: { citronellol: 35, geraniol: 15, linalool: 1.5, eugenol: 1, farnesol: 1 }, kids: 2, oxid: 2, months: 36,
    note: 'Đắt nhất trong nhóm, chỉ dùng 0,01–0,05% là đủ mùi.',
    caution: 'Hàng pha trộn rất phổ biến, nên mua nơi có phiếu phân tích thành phần.',
  },
  {
    id: 'ing_neroli_oil', name: 'Hoa cam (neroli)', inci: 'Citrus Aurantium Amara Flower Oil',
    maxSkin: null, photo: null, src: null, parts: { linalool: 35, limonene: 15, geraniol: 1, farnesol: 0.5 }, kids: 2, oxid: 1, months: 24,
    note: 'Cất từ hoa nên không quang độc, khác hẳn tinh dầu vỏ cam đắng.',
  },
  {
    id: 'ing_roman_chamomile_oil', name: 'Cúc La Mã', inci: 'Anthemis Nobilis Flower Oil',
    maxSkin: null, photo: null, src: null, parts: {}, kids: 2, oxid: 1, months: 24,
    note: 'Dịu, hay dùng cho sản phẩm da nhạy cảm và sản phẩm trước khi ngủ.',
    caution: 'Người dị ứng họ cúc nên thử trên một vùng da nhỏ trước.',
  },
  {
    id: 'ing_chamomilla_recutita_flower_oil', name: 'Cúc Đức', inci: 'Chamomilla Recutita Flower Oil',
    maxSkin: null, photo: null, src: null, parts: {}, kids: 2, oxid: 1, months: 24,
    note: 'Màu xanh đậm vì chứa chamazulene, nhuộm màu sản phẩm rất rõ.',
    caution: 'Cũng thuộc họ cúc như cúc La Mã.',
  },
  {
    id: 'ing_boswellia_carterii_oil', name: 'Nhũ hương (frankincense)', inci: 'Boswellia Carterii Oil',
    maxSkin: null, photo: null, src: null, parts: { limonene: 10 }, kids: 2, oxid: 1, months: 24,
    note: 'Mùi gỗ nhựa, hay dùng cho sản phẩm dưỡng da trưởng thành.',
  },
  {
    id: 'ing_pogostemon_cablin_oil', name: 'Hoắc hương (patchouli)', inci: 'Pogostemon Cablin Oil',
    maxSkin: null, photo: null, src: null, parts: {}, kids: 2, oxid: 2, months: 60,
    note: 'Càng để lâu mùi càng êm, là một trong số ít tinh dầu không ngại tuổi.',
  },
  {
    id: 'ing_vetiveria_zizanoides_root_oil', name: 'Hương bài (vetiver)', inci: 'Vetiveria Zizanoides Root Oil',
    maxSkin: null, photo: null, src: null, parts: {}, kids: 2, oxid: 2, months: 60,
    note: 'Đặc như mật, mùi đất, dùng làm chất giữ mùi cho các tinh dầu bay nhanh.',
  },
  {
    id: 'ing_cedarwood_oil', name: 'Tuyết tùng', inci: 'Cedrus Atlantica Bark Oil',
    maxSkin: null, photo: null, src: null, parts: {}, kids: 1, oxid: 2, months: 36,
    note: 'Mùi gỗ khô, hợp cho sản phẩm nam giới và sản phẩm cho tóc.',
  },
  {
    id: 'ing_zingiber_officinale_root_oil', name: 'Gừng', inci: 'Zingiber Officinale Root Oil',
    maxSkin: null, photo: null, src: null, parts: { limonene: 5 }, kids: 1, oxid: 1, months: 24,
    note: 'Ấm, hay dùng cho dầu xoa bóp. Không quang độc dù là nhóm cay.',
  },
  {
    id: 'ing_ocimum_basilicum_oil', name: 'Húng quế', inci: 'Ocimum Basilicum Oil',
    maxSkin: 3.3, photo: null, src: 'tài liệu an toàn tinh dầu', parts: { linalool: 50, eugenol: 2 }, kids: 0, oxid: 1, months: 24,
    note: 'Bản giàu linalool dịu hơn bản giàu estragole nhiều.',
    caution: 'Bản giàu estragole có giới hạn thấp hơn hẳn, hỏi rõ nhà cung cấp loại hoá học nào.',
  },
]

export const EO_BY_ID: Record<string, EssentialOil> = Object.fromEntries(ESSENTIAL_OILS.map((e) => [e.id, e]))

const r3 = (x: number) => Math.round(x * 1000) / 1000
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: x < 0.01 ? 4 : 2 })

/** Tổng lượng tinh dầu trong công thức */
export function totalEo(rows: { id: string; pct: number }[]): number {
  return r3(rows.reduce((s, r) => s + (EO_BY_ID[r.id] ? r.pct : 0), 0))
}

export type LabelItem = { allergen: Allergen; name: string; pct: number; from: string[] }

/**
 * Những chất gây dị ứng phải ghi riêng lên nhãn với công thức này.
 * Cộng dồn từng chất qua mọi tinh dầu, rồi so với ngưỡng của loại sản phẩm.
 */
export function allergensToLabel(rows: { id: string; pct: number }[], use: Use): LabelItem[] {
  const sum = new Map<Allergen, { pct: number; from: string[] }>()
  for (const r of rows) {
    const eo = EO_BY_ID[r.id]
    if (!eo) continue
    for (const [k, share] of Object.entries(eo.parts) as [Allergen, number][]) {
      const cur = sum.get(k) ?? { pct: 0, from: [] }
      cur.pct += (r.pct * share) / 100
      if (!cur.from.includes(eo.name)) cur.from.push(eo.name)
      sum.set(k, cur)
    }
  }
  const limit = LABEL_THRESHOLD[use]
  return [...sum.entries()]
    .filter(([, v]) => v.pct >= limit)
    .map(([k, v]) => ({ allergen: k, name: ALLERGEN_VI[k], pct: r3(v.pct), from: v.from }))
    .sort((a, b) => b.pct - a.pct)
}

export type Issue = { id: string; title: string; why: string; fix: string }

/**
 * Soi phần tinh dầu của công thức: vượt mức riêng của một tinh dầu, quang độc trong sản phẩm bôi lưu,
 * tổng tinh dầu vượt mức thường dùng, và tinh dầu không hợp với trẻ nhỏ.
 */
export function eoIssues(
  rows: { id: string; pct: number }[],
  opts: { use?: Use; cap?: number | null; forKids?: boolean } = {},
): Issue[] {
  const { use = 'bôi lưu', cap = null, forKids = false } = opts
  const out: Issue[] = []
  const used = rows.filter((r) => EO_BY_ID[r.id])
  if (!used.length) return out
  const leaveOn = use === 'bôi lưu'

  for (const r of used) {
    const eo = EO_BY_ID[r.id]
    if (leaveOn && eo.photo != null && r.pct > eo.photo)
      out.push({
        id: `photo-${eo.id}`,
        title: `${eo.name} ${vn(r.pct)}% vượt mức quang độc`,
        why: `Tinh dầu ép lạnh từ vỏ cam chanh chứa furocoumarin. Dính trên da rồi ra nắng trong vài giờ sau đó thì da cháy thành vệt và để lại vết thâm rất lâu mới hết. Mức an toàn cho sản phẩm bôi lưu là ${vn(eo.photo)}%.`,
        fix: `Giảm về ${vn(eo.photo)}%, đổi sang bản cất hơi nước hoặc bản đã tách furocoumarin, hoặc chuyển công thức thành sản phẩm rửa trôi.`,
      })
    else if (leaveOn && eo.maxSkin != null && eo.photo == null && r.pct > eo.maxSkin)
      out.push({
        id: `max-${eo.id}`,
        title: `${eo.name} ${vn(r.pct)}% vượt mức dùng trên da`,
        why: `Mức tối đa thường dùng của tinh dầu này trong sản phẩm bôi lưu là ${vn(eo.maxSkin)}%, vì các chất thơm chính của nó gây kích ứng và mẫn cảm ở nồng độ cao hơn.`,
        fix: `Giảm về ${vn(eo.maxSkin)}% hoặc thấp hơn.`,
      })
    if (forKids && eo.kids === 0)
      out.push({
        id: `kids-${eo.id}`,
        title: `${eo.name} không dùng cho trẻ dưới 3 tuổi`,
        why: eo.caution ?? 'Tinh dầu này không hợp với trẻ nhỏ.',
        fix: 'Bỏ hẳn tinh dầu này khỏi công thức cho trẻ, hoặc thay bằng quýt, oải hương hay cúc La Mã ở liều rất thấp.',
      })
  }

  const total = totalEo(rows)
  const max = cap ?? (leaveOn ? 1.5 : 3)
  if (total > max)
    out.push({
      id: 'tong',
      title: `Tổng tinh dầu ${vn(total)}% cao hơn mức thường dùng`,
      why: `Với ${use === 'bôi lưu' ? 'sản phẩm bôi lưu' : 'sản phẩm rửa trôi'}, mức thường dùng là ${vn(max)}% trở xuống. Càng nhiều tinh dầu thì nguy cơ mẫn cảm càng tăng, mà mùi cũng không thơm hơn bao nhiêu.`,
      fix: `Giảm tổng tinh dầu về ${vn(max)}%, và nhớ chia đều cho các tinh dầu có giới hạn thấp.`,
    })

  return out
}

/** Lọc tinh dầu theo nhu cầu */
export function pickEssentialOils(opts: { kids?: boolean; sunSafe?: boolean; keeps?: boolean; limit?: number } = {}): EssentialOil[] {
  const { kids = false, sunSafe = false, keeps = false, limit } = opts
  let list = ESSENTIAL_OILS.filter((e) => {
    if (kids && e.kids < 2) return false
    if (sunSafe && e.photo != null) return false
    if (keeps && e.oxid < 2) return false
    return true
  })
  list = [...list].sort((a, b) => b.oxid - a.oxid || a.name.localeCompare(b.name, 'vi'))
  return limit ? list.slice(0, limit) : list
}
