import { cleanLabel } from './clean-label.ts'

/**
 * Nhãn mẫu để người mới xem thử báo cáo: ai cũng mở được, không cần đăng nhập và không tính lượt.
 * Tự soạn theo kiểu nhãn phổ biến, không phải sản phẩm của hãng nào. Bảng thành phần viết đúng dạng cleanLabel trả về.
 */
export type LabelSample = { key: string; name: string; productType: 'leave_on' | 'rinse_off'; text: string; claim: string }
export const SAMPLES: LabelSample[] = [
  {
    key: '1', name: 'Serum phục hồi B5', productType: 'leave_on',
    text: 'Aqua, Glycerin, Panthenol, Butylene Glycol, Niacinamide, Propanediol, Centella Asiatica Extract, 1,2-Hexanediol, Madecassoside, Sodium Hyaluronate, Allantoin, Xanthan Gum, Carbomer, Arginine, Phenoxyethanol, Ethylhexylglycerin',
    claim: 'Cấp ẩm, làm dịu da, giúp da mềm mịn và hỗ trợ phục hồi hàng rào bảo vệ da',
  },
  {
    key: '2', name: 'Kem dưỡng ẩm kiềm dầu', productType: 'leave_on',
    text: 'Aqua, Glycerin, Caprylic/Capric Triglyceride, Niacinamide, Dimethicone, Cetearyl Alcohol, Silica, Glyceryl Stearate, PEG-100 Stearate, Zinc PCA, Squalane, Camellia Sinensis Leaf Extract, Carbomer, Tromethamine, Phenoxyethanol, Ethylhexylglycerin, Parfum, Linalool, Limonene',
    claim: 'Dưỡng ẩm nhẹ, kiềm dầu, giảm bóng nhờn, trị mụn hiệu quả',
  },
  {
    key: '3', name: 'Sữa rửa mặt dịu nhẹ', productType: 'rinse_off',
    text: 'Aqua, Cocamidopropyl Betaine, Glycerin, Sodium Cocoyl Glutamate, Decyl Glucoside, Coco-Glucoside, Glyceryl Oleate, Panthenol, Allantoin, Sodium Chloride, Xanthan Gum, Citric Acid, Sodium Benzoate, Potassium Sorbate, Disodium EDTA',
    claim: 'Làm sạch dịu nhẹ, không làm khô căng da, không hương liệu',
  },
]
/** Nhãn mẫu trùng với bảng thành phần đang nhập, kể cả khi cách viết khác nhau ở khoảng trắng, dấu chấm cuối */
export const findSample = (text: string): LabelSample | null => {
  const t = cleanLabel(text)
  return SAMPLES.find((s) => s.text === t) ?? null
}
