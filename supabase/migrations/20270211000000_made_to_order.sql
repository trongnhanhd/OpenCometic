-- Đặt làm: khách nhờ OpenCosmetic làm sẵn một công thức. Giá theo độ khó, quản trị viên sửa được, đặt giá riêng cho từng công thức được.
-- Đơn đặt làm nằm chung bảng kit_orders (kind = 'made') nên dùng lại mã chuyển khoản, SePay, biên lai, vận đơn và đánh giá của đơn bộ kit.

-- 1. Giá và cài đặt
create table public.made_prices (
  difficulty text primary key check (difficulty in ('beginner', 'intermediate', 'advanced')),
  /* giá của 50 g đầu */
  base_vnd   integer not null check (base_vnd between 1000 and 50000000),
  /* mỗi 50 g thêm */
  step_vnd   integer not null check (step_vnd between 0 and 50000000)
);
insert into public.made_prices values ('beginner', 150000, 50000), ('intermediate', 250000, 80000), ('advanced', 400000, 120000);

create table public.made_settings (
  id        boolean primary key default true check (id),
  /* Bán mỹ phẩm làm sẵn cần giấy chứng nhận đủ điều kiện sản xuất và số tiếp nhận phiếu công bố, nên quản trị viên tự bật khi đã có giấy tờ */
  open      boolean not null default false,
  allow_cod boolean not null default false,
  lead_days integer not null default 5 check (lead_days between 1 and 60),
  max_gram  integer not null default 500 check (max_gram between 50 and 5000 and max_gram % 50 = 0),
  /* Nơi làm và số giấy chứng nhận, hiện cho khách */
  producer  text check (char_length(producer) between 2 and 300)
);
insert into public.made_settings default values;

create table public.made_recipe_prices (
  recipe_id text primary key references public.recipes (id) on delete cascade,
  /* true: không nhận làm công thức này */
  off       boolean not null default false,
  base_vnd  integer check (base_vnd between 1000 and 50000000),
  step_vnd  integer check (step_vnd between 0 and 50000000),
  check (off or base_vnd is not null and step_vnd is not null)
);

alter table public.made_prices enable row level security;
alter table public.made_settings enable row level security;
alter table public.made_recipe_prices enable row level security;
revoke all on public.made_prices, public.made_settings, public.made_recipe_prices from anon, authenticated;
grant select on public.made_prices, public.made_settings to anon, authenticated;
grant update on public.made_prices, public.made_settings to authenticated;
grant select, insert, update, delete on public.made_recipe_prices to authenticated;
create policy made_prices_read on public.made_prices for select to anon, authenticated using (true);
create policy made_prices_update on public.made_prices for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy made_settings_read on public.made_settings for select to anon, authenticated using (true);
create policy made_settings_update on public.made_settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy made_recipe_prices_admin on public.made_recipe_prices for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 2. Đơn
alter table public.kit_orders
  add column kind       text not null default 'kit' check (kind in ('kit', 'made')),
  /* đơn đặt làm: số sản phẩm, mỗi sản phẩm batch_size_gram */
  add column quantity   integer not null default 1 check (quantity between 1 and 20),
  add column difficulty text check (difficulty in ('beginner', 'intermediate', 'advanced')),
  add constraint kit_orders_made_has_difficulty check ((kind = 'made') = (difficulty is not null));
create index kit_orders_kind_idx on public.kit_orders (kind, status, created_at);

/* Công thức chốt lúc đặt để người làm cân đúng, kể cả khi công thức được sửa sau đó. Chỉ quản trị viên đọc: người mua chưa có gói Pro không xem được tỷ lệ của công thức Pro. */
create table public.made_order_lines (
  order_id      uuid not null references public.kit_orders (id) on delete cascade,
  position      integer not null,
  ingredient_id text references public.ingredients (id) on delete set null,
  name_vi       text not null,
  inci_name     text,
  percentage    numeric(7, 3) not null,
  primary key (order_id, position)
);
create index made_order_lines_ingredient_id_fk_idx on public.made_order_lines (ingredient_id);
alter table public.made_order_lines enable row level security;
revoke all on public.made_order_lines from anon, authenticated;
grant select on public.made_order_lines to authenticated;
create policy made_order_lines_read on public.made_order_lines for select to authenticated using ((select public.is_admin()));

create function public.kit_order_name(p_kind text) returns text
language sql immutable set search_path = '' as $fn$ select case p_kind when 'made' then 'đặt làm' else 'bộ kit' end $fn$;

/* Độ khó của công thức chưa qua duyệt: nhiều món, hoặc phải nhũ hoá dầu với nước, thì khó hơn. p_level là mức ghi ở mẫu công thức, lấy mức cao hơn. */
create function public.made_level(p_recipe_id text, p_formula jsonb, p_level text) returns text
language sql stable security definer set search_path = '' as $fn$
  select (array['beginner', 'intermediate', 'advanced'])[greatest(
           case when count(distinct t.ingredient_id) >= 17 then 3
                when count(distinct t.ingredient_id) >= 13
                  or bool_or(t.ingredient_id = 'ing_aqua') and bool_or('emulsifier' = any (g.functions))
                     and coalesce(sum(t.percentage) filter (where g.functions && array['emollient', 'butter', 'wax']), 0) >= 3 then 2
                else 1 end,
           array_position(array['beginner', 'intermediate', 'advanced'], p_level))]
    from public.kit_formula(p_recipe_id, p_formula) t join public.ingredients g on g.id = t.ingredient_id
$fn$;

/* Công thức cần làm: độ khó, đơn giá, và lý do chưa nhận (blocker). Công thức Pro đặt được mà không cần gói Pro vì không trả về tỷ lệ. */
create function public.made_source(p_recipe_id text, p_formula jsonb, p_type text, p_title text, p_level text)
returns table (recipe_id text, title text, difficulty text, base_vnd integer, step_vnd integer, allergens text[], blocker text)
language plpgsql stable security definer set search_path = '' as $fn$
#variable_conflict use_column
declare
  r public.recipes;
  c record;
  o public.made_recipe_prices;
  -- công thức chưa ai duyệt: bản nháp của tôi, mẫu, hoặc công thức tự phối
  v_raw boolean := true;
begin
  if p_formula is null then
    select * into r from public.recipes x
     where x.id = p_recipe_id
       and (x.status = 'published' and (x.visibility in ('public', 'premium') or x.exclusive_for = auth.uid()) or x.author_id = auth.uid() or public.is_staff());
    if r.id is null then
      raise exception 'Không tìm thấy công thức';
    end if;
    v_raw := r.status <> 'published';
    select * into o from public.made_recipe_prices x where x.recipe_id = r.id;
  else
    if auth.uid() is null then
      raise exception 'Bạn cần đăng nhập để đặt làm';
    end if;
    perform public.kit_source(p_recipe_id, 100, p_formula);
    r.title_vi := coalesce(nullif(btrim(left(p_title, 120)), ''), 'Công thức tự phối');
    r.product_type := case when p_type = 'rinse_off' then 'rinse_off' else 'leave_on' end;
    r.difficulty := p_level;
  end if;
  if v_raw then
    r.difficulty := public.made_level(r.id, p_formula, r.difficulty);
  end if;

  select coalesce(sum(i.pct), 0) as total,
         coalesce(bool_or(i.id = 'ing_aqua' and i.pct > 0), false) and not coalesce(bool_or('preservative' = any (g.functions)), false) as unpreserved,
         string_agg(g.name_vi, ', ' order by g.name_vi) filter (where g.typical_use_max = 0) as banned,
         string_agg(g.name_vi, ', ' order by g.name_vi) filter (where l.hit) as over
    into c
    from (select t.ingredient_id as id, sum(t.percentage) as pct from public.kit_formula(r.id, p_formula) t group by 1) i
    join public.ingredients g on g.id = i.id
    -- Hàng giao ở Việt Nam nên xét giới hạn của Việt Nam, cùng cách tính với legal_rows()
    left join lateral (
      select bool_or(i.pct * k.acid_factor > least(k.max_pct, case r.category when 'body_care' then k.max_pct_body when 'lip_care' then k.max_pct_lip end)) as hit
        from public.regulatory_limits k join public.legal_regions v on v.code = 'VN' and k.jurisdiction = any (v.limit_jurisdictions)
       where k.ingredient_id = i.id and k.product_type in ('all', r.product_type)) l on true;

  return query
  select r.id, r.title_vi, r.difficulty, coalesce(o.base_vnd, p.base_vnd), coalesce(o.step_vnd, p.step_vnd), r.allergen_flags,
         case when o.off then 'Công thức này chưa nhận đặt làm'
              -- Không nêu tên chất: công thức Pro chỉ hiện thành phần cho người có gói
              when p_formula is null and coalesce(c.banned, c.over) is not null and not v_raw then 'Công thức này có chất không được dùng hoặc vượt giới hạn ở Việt Nam'
              when c.banned is not null then 'Không nhận làm công thức có ' || c.banned
              when c.over is not null then 'Vượt giới hạn ở Việt Nam: ' || c.over
              when v_raw and c.total not between 99.5 and 100.5 then 'Tổng tỷ lệ phải bằng 100% mới đặt làm được'
              when v_raw and c.unpreserved then 'Công thức có nước cần chất bảo quản mới đặt làm được' end
    from public.made_prices p where p.difficulty = r.difficulty;
end $fn$;

/* Báo giá cho trang Đặt làm và cho dòng giá trên trang công thức */
create function public.made_quote(p_recipe_id text, p_formula jsonb default null, p_type text default null, p_title text default null, p_level text default null)
returns jsonb language sql stable security definer set search_path = '' as $fn$
  select jsonb_build_object('title', m.title, 'difficulty', m.difficulty, 'base_vnd', m.base_vnd, 'step_vnd', m.step_vnd, 'allergens', coalesce(m.allergens, '{}'), 'blocker', m.blocker,
           'open', s.open, 'allow_cod', s.allow_cod, 'lead_days', s.lead_days, 'max_gram', s.max_gram, 'producer', s.producer,
           'ship_fee_vnd', k.ship_fee_vnd, 'free_ship_from_vnd', k.free_ship_from_vnd, 'vietqr_ship_discount_vnd', k.vietqr_ship_discount_vnd)
    from public.made_source(p_recipe_id, p_formula, p_type, p_title, p_level) m, public.made_settings s, public.kit_settings k
$fn$;

create function public.create_made_order(p_recipe_id text, p_formula jsonb, p_type text, p_title text, p_level text, p_gram integer, p_quantity integer,
  p_recipient text, p_phone text, p_province text, p_address text, p_note text, p_payment_method text, p_expected_total_vnd bigint)
returns public.kit_orders language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  m record;
  s public.made_settings;
  o public.kit_orders;
  v_phone text := regexp_replace(regexp_replace(coalesce(p_phone, ''), '[\s.()-]', '', 'g'), '^\+?84', '0');
  v_goods bigint;
  v_max integer;
  a uuid;
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập để đặt làm';
  end if;
  select * into s from public.made_settings;
  -- Quản trị viên đặt thử được khi chưa mở cho khách
  if not s.open and not public.is_admin() then
    raise exception 'OpenCosmetic chưa nhận đơn đặt làm';
  end if;
  if p_payment_method is null or p_payment_method not in ('VIETQR', 'COD') or p_payment_method = 'COD' and not s.allow_cod then
    raise exception 'Đơn đặt làm cần trả trước bằng VietQR';
  end if;
  if p_gram is null or p_gram % 50 <> 0 or p_gram not between 50 and s.max_gram then
    raise exception 'Mỗi sản phẩm từ 50 g đến % g, theo bậc 50 g', s.max_gram;
  end if;
  if p_quantity is null or p_quantity not between 1 and 20 then
    raise exception 'Mỗi đơn từ 1 đến 20 sản phẩm';
  end if;
  if char_length(btrim(coalesce(p_recipient, ''))) not between 2 and 80 then
    raise exception 'Tên người nhận dài từ 2 đến 80 ký tự';
  end if;
  if v_phone !~ '^0([35789][0-9]{8}|2[0-9]{9})$' then
    raise exception 'Số điện thoại Việt Nam chưa đúng';
  end if;
  if char_length(btrim(coalesce(p_address, ''))) not between 5 and 300 or not exists (select 1 from public.vn_provinces where code = p_province) then
    raise exception 'Cần chọn tỉnh, thành và ghi địa chỉ giao hàng ở Việt Nam';
  end if;
  select * into m from public.made_source(p_recipe_id, p_formula, p_type, p_title, p_level);
  if m.blocker is not null then
    raise exception '%', m.blocker;
  end if;

  -- Bấm đặt hai lần liền nhau: lượt sau chờ lượt trước rồi mới đếm số đơn. Cùng khoá với create_kit_order().
  perform pg_advisory_xact_lock(hashtextextended('kit_order:' || v_uid, 0));
  select max_open_orders into v_max from public.kit_settings;
  if (select count(*) from public.kit_orders where user_id = v_uid and status = 'PENDING_PAYMENT') >= v_max then
    raise exception 'Bạn đang có % đơn chờ thanh toán. Hãy thanh toán hoặc huỷ bớt trước khi đặt thêm', v_max;
  end if;
  v_goods := (m.base_vnd + (p_gram / 50 - 1)::bigint * m.step_vnd) * p_quantity;
  if p_expected_total_vnd is distinct from v_goods + public.kit_ship_fee(v_goods, p_payment_method) then
    raise exception 'Giá đặt làm vừa thay đổi. Hãy xem lại tổng tiền rồi đặt lại';
  end if;

  -- Không giữ hàng trong kho nên không có hạn thanh toán (hold_until trống)
  insert into public.kit_orders (kind, user_id, recipe_id, recipe_title, difficulty, batch_size_gram, quantity, recipient, phone, province, address, note,
                                 goods_total_vnd, ship_fee_vnd, payment_method, payment_code)
  values ('made', v_uid, m.recipe_id, m.title, m.difficulty, p_gram, p_quantity, btrim(p_recipient), v_phone, p_province, btrim(p_address), nullif(left(btrim(p_note), 500), ''),
          v_goods, public.kit_ship_fee(v_goods, p_payment_method), p_payment_method, public.new_payment_code('LAM'))
  returning * into o;
  insert into public.made_order_lines (order_id, position, ingredient_id, name_vi, inci_name, percentage)
  select o.id, row_number() over (order by x.pct desc, x.id), x.id, g.name_vi, g.inci_name, x.pct
    from (select t.ingredient_id as id, sum(t.percentage) as pct from public.kit_formula(m.recipe_id, p_formula) t group by 1) x
    join public.ingredients g on g.id = x.id;

  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, 'payment', format('Đơn đặt làm mới %s', o.payment_code), format('%s, %s × %s g, %s đ, %s', o.recipe_title, o.quantity, trim_scale(o.batch_size_gram), o.total_vnd, o.payment_method),
      '/admin/don-hang?loai=dat-lam' || case when p_payment_method = 'VIETQR' then '&tt=PENDING_PAYMENT' else '' end || '#don-' || o.id);
  end loop;
  return o;
end $fn$;

revoke execute on function public.kit_order_name(text), public.made_level(text, jsonb, text), public.made_source(text, jsonb, text, text, text),
  public.made_quote(text, jsonb, text, text, text),
  public.create_made_order(text, jsonb, text, text, text, integer, integer, text, text, text, text, text, text, bigint) from public, anon, authenticated;
grant execute on function public.made_quote(text, jsonb, text, text, text) to anon, authenticated;
grant execute on function public.create_made_order(text, jsonb, text, text, text, integer, integer, text, text, text, text, text, text, bigint) to authenticated;

-- 3. Tiền về và đổi trạng thái: nhận mã "OC LAM 482917", gọi đúng tên loại đơn trong thông báo
create or replace function public.sepay_apply(p_tx jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $fn$
declare
  v_id text := nullif(btrim(p_tx ->> 'id'), '');
  v_amount bigint;
  v_content text := left(coalesce(p_tx ->> 'content', '') || ' ' || coalesce(p_tx ->> 'description', ''), 1000);
  v_code text;
  v_candidates text[];
  v_at timestamptz;
  v_paid bigint;
  v_result text;
  v_note text;
  v_until timestamptz;
  o public.premium_orders;
  q public.custom_requests;
  k public.kit_orders;
  a uuid;
  v_tx_id bigint;
begin
  if v_id is null or coalesce(p_tx ->> 'transferType', '') <> 'in' then
    return 'ignored';
  end if;
  if exists (select 1 from public.bank_transactions where provider = 'sepay' and provider_id = v_id) then
    return 'duplicate';
  end if;
  begin
    v_amount := (p_tx ->> 'transferAmount')::numeric::bigint;
  exception when others then
    v_amount := null;
  end;
  if v_amount is null or v_amount <= 0 then
    return 'ignored';
  end if;
  begin
    v_at := ((p_tx ->> 'transactionDate')::timestamp) at time zone 'Asia/Ho_Chi_Minh';
  exception when others then
    v_at := now();
  end;

  -- Mã đơn: "OC PRO 482917", "OC KIT 482917", "OC LAM 482917" (ngân hàng có thể bỏ hoặc đổi dấu cách), hoặc mã cũ PR/OC/KT + 8 ký tự hex
  select array_agg(c) into v_candidates from (
    select 'OC' || m[1] || m[2] from regexp_matches(upper(coalesce(p_tx ->> 'code', '') || ' ' || v_content), 'OC[^0-9A-Z]*(PRO|KIT|LAM)[^0-9A-Z]*([0-9]{6})', 'g') as m
    union all
    select m[1] from regexp_matches(upper(coalesce(p_tx ->> 'code', '') || ' ' || v_content), '((PR|OC|KT)[0-9A-F]{8})', 'g') as m) t(c);
  if v_candidates is not null then
    select c into v_code from unnest(v_candidates) with ordinality as t(c, n)
     where exists (select 1 from public.premium_orders where payment_code = c)
        or exists (select 1 from public.custom_requests where payment_code = c)
        or exists (select 1 from public.kit_orders where payment_code = c)
     order by n limit 1;
  end if;

  if v_code is null then
    v_result := 'review';
    v_note := 'Không tìm thấy mã đơn trong nội dung chuyển khoản';
  elsif v_code like 'PR%' or v_code like 'OCPRO%' then
    select * into o from public.premium_orders where payment_code = v_code for update;
    select coalesce(sum(amount_vnd), 0) + v_amount into v_paid from public.bank_transactions where premium_order_id = o.id;
    if o.status <> 'pending' then
      v_result := 'review';
      v_note := format('Đơn Pro đã ở trạng thái %s, cần hoàn tiền hoặc kích hoạt tay', o.status);
    elsif v_paid < o.price_vnd then
      v_result := 'partial';
      v_note := format('Đã nhận %s / %s đ', v_paid, o.price_vnd);
    else
      select greatest(coalesce(premium_until, now()), now()) + make_interval(months => o.months) into v_until
        from public.profiles where id = o.member_id;
      perform set_config('opencosmetic.premium_grant', 'on', true);
      update public.profiles set premium_until = v_until where id = o.member_id;
      perform set_config('opencosmetic.premium_grant', 'off', true);
      update public.premium_orders set status = 'paid', paid_at = now(), confirmed_by = null where id = o.id;
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('premium_order', o.id::text, 'pending', 'paid', null, 'SePay · premium tới ' || to_char(v_until, 'YYYY-MM-DD'));
      perform public.notify(o.member_id, 'payment', 'Đã nhận thanh toán, gói của bạn đã kích hoạt',
        'Gói Pro còn hạn đến ' || to_char(v_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || '.', '/nang-cap#don');
      v_result := 'applied';
      v_note := case when v_paid > o.price_vnd then format('Chuyển dư %s đ', v_paid - o.price_vnd) end;
    end if;
  elsif v_code like 'KT%' or v_code like 'OCKIT%' or v_code like 'OCLAM%' then
    select * into k from public.kit_orders where payment_code = v_code for update;
    select coalesce(sum(amount_vnd), 0) + v_amount into v_paid from public.bank_transactions where kit_order_id = k.id;
    -- Đơn quá hạn giữ hàng mà chưa ai đặt tiếp thì hàng vẫn còn trừ trong kho, nên vẫn nhận tiền bình thường
    if k.status <> 'PENDING_PAYMENT' or k.payment_method <> 'VIETQR' then
      v_result := 'review';
      v_note := format('Đơn %s %s đang ở trạng thái %s, cần hoàn tiền hoặc xử lý tay', public.kit_order_name(k.kind), k.payment_method, k.status);
    elsif v_paid < k.total_vnd then
      v_result := 'partial';
      v_note := format('Đã nhận %s / %s đ', v_paid, k.total_vnd);
    else
      update public.kit_orders set status = 'PAID', paid_at = now(), hold_until = null, updated_at = now() where id = k.id;
      perform public.notify(k.user_id, 'payment', format('Đã nhận thanh toán đơn %s %s', public.kit_order_name(k.kind), k.payment_code), k.recipe_title, '/cua-toi/don-hang/' || k.id);
      for a in select id from public.profiles where role = 'admin' loop
        perform public.notify(a, 'payment', format('Đơn %s %s đã thanh toán, cần %s', public.kit_order_name(k.kind), k.payment_code, case when k.kind = 'made' then 'làm hàng' else 'gửi hàng' end), k.recipe_title,
          '/admin/don-hang?' || case when k.kind = 'made' then 'loai=dat-lam&' else '' end || 'tt=PAID#don-' || k.id);
      end loop;
      v_result := 'applied';
      v_note := case when v_paid > k.total_vnd then format('Chuyển dư %s đ', v_paid - k.total_vnd) end;
    end if;
  else
    select * into q from public.custom_requests where payment_code = v_code for update;
    select coalesce(sum(amount_vnd), 0) + v_amount into v_paid from public.bank_transactions where custom_request_id = q.id;
    if q.status <> 'quoted' or q.price_vnd is null then
      v_result := 'review';
      v_note := format('Yêu cầu độc quyền đang ở trạng thái %s, chưa có báo giá để đối chiếu', q.status);
    elsif v_paid < q.price_vnd then
      v_result := 'partial';
      v_note := format('Đã nhận %s / %s đ', v_paid, q.price_vnd);
    else
      update public.custom_requests set status = 'paid', paid_at = now(), paid_confirmed_by = null where id = q.id;
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('custom_request', q.id::text, 'quoted', 'paid', null, 'SePay · ' || v_paid || ' đ');
      perform public.notify(q.member_id, 'payment', 'Đã nhận thanh toán yêu cầu ' || q.payment_code,
        'Ban biên tập sẽ bắt đầu thiết kế công thức cho bạn.', '/exclusive/' || q.id);
      v_result := 'applied';
      v_note := case when v_paid > q.price_vnd then format('Chuyển dư %s đ', v_paid - q.price_vnd) end;
    end if;
  end if;

  insert into public.bank_transactions (provider, provider_id, gateway, account_number, transaction_at, amount_vnd, content,
                                        reference_code, payment_code, premium_order_id, custom_request_id, kit_order_id, result, note, raw)
  values ('sepay', v_id, left(p_tx ->> 'gateway', 100), left(p_tx ->> 'accountNumber', 50), v_at, v_amount, v_content,
          left(p_tx ->> 'referenceCode', 100), v_code, o.id, q.id, k.id, v_result, v_note, p_tx)
  on conflict (provider, provider_id) do nothing
  returning id into v_tx_id;
  if v_tx_id is null then
    -- Hai lần gửi cùng lúc: lần kia đã ghi, huỷ mọi thay đổi của lần này
    raise exception 'duplicate';
  end if;

  if v_result = 'review' or v_note is not null and v_result = 'applied' then
    perform public.notify_admins_payment(
      format('Giao dịch %s đ cần xem', v_amount),
      concat_ws(' · ', v_code, v_note, left(v_content, 200)));
  end if;
  return v_result;
end $fn$;

create or replace function public.update_kit_order(p_id uuid, p_status text, p_tracking_code text DEFAULT NULL::text, p_carrier text DEFAULT NULL::text)
 RETURNS kit_orders
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $fn$
declare
  o public.kit_orders;
  v_admin boolean := public.is_admin();
begin
  select * into o from public.kit_orders where id = p_id for update;
  if o.id is null or auth.uid() is null or not (v_admin or o.user_id is not distinct from auth.uid()) then
    raise exception 'Không tìm thấy đơn';
  end if;
  if p_status = 'CANCELLED' then
    if not (o.status = 'PENDING_PAYMENT' or v_admin and o.status in ('PAID', 'SHIPPING')) then
      raise exception 'Đơn này không huỷ được nữa';
    end if;
    perform public.kit_lock_stock(null, array[o.id]);
    perform public.kit_move_stock(array[o.id], 1);
  elsif not v_admin and not (p_status = 'COMPLETED' and o.status = 'SHIPPING') then
    -- Người mua chỉ huỷ đơn chưa trả tiền và báo đã nhận hàng
    raise exception 'Chỉ quản trị viên đổi được trạng thái này';
  elsif not coalesce(case p_status
      when 'PAID' then o.status = 'PENDING_PAYMENT' and o.payment_method = 'VIETQR'
      when 'SHIPPING' then o.status = 'PAID' or o.status = 'PENDING_PAYMENT' and o.payment_method = 'COD'
      when 'COMPLETED' then o.status = 'SHIPPING' end, false) then
    raise exception 'Không chuyển được đơn từ % sang %', o.status, p_status;
  end if;
  update public.kit_orders set
    status = p_status, hold_until = null, updated_at = now(),
    tracking_code = case when v_admin then coalesce(nullif(btrim(p_tracking_code), ''), tracking_code) else tracking_code end,
    carrier = case when v_admin then coalesce(nullif(btrim(p_carrier), ''), carrier) else carrier end,
    -- Đơn COD thu tiền lúc giao
    paid_at = case when p_status = 'PAID' or p_status = 'COMPLETED' and payment_method = 'COD' then now() else paid_at end,
    shipped_at = case when p_status = 'SHIPPING' then now() else shipped_at end,
    completed_at = case when p_status = 'COMPLETED' then now() else completed_at end,
    cancelled_at = case when p_status = 'CANCELLED' then now() else cancelled_at end
  where id = o.id returning * into o;
  if p_status = 'COMPLETED' and not v_admin then
    return o;
  end if;
  perform public.notify(o.user_id, 'payment', format(case p_status
      when 'PAID' then 'Đã nhận thanh toán đơn %s %s'
      when 'SHIPPING' then 'Đơn %s %s đã được gửi'
      when 'COMPLETED' then 'Đơn %s %s đã hoàn tất'
      else 'Đơn %s %s đã huỷ' end, public.kit_order_name(o.kind), o.payment_code),
    concat_ws('. ', o.recipe_title, case when p_status = 'SHIPPING' then o.carrier end, case when p_status = 'SHIPPING' then 'Mã vận đơn: ' || o.tracking_code end), '/cua-toi/don-hang/' || o.id);
  return o;
end $fn$;

notify pgrst, 'reload schema';
