import Link from 'next/link'
import Icon from '@/components/Icon'
import Vial from '@/components/recipes/Vial'
import { parse, type Block } from '@/lib/blog/markup'
import { loadIngredientLinks, loadRecipeLinks, recipeArts, templateArts, type Art, type IngredientLink } from '@/lib/blog/load'
import { doseRange } from '@/lib/ingredients'
import Inline from './Inline'

const vn = (n: number) => n.toLocaleString('vi-VN')

/** Nội dung một bài. Liều của nguyên liệu và hình công thức đọc từ thư viện nên luôn khớp với trang gốc. */
export default async function PostBody({ body }: { body: string }) {
  const blocks = parse(body)
  const ids = (kind: 'ingredients' | 'recipes' | 'templates') => blocks.flatMap((b) => (b.kind === kind ? b.ids : []))
  const [ings, recipes, templates] = await Promise.all([
    loadIngredientLinks(ids('ingredients')), loadRecipeLinks(ids('recipes')).then(recipeArts), templateArts(ids('templates')),
  ])
  const ing = new Map(ings.map((i) => [i.id, i]))
  return blocks.map((b, i) => <Part key={i} block={b} ing={ing} arts={b.kind === 'templates' ? templates : recipes} />)
}

function Part({ block: b, ing, arts }: { block: Block; ing: Map<string, IngredientLink>; arts: Record<string, Art> }) {
  switch (b.kind) {
    case 'h2': return <h2 id={b.id}>{b.text}</h2>
    case 'h3': return <h3 id={b.id}>{b.text}</h3>
    case 'p': return <p><Inline text={b.text} /></p>
    case 'note': return <p className="blog-note"><Icon name="lightbulb" /><span><Inline text={b.text} /></span></p>
    case 'warn': return <p className="blog-note warn"><Icon name="warning" /><span><Inline text={b.text} /></span></p>
    case 'ul': return <ul>{b.items.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ul>
    case 'ol': return <ol>{b.items.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ol>
    case 'table': return (
      <table className="blog-table">
        <thead><tr>{b.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => (
          <tr key={i}>{r.map((c, k) => k ? <td key={k} data-label={b.head[k]}><Inline text={c} /></td> : <th key={k} scope="row"><Inline text={c} /></th>)}</tr>
        ))}</tbody>
      </table>
    )
    case 'bars': {
      const max = Math.max(...b.bars.map((x) => x.value))
      return (
        <figure className="blog-bars">
          <figcaption>{b.title}</figcaption>
          <ul>{b.bars.map((x) => <li key={x.label}><span>{x.label}</span><i style={{ width: `${(x.value / max) * 100}%` }} aria-hidden="true" /><strong>{vn(x.value)}%</strong></li>)}</ul>
        </figure>
      )
    }
    case 'ingredients': {
      const rows = b.ids.flatMap((id) => ing.get(id) ?? [])
      return rows.length > 0 && (
        <ul className="blog-ings">
          {rows.map((r) => {
            const dose = doseRange(r.typical_use_min, r.typical_use_max)
            return (
              <li key={r.id}>
                <Link href={`/ingredients/${r.id}`} prefetch={false}>
                  <strong>{r.name_vi}</strong>
                  <span className="small muted" lang="en">{r.inci_name}</span>
                  {dose && <span className="small">Liều thường dùng {dose}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      )
    }
    default: {
      const list = b.ids.flatMap((id) => arts[id] ?? [])
      return list.length > 0 && (
        <ul className="blog-picks">
          {list.map((a) => (
            <li key={a.href} className="recipe-tile">
              <Link href={a.href} prefetch={false}>
                <span className="tile-pic" data-cat={a.cat}><Vial layers={a.layers} plants={a.plants} shape={a.shape} /></span>
                <strong>{a.name}</strong>
                <span className="small">{b.kind === 'recipes' ? 'Xem công thức' : 'Xem mẫu công thức'} <Icon name="arrow_forward" /></span>
              </Link>
            </li>
          ))}
        </ul>
      )
    }
  }
}
