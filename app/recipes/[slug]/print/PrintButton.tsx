'use client'

export default function PrintButton({ className = 'btn' }: { className?: string }) {
  return (
    <button className={className} type="button" onClick={() => window.print()}>
      In / Lưu PDF
    </button>
  )
}
