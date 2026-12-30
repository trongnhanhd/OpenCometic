/** Ô chưa có số liệu, dùng chung cho mọi bảng: gạch ngắn màu nhạt, trình đọc màn hình đọc thành chữ */
export default function Empty({ why = 'chưa có' }: { /** lý do ô trống, đọc cho người dùng trình đọc màn hình */ why?: string }) {
  return <span className="muted"><span aria-hidden="true">–</span><span className="sr-only">{why}</span></span>
}
