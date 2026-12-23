/** Dữ liệu có cấu trúc schema.org. Đổi dấu “<” để nội dung người dùng gõ không thể đóng thẻ script. */
export default function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
