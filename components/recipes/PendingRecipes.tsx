import Link from '@/components/Link'
import { changeStatusAction } from '@/app/recipes/editor-actions'
import Icon from '@/components/Icon'
import { AUDIT_CHIP, auditRegions, auditText, type RecipeAudit } from '@/lib/recipe-audit'

type Row = { id: string; slug: string; title_vi: string; sent_at: string; audit: RecipeAudit | null }
const when = (t: string) => new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })

/** Công thức của tôi đang chờ duyệt: gửi lúc nào, máy quét nói gì, đang ở bước nào */
export default function PendingRecipes({ rows }: { rows: Row[] }) {
  return (
    <section id="cho-duyet" className="card pending" aria-labelledby="cho-duyet-ten">
      <h3 id="cho-duyet-ten"><Icon name="history" /> Đang chờ duyệt <span className="count-pill">{rows.length}</span></h3>
      <ul>
        {rows.map(({ id, slug, title_vi, sent_at, audit }) => {
          const regions = audit && auditRegions(audit)
          return (
            <li key={id}>
              <div>
                <Link className="row-title" href={`/recipes/${slug}`}>{title_vi}</Link>
                <ol className="pending-steps small">
                  <li className="done"><Icon name="check_circle" /> Gửi {when(sent_at)}</li>
                  <li className={audit ? 'done' : 'now'}><Icon name={audit ? 'check_circle' : 'history'} /> {audit ? <><span className={`chip ${AUDIT_CHIP[audit.level]}`}>{auditText(audit)}</span>{regions && ` Đạt ${regions}`}</> : 'Máy đang quét'}</li>
                  <li className="now"><Icon name="history" /> Chờ điều hành viên duyệt</li>
                </ol>
              </div>
              <form action={changeStatusAction}>
                <input type="hidden" name="id" value={id} /><input type="hidden" name="slug" value={slug} /><input type="hidden" name="status" value="draft" />
                <button className="btn secondary small pill" type="submit">Rút về để sửa</button>
              </form>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
