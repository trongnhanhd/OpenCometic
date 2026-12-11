import { LICENSE_URL } from '@/lib/labels'

export const metadata = { title: 'Giới thiệu & giấy phép' }

export default function About() {
  return (
    <div style={{ maxWidth: 720 }}>
      <h1>Giới thiệu</h1>
      <p>
        OpenCosmetic là nơi cộng đồng chia sẻ công thức mỹ phẩm tự làm. Mỗi công thức ghi rõ tỷ lệ phần trăm, cách quy đổi ra gam,
        các bước, dụng cụ và nhãn thành phần INCI, để bạn có thể tải về và tự làm.
      </p>
      <h2>Kiểm duyệt an toàn</h2>
      <ul>
        <li>Mọi công thức và cảnh báo mới đều ở trạng thái chờ duyệt. Không có đường tự động duyệt.</li>
        <li>Chỉ điều hành viên và quản trị viên được duyệt. Người tạo cảnh báo không thể tự duyệt cảnh báo của mình.</li>
        <li>Một công thức chỉ được xuất bản khi mọi cảnh báo mức “Nguy hiểm” liên quan đã được duyệt. Quy tắc này được cơ sở dữ liệu tự chặn.</li>
        <li>Cảnh báo nguy hiểm đang chờ duyệt vẫn được hiển thị kèm nhãn, để không giấu rủi ro.</li>
        <li>Mọi lần chuyển trạng thái đều được ghi lại.</li>
      </ul>
      <h2>Giấy phép</h2>
      <p>
        Công thức và cảnh báo được chia sẻ theo <a href={LICENSE_URL} rel="license">Creative Commons Ghi công – Chia sẻ tương tự 4.0 (CC BY-SA 4.0)</a>.
        Bạn được sao chép, chỉnh sửa và phân phối lại, kể cả cho mục đích thương mại, miễn là ghi nguồn và chia sẻ bản phái sinh theo
        cùng giấy phép. File tải về đã kèm sẵn dòng ghi nguồn. Toàn bộ dữ liệu: <a href="/api/export">/api/export</a>.
      </p>
      <h2>Miễn trừ trách nhiệm</h2>
      <p>
        Công thức là khung phổ thông, chưa qua kiểm nghiệm vi sinh hay độ ổn định. Sản phẩm có nước luôn cần chất bảo quản phổ rộng
        và vệ sinh nghiêm ngặt. Luôn thử trên vùng da nhỏ trước khi dùng. Muốn bán sản phẩm, bạn phải đáp ứng quy định mỹ phẩm hiện hành
        (tại Việt Nam: công bố sản phẩm mỹ phẩm theo quy định của Bộ Y tế).
      </p>
    </div>
  )
}
