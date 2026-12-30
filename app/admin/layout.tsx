import type { ReactNode } from 'react'
import { workByPage } from '@/lib/admin-work'
import { getViewer, loadWork } from '@/lib/supabase/server'
import AdminTabs from '@/components/admin/AdminTabs'

/** Khung chung khu quản trị: bốn mục, rồi các trang trong mục đang mở (lib/admin-nav.ts) */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { isStaff, isAdmin } = await getViewer()
  if (!isStaff) return <>{children}</>
  return (
    <div className="admin-shell">
      <AdminTabs role={isAdmin ? 'admin' : 'moderator'} work={workByPage((await loadWork()) ?? [])} />
      {children}
    </div>
  )
}
