-- Mở bán bộ kit trên web: tiền VIETQR tự xác nhận qua SePay, thông báo dẫn tới đơn, quản trị viên nhập giá và kho.

-- ---------------------------------------------------------------- Tiền về
alter table public.bank_transactions add column kit_order_id uuid references public.kit_orders (id) on delete set null;
create index bank_transactions_kit_order_id_fk_idx on public.bank_transactions (kit_order_id);

-- Như cũ, thêm nhánh mã KT của đơn bộ kit
create or replace function public.sepay_apply(p_tx jsonb)
returns text language plpgsql security definer set search_path = '' as $fn$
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

  -- Mã đơn: ưu tiên trường "code" SePay tách sẵn, sau đó mọi chuỗi PR/OC/KT + 8 ký tự hex trong nội dung
  select array_agg(m[1]) into v_candidates
    from regexp_matches(upper(coalesce(p_tx ->> 'code', '') || ' ' || v_content), '((PR|OC|KT)[0-9A-F]{8})', 'g') as m;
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
  elsif v_code like 'PR%' then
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
  elsif v_code like 'KT%' then
    select * into k from public.kit_orders where payment_code = v_code for update;
    select coalesce(sum(amount_vnd), 0) + v_amount into v_paid from public.bank_transactions where kit_order_id = k.id;
    -- Đơn quá hạn giữ hàng mà chưa ai đặt tiếp thì hàng vẫn còn trừ trong kho, nên vẫn nhận tiền bình thường
    if k.status <> 'PENDING_PAYMENT' or k.payment_method <> 'VIETQR' then
      v_result := 'review';
      v_note := format('Đơn bộ kit %s đang ở trạng thái %s, cần hoàn tiền hoặc xử lý tay', k.payment_method, k.status);
    elsif v_paid < k.total_vnd then
      v_result := 'partial';
      v_note := format('Đã nhận %s / %s đ', v_paid, k.total_vnd);
    else
      update public.kit_orders set status = 'PAID', paid_at = now(), hold_until = null, updated_at = now() where id = k.id;
      perform public.notify(k.user_id, 'payment', format('Đã nhận thanh toán đơn bộ kit %s', k.payment_code), k.recipe_title, '/my/orders/' || k.id);
      for a in select id from public.profiles where role = 'admin' loop
        perform public.notify(a, 'payment', format('Đơn bộ kit %s đã thanh toán, cần gửi hàng', k.payment_code), k.recipe_title, '/admin/bo-kit#don-' || k.id);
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

-- ---------------------------------------------------------------- Thông báo có đường dẫn
-- Hai hàm như cũ, chỉ thêm đường dẫn tới đơn trong thông báo
create or replace function public.create_kit_order(
  p_recipe_id text, p_batch_size_gram numeric, p_recipient text, p_phone text, p_province text, p_address text, p_payment_method text,
  p_include_equipment boolean default false, p_note text default null, p_expected_total_vnd bigint default null)
returns public.kit_orders language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes := public.kit_recipe(p_recipe_id, p_batch_size_gram);
  s public.kit_settings;
  o public.kit_orders;
  v_uid uuid := auth.uid();
  v_equipment boolean := coalesce(p_include_equipment, false);
  v_phone text := regexp_replace(regexp_replace(coalesce(p_phone, ''), '[\s.()-]', '', 'g'), '^\+?84', '0');
  v_expired uuid[];
  v_goods bigint;
  v_missing text;
  a uuid;
begin
  if p_payment_method is null or p_payment_method not in ('VIETQR', 'COD') then
    raise exception 'Chọn cách thanh toán: VIETQR hoặc COD';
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
  select * into s from public.kit_settings;

  -- Bấm đặt hai lần liền nhau: lượt sau chờ lượt trước rồi mới đếm số đơn
  perform pg_advisory_xact_lock(hashtextextended('kit_order:' || v_uid, 0));

  -- Trả hàng của các đơn VIETQR quá hạn. Khoá đơn trước, kho sau, giống update_kit_order().
  select coalesce(array_agg(x.id), '{}') into v_expired from (
    select id from public.kit_orders where status = 'PENDING_PAYMENT' and hold_until < now() order by id for update) x;
  perform public.kit_lock_stock(r.id, v_expired);
  perform public.kit_move_stock(v_expired, 1);
  update public.kit_orders set status = 'CANCELLED', cancelled_at = now(), hold_until = null, updated_at = now() where id = any (v_expired);

  if (select count(*) from public.kit_orders where user_id = v_uid and status = 'PENDING_PAYMENT') >= s.max_open_orders then
    raise exception 'Bạn đang có % đơn chờ thanh toán. Hãy thanh toán hoặc huỷ bớt trước khi đặt thêm', s.max_open_orders;
  end if;

  -- Từ đây không ai khác đổi được kho của các món này cho tới khi đơn tạo xong
  select string_agg(l.name_vi, ', ' order by l.name_vi) into v_missing from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l where not l.sellable;
  if v_missing is not null then
    raise exception 'Chưa bán: %', v_missing;
  end if;
  select string_agg(l.name_vi, ', ' order by l.name_vi) into v_missing from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l where not l.in_stock;
  if v_missing is not null then
    raise exception 'Không đủ hàng: %', v_missing;
  end if;
  select sum(l.line_total_vnd) into v_goods from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l having bool_or(l.item_kind = 'ingredient');
  if v_goods is null then
    raise exception 'Công thức này chưa có nguyên liệu nào để đóng bộ kit';
  end if;
  if p_expected_total_vnd is not null and p_expected_total_vnd <> v_goods + public.kit_ship_fee(v_goods) then
    raise exception 'Giá bộ kit vừa thay đổi. Hãy xem lại tổng tiền rồi đặt lại';
  end if;

  insert into public.kit_orders (user_id, recipe_id, recipe_title, batch_size_gram, includes_equipment, recipient, phone, province, address, note,
                                 goods_total_vnd, ship_fee_vnd, payment_method, hold_until)
  values (v_uid, r.id, r.title_vi, p_batch_size_gram, v_equipment, btrim(p_recipient), v_phone, p_province, btrim(p_address), nullif(left(btrim(p_note), 500), ''),
          v_goods, public.kit_ship_fee(v_goods), p_payment_method, case when p_payment_method = 'VIETQR' then now() + make_interval(hours => s.hold_hours) end)
  returning * into o;
  insert into public.kit_order_items (order_id, item_kind, ingredient_id, equipment_id, name_vi, needed_gram, pack_gram, packs, unit_price_vnd, line_total_vnd)
  select o.id, l.item_kind, case when l.item_kind = 'ingredient' then l.item_id end, case when l.item_kind = 'equipment' then l.item_id end,
         l.name_vi, l.needed_gram, l.pack_gram, l.packs, l.unit_price_vnd, l.line_total_vnd
    from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l;
  perform public.kit_move_stock(array[o.id], -1);

  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, 'payment', format('Đơn bộ kit mới %s', o.payment_code), format('%s, mẻ %s g, %s đ, %s', o.recipe_title, trim_scale(o.batch_size_gram), o.total_vnd, o.payment_method), '/admin/bo-kit#don-' || o.id);
  end loop;
  return o;
end $fn$;

create or replace function public.update_kit_order(p_id uuid, p_status text, p_tracking_code text default null)
returns public.kit_orders language plpgsql security definer set search_path = '' as $fn$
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
  elsif not v_admin then
    raise exception 'Chỉ quản trị viên đổi được trạng thái này';
  elsif not coalesce(case p_status
      when 'PAID' then o.status = 'PENDING_PAYMENT' and o.payment_method = 'VIETQR'
      when 'SHIPPING' then o.status = 'PAID' or o.status = 'PENDING_PAYMENT' and o.payment_method = 'COD'
      when 'COMPLETED' then o.status = 'SHIPPING' end, false) then
    raise exception 'Không chuyển được đơn từ % sang %', o.status, p_status;
  end if;
  update public.kit_orders set
    status = p_status, hold_until = null, updated_at = now(),
    tracking_code = coalesce(nullif(btrim(p_tracking_code), ''), tracking_code),
    -- Đơn COD thu tiền lúc giao
    paid_at = case when p_status = 'PAID' or p_status = 'COMPLETED' and payment_method = 'COD' then now() else paid_at end,
    shipped_at = case when p_status = 'SHIPPING' then now() else shipped_at end,
    completed_at = case when p_status = 'COMPLETED' then now() else completed_at end,
    cancelled_at = case when p_status = 'CANCELLED' then now() else cancelled_at end
  where id = o.id returning * into o;
  perform public.notify(o.user_id, 'payment', format(case p_status
      when 'PAID' then 'Đã nhận thanh toán đơn bộ kit %s'
      when 'SHIPPING' then 'Đơn bộ kit %s đã được gửi'
      when 'COMPLETED' then 'Đơn bộ kit %s đã hoàn tất'
      else 'Đơn bộ kit %s đã huỷ' end, o.payment_code),
    concat_ws('. ', o.recipe_title, case when p_status = 'SHIPPING' then 'Mã vận đơn: ' || o.tracking_code end), '/my/orders/' || o.id);
  return o;
end $fn$;

-- ---------------------------------------------------------------- Nhập giá và kho
-- Danh sách món để nhập giá, món được nhiều công thức đã xuất bản dùng nhất xếp trước.
-- p_show: dang-dung (có công thức dùng), chua-gia (có công thức dùng mà chưa có giá), dang-ban, het (có giá, không đủ một gói), tat-ca.
create function public.kit_catalog(p_kind text, p_show text default 'dang-dung', p_q text default null, p_limit integer default 40, p_offset integer default 0)
returns table (item_id text, name_vi text, inci_name text, price_vnd numeric, pack_gram numeric, stock numeric, recipes integer, total bigint)
language plpgsql stable security definer set search_path = '' as $fn$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xem được danh sách này';
  end if;
  return query
  with pub as (
    select r.id from public.recipes r where r.status = 'published' and r.visibility in ('public', 'premium')
  ), used as (
    select t.ingredient_id as id, count(distinct t.recipe_id)::integer as n from public.recipe_items t join pub on pub.id = t.recipe_id where p_kind = 'ingredient' group by 1
    union all
    select q.equipment_id, count(*)::integer from public.recipe_equipment q join pub on pub.id = q.recipe_id where p_kind = 'equipment' group by 1
  ), item as (
    select g.id, g.name_vi, g.inci_name, g.price_per_gram as price, g.min_pack_gram as pack, g.stock_gram as stock from public.ingredients g
     where p_kind = 'ingredient' and g.status = 'approved' and g.id <> 'ing_aqua' and coalesce(g.typical_use_max, 1) > 0
    union all
    select e.id, e.name_vi, null, e.price_vnd, null, e.stock_qty from public.equipment e where p_kind = 'equipment'
  )
  select i.id, i.name_vi, i.inci_name, i.price, i.pack, i.stock, coalesce(u.n, 0), count(*) over ()
    from item i left join used u on u.id = i.id
   where case p_show
           when 'tat-ca' then true
           when 'dang-ban' then i.price is not null
           when 'het' then i.price is not null and i.stock < coalesce(i.pack, 1)
           when 'chua-gia' then u.n > 0 and i.price is null
           else u.n > 0 end
     and strpos(public.vn_fold(concat_ws(' ', i.name_vi, i.inci_name)), public.vn_fold(btrim(coalesce(p_q, '')))) > 0
   order by coalesce(u.n, 0) desc, i.name_vi, i.id
   limit least(p_limit, 100) offset greatest(p_offset, 0);
end $fn$;
revoke execute on function public.kit_catalog(text, text, text, integer, integer) from public, anon;
grant execute on function public.kit_catalog(text, text, text, integer, integer) to authenticated;

-- Bao nhiêu công thức đã đủ giá để bán thành bộ kit (chưa xét tồn kho)
create function public.kit_coverage()
returns table (sellable integer, total integer) language plpgsql stable security definer set search_path = '' as $fn$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xem được danh sách này';
  end if;
  return query
    select (count(*) filter (where x.ok))::integer, count(*)::integer from (
      select bool_and(g.price_per_gram is not null and g.min_pack_gram is not null and g.status = 'approved' and coalesce(g.typical_use_max, 1) > 0) as ok
        from public.recipes r join public.recipe_items t on t.recipe_id = r.id join public.ingredients g on g.id = t.ingredient_id
       where r.status = 'published' and r.visibility in ('public', 'premium') and t.ingredient_id <> 'ing_aqua'
       group by r.id) x;
end $fn$;
revoke execute on function public.kit_coverage() from public, anon;
grant execute on function public.kit_coverage() to authenticated;

/* Lưu nhiều dòng một lần: [{"kind": "ingredient", "id": "ing_…", "price": 300, "pack": 10, "stock": 500, "stock_seen": 480}]
   stock_seen là số tồn lúc mở trang. Kho chỉ cộng phần chênh (stock - stock_seen), để đơn đặt trong lúc đang nhập không bị ghi đè. */
create function public.save_kit_catalog(p_items jsonb)
returns integer language plpgsql security definer set search_path = '' as $fn$
declare
  x record;
  v_stock numeric;
  n integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên sửa được giá và kho';
  end if;
  -- Khoá theo thứ tự mã, giống lúc đặt hàng
  for x in select * from jsonb_to_recordset(p_items) as t(kind text, id text, price numeric, pack numeric, stock numeric, stock_seen numeric)
            order by t.kind desc, t.id loop
    if x.kind = 'equipment' then
      select stock_qty into v_stock from public.equipment where id = x.id for update;
    else
      select stock_gram into v_stock from public.ingredients where id = x.id and id <> 'ing_aqua' for update;
    end if;
    if v_stock is null then
      raise exception 'Không tìm thấy món %', x.id;
    end if;
    v_stock := v_stock + coalesce(x.stock, 0) - coalesce(x.stock_seen, 0);
    if v_stock < 0 then
      raise exception 'Vừa có đơn lấy hàng của %. Hãy tải lại trang để xem số tồn mới', x.id;
    end if;
    if x.kind = 'equipment' then
      update public.equipment set price_vnd = x.price, stock_qty = v_stock where id = x.id;
    else
      update public.ingredients set price_per_gram = x.price, min_pack_gram = x.pack, stock_gram = v_stock where id = x.id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $fn$;
revoke execute on function public.save_kit_catalog(jsonb) from public, anon;
grant execute on function public.save_kit_catalog(jsonb) to authenticated;

-- ---------------------------------------------------------------- Realtime
-- Trang đơn hàng biết ngay khi tiền về. RLS vẫn áp dụng: ai chỉ nghe được đơn của mình.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.kit_orders;
  end if;
end $$;
