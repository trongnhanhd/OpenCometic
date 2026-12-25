import Icon, { type IconName } from '@/components/Icon'
import type { Criterion } from '@/lib/editor-checks'
import type { Act } from '@/lib/journey'

const MARK: Record<Criterion['state'], { icon: IconName; label: string }> = {
  ok: { icon: 'check_circle', label: 'Đạt' },
  warn: { icon: 'warning', label: 'Nên xem lại' },
  fail: { icon: 'error', label: 'Cần sửa' },
  wait: { icon: 'remove_circle', label: 'Chưa có nguyên liệu để kiểm tra' },
}

/** Danh sách tiêu chí của công thức đang soạn; bấm mục chưa đạt là tới đúng chỗ sửa */
export default function EditorChecks({ list, onAct }: { list: Criterion[]; onAct: (a: Act) => void }) {
  return (
    <ul className="ed-checks">
      {list.map((c) => (
        <li key={c.key} className={`is-${c.state}`}>
          <Icon name={MARK[c.state].icon} label={MARK[c.state].label} />
          <div>
            <span>{c.text}</span>
            {c.todo.map((t) => <button key={t.text} type="button" className="link-btn small" onClick={() => onAct(t.act)}>{t.text}</button>)}
          </div>
        </li>
      ))}
    </ul>
  )
}
