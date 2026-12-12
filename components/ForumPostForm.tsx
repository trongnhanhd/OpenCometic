import { FORUM_CATEGORIES, FORUM_CATEGORY } from '@/lib/forum'

type Opt = { id: string; label: string }

/** Form đăng / sửa bài cộng đồng. Khi sửa không đổi chủ đề và liên kết công thức / nguyên liệu. */
export default function ForumPostForm({
  action, initial, recipes, ingredients, editing = false,
}: {
  action: (f: FormData) => Promise<void>
  initial: { id?: number; category?: string; title?: string; body?: string; source_url?: string | null; recipe_id?: string | null; ingredient_id?: string | null }
  recipes?: Opt[]
  ingredients?: Opt[]
  editing?: boolean
}) {
  return (
    <form action={action} className="card stack">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {!editing && (
        <label>Chủ đề<br />
          <select name="category" required defaultValue={initial.category ?? ''}>
            <option value="" disabled>Chọn chủ đề</option>
            {FORUM_CATEGORIES.map((c) => <option key={c} value={c}>{FORUM_CATEGORY[c].label}{FORUM_CATEGORY[c].needsSource ? ' (cần nguồn, chờ duyệt)' : ''}</option>)}
          </select>
        </label>
      )}
      <label>Tiêu đề<br />
        <input name="title" required minLength={5} maxLength={200} defaultValue={initial.title ?? ''} style={{ width: '100%' }} />
      </label>
      <label>Nội dung<br />
        <textarea name="body" required maxLength={20000} rows={10} defaultValue={initial.body ?? ''} style={{ width: '100%' }}
          placeholder="Viết rõ bối cảnh: công thức, nồng độ, pH, loại da, kết quả. Liên kết http(s) sẽ bấm được." />
      </label>
      <label>Liên kết nguồn {editing ? '' : '(bắt buộc với Luật và quy định, Tin tức)'}<br />
        <input name="source_url" type="url" pattern="https?://.+" maxLength={1000} defaultValue={initial.source_url ?? ''} placeholder="https://…" style={{ width: '100%' }} />
      </label>
      {!editing && recipes && (
        <label>Về công thức (không bắt buộc)<br />
          <select name="recipe_id" defaultValue={initial.recipe_id ?? ''}>
            <option value="">Không gắn công thức</option>
            {recipes.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </label>
      )}
      {!editing && ingredients && (
        <label>Về nguyên liệu / hoạt chất (không bắt buộc)<br />
          <select name="ingredient_id" defaultValue={initial.ingredient_id ?? ''}>
            <option value="">Không gắn nguyên liệu</option>
            {ingredients.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </label>
      )}
      {editing && <p className="small muted">Sửa tin luật hoặc tin tức đã duyệt thì bài sẽ chờ điều hành viên duyệt lại.</p>}
      <div><button className="btn" type="submit">{editing ? 'Lưu thay đổi' : 'Đăng bài'}</button></div>
    </form>
  )
}
