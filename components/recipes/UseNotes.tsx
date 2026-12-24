import Icon, { type IconName } from '@/components/Icon'

type Note = { title: string; icon: IconName; text: string | null | undefined }

/**
 * Công dụng, cách dùng và bảo quản, mỗi ý một ô. Chỉ hiện ý có dữ liệu:
 * còn một ý thì tên ý đó là tiêu đề mục, không để tiêu đề chung hứa điều bên trong không có.
 */
export default function UseNotes({ benefits, usage, storage, users }: { benefits: string | null; usage: string | null; storage?: string | null; users?: string | null }) {
  const all: Note[] = [
    { title: 'Công dụng chính', icon: 'spa', text: benefits },
    { title: 'Cách dùng hiệu quả', icon: 'self_care', text: usage },
    { title: 'Điều kiện bảo quản', icon: 'thermostat', text: storage },
    { title: 'Đối tượng sử dụng', icon: 'groups', text: users },
  ]
  const notes = all.filter((n) => n.text?.trim())
  if (!notes.length) return null
  if (notes.length === 1) return (
    <section id="cong-dung">
      <h2><Icon name={notes[0].icon} /> {notes[0].title}</h2>
      <p className="prewrap m-0">{notes[0].text}</p>
    </section>
  )
  const names = notes.map((n, i) => { const t = n.title.replace(' chính', '').replace(' hiệu quả', '').replace('Điều kiện bảo quản', 'Bảo quản'); return i ? t.toLowerCase() : t })
  return (
    <section id="cong-dung">
      <h2>{names.slice(0, -1).join(', ')} và {names.at(-1)}</h2>
      <div className="use-notes">
        {notes.map((n) => <div key={n.title} className="card"><h3><Icon name={n.icon} /> {n.title}</h3><p className="prewrap m-0">{n.text}</p></div>)}
      </div>
    </section>
  )
}
