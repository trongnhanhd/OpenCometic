/** Trang `path` có thuộc mục menu `href` không. Trang chủ chỉ khớp chính nó; địa chỉ có ?tham-số không tự khớp. */
export const onPath = (path: string, href: string) => path === href || (href !== '/' && path.startsWith(href + '/'))
