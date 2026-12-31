import { ICON_SPRITE } from '@/lib/icon-sprite'

/** Biểu tượng Material Symbols Outlined theo bộ nhận diện. Thêm tên ở đây thì chạy lại node scripts/gen-icons.mts. */
export const ICON_NAMES = [
  'add_circle', 'auto_awesome', 'biotech', 'brightness_auto', 'chat_bubble_outline', 'compare_arrows', 'content_copy', 'dark_mode',
  'bookmarks', 'delete', 'edit', 'explore', 'face', 'favorite', 'forum', 'gavel', 'groups', 'inventory_2', 'light_mode', 'monitoring',
  'notifications', 'payments', 'person', 'remove_circle', 'science', 'search', 'share', 'spa', 'storefront', 'thumb_up', 'tune',
  'verified', 'warning', 'history', 'handyman', 'shopping_cart', 'check_circle', 'lock', 'lock_open',
  'water_drop', 'design_services', 'local_shipping', 'sentiment_satisfied', 'content_cut', 'close',
  'mail', 'workspace_premium', 'devices', 'download', 'delete_forever', 'manage_accounts', 'playlist_add',
  'bolt', 'layers', 'blender', 'join_inner', 'shield', 'add_moderator', 'bubble_chart', 'eco', 'grain', 'balance', 'opacity', 'health_and_safety',
  'air', 'brush', 'hexagon', 'nutrition', 'palette', 'dynamic_feed', 'assignment', 'help', 'add', 'menu_book', 'visibility', 'soap', 'newspaper',
  'local_florist', 'self_care', 'arrow_back', 'arrow_forward', 'replay', 'remove',
  'thermostat', 'cake', 'directions_run', 'bar_chart', 'lightbulb', 'error',
  'save', 'add_shopping_cart', 'link', 'calendar_month', 'wb_sunny', 'bedtime', 'timeline', 'stop_circle', 'star', 'sell', 'flag', 'photo_camera', 'schedule', 'print', 'image', 'more_horiz',
  'check', 'arrow_upward', 'arrow_downward', 'thumb_down', 'radio_button_unchecked', 'priority_high',
  'chevron_left', 'chevron_right', 'expand_more', 'expand_less', 'swap_vert', 'unfold_more',
] as const
export type IconName = (typeof ICON_NAMES)[number]

/** Hình vẽ lấy từ /icons.svg của chính trang này, nên máy chặn phông chữ của Google vẫn thấy biểu tượng và không bao giờ hiện tên biểu tượng thành chữ. */
export default function Icon({ name, fill, className, label }: { name: IconName; fill?: boolean; className?: string; label?: string }) {
  return (
    <span className={['icon', fill ? 'fill' : '', className ?? ''].filter(Boolean).join(' ')} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined}>
      <svg width="1em" height="1em" fill="currentColor" focusable="false" aria-hidden="true"><use href={`${ICON_SPRITE}#${name}`} /></svg>
    </span>
  )
}
