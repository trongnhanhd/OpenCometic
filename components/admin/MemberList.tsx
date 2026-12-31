import { messageMember, setExpert, setRole } from '@/app/admin/thanh-vien/actions'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import TimeAgo from '@/components/TimeAgo'
import UserLink from '@/components/UserLink'
import { LEVEL, MEMBER_TASK, draftFor, taskHref, type GroupKey, type Member } from '@/lib/member-tasks'

const day = (s: string) => new Date(s).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

/** Thành viên kèm việc đang chờ, việc gấp đứng trên. Mỗi việc một nút mở đúng nơi xử lý. */
export default function MemberList({ members, group, back }: { members: Member[]; /** nhóm đang xem, để soạn sẵn lời nhắn */ group: GroupKey; /** nơi quay về sau khi bấm nút */ back: string }) {
  return (
    <ul className="forum-list">
      {members.map((m) => {
        const draft = draftFor(group, m)
        const hidden = <><input type="hidden" name="id" value={m.id} /><input type="hidden" name="back" value={back} /></>
        return (
          <li key={m.id} className="card admin-item member-card">
            <div className="member-top">
              <h3 className="admin-item-title"><UserLink id={m.id} name={m.display_name} /></h3>
              {m.role === 'moderator' && <span className="chip mint">Điều hành viên</span>}
              {m.expert_title && <span className="chip mint">{m.expert_title}</span>}
              {m.plan_until && <span className="chip">{m.business ? 'Business' : 'Pro'} tới {day(m.plan_until)}</span>}
            </div>
            <p className="small muted m-0">
              {m.email} · Tham gia {day(m.created_at)} · {m.seen ? <>Vào trang <TimeAgo at={m.seen} /></> : 'Chưa vào lại'} · {m.given ? `${m.given} đóng góp` : 'Chưa đóng góp'}
            </p>
            {m.tasks.length > 0 && (
              <ul className="member-tasks">
                {m.tasks.filter((t) => MEMBER_TASK[t.kind]).map((t) => {
                  const k = MEMBER_TASK[t.kind]
                  return (
                    <li key={t.kind}>
                      <span className={LEVEL[t.level].chip}>{LEVEL[t.level].label}</span>
                      <span className="member-task">{k.label}{t.count > 1 && ` (${t.count})`} <span className="small muted">· <TimeAgo at={t.since} /></span></span>
                      <Link className="btn secondary small" href={taskHref(t)}><Icon name={k.icon} /> {k.act}</Link>
                    </li>
                  )
                })}
              </ul>
            )}
            <div className="member-acts">
              <details name={`m-${m.id}`}>
                <summary>Nhắn thành viên</summary>
                <form action={messageMember} className="stack">
                  {hidden}
                  <label className="field"><span>Tiêu đề</span><input name="title" required minLength={3} maxLength={120} defaultValue={draft.title} /></label>
                  <label className="field"><span>Nội dung</span><textarea name="body" rows={3} required minLength={3} maxLength={500} defaultValue={draft.body} /></label>
                  <div className="row">
                    <button className="btn small" type="submit"><Icon name="notifications" /> Gửi thông báo</button>
                    <a className="btn secondary small" href={`mailto:${m.email}?subject=${encodeURIComponent(draft.title)}&body=${encodeURIComponent(draft.body)}`}><Icon name="mail" /> Soạn email</a>
                  </div>
                  <p className="small muted m-0">Thông báo hiện khi người đó vào trang. Ai lâu chưa quay lại thì nên soạn email, thư gửi từ hộp thư của bạn.</p>
                </form>
              </details>
              <details name={`m-${m.id}`}>
                <summary>Vai trò, danh hiệu</summary>
                <div className="stack">
                  <form action={setRole} className="row">
                    {hidden}
                    <select name="role" defaultValue={m.role} aria-label="Vai trò">
                      <option value="member">Thành viên</option>
                      <option value="moderator">Điều hành viên</option>
                    </select>
                    <button className="btn secondary small" type="submit">Lưu vai trò</button>
                  </form>
                  <form action={setExpert} className="row">
                    {hidden}
                    <input name="expert_title" defaultValue={m.expert_title ?? ''} maxLength={80} placeholder="Danh hiệu, ví dụ Dược sĩ. Để trống là không có" aria-label="Danh hiệu chuyên gia" />
                    <button className="btn secondary small" type="submit">Lưu danh hiệu</button>
                  </form>
                </div>
              </details>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
