import { PLANT_SPRITE } from '@/lib/plants'

/** Một cây trong public/hoa.svg, chỉ để trang trí nên ẩn với trình đọc màn hình */
export default function Plant({ id, className }: { id: string; className?: string }) {
  return <svg className={`plant${className ? ` ${className}` : ''}`} viewBox="0 0 100 140" aria-hidden="true" focusable="false"><use href={`${PLANT_SPRITE}#${id}`} /></svg>
}
