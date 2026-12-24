/** Cookie nhớ người tiếp thị đã đưa khách tới một cửa hàng, giữ 30 ngày */
export const AFFILIATE_COOKIE = 'tl_'
export const affiliateCookie = (owner: string) => AFFILIATE_COOKIE + owner
export const AFFILIATE_DAYS = 30

/** Cookie của khách tới từ trang @ten của người bán: cho xem bộ kit, không ghi nhận hoa hồng cho ai. Giá trị là kênh (?k=…) */
export const VISITOR_COOKIE = 'kit_'
export const visitorCookie = (owner: string) => VISITOR_COOKIE + owner
