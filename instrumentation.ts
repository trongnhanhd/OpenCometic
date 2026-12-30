import type { Instrumentation } from 'next'
import { isScannerNoise } from '@/lib/error-noise'

// Ghi lỗi phía máy chủ (render, server action, route handler) vào bảng error_reports bằng quyền khách.
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  try {
    const e = err as { name?: string; message?: string; digest?: string }
    if (isScannerNoise(e.message ?? '', context.routePath)) return
    const { SUPABASE_KEY, SUPABASE_URL } = await import('@/lib/supabase/env')
    if (!SUPABASE_URL || !SUPABASE_KEY) return
    const { createClient } = await import('@supabase/supabase-js')
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
    await supabase.rpc('report_error', {
      p_kind: 'server',
      p_message: `${e.name ?? 'Error'}: ${e.message ?? ''} [${context.routerKind} ${context.routeType} ${context.routePath}]`.slice(0, 500),
      p_path: request.path,
      p_digest: e.digest ?? null,
      p_user_agent: null,
    })
  } catch {
    // bỏ qua
  }
}
