import { cleanLabel } from './clean-label'
import { splitLabel } from './decode'

/** Hầu như nhãn nào cũng mở đầu bằng nước và glycerin, nên gọi tên nhãn bằng các chất sau đó */
const COMMON = /^(aqua|water|purified water|aqua\s*[(/].*|glycerin)$/i

/** Tên gọi tạm của một nhãn đã dán: bốn chất đáng nhớ đầu tiên, và số thành phần */
export function labelNames(text: string) {
  const all = cleanLabel(text).split('\n').flatMap(splitLabel).map((x) => x.replace(/\s*;\s*[\d.,]+%?$/, ''))
  const own = all.filter((x) => !COMMON.test(x))
  return { title: (own.length ? own : all).slice(0, 4).join(', '), count: all.length }
}
