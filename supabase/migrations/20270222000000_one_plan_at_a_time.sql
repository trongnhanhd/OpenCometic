-- Đang còn hạn gói nào thì không mua thêm gói đó, hết hạn mới mua tiếp được.
--   * Còn hạn Pro: không tạo được đơn Pro mới, vẫn lên được Business.
--   * Còn hạn Business: không tạo được đơn Pro hay Business, vì Business đã gồm Pro.
--   * Đơn tạo từ trước mà tiền đã về thì vẫn cộng hạn như cũ, để không ai mất tiền.
create or replace function public.create_premium_order(p_plan_id text, p_code text default null)
returns public.premium_orders
language plpgsql security definer set search_path = '' as $fn$
declare
  pl public.premium_plans;
  o public.premium_orders;
  d record;
  me record;
  v_code text := nullif(upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')), '');
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để đăng ký premium';
  end if;
  select * into pl from public.premium_plans where id = p_plan_id and active;
  if not found then
    raise exception 'Gói không tồn tại hoặc đã ngừng bán';
  end if;
  select premium_until, business_until into me from public.profiles where id = auth.uid();
  if me.business_until > now() then
    raise exception 'Bạn đang dùng gói Business, còn hạn đến %. Hết hạn thì mua tiếp được',
      to_char(me.business_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY');
  elsif pl.tier <> 'business' and me.premium_until > now() then
    raise exception 'Bạn đang dùng gói Pro, còn hạn đến %. Hết hạn thì mua tiếp được',
      to_char(me.premium_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY');
  end if;
  -- Đơn chờ của đúng gói và mã này, còn đúng giá thì dùng lại; đơn đã giữ giá nên không xét lại hạn mã
  select * into o from public.premium_orders
   where member_id = auth.uid() and plan_id = pl.id and status = 'pending'
     and price_vnd + discount_vnd = pl.price_vnd and code is not distinct from v_code
     and (v_code is not null or discount_vnd = (select x.discount from public.premium_discount(auth.uid(), pl, null) x))
   order by created_at desc limit 1;
  if found then
    return o;
  end if;
  -- Khoá theo mã rồi mới đếm lượt, để hai người không cùng lấy lượt cuối
  if v_code is not null then
    perform 1 from public.promo_codes where code = v_code for update;
  end if;
  select * into d from public.premium_discount(auth.uid(), pl, v_code);
  insert into public.premium_orders (member_id, plan_id, months, price_vnd, discount_vnd, discount_label, code, promo_code_id, referrer_id, commission_pct)
  values (auth.uid(), pl.id, pl.months, pl.price_vnd - d.discount, d.discount, d.label, v_code, d.promo_id, d.referrer, d.commission)
  returning * into o;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('premium_order', o.id::text, null, 'pending', auth.uid(), pl.id);
  return o;
end $fn$;
revoke execute on function public.create_premium_order(text, text) from public, anon;
grant execute on function public.create_premium_order(text, text) to authenticated;

-- Lời nhắc sắp hết hạn không còn mời gia hạn sớm
do $$
declare
  d text := pg_get_functiondef('public.shop_reminders(uuid)'::regprocedure);
begin
  if position('Gia hạn sớm thì thời gian được cộng dồn.' in d) = 0 then
    raise exception 'shop_reminders đã đổi, cần xem lại';
  end if;
  execute replace(d, 'Gia hạn sớm thì thời gian được cộng dồn.', 'Sau ngày này bạn mua tiếp được.');
end $$;
