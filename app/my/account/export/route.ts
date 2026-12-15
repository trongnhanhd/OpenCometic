import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { EXPORT_SOURCES } from '@/lib/account-export'

export const dynamic = 'force-dynamic'

/** Tải toàn bộ dữ liệu của tài khoản đang đăng nhập dưới dạng một tệp JSON. */
export async function GET(request: Request) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return NextResponse.redirect(new URL('/login?next=/my/account', request.url))

  const results = await Promise.all(
    EXPORT_SOURCES.map(async (s) => {
      const { data: rows, error } = await supabase.from(s.table).select(s.select ?? '*').eq(s.owner, user.id).limit(10000)
      return [s, rows ?? [], error?.message ?? null] as const
    }),
  )
  const body: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    note: 'Dữ liệu tài khoản OpenCosmetic của bạn. Mỗi mục là một bảng trong cơ sở dữ liệu, chỉ gồm các dòng thuộc về bạn.',
    account: {
      id: user.id,
      email: user.email ?? null,
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at ?? null,
      providers: (user.identities ?? []).map((i) => i.provider),
    },
  }
  const skipped: Record<string, string> = {}
  for (const [s, rows, err] of results) {
    if (err) skipped[s.key] = err
    else body[s.key] = s.key === 'profile' ? (rows[0] ?? null) : rows
  }
  if (Object.keys(skipped).length) body._not_exported = skipped

  const day = new Date().toISOString().slice(0, 10)
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="opencosmetic-du-lieu-${day}.json"`,
      'cache-control': 'no-store',
    },
  })
}
