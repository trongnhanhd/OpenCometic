-- OpenCosmetic – công thức độc quyền: tách "yêu cầu công thức" và "yêu cầu sản phẩm".
--  * recipe: nhận công thức để tự làm (như trước).
--  * product: bên OpenCosmetic làm sản phẩm theo công thức độc quyền rồi gửi hàng.
--    Cần dung tích/khối lượng, số lượng, người nhận, điện thoại, địa chỉ.
--    Luồng: submitted → quoted → paid → in_progress → shipped (kèm mã vận đơn) → delivered.
--  * Sản phẩm chỉ gửi được khi công thức đã qua kiểm duyệt an toàn và xuất bản (độc quyền).

alter table public.custom_requests
  add column request_type   text not null default 'recipe' check (request_type in ('recipe', 'product')),
  add column size_label     text check (char_length(size_label) <= 40),
  add column quantity       integer check (quantity between 1 and 20),
  add column ship_name      text check (char_length(ship_name) <= 120),
  add column ship_phone     text check (ship_phone ~ '^[0-9+ .()-]{8,20}$'),
  add column ship_address   text check (char_length(ship_address) <= 500),
  add column tracking_code  text check (char_length(tracking_code) <= 200),
  add column shipped_at     timestamptz;
alter table public.custom_requests drop constraint custom_requests_status_check;
alter table public.custom_requests add constraint custom_requests_status_check
  check (status in ('submitted', 'quoted', 'paid', 'in_progress', 'shipped', 'delivered', 'cancelled'));
alter table public.custom_requests add constraint custom_requests_product_fields check (
  request_type = 'recipe'
  or (size_label is not null and quantity is not null and ship_name is not null and ship_phone is not null
      and char_length(trim(ship_address)) >= 10));

grant insert (request_type, size_label, quantity, ship_name, ship_phone, ship_address) on public.custom_requests to authenticated;

-- Thành viên sửa được thông tin giao hàng khi hàng chưa gửi
create or replace function public.update_shipping(p_id uuid, p_name text, p_phone text, p_address text)
returns public.custom_requests
language plpgsql security definer set search_path = '' as $$
declare
  q public.custom_requests;
begin
  select * into q from public.custom_requests where id = p_id for update;
  if not found or not (q.member_id = auth.uid() or public.is_staff()) then
    raise exception 'Không tìm thấy yêu cầu';
  end if;
  if q.request_type <> 'product' or q.status in ('shipped', 'delivered', 'cancelled') then
    raise exception 'Chỉ sửa địa chỉ khi sản phẩm chưa gửi';
  end if;
  update public.custom_requests set ship_name = trim(p_name), ship_phone = trim(p_phone), ship_address = trim(p_address)
   where id = p_id returning * into q;
  return q;
end $$;
revoke execute on function public.update_shipping(uuid, text, text, text) from public, anon;
grant execute on function public.update_shipping(uuid, text, text, text) to authenticated;

create or replace function public.update_custom_request(p_id uuid, p_action text, p_price integer default null, p_note text default null)
returns public.custom_requests
language plpgsql security definer set search_path = '' as $$
declare
  q public.custom_requests;
  r public.recipes;
  old_status text;
  new_status text;
begin
  select * into q from public.custom_requests where id = p_id for update;
  if not found or not (q.member_id = auth.uid() or public.is_staff()) then
    raise exception 'Không tìm thấy yêu cầu';
  end if;
  old_status := q.status;

  if not public.is_staff() then
    -- Thành viên chỉ huỷ được khi chưa trả tiền
    if p_action <> 'cancel' or q.status not in ('submitted', 'quoted') then
      raise exception 'Bạn chỉ huỷ được yêu cầu khi chưa thanh toán';
    end if;
  end if;

  case p_action
    when 'quote' then
      if q.status not in ('submitted', 'quoted') then
        raise exception 'Chỉ báo giá được khi yêu cầu chưa thanh toán';
      end if;
      if p_price is null or p_price < 1000 then
        raise exception 'Cần nhập giá (VNĐ)';
      end if;
      update public.custom_requests set status = 'quoted', price_vnd = p_price,
             staff_note = coalesce(p_note, staff_note) where id = p_id returning * into q;
    when 'confirm_paid' then
      if q.status <> 'quoted' then
        raise exception 'Chỉ xác nhận thanh toán cho yêu cầu đã báo giá';
      end if;
      update public.custom_requests set status = 'paid', paid_at = now(), paid_confirmed_by = auth.uid()
       where id = p_id returning * into q;
    when 'start' then
      if q.status not in ('paid', 'in_progress') then
        raise exception 'Chỉ bắt đầu thiết kế sau khi đã nhận tiền';
      end if;
      update public.custom_requests set status = 'in_progress', designer_id = coalesce(designer_id, auth.uid())
       where id = p_id returning * into q;
    when 'ship' then
      if q.request_type <> 'product' then
        raise exception 'Chỉ yêu cầu sản phẩm mới gửi hàng';
      end if;
      if q.status not in ('paid', 'in_progress') then
        raise exception 'Chỉ gửi hàng cho yêu cầu đã thanh toán';
      end if;
      if q.recipe_id is null then
        raise exception 'Chưa gắn công thức cho yêu cầu này';
      end if;
      select * into r from public.recipes where id = q.recipe_id;
      if r.status <> 'published' then
        raise exception 'Công thức phải được duyệt và xuất bản (qua kiểm duyệt an toàn) trước khi làm và gửi sản phẩm';
      end if;
      update public.custom_requests set status = 'shipped', shipped_at = now(),
             tracking_code = coalesce(nullif(trim(p_note), ''), tracking_code)
       where id = p_id returning * into q;
    when 'deliver' then
      if q.request_type = 'product' then
        if q.status <> 'shipped' then
          raise exception 'Sản phẩm cần được gửi hàng trước khi đánh dấu đã giao';
        end if;
      else
        if q.status not in ('paid', 'in_progress') then
          raise exception 'Chỉ giao công thức cho yêu cầu đã thanh toán';
        end if;
        if q.recipe_id is null then
          raise exception 'Chưa gắn công thức cho yêu cầu này';
        end if;
        select * into r from public.recipes where id = q.recipe_id;
        if r.status <> 'published' then
          raise exception 'Công thức phải được duyệt và xuất bản (qua kiểm duyệt an toàn) trước khi giao';
        end if;
      end if;
      update public.custom_requests set status = 'delivered', delivered_at = now()
       where id = p_id returning * into q;
    when 'cancel' then
      if q.status in ('delivered', 'cancelled') then
        raise exception 'Yêu cầu đã kết thúc';
      end if;
      if q.status in ('paid', 'in_progress', 'shipped') and not public.is_staff() then
        raise exception 'Yêu cầu đã thanh toán, hãy liên hệ ban quản trị';
      end if;
      update public.custom_requests set status = 'cancelled', staff_note = coalesce(p_note, staff_note)
       where id = p_id returning * into q;
    when 'note' then
      update public.custom_requests set staff_note = p_note where id = p_id returning * into q;
    else
      raise exception 'Thao tác không hợp lệ: %', p_action;
  end case;

  new_status := q.status;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('custom_request', p_id::text, old_status, new_status, auth.uid(),
          concat_ws(' · ', p_action, case when p_action = 'quote' then p_price::text || ' VNĐ' end,
                    case when p_action not in ('note') then p_note end));
  return q;
end $$;


revoke execute on function public.update_custom_request(uuid, text, integer, text) from public, anon;
grant execute on function public.update_custom_request(uuid, text, integer, text) to authenticated;
