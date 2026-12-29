import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { BENEFITS, KIND, claimsOf, levelOf, pubmedSearch, studyUrl } from '@/lib/evidence'
import { CHECKED_AT, isChecked } from '@/lib/evidence-checked'
import { STUDIES } from '@/lib/evidence-data'
import { fnSources } from '@/lib/fn-sources'

const EFFECT = { yes: 'Có tác dụng', mixed: 'Chưa rõ', no: 'Không hơn đối chứng' } as const
const out = { target: '_blank', rel: 'noopener noreferrer', lang: 'en' } as const

/** Nghiên cứu theo công dụng của một nguyên liệu; chất chưa đối chiếu thì gợi ý tài liệu theo chức năng */
export default function Evidence({ id, name, inci, functions }: { id: string; name: string; inci: string; functions: string[] }) {
  const claims = claimsOf(id)
  const more = fnSources(functions)
  return (
    <section aria-labelledby="nghien-cuu">
      <h2 id="nghien-cuu">Nghiên cứu theo công dụng</h2>
      {claims.length ? (
        <p className="small muted mt-0">Điểm do OpenCosmetic chấm theo loại nghiên cứu, số người tham gia và kết quả. Điểm nói bằng chứng chắc đến đâu, không phải tác dụng mạnh đến đâu, và không phải lời khuyên điều trị.</p>
      ) : isChecked(id) ? (
        <p className="small muted mt-0">Đã tra PubMed ngày {CHECKED_AT} nhưng chưa tìm thấy nghiên cứu phù hợp trên da hoặc tóc người cho {Object.keys(BENEFITS).length} công dụng mà trang này chấm, nên {name} không có điểm. Điều đó không có nghĩa là chất này vô ích hay không an toàn.</p>
      ) : <p className="small muted mt-0">Chưa đối chiếu nghiên cứu riêng cho {name}, nên chất này chưa có điểm.</p>}
      {claims.map((c) => {
        const l = levelOf(c.score)
        return (
          <div className="ev-claim" key={c.benefit}>
            <h3><Link href={`/ingredients?cd=${c.benefit}`}>{BENEFITS[c.benefit].name}</Link> <span className={`chip fit-${l.tone}`}>{c.score}/100 · {l.name}</span></h3>
            {c.dose && <p className="small mt-0 mb-0">Nồng độ đã thử: {c.dose}. Khi pha, theo liều thường dùng và giới hạn pháp lý ở trang này.</p>}
            {c.note && <p className="small mt-0 mb-0">{c.note}</p>}
            <ul className="small">
              {c.refs.map((r) => {
                const s = STUDIES[r.pmid]
                return (
                  <li key={r.pmid}>
                    <a href={studyUrl(r.pmid)} {...out}>{s.title}</a>
                    <div className="muted">{[KIND[s.kind].name, s.n ? `${s.n.toLocaleString('vi-VN')} người` : '', s.journal, s.year].filter(Boolean).join(' · ')}{s.doi && <> · <a href={`https://doi.org/${s.doi}`} {...out}>DOI</a></>}</div>
                    <div><strong>{EFFECT[r.effect]}{r.combo ? ' (thử chung với chất khác)' : ''}:</strong> {r.found}</div>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      {more.length > 0 && (
        <details className="small" open={!claims.length}>
          <summary>Tài liệu gợi ý theo chức năng ({more.length})</summary>
          <ul>{more.map((s) => <li key={s.url}><span className="muted">{s.fn}:</span> <a href={s.url} {...out}>{s.title}</a></li>)}</ul>
        </details>
      )}
      <p className="small"><a href={pubmedSearch(inci, claims[0]?.benefit)} {...out} lang="vi"><Icon name="search" /> Tìm thêm trên PubMed</a></p>
    </section>
  )
}
