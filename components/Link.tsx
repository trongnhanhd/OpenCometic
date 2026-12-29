/* eslint-disable no-restricted-imports */
import NextLink from 'next/link'
import type { ComponentProps } from 'react'

export { useLinkStatus } from 'next/link'

/**
 * Thay cho next/link ở mọi trang (ESLint nhắc nếu quên), chỉ khác một điểm: không tải trước.
 * Trang nào ở đây cũng dựng theo từng lượt xem nên bản tải trước không có nội dung gì để hiện sớm, mà mỗi liên kết trên màn hình
 * lại tốn hai lượt gọi máy chủ; liên kết tới công thức còn đọc cả công thức chỉ để lấy tiêu đề. Máy chủ một nhân phải làm hết chỗ đó
 * cùng lúc với trang người dùng vừa bấm. Liên kết nào thật sự cần thì ghi rõ prefetch.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />
}
