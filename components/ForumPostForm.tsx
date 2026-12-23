'use client'

import { useState } from 'react'
import Icon from './Icon'
import { IngredientField } from './IngredientPick'
import { FORUM_CATEGORIES, FORUM_CATEGORY, FORUM_TEMPLATE, SUBJECT_KIND, SUBJECT_KINDS } from '@/lib/forum'
import { seoChecks, suggestDescription, type SeoLevel } from '@/lib/seo-score'

type Opt = { id: string; label: string }

const SEO_ICON: Record<SeoLevel, 'check_circle' | 'warning' | 'lightbulb'> = { good: 'check_circle', warn: 'warning', todo: 'lightbulb' }

/** Bảng chấm bài theo những gì người đọc và công cụ tìm kiếm cần */
function SeoPanel({ title, body, description, sourceUrl }: { title: string; body: string; description: string; sourceUrl: string }) {
  const { score, checks, keys, wordCount } = seoChecks({ title, body, description, sourceUrl: sourceUrl || null })
  return (
    <div className="seo-panel">
      <div className="seo-top">
        <strong>Bài đã sẵn sàng <span className="mono">{score}%</span></strong>
        <span className="small muted">{wordCount} từ</span>
      </div>
      <div className="seo-bar" aria-hidden="true"><span style={{ width: `${score}%` }} /></div>
      <ul className="seo-list">
        {checks.map((c) => (
          <li key={c.id} className={`seo-${c.level}`}>
            <Icon name={SEO_ICON[c.level]} />
            <span className="small">{c.text}{c.fix && <span className="muted"> {c.fix}</span>}</span>
          </li>
        ))}
      </ul>
      {keys.length > 0 && (
        <p className="small muted m-0">Từ khoá bài đang nhắm: {keys.map((k) => <span key={k} className="chip tiny">{k}</span>)}</p>
      )}
    </div>
  )
}

/** Form đăng / sửa bài cộng đồng. Khi sửa không đổi chủ đề và liên kết công thức / nguyên liệu. */
export default function ForumPostForm({
  action, initial, recipes, ingredientName, editing = false,
}: {
  action: (f: FormData) => Promise<void>
  initial: {
    id?: number; category?: string; title?: string; body?: string; source_url?: string | null
    recipe_id?: string | null; ingredient_id?: string | null
    rating?: number | null; subject_kind?: string | null; subject_name?: string | null; seo_description?: string | null
  }
  recipes?: Opt[]
  /** tên của initial.ingredient_id */
  ingredientName?: string
  editing?: boolean
}) {
  const [category, setCategory] = useState(initial.category ?? '')
  const [title, setTitle] = useState(initial.title ?? '')
  const [body, setBody] = useState(initial.body ?? '')
  const [desc, setDesc] = useState(initial.seo_description ?? '')
  const [sourceUrl, setSourceUrl] = useState(initial.source_url ?? '')
  const [rating, setRating] = useState(initial.rating ?? 0)
  const [kind, setKind] = useState(initial.subject_kind ?? 'product')
  const isReview = (editing ? initial.category : category) === 'review'

  const useTemplate = () => {
    const t = FORUM_TEMPLATE[category]
    if (t) setBody(body.trim() ? `${body.trim()}\n${t}` : t)
  }

  return (
    <form action={action} className="card post-form">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {!editing && (
        <label className="field">
          <span>Chủ đề</span>
          <select name="category" required value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="" disabled>Chọn chủ đề</option>
            {FORUM_CATEGORIES.map((c) => <option key={c} value={c}>{FORUM_CATEGORY[c].label}{FORUM_CATEGORY[c].needsSource ? ' (cần nguồn, chờ duyệt)' : ''}</option>)}
          </select>
          {category && <span className="small muted">{FORUM_CATEGORY[category].hint}</span>}
        </label>
      )}

      {isReview && (
        <div className="review-fields">
          {!editing && (
            <label className="field">
              <span>Đánh giá cái gì</span>
              <select name="subject_kind" value={kind} onChange={(e) => setKind(e.target.value)}>
                {SUBJECT_KINDS.map((k) => <option key={k} value={k}>{SUBJECT_KIND[k].label}</option>)}
              </select>
            </label>
          )}
          <label className="field">
            <span>Tên {SUBJECT_KIND[kind]?.label.toLowerCase() ?? 'đối tượng'}</span>
            <input name="subject_name" required maxLength={120} defaultValue={initial.subject_name ?? ''} placeholder={SUBJECT_KIND[kind]?.placeholder} />
          </label>
          <fieldset className="field star-pick">
            <legend>Chấm sao</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={`star${rating >= n ? ' on' : ''}`} title={`${n}/5 sao`}>
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} required />
                <Icon name="star" />
                <span className="sr-only">{n} sao</span>
              </label>
            ))}
            <span className="small muted">{rating ? `${rating}/5` : 'Chọn mức bạn thấy đúng'}</span>
          </fieldset>
        </div>
      )}

      <label className="field">
        <span>Tiêu đề</span>
        <input name="title" required minLength={5} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder={isReview ? 'Ví dụ: Dùng niacinamide 5% ba tháng cho da dầu' : 'Tóm tắt điều bạn muốn hỏi hoặc chia sẻ'} />
      </label>

      <label className="field">
        <span>
          Nội dung
          {!editing && category && FORUM_TEMPLATE[category] && (
            <button type="button" className="link-btn small" onClick={useTemplate}>Chèn dàn ý gợi ý</button>
          )}
        </span>
        <textarea name="body" required maxLength={20000} rows={12} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder="Viết rõ bối cảnh: công thức, nồng độ, pH, loại da, kết quả. Liên kết http(s) sẽ bấm được." />
      </label>

      <label className="field">
        <span>
          Mô tả cho tìm kiếm <span className="muted">(không bắt buộc, hiện dưới tiêu đề trên Google)</span>
          {body.trim() && !desc && <button type="button" className="link-btn small" onClick={() => setDesc(suggestDescription(body))}>Lấy từ bài</button>}
        </span>
        <input name="seo_description" maxLength={300} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="1–2 câu tóm tắt bài, khoảng 150 ký tự" />
      </label>

      <label className="field">
        <span>Liên kết nguồn <span className="muted">{editing ? '' : '(bắt buộc với Luật và quy định, Tin tức)'}</span></span>
        <input name="source_url" type="url" pattern="https?://.+" maxLength={1000} value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://…" />
      </label>

      {!editing && (
        <div className="form-row">
          {recipes && (
            <label className="field">
              <span>Về công thức <span className="muted">(không bắt buộc)</span></span>
              <select name="recipe_id" defaultValue={initial.recipe_id ?? ''}>
                <option value="">Không gắn công thức</option>
                {recipes.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </label>
          )}
          <label className="field">
            <span>Về nguyên liệu / hoạt chất <span className="muted">(không bắt buộc)</span></span>
            <IngredientField name="ingredient_id" defaultId={initial.ingredient_id ?? ''} defaultName={ingredientName} placeholder="Không gắn nguyên liệu" />
          </label>
        </div>
      )}

      <SeoPanel title={title} body={body} description={desc} sourceUrl={sourceUrl} />

      {editing && <p className="small muted m-0">Sửa tin luật hoặc tin tức đã duyệt thì bài sẽ chờ điều hành viên duyệt lại.</p>}
      <div className="form-foot">
        <button className="btn pill" type="submit">{editing ? 'Lưu thay đổi' : 'Đăng bài'}</button>
      </div>
    </form>
  )
}
