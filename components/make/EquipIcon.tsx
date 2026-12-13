/**
 * Hình minh hoạ nét mảnh cho dụng cụ và thao tác pha chế (SVG 48×48, màu theo currentColor).
 * Vẽ tay đơn giản để nhận ra nhanh trên màn hình nhỏ, không phải hình kỹ thuật.
 */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const ICONS: Record<string, React.ReactNode> = {
  eq_scale: (
    <>
      <rect x="6" y="26" width="36" height="14" rx="3" {...P} />
      <rect x="10" y="20" width="28" height="6" rx="1.5" {...P} />
      <rect x="14" y="30" width="14" height="6" rx="1" {...P} />
      <circle cx="35" cy="33" r="2" {...P} />
      <path d="M17 33h3m2 0h2" {...P} />
    </>
  ),
  eq_beaker: (
    <>
      <path d="M12 8h24M15 8v28a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4V8" {...P} />
      <path d="M15 24c4-2 6 2 9 0s5-2 9 0" {...P} />
      <path d="M33 14h-4m4 6h-6m6 10h-4" {...P} />
    </>
  ),
  eq_water_bath: (
    <>
      <path d="M6 20h36v14a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" {...P} />
      <path d="M2 20h4m36 0h4" {...P} />
      <path d="M17 8v20a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8" {...P} />
      <path d="M8 26c3-2 5 2 8 0m16 0c3-2 5 2 8 0" {...P} />
      <path d="M14 44c1-1.5-1-2 0-3.5m10 3.5c1-1.5-1-2 0-3.5m10 3.5c1-1.5-1-2 0-3.5" {...P} />
    </>
  ),
  eq_thermometer: (
    <>
      <path d="M20 30V9a4 4 0 0 1 8 0v21" {...P} />
      <circle cx="24" cy="36" r="7" {...P} />
      <path d="M24 33V16" {...P} strokeWidth={3} />
      <path d="M30 12h4m-4 6h4m-4 6h4" {...P} />
    </>
  ),
  eq_ph_meter: (
    <>
      <rect x="16" y="4" width="16" height="28" rx="4" {...P} />
      <rect x="19" y="9" width="10" height="7" rx="1" {...P} />
      <path d="M20 32v8a4 4 0 0 0 8 0v-8" {...P} />
      <path d="M22 13h1.5m1.5 0h1" {...P} />
      <circle cx="24" cy="24" r="2" {...P} />
    </>
  ),
  eq_pipette: (
    <>
      <path d="M30 6a5 5 0 0 1 7 7l-4 4-7-7z" {...P} />
      <path d="M28 12 12 28l-3 7 7-3 16-16" {...P} />
      <path d="M8 40c0 2 1.5 3 3 3s3-1 3-3c0-2-3-5-3-5s-3 3-3 5z" {...P} />
    </>
  ),
  eq_hand_mixer: (
    <>
      <path d="M8 10h22a6 6 0 0 1 0 12H18" {...P} />
      <path d="M12 10v8" {...P} />
      <path d="M18 22v6m8-6v6" {...P} />
      <path d="M18 28c-4 4-4 12 0 14 4-2 4-10 0-14zm8 0c-4 4-4 12 0 14 4-2 4-10 0-14z" {...P} />
    </>
  ),
  eq_spatula: (
    <>
      <path d="M24 4v26" {...P} />
      <path d="M17 30h14v6a7 7 0 0 1-14 0z" {...P} />
      <path d="M21 8h6" {...P} />
    </>
  ),
  eq_stick_blender: (
    <>
      <rect x="18" y="4" width="12" height="18" rx="4" {...P} />
      <path d="M22 22v12m4-12v12" {...P} />
      <path d="M16 34h16l-2 6H18z" {...P} />
      <path d="M22 9h4" {...P} />
      <path d="M21 40l-2 4m8-4 2 4" {...P} />
    </>
  ),
  eq_jars: (
    <>
      <rect x="6" y="20" width="16" height="20" rx="3" {...P} />
      <rect x="8" y="15" width="12" height="5" rx="1" {...P} />
      <path d="M30 18h10v22a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z" {...P} />
      <path d="M33 18v-5h4v5m0-4h5v3" {...P} />
      <path d="M9 28h10M33 28h4" {...P} />
    </>
  ),
  eq_goggles: (
    <>
      <path d="M6 20h36v8a6 6 0 0 1-6 6h-5l-3-4h-8l-3 4h-5a6 6 0 0 1-6-6z" {...P} />
      <path d="M2 22h4m36 0h4" {...P} />
    </>
  ),
  eq_gloves: (
    <>
      <path d="M14 42V24l-4-6a2 2 0 0 1 3-2l3 4V8a2 2 0 0 1 4 0v10-12a2 2 0 0 1 4 0v12-10a2 2 0 0 1 4 0v12-8a2 2 0 0 1 4 0v18a8 8 0 0 1-6 8v4" {...P} />
      <path d="M14 42h18" {...P} />
    </>
  ),
  eq_mask: (
    <>
      <path d="M10 18c8-3 20-3 28 0v8c0 7-6 12-14 12s-14-5-14-12z" {...P} />
      <path d="M10 20 4 16m6 10-6 2m34-8 6-4m-6 10 6 2" {...P} />
      <path d="M16 24h16m-14 5h12" {...P} />
    </>
  ),
  eq_ethanol70: (
    <>
      <path d="M18 4h12v6l4 4v26a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V14l4-4z" {...P} />
      <path d="M14 22h20v12H14" {...P} />
      <path d="M20 28h8" {...P} />
      <path d="M38 8c2 1 3 3 3 5m-1-9c3 2 5 5 5 9" {...P} />
    </>
  ),
  // Thao tác
  t_sanitize: (
    <>
      <path d="M8 34c4 6 28 6 32 0" {...P} />
      <path d="M14 30V18m10 12V12m10 18V18" {...P} />
      <path d="M38 6l1.5 3 3 1.5-3 1.5L38 15l-1.5-3-3-1.5 3-1.5zM8 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" {...P} />
    </>
  ),
  t_weigh: (
    <>
      <rect x="6" y="30" width="36" height="10" rx="3" {...P} />
      <path d="M14 30v-4h20v4" {...P} />
      <path d="M20 26V14l4-6 4 6v12" {...P} />
      <path d="M10 35h8" {...P} />
    </>
  ),
  t_disperse: (
    <>
      <path d="M12 14v22a4 4 0 0 0 4 4h16a4 4 0 0 0 4-4V14" {...P} />
      <path d="M24 4v4m-6-2 2 3m10-3-2 3" {...P} />
      <circle cx="20" cy="26" r="1.5" {...P} /><circle cx="28" cy="30" r="1.5" {...P} /><circle cx="24" cy="20" r="1.5" {...P} />
      <path d="M16 34c6 3 10 3 16 0" {...P} />
    </>
  ),
  t_heat: (
    <>
      <path d="M14 8v24a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V8" {...P} />
      <path d="M14 20h20" {...P} />
      <path d="M16 44c1.5-2-1.5-3 0-5m8 5c1.5-2-1.5-3 0-5m8 5c1.5-2-1.5-3 0-5" {...P} />
      <path d="M40 10v14" {...P} /><circle cx="40" cy="27" r="3" {...P} />
    </>
  ),
  t_emulsify: (
    <>
      <path d="M8 16v20a4 4 0 0 0 4 4h24a4 4 0 0 0 4-4V16" {...P} />
      <path d="M24 2v20" {...P} />
      <path d="M18 22h12l-2 5h-8z" {...P} />
      <path d="M14 32c3-3 5 3 8 0s5 3 8 0 5 3 6 0" {...P} />
    </>
  ),
  t_cool: (
    <>
      <path d="M20 30V9a4 4 0 0 1 8 0v21" {...P} />
      <circle cx="24" cy="36" r="7" {...P} />
      <path d="M24 33v-9" {...P} strokeWidth={3} />
      <path d="M36 8v12m-5-9 10 6m0-6-10 6" {...P} />
    </>
  ),
  t_add_cool: (
    <>
      <path d="M10 22v16a4 4 0 0 0 4 4h20a4 4 0 0 0 4-4V22" {...P} />
      <path d="M30 4l-6 10" {...P} />
      <path d="M24 14c0 2 1 3 2 3s2-1 2-3c0-1.5-2-4-2-4s-2 2.5-2 4z" {...P} />
      <path d="M14 30h20" {...P} />
      <text x="38" y="14" fontSize="9" fill="currentColor" stroke="none">40°</text>
    </>
  ),
  t_ph: (
    <>
      <path d="M12 16v22a4 4 0 0 0 4 4h16a4 4 0 0 0 4-4V16" {...P} />
      <rect x="20" y="2" width="8" height="20" rx="2" {...P} />
      <path d="M20 22v8h8v-8" {...P} />
      <path d="M12 32h24" {...P} />
    </>
  ),
  t_pack: (
    <>
      <path d="M16 16h16v24a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" {...P} />
      <path d="M20 16v-5h8v5m0-4h6v4" {...P} />
      <rect x="18" y="24" width="12" height="10" rx="1" {...P} />
      <path d="M21 28h6m-6 3h4" {...P} />
    </>
  ),
  t_test: (
    <>
      <path d="M10 40c4-10 6-22 10-30h8c4 8 6 20 10 30" {...P} />
      <circle cx="24" cy="28" r="5" {...P} />
      <path d="M22 28l1.5 1.5L27 26" {...P} />
    </>
  ),
}

export default function EquipIcon({ id, size = 40, title }: { id: string; size?: number; title?: string }) {
  const body = ICONS[id] ?? ICONS.eq_beaker
  return (
    <svg className="equip-icon" width={size} height={size} viewBox="0 0 48 48" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {body}
    </svg>
  )
}
