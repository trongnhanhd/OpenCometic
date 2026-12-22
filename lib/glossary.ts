/** Thuật ngữ hay gặp, giải thích ngắn cho người mới. Dùng qua <Term k="…">. */
export const GLOSSARY = {
  inci: {
    title: 'INCI',
    text: 'Tên quốc tế của nguyên liệu mỹ phẩm, là tên in trên nhãn sản phẩm. Ví dụ nước có tên INCI là Aqua. Tra theo tên INCI thì không nhầm giữa các tên thương mại.',
  },
  hlb: {
    title: 'HLB',
    text: 'Con số cho biết chất nhũ hoá ưa dầu hay ưa nước, thường từ 0 đến 20. Số thấp là ưa dầu, số cao là ưa nước. Kem dầu trong nước thường cần chất nhũ hoá có HLB cao.',
  },
  hlb_can: {
    title: 'HLB cần',
    text: 'Mức HLB mà phần dầu trong công thức cần để trộn được với nước. Chọn chất nhũ hoá có HLB gần số này thì kem khó tách lớp hơn. Đây là điểm khởi đầu, vẫn cần pha thử.',
  },
  pif: {
    title: 'Hồ sơ sản phẩm (PIF)',
    text: 'Bộ giấy tờ về công thức, độ an toàn, cách sản xuất và công dụng của một mỹ phẩm. Người bán mỹ phẩm ở các nước ASEAN phải lưu bộ này để cơ quan quản lý kiểm tra. Tự làm để dùng thì chưa cần.',
  },
} as const

export type TermKey = keyof typeof GLOSSARY
