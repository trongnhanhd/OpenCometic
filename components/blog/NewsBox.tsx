import { joinNewsletter } from '@/app/blog/actions'
import Flash from '@/components/Flash'
import LoginLink from '@/components/auth/LoginLink'
import { readFlash } from '@/lib/flash'
import { NEWS_ABOUT, NEWS_CONSENT } from '@/lib/newsletter'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import { getViewer } from '@/lib/supabase/server'

/** Ô đăng ký bản tin ở cuối bài viết. Ô đồng ý để trống, người đọc tự đánh dấu; ai đang nhận rồi thì không thấy ô này. */
export default async function NewsBox({ path }: { path: string }) {
  // Bản dựng không có cấu hình cơ sở dữ liệu (CI) vẫn vẽ được bài viết
  if (!SUPABASE_URL || !SUPABASE_KEY) return null
  const { supabase, user } = await getViewer()
  if (user) {
    const { count, error } = await supabase.from('newsletter_subscriptions').select('user_id', { count: 'exact', head: true }).eq('user_id', user.id)
    if (error) return null
    // Vừa đăng ký xong thì chỉ còn dòng báo đã nhận
    if (count) return (await readFlash()) ? <div id="ban-tin"><Flash /></div> : null
  }
  return (
    <section className="card news-box" id="ban-tin" aria-labelledby="ban-tin-h">
      <div>
        <h2 id="ban-tin-h">Nhận bản tin qua email</h2>
        <p className="small m-0">{NEWS_ABOUT}</p>
        <Flash />
      </div>
      {user ? (
        <form action={joinNewsletter}>
          <input type="hidden" name="back" value={path} />
          <label className="news-ok small"><input type="checkbox" name="ok" value="1" required /> <span>{NEWS_CONSENT}</span></label>
          <button className="btn secondary" type="submit">Đăng ký</button>
        </form>
      ) : <LoginLink why="news" next={`${path}#ban-tin`} className="btn secondary">Đăng nhập để đăng ký</LoginLink>}
    </section>
  )
}
