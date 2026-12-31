import Link from '@/components/Link'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'
import DocLayout from '@/components/DocLayout'

export const metadata = {
  title: 'Điều khoản sử dụng',
  description: 'Điều khoản sử dụng OpenCosmetic: trách nhiệm khi tự làm mỹ phẩm, bán sản phẩm tự làm, nội dung bạn đăng và tài khoản.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <DocLayout title="Điều khoản sử dụng" updated="18/12/2026" toc={[{ id: 've-opencosmetic', label: '1. Về OpenCosmetic' }, { id: 'khong-phai-tu-van-y-te-hay-chung-nhan-an-toan', label: '2. Không phải tư vấn y tế hay chứng nhận an toàn' }, { id: 'ban-san-pham-tu-lam', label: '3. Bán sản phẩm tự làm' }, { id: 'noi-dung-ban-dang', label: '4. Nội dung bạn đăng' }, { id: 'cong-thuc-premium-va-doc-quyen', label: '5. Công thức Pro và độc quyền' }, { id: 'tai-khoan', label: '6. Tài khoản' }, { id: 'thay-doi-dieu-khoan', label: '7. Thay đổi điều khoản' }, { id: 'lien-he', label: '8. Liên hệ' }]}>
        <h2 id="ve-opencosmetic">1. Về OpenCosmetic</h2>
        <p>
          OpenCosmetic là cộng đồng chia sẻ công thức mỹ phẩm tự làm. Khi dùng trang web, bạn đồng ý với các điều khoản dưới đây và{' '}
          <Link href="/privacy">chính sách quyền riêng tư</Link>.
        </p>

        <h2 id="khong-phai-tu-van-y-te-hay-chung-nhan-an-toan">2. Không phải tư vấn y tế hay chứng nhận an toàn</h2>
        <ul>
          <li>Công thức do thành viên đóng góp, được điều hành viên kiểm duyệt cảnh báo an toàn, nhưng <strong>chưa qua kiểm nghiệm vi sinh, độ ổn định hay thử nghiệm lâm sàng</strong>.</li>
          <li>Bạn tự chịu trách nhiệm khi làm và dùng sản phẩm: đọc kỹ cảnh báo, giữ vệ sinh, thử kích ứng trước khi dùng (xem <Link href="/guide">hướng dẫn cho người mới</Link>).</li>
          <li>Nội dung trên trang không thay cho tư vấn của bác sĩ hay dược sĩ.</li>
        </ul>

        <h2 id="ban-san-pham-tu-lam">3. Bán sản phẩm tự làm</h2>
        <p>
          Mỹ phẩm bán ra thị trường phải tuân thủ quy định về công bố mỹ phẩm, ghi nhãn và điều kiện sản xuất tại nơi bán. Công thức trên trang
          không đồng nghĩa sản phẩm đủ điều kiện để bán. Tra cứu quy định tại trang <Link href="/legal">pháp lý và chức năng</Link>.
        </p>

        <h2 id="noi-dung-ban-dang">4. Nội dung bạn đăng</h2>
        <ul>
          <li>Công thức công khai, bình luận, đánh giá và bài cộng đồng bạn đăng được chia sẻ theo giấy phép <a href={LICENSE_URL} rel="license">{LICENSE_NAME}</a>, kèm tên hiển thị của bạn để ghi nguồn.</li>
          <li>Bạn chỉ đăng nội dung mình có quyền chia sẻ; ghi nguồn khi dựa trên công thức hay tài liệu của người khác.</li>
          <li>Không đăng nội dung sai lệch có thể gây hại cho sức khoẻ, quảng cáo, spam, xúc phạm hay vi phạm pháp luật.</li>
          <li>Điều hành viên có thể ẩn, trả về hoặc gỡ nội dung vi phạm, và hạn chế tài khoản vi phạm nhiều lần. Bạn có thể báo cáo nội dung vi phạm bằng nút “Báo cáo”.</li>
        </ul>

        <h2 id="cong-thuc-premium-va-doc-quyen">5. Công thức Pro và độc quyền</h2>
        <ul>
          <li>Công thức Pro chỉ dành cho thành viên có gói Pro còn hạn; không chia sẻ lại nội dung Pro.</li>
          <li>Công thức độc quyền được thiết kế cho cá nhân người đặt, chỉ dùng cá nhân, không chia sẻ lại hay bán.</li>
          <li>
            Trang và bản tải công thức Pro, độc quyền mang dấu chìm tên tài khoản người xem. Chép, chụp, in hay đăng lại nội dung này ở nơi khác
            có thể bị khoá tài khoản và chấm dứt gói mà không hoàn tiền.
          </li>
          <li>
            Không dùng bot, công cụ cào hay tài khoản dùng chung để thu thập hàng loạt nội dung, kể cả để huấn luyện AI. Truy cập tự động có thể bị chặn.
          </li>
          <li>Giá và cách thanh toán của từng gói được ghi tại trang <Link href="/nang-cap">Pro</Link> và <Link href="/?tab=pro&dat=1">Đặt thiết kế</Link>. Có vướng mắc về thanh toán, hãy liên hệ quản trị viên.</li>
          <li>
            Mỗi đơn Pro dùng một ưu đãi. Mã giảm giá có hạn và số lượt; mức giảm chốt vào đơn lúc tạo và không quy đổi thành tiền.
            Mã giới thiệu chỉ dùng cho lần mua Pro đầu tiên và không dùng cho chính mình.
          </li>
          <li>
            Hoa hồng tính trên số tiền thực nhận của đơn, rút được sau thời gian chờ ghi ở trang Giới thiệu. Hoa hồng bị huỷ nếu đơn được hoàn tiền
            hoặc có dấu hiệu tự giới thiệu bằng nhiều tài khoản. Khoản chi trả có thể bị khấu trừ thuế thu nhập cá nhân theo quy định. Khi giới thiệu,
            hãy nói rõ bạn được hưởng hoa hồng.
          </li>
        </ul>
        <h3 id="cua-hang-va-tiep-thi">Cửa hàng và tiếp thị liên kết</h3>
        <ul>
          <li>Cửa hàng dùng gói Business tự đặt khuyến mãi, mức hoa hồng và chịu trách nhiệm thực hiện đúng. Khuyến mãi sai sự thật bị ẩn.</li>
          <li>
            Hoa hồng tính cho đơn bộ kit đặt trên OpenCosmetic trong 30 ngày sau khi khách mở liên kết của người tiếp thị, trên tiền hàng sau giảm giá.
            Nếu khách mở nhiều liên kết của cùng cửa hàng, liên kết mở sau cùng được tính. Tự mua qua liên kết của mình không có hoa hồng.
            Cửa hàng có thể đặt mức riêng cho từng bộ kit hoặc từng người tiếp thị; mỗi đơn giữ mức tại lúc đặt.
          </li>
          <li>
            Khách không nhận hoặc trả hàng thì cửa hàng ghi đơn hoàn hàng, hoa hồng chưa trả của đơn đó bị huỷ. Khách không bấm nhận thì sau 7 ngày
            kể từ lúc gửi, cửa hàng được đánh dấu giao xong. Cửa hàng còn nợ hoa hồng thì chưa xoá được tài khoản.
          </li>
          <li>
            Hoa hồng là khoản cửa hàng nợ người tiếp thị; hai bên tự chuyển tiền và tự kê khai thuế. OpenCosmetic chỉ ghi sổ, không giữ tiền và không trả thay.
            Cửa hàng chỉ huỷ khoản hoa hồng khi khách trả hàng hoặc không nhận hàng. Gói hết hạn không xoá khoản đã ghi.
          </li>
          <li>
            Khi cửa hàng báo đã chuyển hoa hồng, người tiếp thị có 14 ngày để trả lời; quá hạn thì khoản đó tự xác nhận là đã nhận. Người tiếp thị vẫn báo
            chưa nhận được thêm 30 ngày sau đó. Khoản từng bị báo chưa nhận thì không tự xác nhận.
          </li>
          <li>Tên trang riêng @ten không được giả danh người, cửa hàng hay thương hiệu khác. Trang vi phạm bị ẩn; hết gói thì trang tạm ngừng.</li>
          <li>Người tiếp thị phải nói rõ mình được hưởng hoa hồng, không giả danh cửa hàng, không gửi tin rác và không cam kết mỹ phẩm chữa bệnh.</li>
        </ul>

        <h3 id="nut-mua">Nút mua Shopee, Lazada</h3>
        <ul>
          <li>
            Nút mua dẫn sang gian hàng do quản trị viên chọn. Đây là liên kết tiếp thị: OpenCosmetic có thể nhận hoa hồng khi bạn mua, giá bạn trả không đổi.
            Hoa hồng không ảnh hưởng kết quả phân tích, điểm hợp da hay cảnh báo.
          </li>
          <li>Đơn hàng, giao hàng và đổi trả là giữa bạn với nhà bán trên sàn. Hãy tự kiểm tra tên INCI, giấy phân tích (COA) và hạn dùng trước khi mua.</li>
        </ul>

        <h3 id="hoan-tien">Hoàn tiền đơn đã huỷ</h3>
        <ul>
          <li>Đơn trả tiền cho OpenCosmetic mà bị huỷ thì bạn được báo kèm lý do. Đã chuyển khoản thì mở đơn, bấm Khiếu nại hoàn tiền và ghi tài khoản nhận lại.</li>
          <li>Quản trị viên đối chiếu sao kê rồi chuyển khoản lại, hoặc trả lời lý do chưa hoàn được. Số tài khoản chỉ bạn và quản trị viên xem được.</li>
        </ul>

        <h3 id="khieu-nai">Khiếu nại đơn bộ kit</h3>
        <ul>
          <li>Người mua khiếu nại được trong 14 ngày từ khi nhận hàng, khi hàng đang giao, hoặc khi đã chuyển khoản mà người bán chưa gửi hay từ chối đơn. Người bán trả lời hoặc đồng ý hoàn tiền.</li>
          <li>Không tự thoả thuận được thì ban quản trị xem nội dung, ảnh hai bên gửi rồi quyết định. Người mua đúng thì người bán phải hoàn tiền và đơn được ghi hoàn hàng.</li>
          <li>Với đơn của cửa hàng thành viên, OpenCosmetic không giữ tiền nên không hoàn tiền thay. Người bán không hoàn tiền theo quyết định có thể bị ẩn bộ kit hoặc khoá tài khoản.</li>
        </ul>

        <h2 id="tai-khoan">6. Tài khoản</h2>
        <p>
          Bạn giữ an toàn cho tài khoản đăng nhập của mình. Bạn có thể yêu cầu xoá tài khoản theo hướng dẫn trong{' '}
          <Link href="/privacy">chính sách quyền riêng tư</Link>.
        </p>

        <h2 id="thay-doi-dieu-khoan">7. Thay đổi điều khoản</h2>
        <p>Điều khoản có thể được cập nhật; ngày cập nhật ghi ở đầu trang. Tiếp tục sử dụng sau khi cập nhật nghĩa là bạn đồng ý với bản mới.</p>

        <h2 id="lien-he">8. Liên hệ</h2>
        <p>
          Góp ý hoặc khiếu nại: mở issue tại <a href="https://github.com/trongnhanhd/OpenCometic/issues">GitHub của dự án</a> hoặc liên hệ quản trị viên.
        </p>
    </DocLayout>
  )
}
