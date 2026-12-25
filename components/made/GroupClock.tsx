'use client'

import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import Icon from '@/components/Icon'
import Countdown from './Countdown'
import { endGroups } from './group-actions'

/** Giờ còn lại tới lúc khoá đợt; về 0 thì khoá và tải lại trang */
export default function GroupClock({ until, onEnd }: { until: string; onEnd?: () => void }) {
  const router = useRouter()
  const end = useCallback(() => { onEnd?.(); endGroups().catch(() => {}).finally(() => router.refresh()) }, [onEnd, router])
  return <span className="group-clock"><Icon name="schedule" /> <span className="small">Khoá đơn sau</span> <Countdown until={until} onEnd={end} /></span>
}
