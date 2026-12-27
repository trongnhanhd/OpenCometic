/** Đường dẫn của ba trang giới thiệu theo nhóm khách. Tách khỏi lib/audience.ts để phần đếm lượt xem trên trình duyệt không phải tải cả nội dung. */
export const AUDIENCE_SLUGS = ['nghe-lam-dep', 'kho-my-pham', 'lam-rieng-cho-da'] as const
export const audienceHref = (slug: string) => `/danh-cho/${slug}`
