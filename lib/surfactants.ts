/**
 * Hệ chất tẩy rửa: chọn và phối chất tẩy rửa cho sản phẩm làm sạch.
 *
 *  - `active` là phần trăm hoạt chất trong nguyên liệu mua về. Chất tẩy rửa lỏng thường chỉ 30% hoạt chất,
 *    nên 30 g nguyên liệu mới cho 9 g hoạt chất. Mọi khoảng `min`–`max` ở đây tính theo hoạt chất, không
 *    tính theo lượng nguyên liệu cân vào.
 *  - `phMin`–`phMax` là khoảng pH chất đó còn nguyên vẹn. Ngoài khoảng này liên kết trong phân tử bị thuỷ
 *    phân (sulfosuccinat, isethionat, este đường) hoặc chất trở về dạng axit béo không tan (glutamat,
 *    sarcosinat, xà phòng), làm sản phẩm đục, mất bọt và rát da.
 *  - Chất tẩy rửa anion kỵ chất xả cation dạng muối amoni bậc bốn: hai thứ hút nhau thành cặn không tan,
 *    mất cả độ sạch lẫn độ mượt. Polymer cation (polyquaternium, guar HTC) thì ngược lại, sinh ra để dùng
 *    chung với dầu gội anion.
 *  - `saltThick` đánh dấu chất đặc lên khi thêm muối ăn. Hệ glucosid, glutamat hay glycinat hầu như không
 *    phản ứng với muối, phải làm đặc bằng polymer (xem lib/thickeners.ts).
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-surfactants.mts).
 */

/** Điện tích của phần hoạt động */
export type Charge = 'anion' | 'lưỡng tính' | 'không ion' | 'xà phòng'
export const CHARGE_NOTE: Record<Charge, string> = {
  anion: 'Rửa mạnh, bọt nhiều, là chất chính của hầu hết sản phẩm làm sạch. Kỵ chất xả cation.',
  'lưỡng tính': 'Dùng kèm để hạ độ rát của chất anion và giúp hệ đặc lại khi thêm muối. Ít khi dùng một mình.',
  'không ion': 'Dịu nhất, hợp với da nhạy cảm và dùng chung được với chất xả cation, nhưng bọt mỏng và không đặc theo muối.',
  'xà phòng': 'Chỉ đứng được ở pH kiềm. Dưới pH 9 sẽ tách axit béo, đục và mất bọt.',
}

/** 0 thấp, 1 vừa, 2 cao */
export type Level = 0 | 1 | 2
export const LEVEL_VI: Record<Level, string> = { 0: 'thấp', 1: 'vừa', 2: 'cao' }

export type Form = 'lỏng' | 'bột' | 'vảy' | 'đặc'
export type Role = 'chính' | 'phụ'

export type Surfactant = {
  id: string
  name: string
  inci: string
  charge: Charge
  form: Form
  /** % hoạt chất trong nguyên liệu mua về */
  active: number
  /** khoảng hoạt chất nên có trong công thức, tính theo hoạt chất */
  min: number
  max: number
  phMin: number
  phMax: number
  foam: Level
  mild: Level
  /** đặc lên khi thêm muối ăn */
  saltThick: boolean
  role: Role
  how: string
  caution?: string
}

export const SURFACTANTS: Surfactant[] = [
  // --- Anion: isethionat, nhóm dịu nhất trong các chất rửa mạnh ---
  {
    id: 'ing_sci', name: 'Natri cocoyl isethionat (SCI)', inci: 'Sodium Cocoyl Isethionate', charge: 'anion', form: 'vảy',
    active: 83, min: 3, max: 20, phMin: 5, phMax: 8, foam: 2, mild: 2, saltThick: false, role: 'chính',
    how: 'Trộn vảy với một chất tẩy rửa lỏng rồi đun cách thuỷ 70–75 °C cho tan hẳn, sau đó mới hạ nhiệt và cho phần còn lại.',
    caution: 'Dạng bột mịn rất bụi, phải đeo khẩu trang khi cân. Tan rất kém trong nước lạnh nên trong sản phẩm lỏng dễ kết tinh lại thành cặn.',
  },
  {
    id: 'ing_slmi', name: 'Natri lauroyl methyl isethionat', inci: 'Sodium Lauroyl Methyl Isethionate', charge: 'anion', form: 'bột',
    active: 83, min: 3, max: 16, phMin: 5, phMax: 8, foam: 2, mild: 2, saltThick: false, role: 'chính',
    how: 'Hoà vào nước ấm 60–65 °C trước khi cho chất lưỡng tính vào. Dễ tan hơn SCI nhiều.',
    caution: 'Cũng là bột mịn, cần khẩu trang khi cân.',
  },
  {
    id: 'ing_sodium_lauroyl_isethionate', name: 'Natri lauroyl isethionat (SLI)', inci: 'Sodium Lauroyl Isethionate', charge: 'anion', form: 'bột',
    active: 83, min: 3, max: 16, phMin: 5, phMax: 8, foam: 2, mild: 2, saltThick: false, role: 'chính',
    how: 'Như SCI nhưng tan nhanh hơn, hợp cho thỏi rửa mặt và bánh rửa dạng nén.',
    caution: 'Bột mịn, cần khẩu trang khi cân.',
  },
  // --- Anion: sulfat và sulfonat, rửa mạnh và rẻ ---
  {
    id: 'ing_sles', name: 'SLES (natri laureth sulfat)', inci: 'Sodium Laureth Sulfate', charge: 'anion', form: 'lỏng',
    active: 70, min: 4, max: 14, phMin: 4, phMax: 9, foam: 2, mild: 0, saltThick: true, role: 'chính',
    how: 'Dạng 70% rất đặc, phải hoà vào nước ấm trước. Đặc lại bằng muối ăn kèm chất lưỡng tính.',
    caution: 'Rửa mạnh, dùng một mình sẽ khô và rát. Luôn ghép với chất lưỡng tính và giữ tổng hoạt chất thấp.',
  },
  {
    id: 'ing_sls', name: 'SLS (natri lauryl sulfat)', inci: 'Sodium Lauryl Sulfate', charge: 'anion', form: 'bột',
    active: 90, min: 2, max: 10, phMin: 4, phMax: 9, foam: 2, mild: 0, saltThick: true, role: 'chính',
    how: 'Hoà vào nước ấm, khuấy chậm để đỡ bọt. Hay dùng cho kem đánh răng và sản phẩm tạo bọt mạnh.',
    caution: 'Chất này được dùng làm mẫu gây kích ứng trong các phép thử da, nên tránh cho sản phẩm rửa mặt và cho trẻ nhỏ. Bột mịn bay mù khi cân, phải đeo khẩu trang.',
  },
  {
    id: 'ing_sodium_coco_sulfate', name: 'Natri coco-sulfat', inci: 'Sodium Coco-Sulfate', charge: 'anion', form: 'bột',
    active: 90, min: 2, max: 12, phMin: 4, phMax: 9, foam: 2, mild: 0, saltThick: true, role: 'chính',
    how: 'Chủ yếu cho thỏi gội và bánh rửa. Đun chảy cùng pha dầu rồi nén khuôn.',
    caution: 'Thành phần chính vẫn là lauryl sulfat chuỗi C12, không dịu hơn SLS bao nhiêu dù nhãn ghi nguồn dừa. Dạng bột cần đeo khẩu trang khi cân.',
  },
  {
    id: 'ing_aos', name: 'Natri C14-16 olefin sulfonat (AOS)', inci: 'Sodium C14-16 Olefin Sulfonate', charge: 'anion', form: 'lỏng',
    active: 38, min: 3, max: 12, phMin: 5, phMax: 11, foam: 2, mild: 0, saltThick: true, role: 'chính',
    how: 'Chịu được pH kiềm và nước cứng, hay dùng cho sữa tắm giá rẻ và sản phẩm rửa tay.',
    caution: 'Rát hơn isethionat rõ rệt, nên luôn cần chất lưỡng tính đi kèm.',
  },
  {
    id: 'ing_slsa', name: 'Natri lauryl sulfoacetat (SLSA)', inci: 'Sodium Lauryl Sulfoacetate', charge: 'anion', form: 'bột',
    active: 92, min: 2, max: 12, phMin: 4, phMax: 8, foam: 2, mild: 1, saltThick: false, role: 'chính',
    how: 'Bọt rất nhiều và nhanh, hợp cho viên sủi bồn tắm và bọt tắm cho trẻ.',
    caution: 'Bột siêu mịn, bay mù khi cân nên bắt buộc đeo khẩu trang. Trên pH 8 thì thuỷ phân.',
  },
  // --- Anion: sulfosuccinat, dịu và hay dùng cho trẻ em ---
  {
    id: 'ing_disodium_laureth_sulfosuccinate', name: 'Dinatri laureth sulfosuccinat', inci: 'Disodium Laureth Sulfosuccinate', charge: 'anion', form: 'lỏng',
    active: 32, min: 2, max: 12, phMin: 5.5, phMax: 8, foam: 1, mild: 2, saltThick: true, role: 'chính',
    how: 'Hay dùng làm chất chính cho sữa tắm trẻ em, hoặc dùng kèm để hạ độ rát của SLES.',
    caution: 'Liên kết este thuỷ phân khi pH dưới 5,5 hoặc trên 8, và khi trữ nóng trên 40 °C. Giữ pH 6–7 là chắc nhất.',
  },
  {
    id: 'ing_disodium_lauryl_sulfosuccinate', name: 'Dinatri lauryl sulfosuccinat', inci: 'Disodium Lauryl Sulfosuccinate', charge: 'anion', form: 'bột',
    active: 70, min: 2, max: 10, phMin: 5.5, phMax: 8, foam: 1, mild: 2, saltThick: false, role: 'chính',
    how: 'Hoà vào nước ấm 50–60 °C. Dạng bột tiện cho thỏi rửa mặt và bột rửa.',
    caution: 'Cùng điểm yếu thuỷ phân như bản lỏng, giữ pH 6–7. Dạng bột mịn nên cần đeo khẩu trang khi cân.',
  },
  // --- Anion: axit amin, dịu nhất nhưng kén pH ---
  {
    id: 'ing_sodium_cocoyl_glutamate', name: 'Natri cocoyl glutamat', inci: 'Sodium Cocoyl Glutamate', charge: 'anion', form: 'lỏng',
    active: 30, min: 2, max: 12, phMin: 5, phMax: 9, foam: 1, mild: 2, saltThick: false, role: 'chính',
    how: 'Chất chính cho sữa rửa mặt dịu ở pH 5,5. Làm đặc bằng polymer hoặc gôm, không phải bằng muối.',
    caution: 'Dưới pH 5 thì trở về axit béo không tan, sản phẩm đục và mất bọt.',
  },
  {
    id: 'ing_disodium_cocoyl_glutamate', name: 'Dinatri cocoyl glutamat', inci: 'Disodium Cocoyl Glutamate', charge: 'anion', form: 'lỏng',
    active: 30, min: 2, max: 10, phMin: 5.5, phMax: 9, foam: 1, mild: 2, saltThick: false, role: 'phụ',
    how: 'Dạng hai gốc natri, kiềm hơn bản một gốc, hay dùng kèm để tăng bọt cho hệ glutamat.',
    caution: 'Cần pH từ 5,5 trở lên mới trong.',
  },
  {
    id: 'ing_sodium_cocoyl_alaninate', name: 'Natri cocoyl alaninat', inci: 'Sodium Cocoyl Alaninate', charge: 'anion', form: 'lỏng',
    active: 30, min: 2, max: 10, phMin: 5, phMax: 9, foam: 1, mild: 2, saltThick: false, role: 'chính',
    how: 'Bọt mịn hơn glutamat một chút, cảm giác sau rửa nhẹ và không nhờn.',
    caution: 'Dưới pH 5 cũng tách axit béo như các chất axit amin khác.',
  },
  {
    id: 'ing_sodium_cocoyl_glycinate', name: 'Natri cocoyl glycinat', inci: 'Sodium Cocoyl Glycinate', charge: 'anion', form: 'bột',
    active: 85, min: 2, max: 12, phMin: 6, phMax: 11, foam: 2, mild: 1, saltThick: false, role: 'chính',
    how: 'Bọt nhiều và xốp, cảm giác sau rửa rất sạch, hợp cho sữa rửa mặt da dầu.',
    caution: 'Chỉ trong ở pH từ 6 trở lên nên không làm được sản phẩm pH 5,5. Dạng bột cần khẩu trang khi cân.',
  },
  {
    id: 'ing_potassium_cocoyl_glycinate', name: 'Kali cocoyl glycinat', inci: 'Potassium Cocoyl Glycinate', charge: 'anion', form: 'lỏng',
    active: 30, min: 2, max: 12, phMin: 6, phMax: 11, foam: 2, mild: 1, saltThick: false, role: 'chính',
    how: 'Bản lỏng của glycinat, tiện pha nguội. Bọt dày gần bằng xà phòng mà pH thấp hơn nhiều.',
    caution: 'Cũng cần pH từ 6 trở lên.',
  },
  {
    id: 'ing_sodium_lauroyl_glycinate', name: 'Natri lauroyl glycinat', inci: 'Sodium Lauroyl Glycinate', charge: 'anion', form: 'bột',
    active: 90, min: 2, max: 10, phMin: 6, phMax: 11, foam: 2, mild: 1, saltThick: false, role: 'chính',
    how: 'Chuỗi lauryl nên bọt cao hơn bản cocoyl, hay gặp trong sữa rửa mặt tạo bọt của Nhật và Hàn.',
    caution: 'Cần pH từ 6 trở lên, và bột mịn nên cần khẩu trang.',
  },
  {
    id: 'ing_sodium_lauroyl_sarcosinate', name: 'Natri lauroyl sarcosinat', inci: 'Sodium Lauroyl Sarcosinate', charge: 'anion', form: 'lỏng',
    active: 30, min: 1, max: 8, phMin: 5.5, phMax: 9, foam: 1, mild: 1, saltThick: false, role: 'phụ',
    how: 'Thường dùng kèm để bọt mịn và tóc mượt hơn, cũng hay gặp trong kem đánh răng không SLS.',
    caution: 'Dưới pH 5,5 tách axit béo. Không dùng chung với nguồn nitrit trong cùng công thức.',
  },
  {
    id: 'ing_sodium_cocoyl_apple_amino_acids', name: 'Natri cocoyl axit amin táo', inci: 'Sodium Cocoyl Apple Amino Acids', charge: 'anion', form: 'lỏng',
    active: 30, min: 2, max: 10, phMin: 5, phMax: 9, foam: 1, mild: 2, saltThick: false, role: 'chính',
    how: 'Hỗn hợp axit amin từ táo, cảm giác sau rửa mềm, hay dùng cho sữa rửa mặt nhãn thiên nhiên.',
    caution: 'Dưới pH 5 cũng đục như các chất axit amin khác.',
  },
  {
    id: 'ing_sodium_methyl_cocoyl_taurate', name: 'Natri methyl cocoyl taurat', inci: 'Sodium Methyl Cocoyl Taurate', charge: 'anion', form: 'lỏng',
    active: 28, min: 2, max: 10, phMin: 4, phMax: 9, foam: 2, mild: 1, saltThick: false, role: 'chính',
    how: 'Chịu pH rộng và không bị nước cứng làm mất bọt, nên hợp với sản phẩm dùng ở vùng nước giếng.',
    caution: 'Giá cao hơn isethionat nhiều.',
  },
  {
    id: 'ing_sodium_lauryl_glucose_carboxylate', name: 'Natri lauryl glucose carboxylat', inci: 'Sodium Lauryl Glucose Carboxylate', charge: 'anion', form: 'lỏng',
    active: 30, min: 2, max: 12, phMin: 4, phMax: 9, foam: 2, mild: 2, saltThick: false, role: 'chính',
    how: 'Thường bán kèm lauryl glucosid, cho bọt cao hơn hệ glucosid thuần mà vẫn dịu.',
    caution: 'Kiềm khi mới mua về, nhớ chỉnh pH sau cùng.',
  },
  // --- Lưỡng tính: luôn là chất phụ ---
  {
    id: 'ing_capb', name: 'Cocamidopropyl betain', inci: 'Cocamidopropyl Betaine', charge: 'lưỡng tính', form: 'lỏng',
    active: 30, min: 1, max: 8, phMin: 4, phMax: 9, foam: 1, mild: 1, saltThick: true, role: 'phụ',
    how: 'Cho vào sau chất chính. Thường để hoạt chất betain bằng khoảng một phần ba tổng hoạt chất.',
    caution: 'Tạp chất amidoamin và DMAPA trong hàng kém chất lượng là nguyên nhân gây dị ứng tiếp xúc, nên chọn nguồn có chứng nhận hàm lượng tạp chất thấp.',
  },
  {
    id: 'ing_coco_betaine', name: 'Coco-betain', inci: 'Coco-Betaine', charge: 'lưỡng tính', form: 'lỏng',
    active: 30, min: 1, max: 6, phMin: 4, phMax: 9, foam: 1, mild: 1, saltThick: true, role: 'phụ',
    how: 'Không có nhóm amidopropyl nên hợp với người dị ứng cocamidopropyl betain.',
    caution: 'Rát hơn cocamidopropyl betain một chút ở cùng liều.',
  },
  {
    id: 'ing_lauramidopropyl_betaine', name: 'Lauramidopropyl betain', inci: 'Lauramidopropyl Betaine', charge: 'lưỡng tính', form: 'lỏng',
    active: 30, min: 1, max: 6, phMin: 4, phMax: 9, foam: 1, mild: 1, saltThick: true, role: 'phụ',
    how: 'Chuỗi lauryl tinh khiết hơn bản cocamidopropyl, bọt mịn hơn.',
  },
  {
    id: 'ing_sodium_cocoamphoacetate', name: 'Natri cocoamphoacetat', inci: 'Sodium Cocoamphoacetate', charge: 'lưỡng tính', form: 'lỏng',
    active: 30, min: 1, max: 8, phMin: 5, phMax: 11, foam: 1, mild: 2, saltThick: true, role: 'phụ',
    how: 'Dịu nhất trong nhóm lưỡng tính, là xương sống của công thức dầu gội không cay mắt cho trẻ.',
  },
  {
    id: 'ing_sodium_lauroamphoacetate', name: 'Natri lauroamphoacetat', inci: 'Sodium Lauroamphoacetate', charge: 'lưỡng tính', form: 'lỏng',
    active: 30, min: 1, max: 8, phMin: 5, phMax: 11, foam: 1, mild: 2, saltThick: true, role: 'phụ',
    how: 'Như bản cocoampho nhưng chuỗi đều hơn, bọt ổn định hơn ở nước cứng.',
  },
  {
    id: 'ing_disodium_cocoamphodiacetate', name: 'Dinatri cocoamphodiacetat', inci: 'Disodium Cocoamphodiacetate', charge: 'lưỡng tính', form: 'lỏng',
    active: 38, min: 1, max: 8, phMin: 5, phMax: 11, foam: 1, mild: 2, saltThick: true, role: 'phụ',
    how: 'Hai gốc axetat nên dịu và chịu kiềm tốt, hay dùng cho sản phẩm rửa vùng kín và cho trẻ sơ sinh.',
  },
  {
    id: 'ing_cocamidopropyl_hydroxysultaine', name: 'Cocamidopropyl hydroxysultain', inci: 'Cocamidopropyl Hydroxysultaine', charge: 'lưỡng tính', form: 'lỏng',
    active: 50, min: 1, max: 8, phMin: 3, phMax: 9, foam: 2, mild: 1, saltThick: true, role: 'phụ',
    how: 'Giữ bọt cả ở pH 3–4 nên hợp với sản phẩm làm sạch có axit, ví dụ sữa rửa mặt chứa axit mandelic.',
  },
  {
    id: 'ing_lauryl_hydroxysultaine', name: 'Lauryl hydroxysultain', inci: 'Lauryl Hydroxysultaine', charge: 'lưỡng tính', form: 'lỏng',
    active: 35, min: 1, max: 8, phMin: 3, phMax: 9, foam: 2, mild: 1, saltThick: true, role: 'phụ',
    how: 'Cũng bền ở pH thấp, bọt dày hơn betain, hay dùng cho dầu gội làm sạch sâu.',
  },
  // --- Không ion: dịu nhất, dùng chung được với chất xả cation ---
  {
    id: 'ing_decyl_glucoside', name: 'Decyl glucosid', inci: 'Decyl Glucoside', charge: 'không ion', form: 'lỏng',
    active: 51, min: 2, max: 12, phMin: 4, phMax: 12, foam: 1, mild: 2, saltThick: false, role: 'chính',
    how: 'Dùng chung được với chất xả cation và polymer cation, nên tiện cho dầu gội xả hai trong một.',
    caution: 'Nguyên liệu mua về có pH rất cao, phải hạ pH sau cùng. Muối không làm đặc hệ này, phải dùng polymer hoặc gôm.',
  },
  {
    id: 'ing_coco_glucoside', name: 'Coco-glucosid', inci: 'Coco-Glucoside', charge: 'không ion', form: 'lỏng',
    active: 51, min: 2, max: 12, phMin: 4, phMax: 12, foam: 1, mild: 2, saltThick: false, role: 'chính',
    how: 'Giống decyl glucosid nhưng chuỗi dài hơn, bọt dày hơn một chút.',
    caution: 'Cũng kiềm khi mới mua và cũng không đặc theo muối.',
  },
  {
    id: 'ing_lauryl_glucoside', name: 'Lauryl glucosid', inci: 'Lauryl Glucoside', charge: 'không ion', form: 'lỏng',
    active: 51, min: 2, max: 12, phMin: 4, phMax: 12, foam: 1, mild: 2, saltThick: false, role: 'chính',
    how: 'Chuỗi dài nhất trong nhóm glucosid nên rửa khoẻ hơn, hay ghép với decyl glucosid.',
    caution: 'Kiềm khi mới mua, và đặc hơn hai chất kia nên khó rót.',
  },
  {
    id: 'ing_caprylyl_capryl_glucoside', name: 'Caprylyl/capryl glucosid', inci: 'Caprylyl/Capryl Glucoside', charge: 'không ion', form: 'lỏng',
    active: 60, min: 1, max: 6, phMin: 4, phMax: 12, foam: 0, mild: 2, saltThick: false, role: 'phụ',
    how: 'Chuỗi ngắn, chủ yếu để thấm ướt và hoà tan tinh dầu, không phải để tạo bọt.',
    caution: 'Cho nhiều sẽ làm hệ loãng ra và bọt xẹp.',
  },
  {
    id: 'ing_sucrose_cocoate', name: 'Sucrose cocoat', inci: 'Sucrose Cocoate', charge: 'không ion', form: 'lỏng',
    active: 100, min: 0.5, max: 5, phMin: 4, phMax: 8, foam: 0, mild: 2, saltThick: false, role: 'phụ',
    how: 'Este đường, cho vào để sau rửa da mềm và đỡ căng. Cũng giúp hoà tan hương.',
    caution: 'Là este nên hỏng dần ở pH ngoài 4–8. Bọt gần như không có, phải có chất chính đi kèm.',
  },
  {
    id: 'ing_quillaja_extract', name: 'Chiết xuất vỏ quillaja (saponin)', inci: 'Quillaja Saponaria Bark Extract', charge: 'không ion', form: 'lỏng',
    active: 20, min: 1, max: 8, phMin: 4, phMax: 8, foam: 1, mild: 1, saltThick: false, role: 'phụ',
    how: 'Saponin thực vật, hợp với nhãn thiên nhiên và sản phẩm gội khô dạng nước.',
    caution: 'Màu nâu và có mùi gỗ, hàm lượng saponin thay đổi theo lô nên bọt không ổn định.',
  },
  // --- Xà phòng: chỉ sống ở pH kiềm ---
  {
    id: 'ing_potassium_cocoate', name: 'Xà phòng kali dầu dừa', inci: 'Potassium Cocoate', charge: 'xà phòng', form: 'lỏng',
    active: 30, min: 3, max: 15, phMin: 9, phMax: 10.5, foam: 2, mild: 0, saltThick: false, role: 'chính',
    how: 'Xà phòng lỏng nấu từ dầu dừa và kali hydroxit, dùng cho nước rửa tay và sữa tắm kiểu truyền thống.',
    caution: 'Hạ pH xuống dưới 9 là axit béo tách ra, sản phẩm đục và mất bọt. Không hợp cho rửa mặt, nhất là da khô.',
  },
  {
    id: 'ing_sodium_cocoate', name: 'Xà phòng natri dầu dừa', inci: 'Sodium Cocoate', charge: 'xà phòng', form: 'đặc',
    active: 30, min: 3, max: 15, phMin: 9, phMax: 10.5, foam: 2, mild: 0, saltThick: false, role: 'chính',
    how: 'Dạng bánh cứng, là nền của xà phòng cục nấu lạnh.',
    caution: 'Dưới pH 9 cũng tách axit béo như xà phòng kali, và rửa khá khô với da mặt.',
  },
]

export const SURFACTANT_BY_ID: Record<string, Surfactant> = Object.fromEntries(SURFACTANTS.map((s) => [s.id, s]))

/** Chất xả cation dạng muối amoni bậc bốn: kỵ chất tẩy rửa anion trong cùng công thức */
export const CATION_SURFACTANTS = [
  'ing_cetrimonium_chloride',
  'ing_behentrimonium_chloride',
  'ing_behentrimonium_methosulfate',
  'ing_cetrimonium_methosulfate',
  'ing_btms50_blend',
]

/** Tên tiếng Việt của các chất cation, để trang và cảnh báo gọi đúng tên */
export const CATION_NAME: Record<string, string> = {
  ing_cetrimonium_chloride: 'Cetrimonium clorua',
  ing_behentrimonium_chloride: 'Behentrimonium clorua',
  ing_behentrimonium_methosulfate: 'Behentrimonium methosulfat (BTMS)',
  ing_cetrimonium_methosulfate: 'Cetrimonium methosulfat',
  ing_btms50_blend: 'BTMS-50 (hỗn hợp có cồn béo)',
  ing_polyquaternium_7: 'Polyquaternium-7',
  ing_polyquaternium_11: 'Polyquaternium-11',
  ing_polyquaternium_67: 'Polyquaternium-67',
  ing_guar_hpc: 'Guar hydroxypropyltrimonium clorua',
  ing_hydroxypropyl_guar_htc: 'Hydroxypropyl guar hydroxypropyltrimonium clorua',
}

/** Polymer cation: sinh ra để dùng chung với dầu gội anion, không tính là xung khắc */
export const CATION_POLYMERS = [
  'ing_polyquaternium_7',
  'ing_polyquaternium_11',
  'ing_polyquaternium_67',
  'ing_guar_hpc',
  'ing_hydroxypropyl_guar_htc',
]

/** Khoảng tổng hoạt chất tẩy rửa theo loại sản phẩm, tính theo hoạt chất */
export type WashType = 'rua_mat' | 'sua_tam' | 'dau_goi' | 'rua_tay' | 'bot_bom' | 'cho_be'
export const WASH_TYPES: { key: WashType; label: string; min: number; max: number; note: string }[] = [
  { key: 'rua_mat', label: 'Sữa rửa mặt', min: 5, max: 12, note: 'Da mặt mỏng nên để tổng hoạt chất thấp và luôn có chất lưỡng tính đi kèm.' },
  { key: 'bot_bom', label: 'Bọt rửa mặt vòi bơm', min: 3, max: 8, note: 'Nước loãng mới qua được vòi tạo bọt, nên tổng hoạt chất thấp nhất trong các loại.' },
  { key: 'sua_tam', label: 'Sữa tắm', min: 9, max: 16, note: 'Da thân chịu được mạnh hơn, nhưng trên 16% thì rửa xong căng rõ.' },
  { key: 'dau_goi', label: 'Dầu gội', min: 9, max: 15, note: 'Cần đủ mạnh để lấy dầu da đầu, bù lại bằng chất xả hoặc polymer cation.' },
  { key: 'rua_tay', label: 'Nước rửa tay', min: 8, max: 14, note: 'Rửa nhiều lần trong ngày nên ưu tiên chất dịu và thêm chất giữ ẩm.' },
  { key: 'cho_be', label: 'Sản phẩm cho bé', min: 5, max: 10, note: 'Chọn sulfosuccinat hoặc amphoacetat, tránh sulfat và tinh dầu.' },
]
export const WASH_BY_KEY: Record<WashType, { key: WashType; label: string; min: number; max: number; note: string }> =
  Object.fromEntries(WASH_TYPES.map((w) => [w.key, w])) as Record<WashType, { key: WashType; label: string; min: number; max: number; note: string }>

const r2 = (x: number) => Math.round(x * 100) / 100

/** Hoạt chất thật sự có được khi cân `supplied` % nguyên liệu */
export function activeFrom(id: string, supplied: number): number {
  const s = SURFACTANT_BY_ID[id]
  return s ? r2((supplied * s.active) / 100) : 0
}

/** Tổng hoạt chất tẩy rửa của công thức */
export function totalActive(rows: { id: string; pct: number }[]): number {
  return r2(rows.reduce((sum, r) => sum + activeFrom(r.id, r.pct), 0))
}

/** Lượng nguyên liệu cần cân để có `want` % hoạt chất */
export function suppliedFor(id: string, want: number): number | null {
  const s = SURFACTANT_BY_ID[id]
  return s ? r2((want * 100) / s.active) : null
}

export type Issue = { id: string; title: string; why: string; fix: string }

/**
 * Soi một công thức làm sạch: xung khắc điện tích, pH ngoài khoảng chất còn nguyên vẹn,
 * tổng hoạt chất quá mạnh, thiếu chất lưỡng tính, và chuyện muối không làm đặc được hệ.
 */
export function cleanserIssues(
  rows: { id: string; pct: number }[],
  opts: { ph?: number | null; others?: string[]; wash?: WashType | null; salts?: string[] } = {},
): Issue[] {
  const { ph = null, others = [], wash = null, salts = [] } = opts
  const out: Issue[] = []
  const used = rows.map((r) => SURFACTANT_BY_ID[r.id]).filter((s): s is Surfactant => !!s)
  if (!used.length) return out

  const anions = used.filter((s) => s.charge === 'anion' || s.charge === 'xà phòng')
  const cations = others.filter((id) => CATION_SURFACTANTS.includes(id))
  if (anions.length && cations.length)
    out.push({
      id: 'cation',
      title: `${anions[0].name} kỵ chất xả cation trong cùng công thức`,
      why: 'Chất tẩy rửa mang điện âm và chất xả mang điện dương hút nhau thành cặn không tan, nên vừa mất bọt vừa mất tác dụng xả.',
      fix: 'Tách chất xả sang sản phẩm riêng, hoặc đổi chất chính sang nhóm glucosid không ion, hoặc dùng polymer cation như polyquaternium-7 thay cho muối amoni bậc bốn.',
    })

  if (ph != null) {
    for (const s of used) {
      if (ph < s.phMin || ph > s.phMax) {
        const low = ph < s.phMin
        out.push({
          id: `ph-${s.id}`,
          title: `${s.name} không bền ở pH ${ph.toLocaleString('vi-VN')}`,
          why: `Chất này chỉ còn nguyên vẹn trong khoảng pH ${s.phMin.toLocaleString('vi-VN')}–${s.phMax.toLocaleString('vi-VN')}. ${
            low ? 'Dưới khoảng đó nó tách thành axit béo hoặc bị thuỷ phân, làm sản phẩm đục và mất bọt.' : 'Trên khoảng đó liên kết trong phân tử bị thuỷ phân dần trong lúc trữ.'
          }`,
          fix: low
            ? `Nâng pH lên ít nhất ${s.phMin.toLocaleString('vi-VN')}, hoặc đổi sang chất chịu pH thấp như cocamidopropyl hydroxysultain.`
            : `Hạ pH xuống dưới ${s.phMax.toLocaleString('vi-VN')}, hoặc đổi sang chất chịu kiềm như natri cocoyl glycinat.`,
        })
      }
    }
  }

  const total = totalActive(rows)
  const range = wash ? WASH_BY_KEY[wash] : null
  const hardMax = range ? range.max : 18
  if (total > hardMax)
    out.push({
      id: 'manh',
      title: `Tổng hoạt chất tẩy rửa ${total.toLocaleString('vi-VN')}% là mạnh${range ? ` so với ${range.label.toLowerCase()}` : ''}`,
      why: 'Hoạt chất càng cao thì màng dầu tự nhiên của da mất càng nhiều, rửa xong thấy căng và lâu ngày thì khô.',
      fix: `Giảm về ${hardMax.toLocaleString('vi-VN')}% hoạt chất trở xuống bằng cách bớt chất chính, rồi làm đặc lại bằng gôm hoặc polymer.`,
    })
  if (range && total < range.min && total > 0)
    out.push({
      id: 'yeu',
      title: `Tổng hoạt chất ${total.toLocaleString('vi-VN')}% hơi thấp cho ${range.label.toLowerCase()}`,
      why: 'Dưới khoảng này sản phẩm khó lấy hết dầu và bụi, người dùng sẽ rửa hai lần nên cuối cùng lại khô hơn.',
      fix: `Nâng dần lên ${range.min.toLocaleString('vi-VN')}–${range.max.toLocaleString('vi-VN')}% hoạt chất rồi thử lại trên tay.`,
    })

  const harsh = used.filter((s) => s.mild === 0 && s.charge === 'anion')
  if (harsh.length && !used.some((s) => s.charge === 'lưỡng tính'))
    out.push({
      id: 'thieu-luong-tinh',
      title: `${harsh[0].name} đứng một mình thì rát`,
      why: 'Chất lưỡng tính bám vào chất anion làm hạt mixen to hơn, nhờ đó chất anion ít thấm vào lớp sừng và đỡ gây kích ứng.',
      fix: 'Thêm cocamidopropyl betain hoặc natri cocoamphoacetat, để hoạt chất lưỡng tính bằng khoảng một phần ba tổng hoạt chất.',
    })

  if (salts.length && !used.some((s) => s.saltThick) && used.some((s) => s.role === 'chính'))
    out.push({
      id: 'muoi-khong-dac',
      title: 'Hệ này không đặc lên bằng muối',
      why: 'Chỉ hệ sulfat, sulfosuccinat và betain mới đặc theo muối ăn. Glucosid, glutamat và glycinat thì thêm muối chỉ loãng thêm, nên lượng muối đang có trong công thức không giúp gì cho độ đặc.',
      fix: 'Làm đặc bằng gôm xanthan, gôm sclerotium hoặc polymer chịu muối, và bỏ bước thêm muối.',
    })

  return out
}

/** Lọc chất tẩy rửa theo nhu cầu, xếp chất dịu và bọt cao lên trước */
export function pickSurfactants(opts: {
  ph?: number | null
  charge?: Charge
  role?: Role
  mild?: boolean
  foam?: boolean
  cationOk?: boolean
  limit?: number
} = {}): Surfactant[] {
  const { ph = null, charge, role, mild = false, foam = false, cationOk = false, limit } = opts
  let list = SURFACTANTS.filter((s) => {
    if (ph != null && (ph < s.phMin || ph > s.phMax)) return false
    if (charge && s.charge !== charge) return false
    if (role && s.role !== role) return false
    if (mild && s.mild < 2) return false
    if (foam && s.foam < 2) return false
    if (cationOk && s.charge !== 'không ion') return false
    return true
  })
  list = [...list].sort((a, b) => b.mild - a.mild || b.foam - a.foam || a.name.localeCompare(b.name, 'vi'))
  return limit ? list.slice(0, limit) : list
}

export type Starter = { label: string; total: number; parts: { s: Surfactant; active: number; supplied: number }[]; note: string }

/**
 * Gợi ý một hệ khởi điểm cho từng loại sản phẩm: chất chính, chất phụ lưỡng tính và lượng cân thực tế.
 * Lấy giữa khoảng hoạt chất của loại đó, chia hai phần ba cho chất chính và một phần ba cho chất lưỡng tính.
 */
export function starterSystem(wash: WashType, opts: { ph?: number | null; mild?: boolean } = {}): Starter | null {
  const range = WASH_BY_KEY[wash]
  if (!range) return null
  const ph = opts.ph ?? (wash === 'rua_mat' || wash === 'bot_bom' ? 5.5 : 5.5)
  const total = r2((range.min + range.max) / 2)
  const main = pickSurfactants({ ph, role: 'chính', mild: opts.mild ?? true, limit: 1 })[0] ?? pickSurfactants({ ph, role: 'chính', limit: 1 })[0]
  const helper = pickSurfactants({ ph, charge: 'lưỡng tính', limit: 1 })[0]
  if (!main) return null
  const mainActive = r2(helper ? (total * 2) / 3 : total)
  const parts = [{ s: main, active: mainActive, supplied: suppliedFor(main.id, mainActive)! }]
  if (helper) {
    const helperActive = r2(total - mainActive)
    parts.push({ s: helper, active: helperActive, supplied: suppliedFor(helper.id, helperActive)! })
  }
  return {
    label: range.label,
    total,
    parts,
    note: `${range.note} Cân theo cột lượng nguyên liệu, vì chất tẩy rửa lỏng chỉ có ${main.active}% hoạt chất.`,
  }
}
