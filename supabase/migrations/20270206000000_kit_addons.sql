-- Bộ mua kèm trong ngăn kéo đặt bộ kit: "chai lọ chiết + giấy đo pH" và "dụng cụ cơ bản cho người mới" (cân, cốc đong, que khuấy).
-- Danh sách dụng cụ bán được thêm cân điện tử; trang chia thành hai bộ theo mã (KIT_ADDONS trong lib/kit-orders.ts).
create or replace function public.kit_basic_equipment() returns table (id text, name_vi text)
language sql immutable set search_path = '' as $fn$
  values ('eq_scale', 'Cân điện tử 0,01 g'), ('eq_beaker', 'Cốc đong chịu nhiệt'), ('eq_spatula', 'Que khuấy'), ('eq_ph_meter', 'Giấy quỳ pH'), ('eq_jars', 'Chai chiết')
$fn$;
