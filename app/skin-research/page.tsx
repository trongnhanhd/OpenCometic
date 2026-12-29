import type { Metadata } from 'next'
import Link from '@/components/Link'
import { CONCERN, label } from '@/lib/labels'
import { ACTIVES, CONCERN_ACTIVES, EVIDENCE } from '@/lib/skin-research'
import { BANDS, BAND_NOTE, BAND_VI, DIY_WARNING, FILTERS } from '@/lib/uv-filters'
import DocLayout from '@/components/DocLayout'
import OpenOnHash from '@/components/OpenOnHash'

export const metadata: Metadata = {
  title: 'Nghiên cứu hồ sơ da',
  description: 'Hoạt chất theo từng vấn đề da: nồng độ hiệu quả, pH, mức bằng chứng, thận trọng và giới hạn pháp lý; cách chọn nền công thức theo loại da và khí hậu.',
  alternates: { canonical: '/skin-research' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

export default function SkinResearchPage() {
  return (
    <DocLayout title="Nghiên cứu hồ sơ da" toc={[{ id: 'muc-bang-chung', label: 'Mức bằng chứng' }, ...Object.keys(CONCERN_ACTIVES).map((c) => ({ id: c, label: label(CONCERN, c) })), { id: 'bo-loc-chong-nang', label: 'Bộ lọc chống nắng' }, { id: 'khung-cong-thuc', label: 'Khung công thức theo hồ sơ' }, { id: 'nguon-tham-khao-chinh', label: 'Nguồn tham khảo chính' }]}>
        <p>
          Tổng hợp hoạt chất có trong thư viện nguyên liệu OpenCosmetic theo từng vấn đề da: nồng độ thường dùng, pH, mức bằng chứng,
          điều cần thận trọng và giới hạn pháp lý. Trang <Link href="/skin-match#khung">Hợp với làn da</Link> dùng bảng này để lập kế hoạch
          hoạt chất và khung công thức cho riêng bạn.
        </p>
        <p className="muted small">
          Thông tin tham khảo cho người tự làm mỹ phẩm, không phải chẩn đoán hay điều trị. Mụn viêm nặng, nám sâu, chàm đang bùng phát cần
          bác sĩ da liễu. Luôn thử trên vùng da nhỏ trong 24–48 giờ.
        </p>

        <h2 id="muc-bang-chung">Mức bằng chứng</h2>
        <ul className="small">
          <li><span className="chip ev-strong">mạnh</span> nhiều thử nghiệm lâm sàng có đối chứng trên người.</li>
          <li><span className="chip ev-moderate">vừa</span> thử nghiệm nhỏ, hoặc dữ liệu nhà cung cấp và tài liệu tổng quan nhất quán.</li>
          <li><span className="chip ev-emerging">còn ít</span> chủ yếu dữ liệu phòng thí nghiệm hoặc kinh nghiệm pha chế truyền thống.</li>
        </ul>

        {/* Mỗi vấn đề da một phần gập, phần đầu mở sẵn; mục lục và liên kết từ trang khác mở đúng phần cần đọc */}
        <OpenOnHash />
        {Object.entries(CONCERN_ACTIVES).map(([c, g], n) => (
          <details key={c} id={c} className="doc-fold" open={n === 0}>
            <summary><h2>{label(CONCERN, c)}</h2><span className="small muted">{g.ids.length} hoạt chất</span></summary>
            <p>{g.intro}</p>
            <table className="compare-table actives-table">
              <thead><tr><th>Hoạt chất</th><th className="num">Nồng độ</th><th className="num">pH</th><th>Bằng chứng</th><th>Tác dụng và lưu ý</th></tr></thead>
              <tbody>
                {g.ids.map((id) => {
                  const a = ACTIVES[id]
                  return (
                    <tr key={id}>
                      <td>{a.name}<div className="muted small">{a.inci}</div></td>
                      <td className="num">{num(a.min)}–{num(a.max)}%</td>
                      <td className="num" data-label={a.phMin != null ? 'pH' : undefined}>{a.phMin != null ? `${num(a.phMin)}–${num(a.phMax ?? 7)}` : <span className="no-ph">–</span>}</td>
                      <td><span className={`chip ev-${a.evidence}`}>{EVIDENCE[a.evidence].replace('Bằng chứng ', '')}</span></td>
                      <td className="small">
                        {a.how}
                        {a.caution && <div className="muted">Thận trọng: {a.caution}</div>}
                        {a.pregnancy === 'avoid' && <div className="muted">Không dùng khi mang thai hoặc cho con bú.</div>}
                        {a.limit && <div className="muted">{a.limit}</div>}
                        {a.phase === 'none' && <div className="muted">Không đưa vào khung công thức tự động (cần sản phẩm riêng).</div>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </details>
        ))}

        <details id="bo-loc-chong-nang" className="doc-fold">
          <summary><h2>Bộ lọc chống nắng</h2><span className="small muted">{FILTERS.length} bộ lọc</span></summary>
          <p className="warning warning">{DIY_WARNING}</p>
          <p>
            Tia tử ngoại tới da chia làm ba dải, và một bộ lọc chỉ che được phần dải của nó. Đọc nhãn là xem các bộ lọc
            trong sản phẩm có phủ kín cả ba hay không.
          </p>
          <ul className="small">
            {BANDS.map((b) => <li key={b}><strong>{BAND_VI[b]}</strong> {BAND_NOTE[b].replace(`${BAND_VI[b]} `, '')}</li>)}
          </ul>
          <table className="compare-table actives-table">
            <thead><tr><th>Bộ lọc</th><th>Loại</th><th>Phủ</th><th className="num">Tối đa EU</th><th>Ở Mỹ</th><th>Ghi chú</th></tr></thead>
            <tbody>
              {FILTERS.map((f) => (
                <tr key={f.id}>
                  <td>{f.name}<div className="muted small">{f.inci}</div></td>
                  <td data-label="Loại">{f.kind}</td>
                  <td data-label="Phủ">
                    {BANDS.filter((b) => f.cover[b] > 0).map((b) => (
                      <span key={b} className={`chip ev-${f.cover[b] === 2 ? 'strong' : 'moderate'}`}>{BAND_VI[b]}{f.cover[b] === 1 ? ' một phần' : ''}</span>
                    ))}
                    <div className="muted small">{f.range[0]}–{f.range[1]} nm{f.peak ? `, đỉnh ${f.peak}` : ''}</div>
                  </td>
                  <td className="num" data-label="Tối đa EU">{f.maxEu != null ? `${num(f.maxEu)}%` : '–'}</td>
                  <td data-label="Ở Mỹ" className="small">{f.usa}</td>
                  <td className="small">
                    {f.note}
                    {!f.photostable && <div className="muted">Kém bền sáng: hiệu lực giảm dần sau khi ra nắng.</div>}
                    {f.caution && <div className="muted">Thận trọng: {f.caution}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Đọc nhãn kem chống nắng thế nào</h3>
          <ul className="small">
            <li>Tìm ít nhất một bộ lọc phủ UVA1 (avobenzone, Uvinul A Plus, kẽm oxit, bemotrizinol, Mexoryl 400). Chỉ có bộ lọc UVB thì da vẫn lão hoá và nám.</li>
            <li>Thấy avobenzone thì tìm thêm octocrylene hoặc bemotrizinol đi kèm; avobenzone đứng một mình sẽ hỏng dần dưới nắng, và gặp octinoxate thì hỏng nhanh hơn.</li>
            <li>Nhãn châu Âu và châu Á có PA+++ hoặc PPD, nhãn Mỹ chỉ ghi &ldquo;broad spectrum&rdquo;; cùng SPF thì phần UVA có thể khác nhau nhiều.</li>
            <li>Lượng dùng quyết định phần lớn kết quả: khoảng hai đốt ngón tay cho mặt và cổ, dặm lại sau mỗi hai giờ khi ở ngoài trời.</li>
            <li>Việt Nam quản lý mỹ phẩm theo Hiệp định mỹ phẩm ASEAN, danh mục bộ lọc UV bám sát Phụ lục VI của EU nên các mức tối đa trong bảng dùng được cho hàng bán trong nước, chỉ chậm hơn EU một nhịp khi EU sửa mức.</li>
          </ul>
          <p className="muted small">
            Mức tối đa lấy từ Phụ lục VI Quy định (EC) 1223/2009 trong danh mục của trang; khoảng bước sóng và tính bền sáng theo tài liệu tổng quan
            về bộ lọc UV; tình trạng ở Mỹ theo chuyên luận không kê đơn M020 của FDA, trong đó bemotrizinol được duyệt tháng 6/2026.
          </p>
        </details>

        <details id="khung-cong-thuc" className="doc-fold">
          <summary><h2>Khung công thức theo hồ sơ</h2></summary>
          <ol className="small">
            <li><strong>Chọn nền.</strong> Da khô, khí hậu lạnh khô, phòng máy lạnh, da lớn tuổi, da cơ địa nghiêng về kem giàu dầu (khoảng 18% dầu);
              da dầu, mụn, khí hậu nóng ẩm, thích kết cấu mỏng nghiêng về gel không dầu; còn lại là lotion khoảng 7–10% dầu ít gây bít tắc.</li>
            <li><strong>Chọn hoạt chất.</strong> Bỏ hoạt chất không hợp hồ sơ (mang thai, da rất nhạy cảm, dị ứng đã ghi, ưu tiên không tinh dầu),
              rồi mỗi vấn đề da lấy hoạt chất ưu tiên còn lại, tối đa 3; không đặt chung arbutin với AHA/BHA
              (nguy cơ giải phóng hydroquinon), không đặt retinol chung với axit.</li>
            <li><strong>Chọn pH.</strong> Giao khoảng pH của các hoạt chất; nếu không giao nhau thì tách hoạt chất sau sang sản phẩm riêng.</li>
            <li><strong>Chọn liều.</strong> Giữa khoảng thường dùng; mức thấp nhất khi hồ sơ cần thận trọng (da nhạy cảm, dưới 18 tuổi, mang thai).</li>
            <li><strong>Bảo quản và an toàn.</strong> Phenoxyethanol 0,9% và ethylhexylglycerin 0,1%, natri phytat tạo phức; không hương liệu;
              nhắc chống nắng khi dùng retinol, AHA, BHA hoặc ra nắng nhiều. Không tự pha kem chống nắng.</li>
          </ol>
          <p className="muted small">
            Khung chưa qua kiểm nghiệm độ ổn định và vi sinh. Hãy nhập vào trình soạn công thức để kiểm tra giới hạn pháp lý, chất cấm và cảnh báo,
            đo pH thực tế và theo dõi mẫu 2–4 tuần trước khi dùng thường xuyên.
          </p>
        </details>

        <details id="nguon-tham-khao-chinh" className="doc-fold">
          <summary><h2>Nguồn tham khảo chính</h2></summary>
          <ul className="small">
            <li>FDA Hoa Kỳ, chuyên luận không kê đơn cho sản phẩm trị mụn: lưu huỳnh 3–10%.</li>
            <li>Ni Z và cộng sự, thử nghiệm pycnogenol đường uống 30 ngày cho nám ở 30 phụ nữ, Phytotherapy Research 2002; dữ liệu bôi ngoài da còn mỏng.</li>
            <li>Berardesca E và cộng sự, kem chứa silymarin và methylsulfonylmethane cho da đỏ kiểu trứng cá đỏ, Journal of Cosmetic Dermatology 2008.</li>
            <li>Tổng quan về hydroxytyrosol và polyphenol ô liu trong chăm sóc da: hoạt tính chống oxy hoá rất mạnh trong ống nghiệm, thử nghiệm trên người còn ít.</li>
            <li>Các thử nghiệm nhỏ về decapeptide-12 cho nám, Journal of Drugs in Dermatology; cỡ mẫu vài chục người.</li>
            <li>Pedretti A và cộng sự, kem axit boswellic cho da lão hoá do nắng, Planta Medica 2010.</li>
            <li>Ramot Y và cộng sự, spermidine và nang tóc người, 2011; phần lớn dữ liệu polyamine là của đường uống hoặc nuôi cấy.</li>
            <li>Blatt T và cộng sự, creatine trong da và chuyển hoá năng lượng tế bào, nghiên cứu do nhà sản xuất thực hiện.</li>
            <li>Dữ liệu nhà cung cấp cho acetyl tetrapeptide-5, oligopeptide-68, nonapeptide-1, hexapeptide-11, saccharide isomerate và xylitylglucoside: thử nghiệm nhỏ, chưa có nghiên cứu độc lập.</li>
            <li>Quy định (EC) 1223/2009 Phụ lục V: giới hạn chất bảo quản, trong đó benzyl alcohol 1%, imidazolidinyl urea 0,6%, DMDM hydantoin 0,6%, natri hydroxymethylglycinat 0,5%, methylisothiazolinone 0,0015% chỉ cho sản phẩm rửa trôi.</li>
            <li>Kolbe L và cộng sự cùng các thử nghiệm sau đó về 4-n-butylresorcinol; thử nghiệm nhãn mở 52 người bôi kem 0,3% hai lần mỗi ngày 8 tuần, điểm nám mMASI giảm khoảng 56% (Clinical, Cosmetic and Investigational Dermatology 2016).</li>
            <li>Tổng quan về ergothioneine trong da, Antioxidants 2023: cơ chế rõ nhưng còn thiếu bằng chứng trên người cho đường bôi.</li>
            <li>Tổng quan các thử nghiệm lâm sàng dùng melatonin bôi ngoài da, International Journal of Molecular Sciences 2024.</li>
            <li>Thử nghiệm 2024 về sữa dưỡng chứa axit succinic và niacinamide cho mụn lưng mức nhẹ đến vừa (kết quả đo trên cả công thức, không riêng axit succinic).</li>
            <li>Nghiên cứu thí điểm về serum EGF cho bọng mắt, Journal of Cosmetic Dermatology 2015.</li>
            <li>Bộ An toàn Thực phẩm và Dược phẩm Hàn Quốc (MFDS), danh mục hoạt chất mỹ phẩm chức năng: làm sáng (arbutin 2–5%, ethyl ascorbyl ether 1–2%, ascorbyl glucoside 2%, magie ascorbyl phosphat 3%, niacinamide 2–5%, alpha-bisabolol 0,5%, ascorbyl tetraisopalmitate 2%, chiết xuất cam thảo tan dầu 0,05%) và cải thiện nếp nhăn (retinol 2.500 IU/g, retinyl palmitat 10.000 IU/g, adenosine 0,04%, polyethoxylated retinamide 0,05–0,2%).</li>
            <li>Dhaliwal S và cộng sự, Prospective, randomized, double-blind assessment of topical bakuchiol and retinol for facial photoageing, British Journal of Dermatology 2019 (44 người, 12 tuần, bakuchiol 0,5% ngang retinol 0,5% mà ít bong rát hơn).</li>
            <li>Bylka W và cộng sự, Centella asiatica in cosmetology, Postepy Dermatologii i Alergologii 2013; cùng các tổng quan về madecassoside, asiaticoside và hỗn hợp TECA (bằng chứng lâm sàng còn mỏng, chủ yếu nghiên cứu lành vết thương).</li>
            <li>Kim H và cộng sự, các nghiên cứu Hàn Quốc về retinyl retinoate cho nếp nhăn quanh mắt; dữ liệu phần lớn từ nhóm nghiên cứu và nhà sản xuất.</li>
            <li>Tổng quan về dịch lên men trong mỹ phẩm (bifida ferment lysate, Saccharomyces, Lactobacillus): bằng chứng sơ khởi, phần lớn do nhà cung cấp công bố.</li>
            <li>Quy định (EC) 1223/2009 và các bản sửa đổi (Phụ lục III: axit salicylic, alpha-arbutin, retinol theo 2024/996), CosIng.</li>
            <li>Bissett DL và cộng sự, Niacinamide: A B vitamin that improves aging facial skin appearance, Dermatologic Surgery 2005.</li>
            <li>Draelos ZD và cộng sự, niacinamide 2% giảm tiết bã nhờn, Journal of Cosmetic and Laser Therapy 2006.</li>
            <li>Kornhauser A và cộng sự, Applications of hydroxy acids: classification, mechanisms, and photoactivity, Clinical, Cosmetic and Investigational Dermatology 2010; báo cáo an toàn CIR về axit glycolic, lactic (≤ 10%, pH ≥ 3,5).</li>
            <li>Pinnell SR và cộng sự, Topical L-ascorbic acid: percutaneous absorption studies, Dermatologic Surgery 2001.</li>
            <li>Kafi R và cộng sự, Improvement of naturally aged skin with vitamin A (retinol), Archives of Dermatology 2007.</li>
            <li>Lodén M, Role of topical emollients and moisturizers in the treatment of dry skin barrier disorders, American Journal of Clinical Dermatology 2003.</li>
            <li>Bassett IB và cộng sự, A comparative study of tea-tree oil versus benzoylperoxide in the treatment of acne, Medical Journal of Australia 1990.</li>
            <li>MFDS Hàn Quốc: danh mục hoạt chất mỹ phẩm chức năng (adenosine 0,04% cải thiện nếp nhăn, niacinamide 2–5% làm sáng).</li>
            <li>Arrowitz C và cộng sự, Effective tyrosinase inhibition by thiamidol results in significant improvement of mild to moderate melasma, Journal of Investigative Dermatology 2019; và loạt ca bôi kem thiamidol 0,2% 12 tuần, 2025.</li>
            <li>Kim HJ và cộng sự, Tranexamic acid for adults with melasma: a systematic review and meta-analysis, BioMed Research International 2018.</li>
            <li>Bilstein A và cộng sự, Ectoine in the treatment of irritations and inflammations of the skin: tổng quan hệ thống, Dermatology and Therapy 2021.</li>
            <li>Zeichner JA, The use of lipohydroxy acid in skin care and acne treatment, Journal of Clinical and Aesthetic Dermatology 2016.</li>
            <li>Sonthalia S và cộng sự, Systematic review of the efficacy and safety of topical glutathione in dermatology, Journal of Clinical and Aesthetic Dermatology.</li>
            <li>Tổng quan hệ thống mười thử nghiệm về dịch nhầy ốc sên, Journal of Integrative Dermatology 2024.</li>
            <li>Creidi P và cộng sự, Profilometric evaluation of photodamage after topical retinaldehyde and retinoic acid treatment, Journal of the American Academy of Dermatology 1998.</li>
            <li>Nghiên cứu công thức retinoid chứa hydroxypinacolone retinoate 0,1%, Dermatology and Therapy 2024 (do nhà sản xuất tài trợ).</li>
            <li>Tổng quan polydeoxyribonucleotide (PDRN) 2025: bằng chứng hiện có là của dạng tiêm, chưa có thử nghiệm bôi đủ chất lượng.</li>
            <li>Sekiya A và cộng sự, Antioxidant Houttuynia cordata extract upregulates filaggrin expression, Journal of Dermatological Science 2015.</li>
            <li>FDA Hoa Kỳ, chuyên luận không kê đơn 21 CFR 347: yến mạch keo là chất bảo vệ da.</li>
          </ul>
        </details>
    </DocLayout>
  )
}
