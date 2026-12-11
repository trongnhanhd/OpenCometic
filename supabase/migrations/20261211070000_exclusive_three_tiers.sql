-- OpenCosmetic – công thức độc quyền chia ba gói:
--  1. recipe  – Công thức: cho người muốn tìm hiểu, nghiên cứu. Giao bản công thức kèm ghi chú thiết kế (vì sao chọn từng thành phần).
--  2. kit     – Công thức + nguyên liệu: cho người muốn tự làm. Giao công thức và gửi bộ nguyên liệu đã cân sẵn (tuỳ chọn kèm dụng cụ).
--  3. product – Sản phẩm: làm sẵn sản phẩm dành riêng cho cá nhân và gửi hàng.
--  Gói 2 và 3 cần thông tin giao hàng và đi qua bước gửi hàng (mã vận đơn) trước khi hoàn tất.

alter table public.custom_requests drop constraint custom_requests_request_type_check;
alter table public.custom_requests add constraint custom_requests_request_type_check
  check (request_type in ('recipe', 'kit', 'product'));
alter table public.custom_requests drop constraint custom_requests_product_fields;
alter table public.custom_requests add constraint custom_requests_product_fields check (
  request_type = 'recipe'
  or (size_label is not null and quantity is not null and ship_name is not null and ship_phone is not null
      and char_length(trim(ship_address)) >= 10));
alter table public.custom_requests
  add column include_equipment boolean not null default false,
  add column design_notes      text check (char_length(design_notes) <= 5000);
comment on column public.custom_requests.design_notes is 'Ghi chú thiết kế của người soạn: lý do chọn thành phần, tỷ lệ, cách điều chỉnh. Người đặt thấy sau khi giao.';

grant insert (include_equipment) on public.custom_requests to authenticated;

-- Ghi chú thiết kế: người đặt đọc được qua RLS như các cột khác; trang web hiển thị khi công thức đã giao hoặc hàng đã gửi.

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
  if q.request_type not in ('kit', 'product') or q.status in ('shipped', 'delivered', 'cancelled') then
    raise exception 'Chỉ sửa địa chỉ khi hàng chưa gửi';
  end if;
  update public.custom_requests set ship_name = trim(p_name), ship_phone = trim(p_phone), ship_address = trim(p_address)
   where id = p_id returning * into q;
  return q;
end $$;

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
      if q.request_type not in ('kit', 'product') then
        raise exception 'Chỉ gói công thức + nguyên liệu hoặc sản phẩm mới gửi hàng';
      end if;
      if q.status not in ('paid', 'in_progress') then
        raise exception 'Chỉ gửi hàng cho yêu cầu đã thanh toán';
      end if;
      if q.recipe_id is null then
        raise exception 'Chưa gắn công thức cho yêu cầu này';
      end if;
      select * into r from public.recipes where id = q.recipe_id;
      if r.status <> 'published' then
        raise exception 'Công thức phải được duyệt và xuất bản (qua kiểm duyệt an toàn) trước khi chuẩn bị và gửi hàng';
      end if;
      update public.custom_requests set status = 'shipped', shipped_at = now(),
             tracking_code = coalesce(nullif(trim(p_note), ''), tracking_code)
       where id = p_id returning * into q;
    when 'deliver' then
      if q.request_type in ('kit', 'product') then
        if q.status <> 'shipped' then
          raise exception 'Cần gửi hàng trước khi đánh dấu đã giao';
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
    when 'design_notes' then
      if not public.is_staff() then
        raise exception 'Chỉ người thiết kế được ghi chú thiết kế';
      end if;
      update public.custom_requests set design_notes = p_note where id = p_id returning * into q;
    else
      raise exception 'Thao tác không hợp lệ: %', p_action;
  end case;

  new_status := q.status;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('custom_request', p_id::text, old_status, new_status, auth.uid(),
          concat_ws(' · ', p_action, case when p_action = 'quote' then p_price::text || ' VNĐ' end,
                    case when p_action not in ('note', 'design_notes') then p_note end));
  return q;
end $$;


revoke execute on function public.update_custom_request(uuid, text, integer, text) from public, anon;
grant execute on function public.update_custom_request(uuid, text, integer, text) to authenticated;
