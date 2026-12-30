import Empty from '@/components/Empty'
import { shortDay } from '@/lib/reminders'
import { pct, type Growth } from '@/lib/ux-insight'

const nf = (n: number) => n.toLocaleString('vi-VN')
/** Dưới mức này thì một người đi hay ở đã đổi tỷ lệ cả chục phần trăm */
const FEW = 20

/** Tài khoản có quay lại không, tính theo số tuần kể từ lúc tạo */
export default function UxGrowth({ g }: { g: Growth }) {
  return (
    <section aria-labelledby="quay-lai">
      <h2 id="quay-lai">Tài khoản có quay lại không</h2>
      <p className="small muted">Còn quay lại ở tuần 4 nghĩa là còn mở trang khi đang đăng nhập từ 4 tuần sau ngày tạo tài khoản trở đi. Không tính ban quản trị, và không lọc theo khoảng ngày ở trên.</p>
      <div className="admin-stats">
        <div className="stat-box"><span className="small muted">Tài khoản</span><strong>{nf(g.accounts)}</strong><span className="small muted">{nf(g.active)} mở trang trong 7 ngày qua</span></div>
        {g.back.map((b) => (
          <div key={b.week} className="stat-box">
            <span className="small muted">Còn quay lại ở tuần {b.week}</span>
            <strong>{b.of ? pct(b.back / b.of) : <Empty />}</strong>
            <span className="small muted">{b.of ? `${nf(b.back)} trên ${nf(b.of)} tài khoản${b.of < FEW ? ', còn ít' : ''}` : 'chưa đủ thời gian'}</span>
          </div>
        ))}
        <div className="stat-box"><span className="small muted">Người nhận bản tin</span><strong>{nf(g.news)}</strong><span className="small muted">tự đăng ký</span></div>
        <div className="stat-box"><span className="small muted">Kết quả được chia sẻ</span><strong>{nf(g.shares)}</strong><span className="small muted">liên kết đang mở</span></div>
      </div>
      {g.cohorts.length > 0 && (
        <details className="ux-cohorts">
          <summary>Xem theo từng tuần tạo tài khoản</summary>
          <div className="table-wrap">
            <table className="ux-table">
              <thead><tr><th>Tuần bắt đầu</th><th className="num">Tài khoản mới</th>{g.back.map((b) => <th key={b.week} className="num">Tuần {b.week}</th>)}</tr></thead>
              <tbody>
                {g.cohorts.map((c) => (
                  <tr key={c.week}>
                    <td>{shortDay(c.week)}</td>
                    <td className="num" data-label="Tài khoản mới">{nf(c.joined)}</td>
                    {c.back.map((n, i) => <td key={g.back[i].week} className="num" data-label={`Tuần ${g.back[i].week}`}>{n === null ? <span className="muted">chưa tới</span> : `${nf(n)} (${pct(n / c.joined)})`}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  )
}
