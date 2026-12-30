import AdsChoice from '@/components/campaign/AdsChoice'
import DocLayout from '@/components/DocLayout'
import UxOptOut from '@/components/UxOptOut'
export const metadata = {
  title: 'Chính sách quyền riêng tư',
  description: 'OpenCosmetic lưu những dữ liệu nào, dùng vào việc gì, phần nào hiện công khai và cách xoá dữ liệu của bạn.',
  alternates: { canonical: '/privacy' },
}

export default function Privacy() {
  return (
    <DocLayout title="Chính sách quyền riêng tư" updated="30/12/2026" toc={[{ id: 'du-lieu-chung-toi-luu', label: 'Dữ liệu chúng tôi lưu' }, { id: 'do-hanh-vi', label: 'Đo cách dùng trang' }, { id: 'quang-cao', label: 'Quảng cáo TikTok' }, { id: 'cach-su-dung', label: 'Cách sử dụng' }, { id: 'noi-dung-cong-khai', label: 'Nội dung công khai' }, { id: 'xoa-du-lieu', label: 'Xoá dữ liệu' }]}>
        <h2 id="du-lieu-chung-toi-luu">Dữ liệu chúng tôi lưu</h2>
        <ul>
          <li>Email bạn dùng để đăng nhập (qua liên kết email, Google hoặc Facebook).</li>
          <li>Tên hiển thị và ảnh đại diện do Google hoặc Facebook cung cấp khi bạn đăng nhập bằng các dịch vụ đó. Chúng tôi chỉ yêu cầu quyền xem tên, email và ảnh hồ sơ công khai.</li>
          <li>Nội dung bạn đăng: công thức, bình luận, đánh giá, đánh dấu “đã làm”.</li>
          <li>Nếu bạn đặt công thức độc quyền: hồ sơ da (loại da, vấn đề da, dị ứng, sản phẩm đang dùng, tình trạng mang thai/cho con bú nếu bạn đánh dấu),
            mong muốn về sản phẩm, giá và thời điểm thanh toán; với gói công thức + nguyên liệu và gói sản phẩm thêm tên người nhận, số điện thoại, địa chỉ giao hàng và mã vận đơn. Chúng tôi không lưu thông tin thẻ của bạn.</li>
          <li>Nếu bạn lưu hồ sơ da trong tài khoản: tên hồ sơ, loại da, độ nhạy cảm, vấn đề da, ưu tiên, dị ứng, sản phẩm đang dùng, khí hậu, tình trạng mang thai/cho con bú và ghi chú. Chỉ bạn xem được; bạn tự sửa hoặc xoá bất cứ lúc nào tại trang Hồ sơ da.
            Khi bạn ghi nhận một công thức hợp hay không hợp với hồ sơ da, chúng tôi lưu mức ghi nhận, loại da, độ nhạy cảm và ghi chú của bạn;
            người khác chỉ thấy số lượng tổng hợp theo loại da, không thấy tên hay ghi chú. Xoá hồ sơ da thì các ghi nhận của hồ sơ đó cũng bị xoá.</li>
          <li>Nếu bạn đặt làm sản phẩm hoặc mua bộ kit: tên người nhận, số điện thoại, địa chỉ, ghi chú và công thức của đơn. Khi bạn chọn một cửa hàng hoặc chuyên gia làm sản phẩm, nơi đó xem được các thông tin này sau khi bạn trả tiền, để làm và gửi hàng.</li>
          <li>Nếu bạn tạo liên kết chia sẻ kết quả phân tích: điểm, độ hợp với loại da, số chất cần chú ý và tên các chất nổi bật. Ai có liên kết cũng xem được phần này;
            bảng thành phần bạn dán và tên bạn không hiện. Bạn thu hồi liên kết ngay ở nút Chia sẻ kết quả.</li>
          <li>Nếu bạn nhận công thức ở trang <a href="/dat-cong-thuc-mien-phi">Nhận công thức miễn phí</a>: tên, email, các câu trả lời, công thức đã nhận, kênh đã đưa bạn tới và đúng câu bạn đã đồng ý; chủ Spa, thương hiệu, chuyên gia và xưởng có thêm số Zalo.
            Quản trị viên xem được. Chúng tôi chỉ nhắn tư vấn khi bạn đã đồng ý riêng về việc đó. Chưa xác nhận email thì thông tin được xoá sau 180 ngày; muốn xoá sớm hơn, xem mục Xoá dữ liệu.
            Trình duyệt nhớ công thức vừa nhận trong một giờ, để bạn mở thư lấy mã rồi quay lại vẫn thấy.</li>
          <li>Nếu bạn gửi yêu cầu ở <a href="/workspace">Bàn làm việc</a>: nhóm, câu trả lời và lời mô tả của bạn. Chuyên gia và xưởng đã được trang xác nhận đọc được phần này, không thấy tên hay cách liên hệ.
            Khi bạn chọn một đề xuất, riêng người đó thấy tên hiển thị, email và số Zalo bạn điền lúc chọn; bạn thấy số Zalo của họ.</li>
          <li>Nếu bạn là chuyên gia hoặc xưởng gửi hồ sơ: tên, lĩnh vực, kinh nghiệm, nơi làm việc, lời giới thiệu, liên kết và số Zalo. Khi hồ sơ được xác nhận, thành viên thấy mọi mục trừ số Zalo; số Zalo chỉ khách đã chọn bạn và quản trị viên thấy.
            Công thức bạn bàn giao được chép lại cho khách, nên khách vẫn giữ khi bạn xoá bản gốc hoặc xoá tài khoản.</li>
          <li>Nếu bạn đăng ký bản tin: thời điểm, nơi đăng ký và câu bạn đã đồng ý.</li>
          <li>Nếu bạn nâng cấp gói Pro: gói đã chọn, số tiền, mã chuyển khoản, thời điểm thanh toán và hạn gói Pro. Hạn gói Pro chỉ bạn và ban quản trị xem được.</li>
          <li>Khi bạn đã đăng nhập và mở hộp nâng cấp từ một tính năng Pro: tính năng đó và ngày bấm, giữ 180 ngày. Ban quản trị chỉ thấy có bao nhiêu người bấm vào từng tính năng, để chỉnh giới hạn của các gói.</li>
          <li>Nếu bạn giới thiệu gói Pro: mã giới thiệu, hoa hồng và khi rút tiền là tên ngân hàng, số tài khoản, tên chủ tài khoản. Chỉ bạn và quản trị viên xem được;
            thông tin ngân hàng bị xoá khi bạn xoá tài khoản, số tiền đã trả được giữ để đối chiếu sổ sách. Người giới thiệu không thấy ai đã dùng mã của họ.</li>
          <li>Nếu bạn tạo trang riêng: tên địa chỉ, câu giới thiệu, link mạng xã hội và (nếu bạn bật) mã giới thiệu, cửa hàng bạn tiếp thị là thông tin công khai.
            Chúng tôi đếm số lượt mở theo ngày và theo kênh, không lưu ai đã mở.</li>
          <li>Nếu bạn bấm nút mua sang Shopee, Lazada: chúng tôi đếm số lượt bấm theo ngày và theo món, không lưu ai đã bấm.
            Khi sang tới nơi, sàn dùng cookie theo chính sách của họ để ghi nhận đơn.</li>
          <li>Nếu bạn khiếu nại đơn bộ kit hoặc trả lời khiếu nại: nội dung và ảnh bạn gửi. Chỉ người mua, người bán và ban quản trị xem được.</li>
          <li>Nếu bạn làm tiếp thị cho cửa hàng: mã liên kết, số lượt mở, hoa hồng và thông tin nhận tiền bạn nhập. Cửa hàng đó thấy tên hiển thị và thông tin nhận tiền của bạn.
            Khi bạn mở liên kết của một người tiếp thị, trình duyệt lưu mã của họ trong cookie 30 ngày để tính hoa hồng nếu bạn đặt mua; người tiếp thị chỉ thấy số đơn, không thấy ai đã mua. Mở bộ kit từ trang riêng @ten của người bán thì trình duyệt cũng lưu một cookie 30 ngày để bạn xem được bộ kit khi chưa đăng nhập và để người bán biết đơn tới từ kênh nào.</li>
          <li>Nếu bạn chọn làn da ở trang Hợp với làn da khi chưa đăng nhập: lựa chọn được nhớ trên trình duyệt của bạn (bộ nhớ trình duyệt và một cookie 1 năm) để chấm điểm hợp da trên thẻ công thức. Khi bạn đăng nhập mà chưa có hồ sơ da, lựa chọn đó được chuyển thành hồ sơ da của bạn.</li>
          <li>Nếu bạn học khoá miễn phí: các bài bạn đánh dấu đã xong. Khi chưa đăng nhập, phần này chỉ nằm trên trình duyệt của bạn; khi đăng nhập thì được chuyển vào tài khoản. Câu trả lời ở phần tự kiểm tra không được lưu.
            Ban quản trị chỉ thấy tổng số người học xong từng bài.</li>
        </ul>
        <h2 id="do-hanh-vi">Đo cách dùng trang</h2>
        <p>
          Để biết chỗ nào khó dùng mà sửa, trang đếm số lượt xem từng trang, thời gian ở lại, xem tới mục nào, nút nào được bấm hay bấm mà không có gì xảy ra,
          biểu mẫu bỏ dở ở ô nào, dòng báo lỗi nào hiện ra, trang mở nhanh hay chậm, lượt ghé tới từ kênh hay bài đăng nào (Google, Facebook, TikTok…), và bao nhiêu tài khoản mới tới từ mỗi kênh.
        </p>
        <ul>
          <li>Chỉ là số đếm cộng dồn theo ngày, theo trang và theo điện thoại hay máy tính, giữ 180 ngày. Không gắn với tài khoản, không có mã nhận diện, không lưu địa chỉ IP hay giờ cụ thể.</li>
          <li>Không ghi những gì bạn gõ. Tên công thức, tên người và mã đơn trong địa chỉ trang được bỏ trước khi gửi đi.</li>
          <li>Các số đếm này không gửi cho bên thứ ba, không dùng để nhắm quảng cáo tới bạn. Chỉ quản trị viên xem được. Quảng cáo TikTok có phần riêng ở ngay dưới.</li>
          <li>Để không đếm lặp, trình duyệt tự nhớ trang vừa xem, kênh đã đưa bạn tới và các bước đã qua; phần này hết tác dụng sau 30 phút. Riêng kênh đã đưa bạn tới được nhớ 30 ngày, để tính đúng kênh khi bạn tạo tài khoản hoặc nhận công thức miễn phí. Trình duyệt cũng nhớ là đã đếm việc tạo tài khoản. Tất cả nằm trên máy bạn; chỉ tên kênh được gửi về cùng lúc bạn tạo tài khoản hoặc nhận công thức.</li>
          <li>Để biết trang có đáng quay lại không, quản trị viên xem được tổng số tài khoản còn đăng nhập sau 1, 2, 4, 8 và 12 tuần, tính từ lần đăng nhập gần nhất, không thấy đó là ai.</li>
          <li>Trình duyệt đã bật “Không theo dõi” hoặc Global Privacy Control thì trang không đếm. Bạn cũng tắt được ngay tại đây:</li>
        </ul>
        <UxOptOut />
        <h2 id="quang-cao">Quảng cáo TikTok</h2>
        <p>
          Khi bạn mở trang <a href="/dat-cong-thuc-mien-phi">Nhận công thức miễn phí</a> từ TikTok, trang hỏi bạn có cho phép báo TikTok biết quảng cáo có ích hay không. Bấm Không, hoặc không bấm gì, thì trang không tải mã của TikTok và không gửi gì; mọi thứ khác vẫn như nhau.
        </p>
        <ul>
          <li>Khi bạn cho phép, TikTok nhận được: việc bạn đã mở trang, đã gửi biểu mẫu, đã xác nhận email; nhóm bạn chọn (người dùng mỹ phẩm, người học, Spa, chuyên gia) và giá trị ước tính của nhóm đó; mã lượt bấm quảng cáo; địa chỉ trang đó, địa chỉ IP và loại trình duyệt. TikTok là dịch vụ nước ngoài và có thể đặt cookie trên trình duyệt của bạn.</li>
          <li>Email và số Zalo (nếu có) được mã hoá một chiều bằng SHA-256 rồi mới gửi. TikTok không đọc ngược ra được, nhưng so được với tài khoản TikTok đăng ký bằng cùng email hoặc số điện thoại, để biết quảng cáo nào đã đưa bạn tới.</li>
          <li>Chúng tôi không gửi cho TikTok tên, loại da hay câu trả lời của bạn.</li>
          <li>Chỉ trang nhận công thức có phần này. Các trang khác không tải mã của TikTok.</li>
        </ul>
        <AdsChoice />
        <h2 id="cach-su-dung">Cách sử dụng</h2>
        <ul>
          <li>Để đăng nhập và hiển thị tên của bạn bên cạnh nội dung bạn đóng góp.</li>
          <li>Email không bao giờ hiển thị công khai và không bán. Email chỉ được chuyển cho dịch vụ gửi thư để gửi thư cho chính bạn.</li>
          <li>Nếu bạn có cửa hàng hoặc làm tiếp thị, chúng tôi gửi thư nhắc hoa hồng tới hạn, khoản chờ xác nhận, khiếu nại chờ trả lời và gói Business sắp hết hạn, nhiều nhất một thư mỗi ngày.
            Tắt ở trang <a href="/my/account#thu-nhac">Tài khoản</a> hoặc bằng liên kết cuối thư.</li>
          <li>Chúng tôi chỉ gửi bản tin khi bạn tự đăng ký ở trang <a href="/my/account#ban-tin">Tài khoản</a> hoặc ở cuối bài viết. Huỷ ở trang Tài khoản hoặc bằng liên kết cuối thư.</li>
          <li>Hồ sơ da chỉ bạn và ban quản trị (người thiết kế công thức) xem được, chỉ dùng để thiết kế công thức cho bạn.</li>
          <li>Dữ liệu được lưu trên Supabase và trang web chạy trên máy chủ của Nhân Hòa tại Việt Nam.</li>
        </ul>
        <h2 id="noi-dung-cong-khai">Nội dung công khai</h2>
        <p>Công thức và bình luận đã xuất bản được chia sẻ theo giấy phép CC BY-SA 4.0, kèm tên hiển thị của bạn để ghi nguồn.</p>
        <h2 id="xoa-du-lieu">Xoá dữ liệu</h2>
        <p>
          Bạn tự tải toàn bộ dữ liệu của mình (tệp JSON) và tự xoá tài khoản bất cứ lúc nào tại trang{' '}
          <a href="/my/account">Tài khoản và bảo mật</a>. Khi xoá tài khoản, email, hồ sơ và mọi dữ liệu riêng của bạn bị xoá ngay và không khôi phục được.
          Công thức đã xuất bản được giữ lại theo giấy phép CC BY-SA 4.0 nhưng không còn ghi tên bạn; công thức nháp hoặc chưa được duyệt bị xoá.
        </p>
        <p>
          Nếu không đăng nhập được, bạn có thể yêu cầu xoá bằng cách mở một issue tại{' '}
          <a href="https://github.com/trongnhanhd/OpenCometic/issues">GitHub của dự án</a> hoặc liên hệ quản trị viên; chúng tôi xoá trong vòng 30 ngày.
          Nếu bạn đăng nhập bằng Facebook, bạn cũng có thể gỡ ứng dụng trong phần cài đặt Facebook.
        </p>
    </DocLayout>
  )
}
