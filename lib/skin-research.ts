/**
 * Nghiên cứu hồ sơ da: hoạt chất theo vấn đề da và khung công thức gợi ý.
 *
 * Dữ liệu biên tập từ tài liệu tổng quan và giới hạn pháp lý (EU 1223/2009 và các bản sửa đổi, MFDS Hàn Quốc),
 * chỉ dùng nguyên liệu có trong thư viện OpenCosmetic để khung công thức mở được trong trình soạn.
 * Mức bằng chứng: "strong" có nhiều thử nghiệm lâm sàng có đối chứng; "moderate" có thử nghiệm nhỏ hoặc
 * dữ liệu nhà cung cấp nhất quán; "emerging" chủ yếu dữ liệu in vitro, kinh nghiệm pha chế.
 * Đây là thông tin tham khảo để tự làm mỹ phẩm, không phải chẩn đoán hay điều trị bệnh da.
 */

export type Evidence = 'strong' | 'moderate' | 'emerging'
/** water: pha nước (đun được) · cool: pha nguội · oil: pha dầu · solvent: hoà trong dung môi trước · none: không đưa vào khung */
export type ActivePhase = 'water' | 'cool' | 'oil' | 'solvent' | 'none'

export type Active = {
  id: string
  name: string
  inci: string
  min: number
  max: number
  phMin?: number
  phMax?: number
  evidence: Evidence
  how: string
  caution?: string
  /** 0 dịu, 1 có thể châm chích ở da nhạy cảm, 2 dễ kích ứng */
  irritancy: 0 | 1 | 2
  pregnancy?: 'avoid' | 'caution'
  minAge?: number
  /** Làm khô da: thận trọng với da khô */
  drying?: boolean
  /** Có hương / tinh dầu */
  scented?: boolean
  phase: ActivePhase
  limit?: string
}

export const ACTIVES: Record<string, Active> = {
  ing_niacinamide: {
    id: 'ing_niacinamide', name: 'Niacinamide (vitamin B3)', inci: 'Niacinamide', min: 2, max: 5, phMin: 4.5, phMax: 7, evidence: 'strong',
    how: 'Giảm tiết dầu, làm mờ thâm, củng cố hàng rào da; 4–5% cho thâm và lỗ chân lông, 2% đã giảm dầu.',
    caution: 'Trên 5% dễ gây đỏ, châm chích ở da nhạy cảm.', irritancy: 0, phase: 'water',
  },
  ing_salicylic_acid: {
    id: 'ing_salicylic_acid', name: 'Axit salicylic (BHA)', inci: 'Salicylic Acid', min: 0.5, max: 2, phMin: 3.5, phMax: 4.5, evidence: 'strong',
    how: 'Tan trong dầu, làm sạch sâu lỗ chân lông, giảm mụn đầu đen và mụn viêm nhẹ.',
    caution: 'Gây khô, bong nhẹ; dùng cách ngày lúc đầu. Không dùng cho trẻ dưới 3 tuổi.',
    irritancy: 1, pregnancy: 'caution', drying: true, phase: 'solvent',
    limit: 'EU (Phụ lục III/98): tối đa 2% sản phẩm lưu trên da, 3% dầu gội, 0,5% sữa dưỡng thể.',
  },
  ing_gluconolactone: {
    id: 'ing_gluconolactone', name: 'Gluconolactone (PHA)', inci: 'Gluconolactone', min: 2, max: 8, phMin: 3.5, phMax: 5, evidence: 'moderate',
    how: 'Tẩy da chết dịu hơn AHA, đồng thời hút ẩm; hợp da nhạy cảm cần làm mịn bề mặt.', irritancy: 0, phase: 'cool',
  },
  ing_lactic_acid: {
    id: 'ing_lactic_acid', name: 'Axit lactic (AHA)', inci: 'Lactic Acid', min: 3, max: 8, phMin: 3.5, phMax: 4.5, evidence: 'strong',
    how: 'Tẩy tế bào chết, làm sáng và mịn da, tăng ẩm; dịu hơn axit glycolic.',
    caution: 'Tăng nhạy cảm với nắng: bắt buộc chống nắng ban ngày.', irritancy: 1, phase: 'cool',
    limit: 'Khuyến nghị CIR: tối đa 10%, pH thành phẩm từ 3,5.',
  },
  ing_alpha_arbutin: {
    id: 'ing_alpha_arbutin', name: 'Alpha-arbutin', inci: 'Alpha-Arbutin', min: 1, max: 2, phMin: 4.5, phMax: 6.5, evidence: 'moderate',
    how: 'Ức chế tyrosinase, làm mờ thâm và nám; ổn định hơn arbutin thường.', irritancy: 0, phase: 'cool',
    limit: 'EU (Phụ lục III/377): tối đa 2% kem mặt, 0,5% sữa dưỡng thể.',
  },
  ing_ascorbic_acid: {
    id: 'ing_ascorbic_acid', name: 'Vitamin C (axit ascorbic)', inci: 'Ascorbic Acid', min: 10, max: 15, phMin: 3, phMax: 3.5, evidence: 'strong',
    how: 'Chống oxy hoá, kích thích collagen, làm sáng; chỉ hiệu quả ở pH dưới 3,5.',
    caution: 'Rất kém bền trong nước: pha lượng nhỏ, dùng trong 2–4 tuần, bảo quản lạnh. Dễ châm chích.',
    irritancy: 2, phase: 'none',
  },
  ing_retinol: {
    id: 'ing_retinol', name: 'Retinol (vitamin A)', inci: 'Retinol', min: 0.05, max: 0.3, evidence: 'strong',
    how: 'Giảm nếp nhăn, làm đều màu và mịn da; bắt đầu 0,05–0,1%, dùng buổi tối.',
    caution: 'Gây khô, bong, đỏ giai đoạn đầu; cần bao bì kín sáng, có chất chống oxy hoá.',
    irritancy: 2, pregnancy: 'avoid', minAge: 18, drying: true, phase: 'oil',
    limit: 'EU (sửa đổi 2024/996): tối đa 0,3% (tính theo retinol) sản phẩm mặt và tay, 0,05% sữa dưỡng thể.',
  },
  ing_adenosine: {
    id: 'ing_adenosine', name: 'Adenosine', inci: 'Adenosine', min: 0.04, max: 0.1, evidence: 'moderate',
    how: 'Hoạt chất cải thiện nếp nhăn được MFDS Hàn Quốc công nhận ở 0,04%.', irritancy: 0, phase: 'water',
  },
  ing_sodium_hyaluronate: {
    id: 'ing_sodium_hyaluronate', name: 'Natri hyaluronat', inci: 'Sodium Hyaluronate', min: 0.1, max: 0.5, evidence: 'moderate',
    how: 'Giữ nước trên bề mặt da, làm căng mướt.', irritancy: 0, phase: 'water',
  },
  ing_glycerin: {
    id: 'ing_glycerin', name: 'Glycerin', inci: 'Glycerin', min: 3, max: 8, evidence: 'strong',
    how: 'Chất hút ẩm được nghiên cứu nhiều nhất, cải thiện độ ẩm và hàng rào da.', irritancy: 0, phase: 'water',
  },
  ing_sodium_pca: {
    id: 'ing_sodium_pca', name: 'Natri PCA', inci: 'Sodium PCA', min: 0.5, max: 2, evidence: 'moderate',
    how: 'Thành phần của yếu tố giữ ẩm tự nhiên (NMF).', irritancy: 0, phase: 'water',
  },
  ing_urea: {
    id: 'ing_urea', name: 'Urê', inci: 'Urea', min: 2, max: 10, phMin: 5, phMax: 7, evidence: 'strong',
    how: '2–5% dưỡng ẩm, 5–10% làm mềm da sần, dày sừng; hỗ trợ da cơ địa khô.',
    caution: 'Phân huỷ khi đun: cho vào pha nguội; có thể châm chích trên da nứt.', irritancy: 0, phase: 'cool',
  },
  ing_betaine: {
    id: 'ing_betaine', name: 'Betaine', inci: 'Betaine', min: 1, max: 4, evidence: 'moderate',
    how: 'Hút ẩm, giảm kích ứng do chất tẩy rửa.', irritancy: 0, phase: 'water',
  },
  ing_panthenol: {
    id: 'ing_panthenol', name: 'Panthenol (B5)', inci: 'Panthenol', min: 1, max: 5, evidence: 'moderate',
    how: 'Làm dịu, giảm đỏ, hỗ trợ phục hồi hàng rào da.', irritancy: 0, phase: 'cool',
  },
  ing_allantoin: {
    id: 'ing_allantoin', name: 'Allantoin', inci: 'Allantoin', min: 0.1, max: 0.5, evidence: 'moderate',
    how: 'Làm dịu, làm mềm da.', caution: 'Tan kém: hoà trong pha nước ấm, không quá 0,5%.', irritancy: 0, phase: 'water',
  },
  ing_centella: {
    id: 'ing_centella', name: 'Chiết xuất rau má', inci: 'Centella Asiatica Extract', min: 0.2, max: 1, evidence: 'moderate',
    how: 'Làm dịu, hỗ trợ phục hồi da kích ứng và sau mụn.', irritancy: 0, phase: 'cool',
  },
  ing_aloe: {
    id: 'ing_aloe', name: 'Nước ép lá nha đam', inci: 'Aloe Barbadensis Leaf Juice', min: 5, max: 20, evidence: 'emerging',
    how: 'Làm mát, làm dịu, cấp ẩm nhẹ; thay một phần nước.', irritancy: 0, phase: 'water',
  },
  ing_green_tea: {
    id: 'ing_green_tea', name: 'Chiết xuất trà xanh', inci: 'Camellia Sinensis Leaf Extract', min: 0.5, max: 2, evidence: 'moderate',
    how: 'Polyphenol chống oxy hoá, giảm dầu và đỏ.', irritancy: 0, phase: 'cool',
  },
  ing_tocopherol: {
    id: 'ing_tocopherol', name: 'Vitamin E (tocopherol)', inci: 'Tocopherol', min: 0.3, max: 1, evidence: 'moderate',
    how: 'Chống oxy hoá cho da và cho pha dầu; hiệp đồng với vitamin C.', irritancy: 0, phase: 'oil',
  },
  ing_sunflower: {
    id: 'ing_sunflower', name: 'Dầu hướng dương', inci: 'Helianthus Annuus Seed Oil', min: 3, max: 15, evidence: 'moderate',
    how: 'Giàu axit linoleic, hỗ trợ hàng rào da, hợp da cơ địa khô.', irritancy: 0, phase: 'oil',
  },
  ing_squalane: {
    id: 'ing_squalane', name: 'Squalane', inci: 'Squalane', min: 2, max: 10, evidence: 'moderate',
    how: 'Dầu nhẹ giống bã nhờn, ít gây bít tắc.', irritancy: 0, phase: 'oil',
  },
  ing_shea: {
    id: 'ing_shea', name: 'Bơ hạt mỡ (shea)', inci: 'Butyrospermum Parkii Butter', min: 3, max: 10, evidence: 'moderate',
    how: 'Khoá ẩm, giàu dưỡng cho da khô, nứt nẻ.', irritancy: 0, phase: 'oil',
  },
  ing_kaolin: {
    id: 'ing_kaolin', name: 'Đất sét trắng kaolin', inci: 'Kaolin', min: 10, max: 30, evidence: 'emerging',
    how: 'Hút dầu; dùng làm mặt nạ rửa trôi 1–2 lần mỗi tuần.', irritancy: 0, drying: true, phase: 'none',
  },
  ing_witch_hazel: {
    id: 'ing_witch_hazel', name: 'Nước cây phỉ', inci: 'Hamamelis Virginiana Water', min: 5, max: 20, evidence: 'emerging',
    how: 'Se nhẹ, giảm bóng dầu.', caution: 'Loại có cồn làm khô da.', irritancy: 1, drying: true, phase: 'water',
  },
  ing_tea_tree_oil: {
    id: 'ing_tea_tree_oil', name: 'Tinh dầu tràm trà', inci: 'Melaleuca Alternifolia Leaf Oil', min: 0.5, max: 1, evidence: 'moderate',
    how: 'Kháng khuẩn, giảm mụn viêm nhẹ (thử nghiệm gel 5% so với benzoyl peroxide, tác dụng chậm hơn).',
    caution: 'Chứa chất gây dị ứng hương liệu; oxy hoá thành chất gây mẫn cảm khi để lâu.',
    irritancy: 1, scented: true, phase: 'none',
  },
  // --- Bổ sung đợt 12/2026: hoạt chất mới và hoạt chất đã phổ biến ở Việt Nam ---
  ing_tranexamic_acid: {
    id: 'ing_tranexamic_acid', name: 'Axit tranexamic', inci: 'Tranexamic Acid', min: 2, max: 5, phMin: 5, phMax: 7, evidence: 'strong',
    how: 'Chặn tín hiệu plasmin từ tế bào sừng sang tế bào sắc tố nên hợp với nám và thâm sau mụn; bôi 3–5% hai lần mỗi ngày, thấy rõ sau 8–12 tuần.',
    caution: 'Bôi ngoài da lành tính; dạng uống và tiêm phải do bác sĩ chỉ định vì liên quan đông máu.',
    irritancy: 0, phase: 'water',
  },
  ing_azelaic_acid: {
    id: 'ing_azelaic_acid', name: 'Axit azelaic', inci: 'Azelaic Acid', min: 5, max: 10, phMin: 4, phMax: 5, evidence: 'strong',
    how: 'Vừa giảm mụn viêm, vừa làm mờ thâm và giảm đỏ ở da rosacea; dưới 5% gần như không thấy tác dụng.',
    caution: 'Rất khó tan: phải hoà trong propanediol hoặc làm dạng huyền phù, dễ lợn cợn. Châm chích, ngứa nhẹ trong 1–2 tuần đầu.',
    irritancy: 1, phase: 'solvent',
    limit: 'EU không có giới hạn riêng cho mỹ phẩm; mức 15–20% là thuốc kê đơn ở nhiều nước, mỹ phẩm thường dừng ở 10%.',
  },
  ing_mandelic_acid: {
    id: 'ing_mandelic_acid', name: 'Axit mandelic (AHA)', inci: 'Mandelic Acid', min: 5, max: 10, phMin: 3.5, phMax: 4.5, evidence: 'moderate',
    how: 'AHA phân tử lớn và ưa dầu hơn: thấm chậm, dịu hơn axit glycolic, hợp da nhạy cảm, da sẫm màu và da mụn.',
    caution: 'Vẫn làm tăng nhạy cảm với nắng: bắt buộc chống nắng ban ngày.',
    irritancy: 1, drying: true, phase: 'water',
    limit: 'Khuyến nghị CIR cho AHA: tối đa 10%, pH thành phẩm từ 3,5.',
  },
  ing_capryloyl_salicylic_acid: {
    id: 'ing_capryloyl_salicylic_acid', name: 'LHA (capryloyl salicylic acid)', inci: 'Capryloyl Salicylic Acid', min: 0.5, max: 2, phMin: 3, phMax: 5, evidence: 'moderate',
    how: 'BHA gắn thêm đuôi béo nên ở lại lớp sừng và bong từng tế bào một; trong thử nghiệm bôi một tháng, nút sừng trong lỗ chân lông giảm khoảng 47%.',
    caution: 'Vẫn là một salicylate: tránh dùng cho trẻ nhỏ và thận trọng khi mang thai. Phải hoà trong dung môi trước, không tan thẳng vào nước.',
    irritancy: 1, pregnancy: 'caution', drying: true, phase: 'solvent',
  },
  ing_thiamidol: {
    id: 'ing_thiamidol', name: 'Thiamidol (isobutylamido thiazolyl resorcinol)', inci: 'Isobutylamido Thiazolyl Resorcinol', min: 0.1, max: 0.2, phMin: 4, phMax: 6, evidence: 'strong',
    how: 'Chất ức chế tyrosinase người mạnh nhất đang có; kem 0,2% bôi hai lần mỗi ngày giảm điểm nám mMASI khoảng 34% sau 12 tuần.',
    caution: 'Nguyên liệu độc quyền, bán lẻ ít và đắt nên dễ mua phải hàng pha loãng; không dùng quá 0,2%.',
    irritancy: 0, phase: 'cool',
  },
  ing_hexylresorcinol: {
    id: 'ing_hexylresorcinol', name: 'Hexylresorcinol', inci: 'Hexylresorcinol', min: 0.5, max: 1, phMin: 4, phMax: 6, evidence: 'moderate',
    how: 'Dẫn xuất resorcinol làm mờ thâm và nám, trong vài thử nghiệm nhỏ ngang hydroquinone 2% mà dịu hơn.',
    caution: 'Trên 1% dễ châm chích và đỏ; không dùng cùng nhiều chất làm sáng mạnh khác trong một lần.',
    irritancy: 1, phase: 'cool',
  },
  ing_phenylethyl_resorcinol: {
    id: 'ing_phenylethyl_resorcinol', name: 'Phenylethyl resorcinol', inci: 'Phenylethyl Resorcinol', min: 0.1, max: 0.5, phMin: 4, phMax: 6, evidence: 'moderate',
    how: 'Ức chế tyrosinase mạnh ở liều rất thấp, thường dùng 0,3–0,5% cho đốm nâu.',
    caution: 'Kém bền với ánh sáng và nhiệt, dễ chuyển hồng rồi nâu: hoà trong glycol hoặc dầu, cho vào lúc nguội, đựng chai kín sáng.',
    irritancy: 1, phase: 'solvent',
  },
  ing_potassium_azeloyl_diglycinate: {
    id: 'ing_potassium_azeloyl_diglycinate', name: 'Kali azeloyl diglycinat', inci: 'Potassium Azeloyl Diglycinate', min: 1, max: 5, phMin: 4.5, phMax: 6.5, evidence: 'moderate',
    how: 'Dạng tan nước của axit azelaic: giảm dầu và làm sáng nhẹ mà không lợn cợn, hợp da dầu mụn muốn làm đều màu.',
    caution: 'Tác dụng nhẹ hơn hẳn axit azelaic thật; đừng kỳ vọng như thuốc 15–20%.',
    irritancy: 0, phase: 'water',
  },
  ing_glutathione: {
    id: 'ing_glutathione', name: 'Glutathione', inci: 'Glutathione', min: 1, max: 2, phMin: 4.5, phMax: 6, evidence: 'emerging',
    how: 'Tổng quan hệ thống chỉ tìm được năm thử nghiệm nhỏ; đáng kể nhất là lotion glutathione dạng oxy hoá 2% giảm chỉ số melanin sau 10 tuần.',
    caution: 'Thấm qua da kém, dễ phân huỷ và có mùi lưu huỳnh. Dạng uống và tiêm để làm trắng không có bằng chứng an toàn.',
    irritancy: 0, phase: 'cool',
  },
  ing_retinal: {
    id: 'ing_retinal', name: 'Retinal (retinaldehyde)', inci: 'Retinal', min: 0.03, max: 0.1, evidence: 'moderate',
    how: 'Chỉ cách axit retinoic một bước chuyển hoá nên mạnh hơn retinol ở cùng liều; bắt đầu 0,03%, dùng buổi tối.',
    caution: 'Màu vàng cam, rất kém bền với ánh sáng và không khí; vẫn gây khô, bong, đỏ giai đoạn đầu.',
    irritancy: 2, pregnancy: 'avoid', minAge: 18, drying: true, phase: 'oil',
    limit: 'EU chưa có mục riêng cho retinal; giới hạn 0,3% quy đổi retinol của Phụ lục III/376 là mốc an toàn nên theo.',
  },
  ing_hpr: {
    id: 'ing_hpr', name: 'HPR (hydroxypinacolone retinoate)', inci: 'Hydroxypinacolone Retinoate', min: 0.1, max: 1, evidence: 'moderate',
    how: 'Este retinoid gắn thẳng vào thụ thể, không cần chuyển hoá; các thử nghiệm nhỏ cho thấy ít kích ứng hơn retinol.',
    caution: 'Hầu hết nghiên cứu do nhà sản xuất tài trợ, chưa có so sánh trực tiếp với retinol hay tretinoin. Hàng bán lẻ thường là dung dịch 10%: 1% dung dịch chỉ cho 0,1% hoạt chất.',
    irritancy: 1, pregnancy: 'avoid', minAge: 18, phase: 'oil',
  },
  ing_ectoin: {
    id: 'ing_ectoin', name: 'Ectoin', inci: 'Ectoin', min: 0.5, max: 2, evidence: 'moderate',
    how: 'Phân tử giữ nước của vi khuẩn chịu mặn, bọc một lớp nước quanh màng tế bào; kem 5,5–7% trong các thử nghiệm viêm da cơ địa giảm điểm SCORAD và mất nước qua da.',
    caution: 'Giá cao nên mỹ phẩm thường chỉ dùng 0,5–2%, thấp hơn nhiều mức trong thử nghiệm.',
    irritancy: 0, phase: 'water',
  },
  ing_polyglutamic_acid: {
    id: 'ing_polyglutamic_acid', name: 'Axit polyglutamic (PGA)', inci: 'Polyglutamic Acid', min: 0.1, max: 1, evidence: 'emerging',
    how: 'Polymer từ đậu nành lên men, hút ẩm và tạo màng mướt trên da; thường dùng cùng hyaluronic.',
    caution: 'Mang điện âm nên dễ vón với chất bảo quản và polymer mang điện dương; bằng chứng lâm sàng còn ít.',
    irritancy: 0, phase: 'cool',
  },
  ing_trehalose: {
    id: 'ing_trehalose', name: 'Trehalose', inci: 'Trehalose', min: 1, max: 5, evidence: 'moderate',
    how: 'Đường kép giữ nước và bảo vệ màng tế bào khi da bị khô; dịu, hợp cả da nhạy cảm.',
    irritancy: 0, phase: 'water',
  },
  ing_beta_glucan: {
    id: 'ing_beta_glucan', name: 'Beta-glucan', inci: 'Beta-Glucan', min: 0.1, max: 2, evidence: 'moderate',
    how: 'Lấy từ yến mạch hoặc nấm men: làm dịu, giảm đỏ và hỗ trợ phục hồi sau kích ứng.',
    caution: 'Dung dịch đặc, cho nhiều dễ nhớp; đun quá 60°C làm loãng mất độ nhớt.',
    irritancy: 0, phase: 'water',
  },
  ing_colloidal_oatmeal: {
    id: 'ing_colloidal_oatmeal', name: 'Yến mạch keo', inci: 'Colloidal Oatmeal', min: 1, max: 5, evidence: 'strong',
    how: 'Được FDA Mỹ công nhận là chất bảo vệ da trong chuyên luận không kê đơn; giảm ngứa và đỏ ở da viêm cơ địa.',
    caution: 'Là bột không tan: khuấy đều khi còn ấm, sản phẩm sẽ hơi đục. Người dị ứng ngũ cốc nên thử trước.',
    irritancy: 0, phase: 'cool',
  },
  ing_bisabolol: {
    id: 'ing_bisabolol', name: 'Bisabolol', inci: 'Bisabolol', min: 0.1, max: 1, evidence: 'moderate',
    how: 'Hoạt chất chính của hoa cúc Đức, tan trong dầu, giảm đỏ và kích ứng.',
    caution: 'Có mùi hoa nhẹ; loại tổng hợp và loại từ cây candeia tác dụng như nhau.',
    irritancy: 0, scented: true, phase: 'oil',
  },
  ing_dipotassium_glycyrrhizate: {
    id: 'ing_dipotassium_glycyrrhizate', name: 'Dikali glycyrrhizat (cam thảo)', inci: 'Dipotassium Glycyrrhizate', min: 0.1, max: 1, evidence: 'moderate',
    how: 'Dẫn xuất tan nước của cam thảo: làm dịu, giảm đỏ và hỗ trợ làm mờ thâm.',
    caution: 'Trên 1% làm sản phẩm hơi dính và có thể làm đục gel.',
    irritancy: 0, phase: 'water',
  },
  ing_houttuynia_cordata_extract: {
    id: 'ing_houttuynia_cordata_extract', name: 'Chiết xuất diếp cá', inci: 'Houttuynia Cordata Extract', min: 0.5, max: 5, evidence: 'emerging',
    how: 'Thảo dược quen thuộc ở Việt Nam, nghiên cứu phòng thí nghiệm cho thấy giảm viêm và tăng filaggrin; đang được dùng nhiều cho da dầu mụn.',
    caution: 'Dịch chiết nước rất dễ nhiễm khuẩn: cần chất bảo quản phổ rộng và nên mua dạng chuẩn hoá thay vì tự nấu lá.',
    irritancy: 0, phase: 'cool',
  },
  ing_galactomyces: {
    id: 'ing_galactomyces', name: 'Dịch lên men galactomyces', inci: 'Galactomyces Ferment Filtrate', min: 10, max: 90, evidence: 'emerging',
    how: 'Thay một phần nước trong toner, cấp ẩm và làm da mượt hơn; bằng chứng chủ yếu từ nghiên cứu của chính nhà sản xuất.',
    caution: 'Da hay nổi mụn nấm (malassezia) có thể nặng hơn; cần bảo quản kỹ vì giàu dinh dưỡng.',
    irritancy: 0, phase: 'water',
  },
  ing_snail_secretion: {
    id: 'ing_snail_secretion', name: 'Dịch nhầy ốc sên', inci: 'Snail Secretion Filtrate', min: 5, max: 40, evidence: 'moderate',
    how: 'Tổng quan hệ thống mười thử nghiệm nhỏ: cải thiện độ ẩm, mất nước qua da, độ đàn hồi và nếp nhăn; với mụn chỉ giảm tổn thương viêm.',
    caution: 'Các thử nghiệm đều nhỏ và dùng sản phẩm nhiều thành phần. Dạng đặc gây dính và dễ nhiễm khuẩn.',
    irritancy: 0, phase: 'cool',
  },
  ing_sodium_dna: {
    id: 'ing_sodium_dna', name: 'Natri DNA (PDRN)', inci: 'Sodium DNA', min: 0.1, max: 2, evidence: 'emerging',
    how: 'Đang được quảng cáo rất mạnh; mọi bằng chứng tốt hiện có đều là của dạng tiêm, chưa có thử nghiệm bôi nào đủ chất lượng.',
    caution: 'Phân tử rất lớn nên gần như không qua được lớp sừng. Đừng trả giá cao chỉ vì tên PDRN trên nhãn.',
    irritancy: 0, phase: 'cool',
  },
  ing_coenzyme_q10: {
    id: 'ing_coenzyme_q10', name: 'Coenzyme Q10 (ubiquinone)', inci: 'Ubiquinone', min: 0.05, max: 1, evidence: 'moderate',
    how: 'Chống oxy hoá tan trong dầu; thử nghiệm bôi dài ngày cho thấy giảm nếp nhăn quanh mắt.',
    caution: 'Màu cam đậm và tan kém: đun pha dầu 50–60°C cho tan hẳn, sản phẩm sẽ ngả vàng.',
    irritancy: 0, phase: 'oil',
  },
  ing_alpha_lipoic_acid: {
    id: 'ing_alpha_lipoic_acid', name: 'Axit alpha-lipoic', inci: 'Thioctic Acid', min: 0.1, max: 1, evidence: 'moderate',
    how: 'Chống oxy hoá tan được cả trong dầu và trong nước; thử nghiệm kem 5% cải thiện độ nhám và rãnh nhỏ quanh mắt.',
    caution: 'Mùi lưu huỳnh rõ, dễ châm chích và kém bền: hoà trong dung môi, dùng liều thấp, đựng kín.',
    irritancy: 1, phase: 'solvent',
  },
  ing_astaxanthin: {
    id: 'ing_astaxanthin', name: 'Astaxanthin', inci: 'Astaxanthin', min: 0.01, max: 0.1, evidence: 'emerging',
    how: 'Carotenoid từ tảo, chống oxy hoá mạnh trong phòng thí nghiệm; thử nghiệm bôi trên người còn ít và thường đi kèm dạng uống.',
    caution: 'Nhuộm đỏ cam sản phẩm và có thể để lại màu trên da sáng; rất kém bền với ánh sáng.',
    irritancy: 0, phase: 'oil',
  },
  ing_palmitoyl_pentapeptide4: {
    id: 'ing_palmitoyl_pentapeptide4', name: 'Peptide palmitoyl pentapeptide-4', inci: 'Palmitoyl Pentapeptide-4', min: 0.0002, max: 0.001, evidence: 'moderate',
    how: 'Peptide báo hiệu quen thuộc (Matrixyl), bán dưới dạng dung dịch loãng: 3–8% dung dịch mới cho 0,0002–0,001% peptide thật.',
    caution: 'Tác dụng chậm và nhẹ, tính bằng tháng; không chịu được pH quá thấp nên đừng pha chung với vitamin C axit.',
    irritancy: 0, phase: 'cool',
  },
  ing_acetyl_octapeptide3: {
    id: 'ing_acetyl_octapeptide3', name: 'Peptide acetyl octapeptide-3 (SNAP-8)', inci: 'Acetyl Octapeptide-3', min: 0.001, max: 0.01, evidence: 'emerging',
    how: 'Peptide làm dịu cơ biểu cảm, quảng cáo cho nếp nhăn động; bằng chứng trên người còn rất ít.',
    caution: 'Không thay được tiêm botulinum; bán dưới dạng dung dịch loãng, đọc kỹ nồng độ thật.',
    irritancy: 0, phase: 'cool',
  },
  ing_caffeine: {
    id: 'ing_caffeine', name: 'Caffeine', inci: 'Caffeine', min: 0.5, max: 3, evidence: 'moderate',
    how: 'Co mạch tạm thời nên giảm bọng và quầng mắt trong vài giờ; cũng là chất chống oxy hoá.',
    caution: 'Tan chậm trong nước lạnh: hoà ở 60–80°C rồi để nguội; nước pha dễ bị mốc nếu thiếu chất bảo quản.',
    irritancy: 0, phase: 'water',
  },
  ing_zinc_pca: {
    id: 'ing_zinc_pca', name: 'Kẽm PCA', inci: 'Zinc PCA', min: 0.1, max: 1, evidence: 'moderate',
    how: 'Giảm tiết bã nhờn và kháng khuẩn nhẹ cho da dầu mụn; thường đi cùng niacinamide.',
    caution: 'Kết tủa khi pH trên 6,5 hoặc gặp nhiều muối; giữ pH 4,5–6.',
    irritancy: 0, phase: 'water',
  },
  ing_cholesterol: {
    id: 'ing_cholesterol', name: 'Cholesterol', inci: 'Cholesterol', min: 0.1, max: 1, evidence: 'strong',
    how: 'Một trong ba lipid của hàng rào da; trộn ceramide, cholesterol và axit béo theo tỷ lệ gần 3:1:1 giúp da hồi phục nhanh hơn dùng riêng.',
    caution: 'Là sáp cứng, phải đun tan trong pha dầu 70°C; cho nhiều gây bí với da dầu.',
    irritancy: 0, phase: 'oil',
  },
  ing_phytosphingosine: {
    id: 'ing_phytosphingosine', name: 'Phytosphingosin', inci: 'Phytosphingosine', min: 0.05, max: 0.2, evidence: 'moderate',
    how: 'Tiền chất của ceramide, hỗ trợ hàng rào và kháng khuẩn nhẹ nên hay dùng cho da mụn.',
    caution: 'Trên 0,2% gây châm chích; phải đun tan trong dầu rồi mới nhũ hoá.',
    irritancy: 1, phase: 'oil',
  },
  // --- Đợt 2 (12/2026): hoàn tất hồ sơ cho các chất đã có trong danh mục so sánh; giới hạn Hàn Quốc theo danh mục mỹ phẩm chức năng MFDS ---
  ing_glycolic_acid: {
    id: 'ing_glycolic_acid', name: 'Axit glycolic (AHA)', inci: 'Glycolic Acid', min: 4, max: 10, phMin: 3.5, phMax: 4.5, evidence: 'strong',
    how: 'AHA phân tử nhỏ nhất nên thấm sâu nhất: làm mịn, sáng và mờ thâm nhanh hơn các AHA khác.',
    caution: 'Cũng rát nhất nhóm. Tăng nhạy cảm với nắng, bắt buộc chống nắng; đừng dùng chung với retinoid trong cùng một buổi.',
    irritancy: 2, drying: true, phase: 'water',
    limit: 'Khuyến nghị CIR: tối đa 10%, pH thành phẩm từ 3,5 cho sản phẩm dùng tại nhà.',
  },
  ing_malic_acid: {
    id: 'ing_malic_acid', name: 'Axit malic (AHA)', inci: 'Malic Acid', min: 0.5, max: 2, phMin: 3.5, phMax: 4.5, evidence: 'emerging',
    how: 'AHA từ táo, tác dụng tẩy da chết nhẹ; trong công thức tự làm chủ yếu dùng 0,05–1% để hạ pH.',
    irritancy: 1, drying: true, phase: 'water',
  },
  ing_lactobionic_acid: {
    id: 'ing_lactobionic_acid', name: 'Axit lactobionic (PHA)', inci: 'Lactobionic Acid', min: 2, max: 10, phMin: 3.5, phMax: 5, evidence: 'moderate',
    how: 'PHA phân tử lớn: gần như chỉ làm việc ở bề mặt, vừa tẩy nhẹ vừa hút ẩm, dịu nhất nhóm axit.',
    irritancy: 0, phase: 'water',
  },
  ing_ethyl_ascorbic_acid: {
    id: 'ing_ethyl_ascorbic_acid', name: 'Ethyl ascorbic acid (vitamin C)', inci: '3-O-Ethyl Ascorbic Acid', min: 1, max: 3, phMin: 5, phMax: 7, evidence: 'moderate',
    how: 'Dẫn xuất vitamin C bền trong nước, pH trung tính nên không rát như axit ascorbic.',
    caution: 'Chuyển thành vitamin C trong da chậm và không hoàn toàn; đừng kỳ vọng bằng axit ascorbic 15%.',
    irritancy: 0, phase: 'cool',
    limit: 'Hàn Quốc (MFDS, mỹ phẩm chức năng làm sáng): 1–2%.',
  },
  ing_magnesium_ascorbyl_phosphate: {
    id: 'ing_magnesium_ascorbyl_phosphate', name: 'Magie ascorbyl phosphat (vitamin C)', inci: 'Magnesium Ascorbyl Phosphate', min: 1, max: 3, phMin: 6, phMax: 8.5, evidence: 'moderate',
    how: 'Dẫn xuất vitamin C dịu, bền ở pH gần trung tính; hợp da nhạy cảm và công thức kem.',
    caution: 'Cần pH 6–8,5 nên không pha chung với axit; dễ đục nước nếu gặp nhiều muối canxi.',
    irritancy: 0, phase: 'water',
    limit: 'Hàn Quốc (MFDS, làm sáng): 3%.',
  },
  ing_sodium_ascorbyl_phosphate: {
    id: 'ing_sodium_ascorbyl_phosphate', name: 'Natri ascorbyl phosphat (vitamin C)', inci: 'Sodium Ascorbyl Phosphate', min: 1, max: 5, phMin: 6, phMax: 7.5, evidence: 'moderate',
    how: 'Dẫn xuất vitamin C bền, có thêm dữ liệu nhỏ về giảm mụn viêm ở 1–5%.',
    irritancy: 0, phase: 'water',
  },
  ing_ascorbyl_glucoside: {
    id: 'ing_ascorbyl_glucoside', name: 'Ascorbyl glucoside (vitamin C)', inci: 'Ascorbyl Glucoside', min: 1, max: 2, phMin: 5, phMax: 7, evidence: 'moderate',
    how: 'Vitamin C gắn đường, bền và dịu; enzyme trong da cắt đường để giải phóng vitamin C.',
    irritancy: 0, phase: 'cool',
    limit: 'Hàn Quốc (MFDS, làm sáng): 2%.',
  },
  ing_thd_ascorbate: {
    id: 'ing_thd_ascorbate', name: 'THD ascorbate (vitamin C tan dầu)', inci: 'Tetrahexyldecyl Ascorbate', min: 1, max: 3, evidence: 'moderate',
    how: 'Vitamin C tan trong dầu, bền và thấm tốt qua lớp lipid; hợp serum dầu và kem.',
    caution: 'Giá cao; sản phẩm ngả vàng theo thời gian là bình thường.',
    irritancy: 0, phase: 'oil',
    limit: 'Hàn Quốc (MFDS, làm sáng, tên ascorbyl tetraisopalmitate): 2%.',
  },
  ing_retinyl_palmitate: {
    id: 'ing_retinyl_palmitate', name: 'Retinyl palmitat', inci: 'Retinyl Palmitate', min: 0.1, max: 1, evidence: 'emerging',
    how: 'Dạng retinoid yếu nhất: phải qua hai bước chuyển hoá mới thành axit retinoic, nên hiệu quả thấp hơn retinol nhiều.',
    caution: 'Dịu nhưng cũng ít tác dụng; vẫn tính vào giới hạn retinoid.',
    irritancy: 1, pregnancy: 'avoid', phase: 'oil',
    limit: 'EU (Phụ lục III/376): tổng retinoid tối đa 0,3% quy đổi retinol. Hàn Quốc (MFDS, cải thiện nếp nhăn): 10.000 IU/g.',
  },
  ing_bakuchiol: {
    id: 'ing_bakuchiol', name: 'Bakuchiol', inci: 'Bakuchiol', min: 0.5, max: 2, evidence: 'moderate',
    how: 'Thử nghiệm mù đôi 44 người, 12 tuần: kem bakuchiol 0,5% hai lần mỗi ngày ngang retinol 0,5% về nếp nhăn và đốm nâu, mà ít bong rát hơn.',
    caution: 'Không phải retinoid thật; chưa có dữ liệu an toàn khi mang thai nên vẫn nên hỏi bác sĩ.',
    irritancy: 0, phase: 'oil',
  },
  ing_arbutin: {
    id: 'ing_arbutin', name: 'Arbutin (beta-arbutin)', inci: 'Arbutin', min: 2, max: 5, phMin: 4.5, phMax: 6.5, evidence: 'moderate',
    how: 'Tiền chất giải phóng hydroquinone chậm trong da, làm mờ đốm nâu.',
    caution: 'Ở pH thấp hoặc khi đun nóng dễ phân huỷ thành hydroquinone tự do: giữ pH 4,5–6,5 và cho vào lúc nguội.',
    irritancy: 0, phase: 'cool',
    limit: 'EU (Phụ lục III/377): alpha-arbutin 2% kem mặt, 0,5% sữa dưỡng thể. Hàn Quốc (MFDS, làm sáng): 2–5%.',
  },
  ing_kojic_acid: {
    id: 'ing_kojic_acid', name: 'Axit kojic', inci: 'Kojic Acid', min: 0.5, max: 1, phMin: 4, phMax: 6, evidence: 'moderate',
    how: 'Ức chế tyrosinase bằng cách giữ đồng; làm mờ nám và đốm nâu.',
    caution: 'Dễ ngả nâu và kém bền với ánh sáng; tỷ lệ dị ứng tiếp xúc cao hơn các chất làm sáng khác.',
    irritancy: 1, phase: 'water',
    limit: 'EU (Phụ lục III/375): tối đa 1% cho sản phẩm mặt và tay.',
  },
  ing_acetyl_glucosamine: {
    id: 'ing_acetyl_glucosamine', name: 'Acetyl glucosamine', inci: 'Acetyl Glucosamine', min: 1, max: 4, phMin: 4, phMax: 7, evidence: 'moderate',
    how: 'Vừa hút ẩm vừa làm mờ thâm nhẹ; nghiên cứu cho thấy hiệp đồng tốt với niacinamide 4%.',
    irritancy: 0, phase: 'water',
  },
  ing_madecassoside: {
    id: 'ing_madecassoside', name: 'Madecassoside (rau má)', inci: 'Madecassoside', min: 0.05, max: 0.5, evidence: 'moderate',
    how: 'Thành phần làm dịu chính của rau má, tan nước; dùng nhiều ở mỹ phẩm Hàn Quốc cho da đỏ và da sau mụn.',
    caution: 'Bằng chứng lâm sàng còn mỏng, chủ yếu là nghiên cứu vết thương và mô hình động vật.',
    irritancy: 0, phase: 'cool',
  },
  ing_asiaticoside: {
    id: 'ing_asiaticoside', name: 'Asiaticoside (rau má)', inci: 'Asiaticoside', min: 0.05, max: 0.5, evidence: 'moderate',
    how: 'Triterpene của rau má, kích thích collagen và hỗ trợ lành vết thương trong các nghiên cứu trên động vật và thử nghiệm nhỏ.',
    irritancy: 0, phase: 'water',
  },
  ing_asiatic_acid: {
    id: 'ing_asiatic_acid', name: 'Axit asiatic (rau má)', inci: 'Asiatic Acid', min: 0.01, max: 0.2, evidence: 'emerging',
    how: 'Dạng aglycone của rau má, tan trong dung môi; thường đi cùng madecassoside trong hỗn hợp TECA.',
    caution: 'Tan rất kém trong nước: phải hoà trong propanediol hoặc cồn trước.',
    irritancy: 1, phase: 'solvent',
  },
  ing_madecassic_acid: {
    id: 'ing_madecassic_acid', name: 'Axit madecassic (rau má)', inci: 'Madecassic Acid', min: 0.01, max: 0.2, evidence: 'emerging',
    how: 'Triterpene thứ tư của rau má trong hỗn hợp TECA, làm dịu và hỗ trợ phục hồi.',
    caution: 'Tan kém như axit asiatic; liều rất thấp.',
    irritancy: 1, phase: 'solvent',
  },
  ing_glycyrrhetinic_acid: {
    id: 'ing_glycyrrhetinic_acid', name: 'Axit glycyrrhetinic (cam thảo)', inci: 'Glycyrrhetinic Acid', min: 0.1, max: 1, evidence: 'moderate',
    how: 'Dạng tan dầu của cam thảo, làm dịu mạnh, hay dùng cho da viêm cơ địa và da đỏ.',
    irritancy: 0, phase: 'oil',
  },
  ing_hydrolyzed_hyaluronic_acid: {
    id: 'ing_hydrolyzed_hyaluronic_acid', name: 'Hyaluronic thuỷ phân (phân tử nhỏ)', inci: 'Hydrolyzed Hyaluronic Acid', min: 0.01, max: 1, evidence: 'moderate',
    how: 'Phân tử nhỏ hơn natri hyaluronat nên vào được lớp sừng, cấp ẩm sâu hơn mà không tạo màng dính.',
    caution: 'Cho nhiều quá lại hút ẩm ngược từ da khi trời hanh: luôn khoá lại bằng lớp dầu nhẹ.',
    irritancy: 0, phase: 'water',
  },
  ing_hydroxyectoine: {
    id: 'ing_hydroxyectoine', name: 'Hydroxyectoin', inci: 'Hydroxyectoine', min: 0.3, max: 2, evidence: 'moderate',
    how: 'Họ hàng của ectoin, giữ nước và bảo vệ tế bào khi da bị khô hoặc nắng.',
    irritancy: 0, phase: 'water',
  },
  ing_ferulic_acid: {
    id: 'ing_ferulic_acid', name: 'Axit ferulic', inci: 'Ferulic Acid', min: 0.2, max: 1, evidence: 'moderate',
    how: 'Chống oxy hoá và làm bền vitamin C với vitamin E: công thức C + E + ferulic kinh điển.',
    caution: 'Tan kém trong nước, phải hoà trong cồn hoặc glycol; dung dịch ngả vàng nâu theo thời gian.',
    irritancy: 0, phase: 'solvent',
  },
  ing_resveratrol: {
    id: 'ing_resveratrol', name: 'Resveratrol', inci: 'Resveratrol', min: 0.1, max: 1, evidence: 'emerging',
    how: 'Chống oxy hoá từ nho và cốt khí củ; bằng chứng trên người còn ít, chủ yếu trong công thức nhiều hoạt chất.',
    caution: 'Rất kém bền với ánh sáng và kiềm, dễ chuyển nâu.',
    irritancy: 0, phase: 'solvent',
  },
  ing_tripeptide_1: {
    id: 'ing_tripeptide_1', name: 'Peptide tripeptide-1', inci: 'Tripeptide-1', min: 1, max: 5, evidence: 'emerging',
    how: 'Peptide báo hiệu cho collagen, bán dạng dung dịch loãng nên dùng 1–5% dung dịch.',
    caution: 'Giữ pH 4–7 và có chất bảo quản phổ rộng; peptide là thức ăn tốt cho vi khuẩn.',
    irritancy: 0, phase: 'cool',
  },
  ing_copper_tripeptide_1: {
    id: 'ing_copper_tripeptide_1', name: 'Peptide đồng GHK-Cu', inci: 'Copper Tripeptide-1', min: 0.01, max: 0.2, evidence: 'moderate',
    how: 'Phức đồng có nhiều nghiên cứu nhất trong nhóm peptide: hỗ trợ phục hồi và làm dày da.',
    caution: 'Màu xanh lam, nhuộm sản phẩm; mất tác dụng khi pha chung vitamin C hoặc axit mạnh.',
    irritancy: 0, phase: 'cool',
  },
  ing_palmitoyl_tripeptide_1: {
    id: 'ing_palmitoyl_tripeptide_1', name: 'Peptide palmitoyl tripeptide-1', inci: 'Palmitoyl Tripeptide-1', min: 1, max: 5, evidence: 'moderate',
    how: 'Một nửa của hỗn hợp Matrixyl 3000, bán dạng dung dịch: dùng 1–5% dung dịch cho nếp nhăn.',
    irritancy: 0, phase: 'cool',
  },
  ing_acetyl_hexapeptide_8: {
    id: 'ing_acetyl_hexapeptide_8', name: 'Peptide acetyl hexapeptide-8 (argireline)', inci: 'Acetyl Hexapeptide-8', min: 0.001, max: 0.01, evidence: 'emerging',
    how: 'Peptide làm dịu cơ biểu cảm cho nếp nhăn động; bằng chứng chủ yếu từ nhà sản xuất.',
    caution: 'Bán dạng dung dịch 5–10%: đọc kỹ nồng độ thật trước khi tính liều.',
    irritancy: 0, phase: 'cool',
  },
  ing_ceramide_np: {
    id: 'ing_ceramide_np', name: 'Ceramide NP', inci: 'Ceramide NP', min: 0.05, max: 1, evidence: 'strong',
    how: 'Ceramide chính của hàng rào da; đi cùng cholesterol và axit béo theo tỷ lệ gần 3:1:1 cho da khô, da viêm cơ địa.',
    caution: 'Phải đun tan trong pha dầu 70°C, để nguội mới nhũ hoá; quá 1% không thêm lợi ích.',
    irritancy: 0, phase: 'oil',
  },
  ing_ceramide_ap: {
    id: 'ing_ceramide_ap', name: 'Ceramide AP', inci: 'Ceramide AP', min: 0.05, max: 1, evidence: 'moderate',
    how: 'Thường đi cùng ceramide NP trong hỗn hợp ceramide thương mại, bổ sung lớp lipid giữ nước.',
    irritancy: 0, phase: 'oil',
  },
  ing_ceramide_eop: {
    id: 'ing_ceramide_eop', name: 'Ceramide EOP', inci: 'Ceramide EOP', min: 0.01, max: 0.5, evidence: 'moderate',
    how: 'Ceramide có đuôi béo dài nhất, giữ các lớp lipid dính vào nhau; dùng liều rất nhỏ.',
    irritancy: 0, phase: 'oil',
  },
  ing_citric_acid: {
    id: 'ing_citric_acid', name: 'Axit citric', inci: 'Citric Acid', min: 0.05, max: 0.5, phMin: 3, phMax: 4.5, evidence: 'moderate',
    how: 'Chủ yếu dùng để hạ pH công thức; tẩy da chết chỉ là tác dụng phụ ở nồng độ cao.',
    caution: 'Pha dung dịch 10–20% rồi nhỏ từng giọt, đo pH sau mỗi lần.',
    irritancy: 1, phase: 'water',
  },
  // --- Đợt 2 (12/2026): hoạt chất phổ biến trong mỹ phẩm Hàn Quốc ---
  ing_glabridin: {
    id: 'ing_glabridin', name: 'Glabridin (cam thảo tan dầu)', inci: 'Glabridin', min: 0.01, max: 0.5, evidence: 'moderate',
    how: 'Chất làm sáng của rễ cam thảo, tan trong dầu: ức chế tyrosinase và làm dịu đỏ cùng lúc.',
    caution: 'Nguyên liệu thường chỉ chứa vài phần trăm glabridin, phải đọc kỹ bảng phân tích.',
    irritancy: 0, phase: 'oil',
    limit: 'Hàn Quốc (MFDS, làm sáng, tên chiết xuất cam thảo tan dầu): 0,05%.',
  },
  ing_retinyl_retinoate: {
    id: 'ing_retinyl_retinoate', name: 'Retinyl retinoate', inci: 'Retinyl Retinoate', min: 0.01, max: 0.1, evidence: 'emerging',
    how: 'Retinoid lai do Hàn Quốc phát triển: một phần giải phóng thẳng axit retinoic, nên mạnh hơn retinol ở cùng liều mà ít rát hơn.',
    caution: 'Dữ liệu chủ yếu từ nhóm nghiên cứu Hàn Quốc và nhà sản xuất; vẫn là retinoid, tránh khi mang thai.',
    irritancy: 1, pregnancy: 'avoid', phase: 'oil',
    limit: 'EU (Phụ lục III/376): tính vào tổng retinoid tối đa 0,3% quy đổi retinol.',
  },
  ing_artemisia_princeps_leaf_extract: {
    id: 'ing_artemisia_princeps_leaf_extract', name: 'Chiết xuất ngải cứu Hàn Quốc', inci: 'Artemisia Princeps Leaf Extract', min: 0.5, max: 5, evidence: 'emerging',
    how: 'Ngải cứu (ssuk) là chất làm dịu quen thuộc của mỹ phẩm Hàn Quốc cho da đỏ và da kích ứng.',
    caution: 'Họ Cúc: người dị ứng cúc, phấn hoa nên thử trên vùng nhỏ trước.',
    irritancy: 0, phase: 'cool',
  },
  ing_panax_ginseng_root_extract: {
    id: 'ing_panax_ginseng_root_extract', name: 'Chiết xuất nhân sâm', inci: 'Panax Ginseng Root Extract', min: 0.1, max: 3, evidence: 'emerging',
    how: 'Ginsenoside chống oxy hoá, có vài thử nghiệm nhỏ về nếp nhăn và sắc da; nền tảng của dòng dưỡng cao cấp Hàn Quốc.',
    caution: 'Bằng chứng trên người còn ít và thường nằm trong công thức nhiều hoạt chất.',
    irritancy: 0, phase: 'cool',
  },
  ing_bifida_ferment: {
    id: 'ing_bifida_ferment', name: 'Bifida ferment lysate', inci: 'Bifida Ferment Lysate', min: 1, max: 10, evidence: 'emerging',
    how: 'Dịch lên men lợi khuẩn: dữ liệu nhỏ cho thấy hỗ trợ hàng rào và giảm nhạy cảm với tia UV.',
    caution: 'Nguyên liệu sinh học dễ nhiễm khuẩn: cần bảo quản phổ rộng và đong đúng liều.',
    irritancy: 0, phase: 'cool',
  },
  ing_saccharomyces_ferment: {
    id: 'ing_saccharomyces_ferment', name: 'Dịch lên men men bia', inci: 'Saccharomyces Ferment Filtrate', min: 1, max: 30, evidence: 'emerging',
    how: 'Dịch lên men giàu axit amin và vitamin nhóm B, dùng thay một phần nước trong toner Hàn Quốc và Nhật Bản.',
    caution: 'Mùi lên men rõ; bằng chứng lâm sàng mỏng, chủ yếu từ nhà sản xuất.',
    irritancy: 0, phase: 'water',
  },
  ing_lactobacillus_ferment_lysate: {
    id: 'ing_lactobacillus_ferment_lysate', name: 'Lactobacillus ferment lysate', inci: 'Lactobacillus Ferment Lysate', min: 0.5, max: 5, evidence: 'emerging',
    how: 'Dịch lên men lactobacillus, thường dùng trong sản phẩm cân bằng hệ vi sinh da.',
    caution: 'Như mọi dịch lên men: bảo quản chặt, không đun nóng lâu.',
    irritancy: 0, phase: 'cool',
  },
  ing_hydrolyzed_collagen: {
    id: 'ing_hydrolyzed_collagen', name: 'Collagen thuỷ phân', inci: 'Hydrolyzed Collagen', min: 0.5, max: 5, evidence: 'emerging',
    how: 'Giữ ẩm và tạo cảm giác mượt trên bề mặt; là chất cấp ẩm tốt, không phải chất bổ sung collagen cho da.',
    caution: 'Bôi collagen không làm tăng collagen trong da: phân tử quá lớn để vào tới lớp bì.',
    irritancy: 0, phase: 'cool',
  },
  // --- Đợt 3 (12/2026): hoạt chất mới ngoài danh mục cũ ---
  ing_butylresorcinol: {
    id: 'ing_butylresorcinol', name: '4-n-butylresorcinol', inci: 'Butylresorcinol', min: 0.1, max: 0.3, phMin: 4, phMax: 7, evidence: 'moderate',
    how: 'Ức chế tyrosinase mạnh hơn hexylresorcinol. Thử nghiệm nhãn mở 52 người, bôi 0,3% hai lần mỗi ngày trong 8 tuần: điểm nám mMASI giảm khoảng 56%.',
    caution: 'Thử nghiệm không có nhóm đối chứng và có tác giả làm cho hãng sản xuất. Tan kém trong nước, phải hoà trong glycol hoặc cồn.',
    irritancy: 1, phase: 'solvent',
  },
  ing_undecylenoyl_phenylalanine: {
    id: 'ing_undecylenoyl_phenylalanine', name: 'Undecylenoyl phenylalanine', inci: 'Undecylenoyl Phenylalanine', min: 1, max: 2, evidence: 'emerging',
    how: 'Chặn tín hiệu MSH nên hãm sắc tố từ gốc; dùng 2% trong các hỗn hợp làm sáng thương mại.',
    caution: 'Dữ liệu lâm sàng đều đo trên hỗn hợp nhiều hoạt chất, chưa có thử nghiệm riêng cho chất này.',
    irritancy: 0, phase: 'oil',
  },
  ing_tetrapeptide_30: {
    id: 'ing_tetrapeptide_30', name: 'Peptide tetrapeptide-30', inci: 'Tetrapeptide-30', min: 0.0005, max: 0.01, evidence: 'emerging',
    how: 'Peptide hãm tyrosinase, bán kèm trong hỗn hợp làm sáng; liều rất nhỏ.',
    caution: 'Bằng chứng gần như chỉ từ nhà cung cấp.',
    irritancy: 0, phase: 'cool',
  },
  ing_phytic_acid: {
    id: 'ing_phytic_acid', name: 'Axit phytic', inci: 'Phytic Acid', min: 0.05, max: 0.2, phMin: 3.5, phMax: 6, evidence: 'emerging',
    how: 'Giữ ion kim loại nên bảo vệ hoạt chất dễ oxy hoá; có thêm tác dụng làm sáng nhẹ.',
    caution: 'Trong công thức tự làm chủ yếu dùng như chất giữ kim loại, không phải chất làm sáng chính.',
    irritancy: 0, phase: 'water',
  },
  ing_ergothioneine: {
    id: 'ing_ergothioneine', name: 'Ergothioneine', inci: 'Ergothioneine', min: 0.01, max: 0.5, evidence: 'emerging',
    how: 'Chất chống oxy hoá chứa lưu huỳnh từ nấm, rất bền, được dùng nhiều trong serum cao cấp Nhật Bản.',
    caution: 'Tổng quan 2023 nói thẳng là còn thiếu bằng chứng trên người cho đường bôi; dữ liệu chủ yếu in vitro và trên động vật.',
    irritancy: 0, phase: 'water',
  },
  ing_idebenone: {
    id: 'ing_idebenone', name: 'Idebenone', inci: 'Idebenone', min: 0.1, max: 1, evidence: 'moderate',
    how: 'Họ hàng tổng hợp của coenzyme Q10, chống oxy hoá mạnh; có vài thử nghiệm nhỏ về nếp nhăn và độ ráp da ở 0,5–1%.',
    caution: 'Có báo cáo viêm da tiếp xúc dị ứng; màu cam dễ làm ố sản phẩm và vải.',
    irritancy: 1, phase: 'solvent',
  },
  ing_tocotrienols: {
    id: 'ing_tocotrienols', name: 'Tocotrienol (vitamin E dạng T3)', inci: 'Tocotrienols', min: 0.05, max: 1, evidence: 'emerging',
    how: 'Nhánh của vitamin E từ dầu cọ và cám gạo, chống oxy hoá trong pha dầu mạnh hơn tocopherol trong một số phép đo.',
    caution: 'Dữ liệu trên da người còn ít; dễ oxy hoá, cần đựng kín và tránh sáng.',
    irritancy: 0, phase: 'oil',
  },
  ing_melatonin: {
    id: 'ing_melatonin', name: 'Melatonin', inci: 'Melatonin', min: 0.01, max: 0.1, evidence: 'emerging',
    how: 'Chống oxy hoá, có vài thử nghiệm nhỏ về bảo vệ da khỏi tia UV và phục hồi ban đêm.',
    caution: 'Là hormone nên nhiều nước xếp vào thuốc; liều rất nhỏ và không dùng cho trẻ em.',
    irritancy: 0, minAge: 16, phase: 'solvent',
  },
  ing_palmitoyl_tripeptide38: {
    id: 'ing_palmitoyl_tripeptide38', name: 'Palmitoyl tripeptide-38', inci: 'Palmitoyl Tripeptide-38', min: 0.0002, max: 0.002, evidence: 'emerging',
    how: 'Hoạt chất của hỗn hợp Matrixyl synthe\'6, hướng tới nếp nhăn sâu; thường mua ở dạng dung dịch 2–6%.',
    caution: 'Thử nghiệm phần lớn do nhà sản xuất công bố; đọc kỹ nồng độ thật trên bảng thông số.',
    irritancy: 0, phase: 'cool',
  },
  ing_palmitoyl_tetrapeptide7: {
    id: 'ing_palmitoyl_tetrapeptide7', name: 'Palmitoyl tetrapeptide-7', inci: 'Palmitoyl Tetrapeptide-7', min: 0.0001, max: 0.001, evidence: 'moderate',
    how: 'Nửa còn lại của hỗn hợp Matrixyl 3000, đi cùng palmitoyl tripeptide-1 để giảm nếp nhăn.',
    caution: 'Bán ở dạng dung dịch rất loãng: tính liều theo bảng thông số, không theo tên.',
    irritancy: 0, phase: 'cool',
  },
  ing_dipeptide_diaminobutyroyl: {
    id: 'ing_dipeptide_diaminobutyroyl', name: 'Peptide SYN-AKE', inci: 'Dipeptide Diaminobutyroyl Benzylamide Diacetate', min: 0.5, max: 4, evidence: 'emerging',
    how: 'Peptide mô phỏng nọc rắn, làm dịu cơ biểu cảm cho nếp nhăn động; dùng dạng dung dịch 0,5–4%.',
    caution: 'Bằng chứng chủ yếu từ nhà cung cấp, cỡ mẫu nhỏ.',
    irritancy: 0, phase: 'cool',
  },
  ing_sh_oligopeptide_1: {
    id: 'ing_sh_oligopeptide_1', name: 'EGF (sh-oligopeptide-1)', inci: 'sh-Oligopeptide-1', min: 0.0001, max: 0.01, evidence: 'emerging',
    how: 'Yếu tố tăng trưởng biểu bì tái tổ hợp, rất phổ biến trong mỹ phẩm Hàn Quốc; thử nghiệm nhỏ cho thấy đỡ bọng mắt và mịn da hơn.',
    caution: 'Phân tử protein lớn, khó qua da lành; cần giữ lạnh và bảo quản kỹ. Người có tiền sử ung thư da nên hỏi bác sĩ.',
    irritancy: 0, phase: 'cool',
  },
  ing_salicyloyl_phytosphingosine: {
    id: 'ing_salicyloyl_phytosphingosine', name: 'Salicyloyl phytosphingosine', inci: 'Salicyloyl Phytosphingosine', min: 0.05, max: 0.2, evidence: 'emerging',
    how: 'Ghép gốc salicyl vào lipid hàng rào: vừa làm bong nhẹ lớp sừng vừa bù lipid, dịu hơn BHA thường.',
    caution: 'Liều thấp và tan trong pha dầu; không thay thế được BHA cho mụn ẩn nặng.',
    irritancy: 0, phase: 'oil',
  },
  ing_linoleic_acid: {
    id: 'ing_linoleic_acid', name: 'Axit linoleic (vitamin F)', inci: 'Linoleic Acid', min: 0.1, max: 2, evidence: 'moderate',
    how: 'Axit béo thiết yếu của hàng rào da; da mụn thường thiếu linoleic trong bã nhờn, bù vào giúp nhân mụn mềm hơn.',
    caution: 'Rất dễ ôi: cần vitamin E đi kèm, đựng kín, dùng trong vài tháng.',
    irritancy: 0, phase: 'oil',
  },
  ing_sodium_lactate: {
    id: 'ing_sodium_lactate', name: 'Natri lactat', inci: 'Sodium Lactate', min: 0.5, max: 5, phMin: 4, phMax: 7, evidence: 'moderate',
    how: 'Thành phần giữ ẩm tự nhiên của da (NMF), hút ẩm mạnh và giúp kem thấm nhanh.',
    caution: 'Trên 5% gây dính và có thể làm da nhạy cảm với nắng hơn.',
    irritancy: 0, phase: 'water',
  },
  ing_sodium_hyaluronate_crosspolymer: {
    id: 'ing_sodium_hyaluronate_crosspolymer', name: 'Hyaluronat liên kết chéo', inci: 'Sodium Hyaluronate Crosspolymer', min: 0.01, max: 0.5, evidence: 'emerging',
    how: 'HA nối mạng nên giữ nước trên bề mặt lâu hơn HA thường, cảm giác mượt và lâu khô.',
    caution: 'Chỉ nằm trên bề mặt da, không vào sâu; dùng nhiều dễ vo khi thoa.',
    irritancy: 0, phase: 'water',
  },
  ing_alpha_glucan_oligosaccharide: {
    id: 'ing_alpha_glucan_oligosaccharide', name: 'Alpha-glucan oligosaccharide', inci: 'Alpha-Glucan Oligosaccharide', min: 0.5, max: 5, evidence: 'emerging',
    how: 'Đường prebiotic nuôi vi khuẩn có lợi trên da, dùng trong sản phẩm cân bằng hệ vi sinh.',
    caution: 'Bằng chứng còn ít và phần lớn do nhà cung cấp công bố.',
    irritancy: 0, phase: 'water',
  },
  ing_lactococcus_ferment: {
    id: 'ing_lactococcus_ferment', name: 'Lactococcus ferment lysate', inci: 'Lactococcus Ferment Lysate', min: 0.5, max: 5, evidence: 'emerging',
    how: 'Dịch lên men hậu sinh học, có dữ liệu nhỏ về hỗ trợ hàng rào và giảm nhạy cảm.',
    caution: 'Nguyên liệu sinh học: cần bảo quản phổ rộng, không đun nóng lâu.',
    irritancy: 0, phase: 'cool',
  },
  ing_rice_ferment: {
    id: 'ing_rice_ferment', name: 'Dịch lên men gạo', inci: 'Rice Ferment Filtrate', min: 1, max: 20, evidence: 'emerging',
    how: 'Nước gạo lên men (sake kasu) giàu axit amin và đường nhỏ, dùng thay một phần nước trong toner Nhật Bản và Hàn Quốc.',
    caution: 'Mùi lên men rõ, dễ nhiễm khuẩn; bằng chứng làm sáng còn mỏng.',
    irritancy: 0, phase: 'water',
  },
  ing_succinic_acid: {
    id: 'ing_succinic_acid', name: 'Axit succinic', inci: 'Succinic Acid', min: 0.1, max: 1, phMin: 3, phMax: 5, evidence: 'emerging',
    how: 'Axit hai nhóm carboxyl, kháng khuẩn nhẹ với vi khuẩn mụn; có thử nghiệm 2024 cho mụn lưng trong công thức kèm niacinamide.',
    caution: 'Thử nghiệm đo trên cả công thức, không riêng axit succinic. Không phải chất thay thế BHA.',
    irritancy: 1, phase: 'water',
  },
  ing_propolis_extract: {
    id: 'ing_propolis_extract', name: 'Chiết xuất keo ong', inci: 'Propolis Extract', min: 0.1, max: 2, evidence: 'emerging',
    how: 'Keo ong kháng khuẩn và làm dịu, rất phổ biến trong mỹ phẩm Hàn Quốc cho da mụn và da khô.',
    caution: 'Là chất gây dị ứng tiếp xúc có tiếng: người dị ứng ong, phấn hoa hoặc nhựa cây nên tránh. Luôn thử vùng nhỏ.',
    irritancy: 1, scented: true, phase: 'solvent',
  },
  ing_salix_alba_bark_extract: {
    id: 'ing_salix_alba_bark_extract', name: 'Chiết xuất vỏ liễu trắng', inci: 'Salix Alba Bark Extract', min: 0.5, max: 5, evidence: 'emerging',
    how: 'Chứa salicin, chất tiền thân của axit salicylic; làm dịu và làm sạch nhẹ lỗ chân lông.',
    caution: 'Không phải BHA: lượng axit salicylic sinh ra trên da rất nhỏ, đừng kỳ vọng như BHA 2%.',
    irritancy: 0, phase: 'cool',
  },
  ing_scutellaria_baicalensis_root_extract: {
    id: 'ing_scutellaria_baicalensis_root_extract', name: 'Chiết xuất hoàng cầm', inci: 'Scutellaria Baicalensis Root Extract', min: 0.1, max: 2, evidence: 'emerging',
    how: 'Giàu baicalin, chống oxy hoá và làm dịu đỏ; hay đi cùng rau má trong sản phẩm cho da nhạy cảm.',
    caution: 'Màu vàng rõ, có thể làm ố sản phẩm trắng.',
    irritancy: 0, phase: 'cool',
  },
  ing_lactoferrin: {
    id: 'ing_lactoferrin', name: 'Lactoferrin', inci: 'Lactoferrin', min: 0.01, max: 0.5, evidence: 'emerging',
    how: 'Protein sữa giữ sắt, kháng khuẩn nhẹ; có thử nghiệm nhỏ về giảm mụn viêm khi uống và vài dữ liệu cho đường bôi.',
    caution: 'Là protein: giữ nhiệt độ thấp, cần bảo quản chặt, tránh người dị ứng đạm sữa.',
    irritancy: 0, phase: 'cool',
  },

  // --- Đợt 4 (12/2026): hoạt chất bổ sung, nhóm chống oxy hoá, peptide và cấp ẩm ---
  ing_sulfur: {
    id: 'ing_sulfur', name: 'Lưu huỳnh', inci: 'Sulfur', min: 3, max: 10, evidence: 'moderate',
    how: 'Hoạt chất trị mụn lâu đời, làm bong lớp sừng và kìm vi khuẩn; chuyên luận không kê đơn của Mỹ cho 3–10% cho mụn.',
    caution: 'Mùi trứng thối, làm khô và bong da. Không tan, phải làm dạng huyền phù nên hợp mặt nạ hoặc kem chấm hơn là kem dưỡng.',
    irritancy: 2, phase: 'none',
    limit: 'Mỹ: 3–10% trong chuyên luận trị mụn không kê đơn. EU không giới hạn riêng cho mỹ phẩm.',
  },
  ing_tetrahydrocurcumin: {
    id: 'ing_tetrahydrocurcumin', name: 'Tetrahydrocurcumin', inci: 'Tetrahydrodiferuloylmethane', min: 0.05, max: 0.5, evidence: 'emerging',
    how: 'Dạng nghệ đã khử màu: chống oxy hoá mạnh và ức chế tyrosinase trong thí nghiệm, dùng cho da xỉn và thâm.',
    caution: 'Vẫn có thể ngả vàng theo thời gian. Dữ liệu trên người còn ít.',
    irritancy: 0, phase: 'oil',
  },
  ing_pinus_pinaster_bark_extract: {
    id: 'ing_pinus_pinaster_bark_extract', name: 'Chiết xuất vỏ thông biển (pycnogenol)', inci: 'Pinus Pinaster Bark Extract', min: 0.5, max: 2, evidence: 'emerging',
    how: 'Giàu procyanidin, chống oxy hoá và làm dịu; có thử nghiệm giảm nám nhưng là đường uống.',
    caution: 'Bằng chứng mạnh nhất là của dạng uống; dữ liệu bôi ngoài da còn mỏng. Màu nâu đỏ, dễ làm sẫm công thức.',
    irritancy: 0, phase: 'water',
  },
  ing_silybum_marianum_fruit_extract: {
    id: 'ing_silybum_marianum_fruit_extract', name: 'Chiết xuất kế sữa (silymarin)', inci: 'Silybum Marianum Fruit Extract', min: 0.1, max: 1, evidence: 'emerging',
    how: 'Silymarin chống oxy hoá và làm dịu; một thử nghiệm nhỏ trên da đỏ kiểu trứng cá đỏ cho kết quả khả quan khi đi cùng MSM.',
    caution: 'Tan kém trong nước, phải hoà trước trong propanediol hoặc cồn.',
    irritancy: 0, phase: 'solvent',
  },
  ing_hydroxytyrosol: {
    id: 'ing_hydroxytyrosol', name: 'Hydroxytyrosol', inci: 'Hydroxytyrosol', min: 0.01, max: 0.1, evidence: 'emerging',
    how: 'Polyphenol của quả ô liu, một trong những chất chống oxy hoá mạnh nhất tính theo nồng độ; dùng liều rất thấp.',
    caution: 'Nồng độ cao có màu và mùi rõ. Dữ liệu trên da người còn ít.',
    irritancy: 0, phase: 'water',
  },
  ing_quercetin: {
    id: 'ing_quercetin', name: 'Quercetin', inci: 'Quercetin', min: 0.05, max: 0.5, evidence: 'emerging',
    how: 'Flavonoid chống oxy hoá và kháng viêm trong thí nghiệm, hay đi cùng vitamin C và E.',
    caution: 'Tan rất kém và có màu vàng; phải hoà trong cồn hoặc glycol trước khi cho vào công thức.',
    irritancy: 0, phase: 'solvent',
  },
  ing_spermidine: {
    id: 'ing_spermidine', name: 'Spermidin', inci: 'Spermidine', min: 0.0005, max: 0.005, evidence: 'emerging',
    how: 'Polyamine liên quan tới quá trình tự thực bào của tế bào; được thử cho tóc và da lão hoá.',
    caution: 'Phần lớn dữ liệu là đường uống hoặc trong ống nghiệm. Liều rất thấp, cần cân chính xác.',
    irritancy: 0, phase: 'water',
  },
  ing_saccharide_isomerate: {
    id: 'ing_saccharide_isomerate', name: 'Saccharide isomerate', inci: 'Saccharide Isomerate', min: 1, max: 5, evidence: 'moderate',
    how: 'Phức đường gắn vào lớp sừng nên giữ ẩm kéo dài qua nhiều lần rửa mặt; dữ liệu chủ yếu của nhà cung cấp.',
    caution: 'Dung dịch màu nâu nhạt, có thể làm sẫm kem trắng.',
    irritancy: 0, phase: 'water',
  },
  ing_xylitylglucoside: {
    id: 'ing_xylitylglucoside', name: 'Xylitylglucoside', inci: 'Xylitylglucoside', min: 1, max: 3, evidence: 'moderate',
    how: 'Thường bán kèm anhydroxylitol và xylitol: giữ nước và giúp da tự giữ nước tốt hơn sau vài tuần.',
    irritancy: 0, phase: 'water',
  },
  ing_taurine: {
    id: 'ing_taurine', name: 'Taurin', inci: 'Taurine', min: 0.5, max: 2, evidence: 'emerging',
    how: 'Chất điều hoà áp suất thẩm thấu tự nhiên của da, giúp tế bào giữ nước khi môi trường khô.',
    irritancy: 0, phase: 'water',
  },
  ing_carnosine: {
    id: 'ing_carnosine', name: 'Carnosin', inci: 'Carnosine', min: 0.5, max: 2, evidence: 'emerging',
    how: 'Dipeptide chống glycat hoá, nhắm vào phản ứng đường gắn vào collagen làm da vàng và cứng.',
    caution: 'Bằng chứng trên da người còn ít, phần lớn là thí nghiệm trong ống nghiệm.',
    irritancy: 0, phase: 'water',
  },
  ing_creatine: {
    id: 'ing_creatine', name: 'Creatin', inci: 'Creatine', min: 0.5, max: 2, evidence: 'emerging',
    how: 'Cấp năng lượng cho tế bào da, có vài nghiên cứu về nếp nhăn và độ đàn hồi do nhà sản xuất thực hiện.',
    caution: 'Tan kém ở nhiệt độ phòng: hoà vào pha nước lúc 50–60 °C.',
    irritancy: 0, phase: 'water',
  },
  ing_acetyl_tetrapeptide5: {
    id: 'ing_acetyl_tetrapeptide5', name: 'Acetyl tetrapeptide-5', inci: 'Acetyl Tetrapeptide-5', min: 2, max: 5, evidence: 'emerging',
    how: 'Peptide cho vùng mắt, nhắm vào bọng mắt do ứ dịch; thường bán ở dạng dung dịch loãng nên dùng 2–5% dung dịch.',
    caution: 'Thử nghiệm của nhà cung cấp, cỡ mẫu nhỏ.',
    irritancy: 0, phase: 'water',
  },
  ing_oligopeptide_68: {
    id: 'ing_oligopeptide_68', name: 'Oligopeptide-68', inci: 'Oligopeptide-68', min: 1, max: 4, evidence: 'emerging',
    how: 'Peptide làm sáng, tác động lên đường truyền tín hiệu tạo melanin; bán ở dạng dung dịch, dùng 1–4%.',
    caution: 'Dữ liệu từ nhà cung cấp là chính.',
    irritancy: 0, phase: 'water',
  },
  ing_nonapeptide_1: {
    id: 'ing_nonapeptide_1', name: 'Nonapeptid-1', inci: 'Nonapeptide-1', min: 1, max: 5, evidence: 'emerging',
    how: 'Chặn hormone kích thích tế bào sắc tố trong thí nghiệm, dùng cho thâm và nám cùng hoạt chất làm sáng khác.',
    caution: 'Chưa có thử nghiệm lâm sàng độc lập đủ lớn.',
    irritancy: 0, phase: 'water',
  },
  ing_hexapeptide_11: {
    id: 'ing_hexapeptide_11', name: 'Hexapeptide-11', inci: 'Hexapeptide-11', min: 1, max: 5, evidence: 'emerging',
    how: 'Peptide từ men, được quảng bá cho độ đàn hồi và da lão hoá; dùng ở dạng dung dịch.',
    caution: 'Bằng chứng còn ít và phần lớn do nhà cung cấp công bố.',
    irritancy: 0, phase: 'water',
  },
  ing_decapeptide_12: {
    id: 'ing_decapeptide_12', name: 'Decapeptide-12', inci: 'Decapeptide-12', min: 0.01, max: 0.1, evidence: 'emerging',
    how: 'Ức chế tyrosinase, có vài thử nghiệm nhỏ cho nám khi dùng liên tục nhiều tháng.',
    caution: 'Liều rất thấp, cần cân chính xác; dữ liệu còn mỏng.',
    irritancy: 0, phase: 'water',
  },
  ing_retinyl_propionate: {
    id: 'ing_retinyl_propionate', name: 'Retinyl propionat', inci: 'Retinyl Propionate', min: 0.1, max: 0.3, evidence: 'moderate',
    how: 'Este retinoid dịu hơn retinol, có nghiên cứu về nếp nhăn và sắc da khi dùng nhiều tháng.',
    caution: 'Vẫn là retinoid: không dùng khi mang thai, tránh nắng, cho vào lúc nguội và đóng chai kín sáng.',
    irritancy: 1, pregnancy: 'avoid', phase: 'oil',
  },
  ing_ceramide_ng: {
    id: 'ing_ceramide_ng', name: 'Ceramide NG', inci: 'Ceramide NG', min: 0.05, max: 0.5, evidence: 'moderate',
    how: 'Một trong các ceramide của lớp sừng, dùng cùng ceramide NP, cholesterol và axit béo để vá hàng rào da.',
    caution: 'Phải đun 70 °C và cần chất hỗ trợ hoà tan, nếu không sẽ kết tinh lại.',
    irritancy: 0, phase: 'oil',
  },
  ing_boswellia_serrata_extract: {
    id: 'ing_boswellia_serrata_extract', name: 'Chiết xuất nhũ hương Ấn Độ', inci: 'Boswellia Serrata Extract', min: 0.5, max: 2, evidence: 'emerging',
    how: 'Axit boswellic kháng viêm trong thí nghiệm; được dùng cho da đỏ, da dễ kích ứng và da mụn viêm.',
    caution: 'Mùi nhựa cây rõ, tan kém trong nước.',
    irritancy: 0, phase: 'solvent',
  },
}

export const EVIDENCE: Record<Evidence, string> = { strong: 'Bằng chứng mạnh', moderate: 'Bằng chứng vừa', emerging: 'Bằng chứng còn ít' }

/** Hoạt chất theo vấn đề da, xếp theo mức ưu tiên khi chọn cho khung công thức. */
export const CONCERN_ACTIVES: Record<string, { intro: string; ids: string[] }> = {
  acne: {
    intro: 'Giảm dầu, thông thoáng lỗ chân lông và làm dịu viêm. Mụn viêm nặng, mụn nang cần bác sĩ da liễu.',
    ids: ['ing_salicylic_acid', 'ing_azelaic_acid', 'ing_niacinamide', 'ing_zinc_pca', 'ing_capryloyl_salicylic_acid', 'ing_gluconolactone', 'ing_houttuynia_cordata_extract', 'ing_artemisia_princeps_leaf_extract', 'ing_sodium_ascorbyl_phosphate', 'ing_succinic_acid', 'ing_linoleic_acid', 'ing_propolis_extract', 'ing_lactoferrin', 'ing_green_tea', 'ing_tea_tree_oil', 'ing_sulfur', 'ing_boswellia_serrata_extract'],
  },
  blackheads: {
    intro: 'Hoạt chất tan trong dầu làm sạch sâu lỗ chân lông; kết hợp mặt nạ đất sét định kỳ.',
    ids: ['ing_salicylic_acid', 'ing_capryloyl_salicylic_acid', 'ing_niacinamide', 'ing_mandelic_acid', 'ing_salicyloyl_phytosphingosine', 'ing_linoleic_acid', 'ing_gluconolactone', 'ing_kaolin'],
  },
  oiliness: {
    intro: 'Điều tiết bã nhờn và giữ đủ ẩm; da thiếu nước thường tiết dầu nhiều hơn.',
    ids: ['ing_niacinamide', 'ing_zinc_pca', 'ing_potassium_azeloyl_diglycinate', 'ing_green_tea', 'ing_witch_hazel', 'ing_kaolin', 'ing_sulfur'],
  },
  pores: {
    intro: 'Lỗ chân lông trông nhỏ hơn khi bớt dầu và bớt tắc nghẽn; không có hoạt chất thu nhỏ vĩnh viễn.',
    ids: ['ing_niacinamide', 'ing_salicylic_acid', 'ing_mandelic_acid', 'ing_glycolic_acid', 'ing_salicyloyl_phytosphingosine', 'ing_zinc_pca', 'ing_kaolin'],
  },
  dark_spots: {
    intro: 'Kết hợp hoạt chất ức chế sắc tố với chống nắng hằng ngày; thâm sau mụn mờ trong 6–12 tuần.',
    ids: ['ing_niacinamide', 'ing_tranexamic_acid', 'ing_thiamidol', 'ing_butylresorcinol', 'ing_undecylenoyl_phenylalanine', 'ing_azelaic_acid', 'ing_alpha_arbutin', 'ing_hexylresorcinol', 'ing_kojic_acid', 'ing_glabridin', 'ing_ethyl_ascorbic_acid', 'ing_acetyl_glucosamine', 'ing_ascorbic_acid', 'ing_lactic_acid', 'ing_oligopeptide_68', 'ing_nonapeptide_1', 'ing_decapeptide_12', 'ing_tetrahydrocurcumin'],
  },
  sun_damage: {
    intro: 'Chống oxy hoá, làm dịu và làm đều màu; chống nắng phổ rộng là bước quan trọng nhất.',
    ids: ['ing_niacinamide', 'ing_green_tea', 'ing_panax_ginseng_root_extract', 'ing_tocopherol', 'ing_ascorbic_acid', 'ing_coenzyme_q10', 'ing_idebenone', 'ing_ergothioneine', 'ing_tocotrienols', 'ing_melatonin', 'ing_ferulic_acid', 'ing_resveratrol', 'ing_ectoin', 'ing_hydroxyectoine', 'ing_panthenol', 'ing_pinus_pinaster_bark_extract', 'ing_hydroxytyrosol', 'ing_quercetin'],
  },
  aging: {
    intro: 'Retinoid có bằng chứng mạnh nhất; kết hợp chống oxy hoá, dưỡng ẩm và chống nắng.',
    ids: ['ing_retinol', 'ing_retinal', 'ing_hpr', 'ing_retinyl_retinoate', 'ing_bakuchiol', 'ing_niacinamide', 'ing_adenosine', 'ing_palmitoyl_pentapeptide4', 'ing_copper_tripeptide_1', 'ing_palmitoyl_tripeptide_1', 'ing_palmitoyl_tetrapeptide7', 'ing_palmitoyl_tripeptide38', 'ing_ascorbic_acid', 'ing_coenzyme_q10', 'ing_sodium_hyaluronate', 'ing_retinyl_propionate', 'ing_hexapeptide_11', 'ing_carnosine', 'ing_creatine', 'ing_acetyl_tetrapeptide5', 'ing_spermidine'],
  },
  dehydration: {
    intro: 'Bổ sung chất hút ẩm nhiều kích thước phân tử, khoá lại bằng dầu nhẹ.',
    ids: ['ing_glycerin', 'ing_sodium_hyaluronate', 'ing_polyglutamic_acid', 'ing_hydrolyzed_hyaluronic_acid', 'ing_trehalose', 'ing_ectoin', 'ing_hydroxyectoine', 'ing_saccharomyces_ferment', 'ing_rice_ferment', 'ing_sodium_lactate', 'ing_sodium_hyaluronate_crosspolymer', 'ing_hydrolyzed_collagen', 'ing_urea', 'ing_sodium_pca', 'ing_betaine', 'ing_panthenol', 'ing_saccharide_isomerate', 'ing_xylitylglucoside', 'ing_taurine'],
  },
  redness: {
    intro: 'Làm dịu, phục hồi hàng rào da; tránh hương liệu, tinh dầu, cồn khô và axit nồng độ cao.',
    ids: ['ing_panthenol', 'ing_centella', 'ing_madecassoside', 'ing_asiaticoside', 'ing_scutellaria_baicalensis_root_extract', 'ing_lactobacillus_ferment_lysate', 'ing_lactococcus_ferment', 'ing_artemisia_princeps_leaf_extract', 'ing_glycyrrhetinic_acid', 'ing_bisabolol', 'ing_dipotassium_glycyrrhizate', 'ing_colloidal_oatmeal', 'ing_beta_glucan', 'ing_allantoin', 'ing_green_tea', 'ing_aloe', 'ing_boswellia_serrata_extract', 'ing_silybum_marianum_fruit_extract'],
  },
  dullness: {
    intro: 'Tẩy da chết nhẹ và làm sáng giúp da đều màu, bắt sáng hơn.',
    ids: ['ing_gluconolactone', 'ing_lactic_acid', 'ing_mandelic_acid', 'ing_glycolic_acid', 'ing_niacinamide', 'ing_tranexamic_acid', 'ing_ethyl_ascorbic_acid', 'ing_ascorbyl_glucoside', 'ing_ascorbic_acid', 'ing_tetrahydrocurcumin', 'ing_hydroxytyrosol'],
  },
  uneven_texture: {
    intro: 'Làm mềm và tẩy lớp sừng dày; tăng dần nồng độ để da thích nghi.',
    ids: ['ing_gluconolactone', 'ing_lactic_acid', 'ing_mandelic_acid', 'ing_glycolic_acid', 'ing_lactobionic_acid', 'ing_salicyloyl_phytosphingosine', 'ing_succinic_acid', 'ing_urea', 'ing_salicylic_acid', 'ing_capryloyl_salicylic_acid', 'ing_retinyl_propionate'],
  },
  eczema_prone: {
    intro: 'Phục hồi lipid hàng rào, dưỡng ẩm dày, không hương liệu. Đợt viêm cấp cần bác sĩ.',
    ids: ['ing_urea', 'ing_colloidal_oatmeal', 'ing_ectoin', 'ing_panthenol', 'ing_cholesterol', 'ing_ceramide_np', 'ing_ceramide_ap', 'ing_ceramide_eop', 'ing_linoleic_acid', 'ing_alpha_glucan_oligosaccharide', 'ing_glycyrrhetinic_acid', 'ing_bifida_ferment', 'ing_beta_glucan', 'ing_sunflower', 'ing_shea', 'ing_squalane', 'ing_glycerin', 'ing_ceramide_ng', 'ing_taurine'],
  },
  scalp_dandruff: {
    intro: 'Làm bong vảy và giảm dầu ở da đầu; dùng trong dầu gội rửa trôi.',
    ids: ['ing_salicylic_acid', 'ing_salix_alba_bark_extract', 'ing_zinc_pca', 'ing_dipotassium_glycyrrhizate', 'ing_panthenol', 'ing_sulfur'],
  },
}

export type ProfileInput = {
  skin_type: string
  sensitivity: string
  concerns: string[]
  preferences: string[]
  /** Mã chất cần tránh (AVOID trong lib/labels) */
  avoid_ingredients?: string[]
  allergies: string | null
  pregnant_or_nursing: boolean
  age_group: string | null
  climate_zone: string | null
  sun_exposure: string | null
}

export type PlanItem = { active: Active; concern: string; status: 'ok' | 'caution'; note?: string }
export type Excluded = { active: Active; concern: string; reason: string }
export type ActivePlan = { items: PlanItem[]; excluded: Excluded[] }

const allergyTerms = (s: string | null) =>
  (s ?? '').toLowerCase().split(/[,;\n]+/).map((t) => t.trim()).filter((t) => t.length >= 3)

/** Xét một hoạt chất với hồ sơ: loại bỏ (kèm lý do), thận trọng hoặc phù hợp. */
export function judgeActive(a: Active, p: ProfileInput): { status: 'ok' | 'caution' | 'excluded'; reason?: string } {
  const terms = allergyTerms(p.allergies)
  if (terms.some((t) => a.name.toLowerCase().includes(t) || a.inci.toLowerCase().includes(t)))
    return { status: 'excluded', reason: 'Trùng với dị ứng bạn đã ghi' }
  if (a.pregnancy === 'avoid' && p.pregnant_or_nursing) return { status: 'excluded', reason: 'Không dùng khi mang thai hoặc cho con bú' }
  if (a.minAge && p.age_group === 'under_18') return { status: 'excluded', reason: `Không khuyến nghị dưới ${a.minAge} tuổi khi tự pha` }
  const avoid = p.avoid_ingredients ?? []
  if ((avoid.includes('retinoid') && a.id === 'ing_retinol') || (avoid.includes('exfoliant_acid') && (a.id === 'ing_salicylic_acid' || a.id === 'ing_lactic_acid')))
    return { status: 'excluded', reason: 'Thuộc nhóm chất bạn cần tránh' }
  if (a.scented && (p.preferences.includes('fragrance_free') || p.preferences.includes('essential_oil_free')))
    return { status: 'excluded', reason: 'Có tinh dầu, trái với ưu tiên của bạn' }
  if (a.scented && p.sensitivity === 'high') return { status: 'excluded', reason: 'Tinh dầu dễ gây kích ứng da rất nhạy cảm' }
  if (a.irritancy === 2 && (p.sensitivity === 'high' || p.skin_type === 'sensitive'))
    return { status: 'excluded', reason: 'Dễ kích ứng với da nhạy cảm' }
  const notes: string[] = []
  if (a.irritancy === 2 || (a.irritancy === 1 && p.sensitivity !== 'low')) notes.push('bắt đầu ở nồng độ thấp nhất, thử trên vùng da nhỏ')
  if (a.drying && p.skin_type === 'dry') notes.push('dễ làm khô da khô, dùng cách ngày')
  if (a.pregnancy === 'caution' && p.pregnant_or_nursing) notes.push('mang thai hoặc cho con bú: dùng nồng độ thấp, hỏi bác sĩ nếu dùng diện rộng')
  if (a.irritancy >= 1 && p.age_group === 'under_18') notes.push('dưới 18 tuổi: dùng nồng độ thấp')
  return notes.length ? { status: 'caution', reason: notes.join('; ') } : { status: 'ok' }
}

/** Kế hoạch hoạt chất cho một hồ sơ: mỗi vấn đề da lấy các hoạt chất phù hợp, kèm danh sách bị loại. */
export function planActives(p: ProfileInput): ActivePlan {
  const items: PlanItem[] = []
  const excluded: Excluded[] = []
  const seen = new Set<string>()
  for (const c of p.concerns) {
    const group = CONCERN_ACTIVES[c]
    if (!group) continue
    for (const id of group.ids) {
      const a = ACTIVES[id]
      if (!a || seen.has(id)) continue
      seen.add(id)
      const j = judgeActive(a, p)
      if (j.status === 'excluded') excluded.push({ active: a, concern: c, reason: j.reason! })
      else items.push({ active: a, concern: c, status: j.status, note: j.reason })
    }
  }
  return { items, excluded }
}

// ---------------------------------------------------------------------------
// Khung công thức
// ---------------------------------------------------------------------------
export type Base = 'gel' | 'lotion' | 'cream'
export type SkeletonItem = { id: string; name: string; pct: number | 'qs'; note?: string }
export type SkeletonPhase = { code: string; name: string; items: SkeletonItem[] }
export type Skeleton = {
  base: Base
  baseName: string
  why: string[]
  phases: SkeletonPhase[]
  ph: [number, number]
  actives: string[]
  notes: string[]
}

const BASE_NAME: Record<Base, string> = {
  gel: 'Gel dưỡng không dầu',
  lotion: 'Lotion (nhũ tương mỏng)',
  cream: 'Kem dưỡng giàu dầu',
}

const NAMES: Record<string, string> = {
  ing_aqua: 'Nước cất', ing_xanthan: 'Gôm xanthan', ing_sodium_phytate: 'Natri phytat', ing_propanediol: 'Propanediol',
  ing_olivate_blend: 'Chất nhũ hoá gốc ô liu', ing_cetyl_alcohol: 'Cồn béo cetyl', ing_cetearyl_alcohol: 'Cồn béo cetearyl',
  ing_cct: 'Triglyceride caprylic/capric', ing_coco_caprylate: 'Coco-caprylate/caprate', ing_dimethicone: 'Dimethicone',
  ing_phenoxyethanol: 'Phenoxyethanol', ing_ehg: 'Ethylhexylglycerin', ing_citric_acid: 'Axit citric', ing_sodium_hydroxide: 'Natri hydroxit (dung dịch 10%)',
}
const nameOf = (id: string) => ACTIVES[id]?.name ?? NAMES[id] ?? id

/** Chọn nền theo loại da, khí hậu, tuổi và ưu tiên kết cấu. */
export function chooseBase(p: ProfileInput): { base: Base; why: string[] } {
  let score = 0
  const why: string[] = []
  const add = (n: number, text: string) => { score += n; why.push(text) }
  if (p.skin_type === 'dry') add(2, 'da khô cần nhiều dầu và lớp khoá ẩm')
  if (p.skin_type === 'oily') add(-2, 'da dầu hợp nền không dầu hoặc ít dầu')
  if (p.skin_type === 'combination') add(-1, 'da hỗn hợp nên dùng nền mỏng nhẹ')
  if (p.climate_zone === 'hot_humid') add(-1, 'khí hậu nóng ẩm nên chọn kết cấu nhẹ')
  if (p.climate_zone === 'cold_dry') add(1, 'khí hậu lạnh khô cần dưỡng dày hơn')
  if (p.climate_zone === 'air_conditioned') add(1, 'phòng máy lạnh làm da mất nước nhanh')
  if (p.age_group === '45_59' || p.age_group === '60_plus') add(1, 'da lớn tuổi tiết ít bã nhờn hơn')
  if (p.concerns.includes('eczema_prone')) add(1, 'da cơ địa cần phục hồi lipid')
  if (p.concerns.includes('oiliness') || p.concerns.includes('acne')) add(-1, 'tránh nền giàu dầu khi da nhiều dầu hoặc mụn')
  if (p.preferences.includes('light_texture')) add(-1, 'bạn thích kết cấu mỏng nhẹ')
  if (p.preferences.includes('rich_texture')) add(1, 'bạn thích kết cấu đặc, giàu dưỡng')
  const base: Base = score <= -2 ? 'gel' : score >= 2 ? 'cream' : 'lotion'
  return { base, why }
}

const round2 = (x: number) => Math.round(x * 100) / 100

/** Cặp không đặt chung một sản phẩm: arbutin cùng AHA/BHA có thể giải phóng hydroquinon; retinoid cùng axit dễ kích ứng. */
export const CONFLICTS: [string, string][] = [
  ['ing_alpha_arbutin', 'ing_salicylic_acid'], ['ing_alpha_arbutin', 'ing_lactic_acid'],
  ['ing_retinol', 'ing_salicylic_acid'], ['ing_retinol', 'ing_lactic_acid'], ['ing_retinol', 'ing_gluconolactone'],
  ['ing_salicylic_acid', 'ing_lactic_acid'],
]
/** Vì sao một cặp trong CONFLICTS không nên chung một sản phẩm, và cách xử lý */
export const conflictWhy = (a: string) => (a === 'ing_alpha_arbutin'
  ? 'Arbutin trong môi trường axit tẩy da chết có thể thuỷ phân thành hydroquinon.'
  : 'Cộng dồn hai hoạt chất mạnh làm tăng kích ứng, bong tróc; mỗi chất cần pH riêng.')
export const CONFLICT_FIX = 'Tách thành hai sản phẩm, dùng vào buổi khác nhau.'

/**
 * Xung đột hoạt chất theo hồ sơ da: cặp không nên pha chung (bỏ cặp có chất đã bị loại),
 * chất nên loại và chất cần thận trọng với làn da này. `mine`: có trong nhóm hoạt chất hợp mục tiêu của hồ sơ.
 */
export function skinConflicts(p: ProfileInput) {
  const planned = new Set(planActives(p).items.map((i) => i.active.id))
  const judged = Object.values(ACTIVES).map((a) => ({ a, j: judgeActive(a, p) }))
  const out = new Set(judged.filter((x) => x.j.status === 'excluded').map((x) => x.a.id))
  return {
    pairs: CONFLICTS.filter(([a, b]) => !out.has(a) && !out.has(b))
      .map(([a, b]) => ({ a: ACTIVES[a], b: ACTIVES[b], why: conflictWhy(a), mine: planned.has(a) || planned.has(b) }))
      .sort((x, y) => Number(y.mine) - Number(x.mine)),
    excluded: judged.filter((x) => x.j.status === 'excluded').map((x) => ({ active: x.a, reason: x.j.reason! })),
    caution: judged.filter((x) => x.j.status === 'caution').map((x) => ({ active: x.a, reason: x.j.reason! })),
  }
}

const conflicts = (a: string, b: string) => CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

/**
 * Khung công thức 100 g cho một hồ sơ: nền + tối đa 3 hoạt chất (mỗi vấn đề da một hoạt chất),
 * hệ bảo quản phenoxyethanol/ethylhexylglycerin, pH chung của các hoạt chất. Không có hương liệu.
 * Là điểm bắt đầu để chỉnh trong trình soạn; phải tự kiểm tra độ ổn định và pH thực tế.
 */
export function buildSkeleton(p: ProfileInput): Skeleton {
  const { base, why } = chooseBase(p)
  const notes: string[] = []
  const terms = allergyTerms(p.allergies)
  const allowed = (id: string) => !terms.some((t) => nameOf(id).toLowerCase().includes(t))

  // 1. Chọn hoạt chất: mỗi vấn đề da lấy hoạt chất đầu tiên đưa được vào khung
  const plan = planActives(p)
  const picked: PlanItem[] = []
  for (const c of p.concerns) {
    if (picked.length >= 3) break
    const cand = plan.items.find((i) => CONCERN_ACTIVES[c]?.ids.includes(i.active.id) && i.active.phase !== 'none'
      && i.active.id !== 'ing_glycerin' && !(i.active.phase === 'oil' && base === 'gel')
      && !picked.some((x) => x.active.id === i.active.id || conflicts(x.active.id, i.active.id)))
    if (cand) picked.push(cand)
  }
  for (const i of plan.items) {
    if (i.active.phase === 'oil' && base === 'gel' && p.concerns.some((c) => CONCERN_ACTIVES[c]?.ids[0] === i.active.id))
      notes.push(`${i.active.name} cần nền nhũ tương nên không đưa vào gel; dùng sản phẩm riêng buổi tối.`)
  }
  const sepActs = plan.items.filter((i) => i.active.phase !== 'none' && !picked.some((x) => x.active.id === i.active.id)
    && picked.some((x) => conflicts(x.active.id, i.active.id)) && p.concerns.some((c) => CONCERN_ACTIVES[c]?.ids[0] === i.active.id))
  for (const i of sepActs) notes.push(`${i.active.name} không đặt chung với hoạt chất đã chọn; nếu cần, dùng sản phẩm riêng vào buổi khác.`)
  if (plan.items.some((i) => i.active.id === 'ing_ascorbic_acid'))
    notes.push('Vitamin C dạng axit kém bền trong nước nên không đưa vào khung; nếu dùng, pha serum riêng lượng nhỏ, pH dưới 3,5, dùng hết trong 2–4 tuần.')

  // 2. pH chung; bỏ hoạt chất cuối nếu không giao nhau
  let ph: [number, number] = [5, 6]
  for (;;) {
    const mins = picked.map((i) => i.active.phMin).filter((x): x is number => x != null)
    const maxs = picked.map((i) => i.active.phMax).filter((x): x is number => x != null)
    const lo = mins.length ? Math.max(...mins) : 5
    const hi = maxs.length ? Math.min(...maxs) : 6.5
    if (lo <= hi || picked.length <= 1) {
      ph = [round2(lo), round2(Math.min(hi, lo + 1, 6.5))]
      break
    }
    const dropped = picked.pop()!
    notes.push(`${dropped.active.name} cần pH khác với hoạt chất chính nên tách sang sản phẩm riêng.`)
  }

  // 3. Liều: thận trọng dùng mức thấp, còn lại dùng giữa khoảng
  const dose = (i: PlanItem) => round2(i.status === 'caution' ? i.active.min : (i.active.min + i.active.max) / 2)

  const water: SkeletonItem[] = [{ id: 'ing_aqua', name: nameOf('ing_aqua'), pct: 'qs' }]
  const oil: SkeletonItem[] = []
  const cool: SkeletonItem[] = []
  const solvent: SkeletonItem[] = []
  const has = (id: string) => [...water, ...oil, ...cool, ...solvent].some((x) => x.id === id)
  const put = (arr: SkeletonItem[], id: string, pct: number, note?: string) => { if (allowed(id) && !has(id)) arr.push({ id, name: nameOf(id), pct, note }) }

  put(water, 'ing_glycerin', base === 'cream' ? 4 : 3)
  if (p.concerns.includes('dehydration') || base === 'gel') put(water, 'ing_sodium_hyaluronate', 0.2, 'rắc vào glycerin trước khi cho nước để không vón')
  put(water, 'ing_sodium_phytate', 0.1, 'tạo phức kim loại, hỗ trợ bảo quản')
  if (base === 'gel') put(water, 'ing_xanthan', 0.5, 'phân tán trong glycerin, khuấy đến khi trong')

  for (const i of picked) {
    const a = i.active
    if (a.phase === 'solvent') {
      const solv = Math.max(3, round2(dose(i) * 4))
      put(solvent, 'ing_propanediol', solv, 'hoà tan axit salicylic, đun ấm 40–50 °C')
      put(solvent, a.id, dose(i))
    } else if (a.phase === 'oil') put(cool, a.id, dose(i), 'tan trong dầu: cho vào khi nhũ tương đã nguội dưới 40 °C; đựng chai tối, kín khí')
    else if (a.phase === 'water') put(water, a.id, dose(i))
    else put(cool, a.id, dose(i))
  }

  if (base !== 'gel') {
    const rich = base === 'cream'
    put(oil, 'ing_olivate_blend', rich ? 5 : 4, 'nhũ hoá, đun 75 °C')
    put(oil, rich ? 'ing_cetearyl_alcohol' : 'ing_cetyl_alcohol', rich ? 2 : 1, 'làm đặc, ổn định')
    const oily = p.skin_type === 'oily' || p.skin_type === 'combination' || p.concerns.includes('acne')
    if (rich) {
      if (!p.preferences.includes('no_nut_oils')) put(oil, 'ing_shea', 5)
      put(oil, 'ing_sunflower', p.preferences.includes('no_nut_oils') ? 8 : 5)
      put(oil, 'ing_squalane', 4)
      put(oil, 'ing_cct', 3)
    } else if (oily) {
      put(oil, 'ing_squalane', 3)
      put(oil, 'ing_coco_caprylate', 4)
    } else {
      put(oil, 'ing_squalane', 3)
      put(oil, 'ing_sunflower', 3)
      put(oil, 'ing_cct', 3)
    }
    put(oil, 'ing_tocopherol', 0.3, 'chống ôi pha dầu')
    if (rich || p.concerns.includes('eczema_prone')) put(cool, 'ing_dimethicone', 1, 'lớp khoá ẩm mỏng')
  }
  if ((p.sensitivity !== 'low' || p.concerns.includes('redness')) && !has('ing_panthenol')) put(cool, 'ing_panthenol', 1, 'làm dịu')
  put(cool, 'ing_phenoxyethanol', 0.9, 'bảo quản phổ rộng, pH 3–8')
  put(cool, 'ing_ehg', 0.1, 'tăng hiệu quả bảo quản')

  const acidic = ph[1] < 5
  const phTxt = ph[0] === ph[1] ? `${ph[0]}`.replace('.', ',') : `${ph[0]}–${ph[1]}`.replace(/\./g, ',')
  const adj: SkeletonItem = acidic
    ? { id: 'ing_sodium_hydroxide', name: nameOf('ing_sodium_hydroxide'), pct: 'qs', note: `nhỏ từng giọt tới pH ${phTxt}` }
    : { id: 'ing_citric_acid', name: nameOf('ing_citric_acid'), pct: 'qs', note: `chỉnh pH về ${phTxt}` }

  const phases: SkeletonPhase[] = [
    { code: 'A', name: base === 'gel' ? 'Pha nước' : 'Pha nước (đun 75 °C)', items: water },
  ]
  if (oil.length) phases.push({ code: 'B', name: 'Pha dầu (đun 75 °C, đổ vào pha A, đánh nhũ hoá)', items: oil })
  if (solvent.length) phases.push({ code: '', name: 'Pha dung môi (hoà tan trước, cho vào pha nguội)', items: solvent })
  phases.push({ code: '', name: 'Pha nguội (dưới 40 °C)', items: [...cool, adj] })
  phases.forEach((x, k) => { x.code = 'ABCD'[k] })

  const fixed = phases.flatMap((x) => x.items).reduce((s, x) => s + (typeof x.pct === 'number' ? x.pct : 0), 0)
  water[0].note = `vừa đủ 100 g (khoảng ${String(round2(100 - fixed)).replace(".", ",")} g)`

  if (p.sun_exposure === 'high' || picked.some((i) => ['ing_retinol', 'ing_lactic_acid', 'ing_salicylic_acid'].includes(i.active.id)))
    notes.push('Dùng kem chống nắng phổ rộng SPF 30+ ban ngày. Không tự pha kem chống nắng: không đo được chỉ số SPF tại nhà.')
  if (p.climate_zone === 'hot_humid') notes.push('Khí hậu nóng ẩm: bảo quản nơi mát, dùng hết trong 3 tháng, chai bơm hoặc tuýp.')
  notes.push('Không thêm hương liệu. Đo pH thực tế sau khi pha và để theo dõi 2–4 tuần (tách lớp, đổi màu, mùi) trước khi dùng thường xuyên.')

  return { base, baseName: BASE_NAME[base], why, phases, ph, actives: picked.map((i) => i.active.id), notes }
}
