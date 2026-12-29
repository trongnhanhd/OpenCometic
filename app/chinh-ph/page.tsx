import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import {
  ACIDS, BASES, BUFFERS, TARGET_PH,
  bufferFor, bufferRange, pickAdjusters, suggestPh,
} from '@/lib/ph-adjusters'

export const metadata: Metadata = {
  title: 'Chỉnh pH và hệ đệm',
  description:
    'Chọn acid hay kiềm nào để chỉnh pH, pha dung dịch mẹ bao nhiêu phần trăm, cặp đệm nào giữ được pH nào, và giới hạn pháp lý của EU cho xút và triethanolamine.',
  alternates: { canonical: '/chinh-ph' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

function Rows({ list }: { list: typeof ACIDS }) {
  return (
    <tbody>
      {list.map((a) => (
        <tr key={a.id}>
          <td>
            <Link href={`/ingredients/${a.id}`}>{a.name}</Link>
            <div className="muted small">{a.inci}</div>
          </td>
          <td className="num" data-label="Liều">{num(a.min)}–{num(a.max)}%</td>
          <td data-label="Dung dịch mẹ" className="num">{a.stock ? `${num(a.stock)}%` : 'dùng thẳng'}</td>
          <td data-label="Cầm có cần cẩn thận">
            <span className={`chip ${a.care === 'nhẹ' ? 'ev-strong' : a.care === 'vừa' ? 'ev-moderate' : 'ev-emerging'}`}>{a.care}</span>
          </td>
          <td className="small">
            {a.how}
            {a.legal && <div className="muted">Giới hạn EU: {a.legal}</div>}
            {a.caution && <div className="muted">Thận trọng: {a.caution}</div>}
          </td>
        </tr>
      ))}
    </tbody>
  )
}

const head = (
  <thead>
    <tr>
      <th>Chất</th>
      <th className="num">Liều</th>
      <th className="num">Dung dịch mẹ</th>
      <th>Cầm</th>
      <th>Cách dùng và lưu ý</th>
    </tr>
  </thead>
)

export default function PhPage() {
  return (
    <DocLayout
      title="Chỉnh pH và hệ đệm"
      lead="Chỉnh pH là việc của một buổi chiều, giữ pH là việc của cả vòng đời sản phẩm. Trang này gom chín acid và mười kiềm hay dùng, tám cặp đệm cùng khoảng pH mà mỗi cặp thật sự làm việc, và hai giới hạn pháp lý mà người tự làm hay vướng."
      toc={[
        { id: 'chinh-va-giu', label: 'Chỉnh pH và giữ pH' },
        { id: 'bang-acid-kiem', label: `Bảng ${ACIDS.length} acid và ${BASES.length} kiềm` },
        { id: 'bang-dem', label: `Bảng ${BUFFERS.length} cặp đệm` },
        { id: 'ph-muc-tieu', label: 'pH mục tiêu và cách đo' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="chinh-va-giu">Chỉnh pH và giữ pH</h2>
      <p>
        Nhỏ vài giọt dung dịch xút cho tới khi máy đo hiện 5,5 là bạn đã chỉnh xong pH. Nhưng pH đó chỉ đúng cho hôm
        nay. Urê phân huỷ dần và đẩy pH lên, vitamin C oxy hoá và sinh acid, nước ép nha đam lên men, acid béo trong
        dầu thuỷ phân. Sau sáu tuần, cái serum từng ở pH 3,2 có thể đã lên 4,5 và không còn tác dụng như bạn tính.
      </p>
      <p>
        <strong>Hệ đệm là cặp gồm một acid yếu và muối của chính nó.</strong> Khi có thứ gì sinh acid, phần muối nuốt
        bớt; khi có thứ gì sinh kiềm, phần acid nuốt bớt. Nhờ vậy pH đứng gần như yên. Một cặp đệm chỉ làm được việc
        này trong khoảng <strong>pKa cộng trừ 1</strong>. Ra ngoài khoảng đó nó không đệm được gì mà vẫn là muối, và
        muối thì làm loãng gel. Đây là lỗi hay gặp nhất: dùng đệm phosphat cho serum pH 4, tức là chọn một cặp chỉ làm
        việc từ pH 6,2 đến 8,2.
      </p>
      <p className="small">
        Nguyên tắc pha: luôn pha acid và kiềm thành dung dịch mẹ loãng rồi mới nhỏ từng giọt vào mẻ. {suggestPh(7, 4.5)}
      </p>

      <h2 id="bang-acid-kiem">Bảng {ACIDS.length} acid và {BASES.length} kiềm</h2>
      <h3>Acid để hạ pH</h3>
      <table className="compare-table actives-table">{head}<Rows list={ACIDS} /></table>
      <h3>Kiềm để nâng pH</h3>
      <table className="compare-table actives-table">{head}<Rows list={BASES} /></table>
      <p className="small">
        Nếu bạn pha ở nhà và không muốn cầm thứ gì ăn da, ba lựa chọn êm nhất là{' '}
        {pickAdjusters({ care: 'nhẹ' }).map((a, i) => <span key={a.id}>{i > 0 && ', '}<Link href={`/ingredients/${a.id}`}>{a.name}</Link></span>)}.
        Riêng arginine dựng được gel carbomer mà không cần đụng tới xút.
      </p>

      <h2 id="bang-dem">Bảng {BUFFERS.length} cặp đệm</h2>
      <table className="compare-table actives-table">
        <thead>
          <tr>
            <th>Cặp đệm</th>
            <th className="num">pKa</th>
            <th className="num">Khoảng làm việc</th>
            <th className="num">Tổng liều</th>
            <th>Dùng cho</th>
          </tr>
        </thead>
        <tbody>
          {BUFFERS.map((b) => {
            const [lo, hi] = bufferRange(b)
            return (
              <tr key={b.id}>
                <td>
                  <strong>{b.name}</strong>
                  <div className="muted small">
                    <Link href={`/ingredients/${b.acidId}`}>acid</Link> + <Link href={`/ingredients/${b.saltId}`}>muối</Link>
                  </div>
                </td>
                <td className="num" data-label="pKa">{num(b.pKa)}</td>
                <td className="num" data-label="Khoảng làm việc">pH {num(lo)}–{num(hi)}</td>
                <td className="num" data-label="Tổng liều">{num(b.min)}–{num(b.max)}%</td>
                <td className="small">
                  {b.note}
                  {b.caution && <div className="muted">Thận trọng: {b.caution}</div>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="small">
        Tỷ lệ giữa acid và muối quyết định pH nằm ở đâu trong khoảng đó: muối nhiều hơn thì pH cao hơn pKa, acid nhiều
        hơn thì thấp hơn. Cách làm thực tế là cho muối trước theo liều trong bảng, rồi nhỏ acid cho tới khi máy đo hiện
        đúng số bạn muốn.
      </p>

      <h2 id="ph-muc-tieu">pH mục tiêu và cách đo</h2>
      <table className="compare-table actives-table">
        <thead><tr><th>Sản phẩm</th><th className="num">pH</th><th>Vì sao</th><th>Cặp đệm hợp</th></tr></thead>
        <tbody>
          {TARGET_PH.map((t) => {
            const mid = (t.min + t.max) / 2
            const pair = bufferFor(mid)[0]
            return (
              <tr key={t.what}>
                <td className="small"><strong>{t.what}</strong></td>
                <td className="num" data-label="pH">{num(t.min)}–{num(t.max)}</td>
                <td className="small" data-label="Vì sao">{t.why}</td>
                <td className="small" data-label="Cặp đệm hợp">{pair ? pair.name : 'không cần đệm'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="small">
        Cách đo cho đúng: với sản phẩm đặc, pha 1 phần sản phẩm với 9 phần nước cất rồi đo, vì điện cực không đọc được
        kem đặc. Hiệu chuẩn máy bằng hai dung dịch chuẩn pH 4 và pH 7 trước mỗi buổi pha. Giấy quỳ chỉ cho sai số
        khoảng nửa đơn vị, đủ để biết mẻ đang kiềm hay acid nhưng không đủ để chốt một serum AHA.
      </p>
      <p className="small">
        <Link href="/lab">Phòng pha chế</Link> nay báo khi công thức có thứ dễ trôi pH mà chưa có hệ đệm, khi cặp đệm
        nằm ngoài khoảng làm việc, khi vượt giới hạn của EU, và khi muối đệm sắp làm loãng gel.
      </p>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Giới hạn của natri và kali hydroxit, gồm mức pH dưới 11 khi dùng làm chất chỉnh pH: Quy định (EC) 1223/2009 Annex III mục 15a.</li>
        <li>Giới hạn 2,5% cho nhóm trialkanolamine trong sản phẩm bôi lưu, cùng yêu cầu độ tinh khiết và điều kiện nitrosamin: Annex III mục 62.</li>
        <li>Giá trị pKa của từng acid là số chuẩn ở 25 °C.</li>
        <li>Danh sách gel hỏng khi gặp muối lấy thẳng từ <Link href="/lam-dac">bảng chất làm đặc</Link> của trang này.</li>
        <li>Khoảng liều là mức thường dùng khi chỉ để chỉnh pH, không phải giới hạn pháp lý.</li>
      </ul>
    </DocLayout>
  )
}
