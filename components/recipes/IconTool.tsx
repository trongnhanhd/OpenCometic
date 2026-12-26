import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/Icon'

/** Ruột của nút chỉ có biểu tượng: rê chuột hoặc đi bằng bàn phím tới thì hiện chữ; màn hình cảm ứng không rê được nên chữ nằm sẵn dưới biểu tượng. */
export function IconFace({ icon, text, fill, count = 0 }: { icon: IconName; text: string; fill?: boolean; count?: number }) {
  return <><Icon name={icon} fill={fill} />{count > 0 && <span className="ico-count" aria-hidden="true">{count}</span>}<span className="ico-tip" aria-hidden="true">{text}</span></>
}

/** Lối phụ của hàng nút trang công thức, thu gọn thành biểu tượng */
export default function IconTool({ href, icon, text, count }: { href: string; icon: IconName; text: string; count?: number }): ReactNode {
  return <a className="ico-tool" href={href} aria-label={count ? `${text}: ${count} mục` : text}><IconFace icon={icon} text={text} count={count} /></a>
}
