/**
 * Công thức Pro giới thiệu ở trang chủ và trang cộng đồng (components/recipes/ProPicks). Mỗi tuần hiện một nhóm,
 * mỗi nhóm trải trên bốn loại sản phẩm khác nhau. scripts/check-kit-pro.mts báo khi một mẫu ở đây không còn là Công thức Pro.
 */
export const FEATURED_PRO = [
  ['kem-ngu-may-lanh', 'son-li-do-gach-da-vang', 'serum-chong-xu-toc-ngay-nom', 'kem-nen-long-mong-da-dau-nong-am'],
  ['nuoc-can-bang-hoa-sen', 'mascara-khong-lem-mi-mat-dau', 'sua-tam-mat-bac-ha', 'sua-gel-duong-the-dem-nong'],
  ['nuoc-can-bang-la-tia-to', 'son-kem-li-ben-mau-khi-an-uong', 'dau-goi-bo-ket-diu-nhe', 'phan-phu-khoa-nen-khong-tinh-bot'],
] as const

const WEEK = 7 * 86_400_000
/** Đổi nhóm vào 0 giờ thứ Hai theo giờ Việt Nam. Mốc 1/1/1970 là thứ Năm nên lùi thêm ba ngày. */
export const featuredWeek = (now = Date.now()) => FEATURED_PRO[Math.floor((now + 7 * 3_600_000 + 3 * 86_400_000) / WEEK) % FEATURED_PRO.length]
