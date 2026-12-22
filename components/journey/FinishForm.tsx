import { setFinished } from '@/app/recipes/[slug]/hoan-thanh/actions'

/** Nút “Kết thúc” (bản đồ thôi nhắc công thức này) hoặc “Mở lại” */
export default function FinishForm({ slug, text, open = false, className = 'btn secondary small pill' }: { slug: string; text: string; open?: boolean; className?: string }) {
  return (
    <form action={setFinished}>
      <input type="hidden" name="slug" value={slug} />
      {open && <input type="hidden" name="open" value="1" />}
      <button type="submit" className={className}>{text}</button>
    </form>
  )
}
