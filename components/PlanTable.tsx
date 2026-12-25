import Icon from '@/components/Icon'
import { PLAN_GROUPS, PLAN_NAME, type PlanCell, type PlanKey } from '@/lib/plans'

const KEYS: PlanKey[] = ['free', 'pro', 'business']

const Cell = ({ v, plan }: { v: PlanCell; plan: PlanKey }) => (
  <td className={v === false ? 'no' : plan}>
    {v === true ? <><Icon name="check_circle" /><span className="sr-only">Có</span></> : v === false ? <><span aria-hidden="true">–</span><span className="sr-only">Không có</span></> : v}
  </td>
)

/** Bảng so sánh ba gói, đọc từ khung chức năng ở lib/plans.ts */
export default function PlanTable({ hasRecipes }: { /** đã có Công thức Pro xuất bản */ hasRecipes: boolean }) {
  return (
    <table className="plan-table small">
      <thead><tr><th scope="col"><span className="sr-only">Tính năng</span></th>{KEYS.map((k) => <th key={k} scope="col">{PLAN_NAME[k]}</th>)}</tr></thead>
      {PLAN_GROUPS.map((g) => (
        <tbody key={g.label}>
          <tr className="grp"><th scope="rowgroup" colSpan={4}>{g.label}</th></tr>
          {g.rows.filter((r) => !r.needsRecipes || hasRecipes).map((r) => (
            <tr key={r.label}><th scope="row">{r.label}</th>{KEYS.map((k) => <Cell key={k} v={k === 'business' && typeof r.pro === 'string' && r.business === r.pro ? 'Như Pro' : r[k]} plan={k} />)}</tr>
          ))}
        </tbody>
      ))}
    </table>
  )
}
