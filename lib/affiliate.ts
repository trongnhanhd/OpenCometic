/** Cookie nhớ người tiếp thị đã đưa khách tới một cửa hàng, giữ 30 ngày */
export const AFFILIATE_COOKIE = 'tl_'
export const affiliateCookie = (owner: string) => AFFILIATE_COOKIE + owner
export const AFFILIATE_DAYS = 30
