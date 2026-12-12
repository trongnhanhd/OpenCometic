import { COMBO_RULES, SUM_RULES } from '@/lib/hazards'

/** Bảng tra công khai: phối hợp có thể tạo chất cấm và giới hạn EU tính cộng dồn. */
export default function HazardRules() {
  return (
    <section id="quy-tac-cam" className="card">
      <h2 style={{ marginTop: 0 }}>Chất cấm và phối hợp tạo chất cấm</h2>
      <p className="small">
        Chất trong danh mục INCI có tên ở Phụ lục II của EU (danh mục chất cấm) bị báo <strong>Cấm</strong> khi xuất hiện trong công thức; mục có ngoại lệ, điều kiện độ
        tinh khiết hoặc được phép ở phụ lục khác được báo <strong>Cảnh báo</strong>. Ngoài ra, OpenCosmetic kiểm tra các phối hợp sau trong trình soạn, trang công thức và công cụ phân tích. Công thức có mục <strong>Cấm</strong> (kể cả vượt giới hạn cộng dồn) không gửi duyệt và không xuất bản được cho đến khi sửa; mục <strong>Cảnh báo</strong> không chặn.
      </p>
      <div className="table-wrap">
        <table className="small">
          <thead><tr><th>Mức</th><th>Phối hợp</th><th>Khi nào</th><th>Vì sao, cách xử lý</th><th>Căn cứ</th></tr></thead>
          <tbody>
            {COMBO_RULES.map((r) => (
              <tr key={r.id}>
                <td><span className={`verdict ${r.level === 'fail' ? 'fail' : 'warn'}`}>{r.level === 'fail' ? 'Cấm' : 'Cảnh báo'}</span></td>
                <td><strong>{r.title}</strong></td>
                <td>{r.when}</td>
                <td>{r.why}</td>
                <td className="muted">{r.basis}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Giới hạn tính cộng dồn cho cả nhóm chất</h3>
      <div className="table-wrap">
        <table className="small">
          <thead><tr><th>Nhóm</th><th>Thành phần tính vào</th><th>Giới hạn</th><th>Căn cứ</th></tr></thead>
          <tbody>
            {SUM_RULES.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.title}</strong></td>
                <td>{Object.keys(r.members).map((n) => n.toLowerCase().replace(/(^|[\s-])\S/g, (x) => x.toUpperCase())).join(', ')} <span className="muted">(quy đổi theo {r.unit})</span></td>
                <td>{r.limitText}</td>
                <td className="muted">{r.basis}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
