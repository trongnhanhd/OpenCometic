-- Khoản hoa hồng cửa hàng báo đã chuyển không còn treo mãi khi người tiếp thị không trả lời.
--   * Sau 14 ngày, khoản "báo đã chuyển" được tính là đã nhận. Đây là trạng thái suy ra từ paid_at, không cần tác vụ định kỳ.
--   * Người tiếp thị vẫn báo chưa nhận được thêm 30 ngày sau đó.
--   * Khoản từng bị báo chưa nhận thì không bao giờ tự xác nhận: cửa hàng báo chuyển lại vẫn phải chờ người tiếp thị trả lời.
--   * Người tiếp thị trả lời theo từng lần chuyển, không gộp mọi khoản của cửa hàng.
-- Mốc 14 và 30 ngày giống AUTO_CONFIRM_DAYS, REPORT_DAYS trong lib/commissions.ts.

alter table public.shop_commissions add column denied_at timestamptz;
comment on column public.shop_commissions.denied_at is 'Lần gần nhất người tiếp thị báo chưa nhận được tiền; có giá trị thì khoản không tự xác nhận';

create function public.commission_received(p_status text, p_paid_at timestamptz, p_denied_at timestamptz)
returns boolean language sql stable set search_path = '' as $fn$
  select p_status = 'confirmed' or (p_status = 'paid' and p_denied_at is null and p_paid_at <= now() - interval '14 days')
$fn$;
revoke execute on function public.commission_received(text, timestamptz, timestamptz) from public, anon, authenticated;

create or replace function public.pay_shop_commissions(p_member uuid, p_expected int, p_note text default null)
returns int language plpgsql security definer set search_path = '' as $fn$
declare
  v_ids bigint[];
  v_sum bigint;
  v_denied timestamptz;
  v_note text := left(nullif(btrim(p_note), ''), 300);
begin
  select array_agg(x.id), sum(x.amount_vnd), max(x.denied_at) into v_ids, v_sum, v_denied from (
    select id, amount_vnd, denied_at from public.shop_commissions
     where owner_id = auth.uid() and member_id = p_member and status = 'pending' and available_at <= now() for update) x;
  if v_ids is null then
    raise exception 'Không có khoản nào tới hạn trả cho người này';
  end if;
  -- Có khoản mới tới hạn sau khi mở trang thì số tiền đã chuyển không còn khớp
  if v_sum is distinct from p_expected then
    raise exception 'Số tiền tới hạn vừa đổi thành %. Hãy kiểm tra lại rồi đánh dấu', public.vnd_text(v_sum);
  end if;
  -- Cả lần chuyển theo cùng một luật: có khoản từng bị báo chưa nhận thì cả lần phải chờ trả lời
  update public.shop_commissions set status = 'paid', paid_at = now(), note = v_note, denied_at = v_denied where id = any (v_ids);
  perform public.notify(p_member, 'payment', format('%s báo đã chuyển hoa hồng %s', public.shop_name(auth.uid()), public.vnd_text(v_sum)),
    concat_ws('. ', 'Mã giao dịch: ' || v_note, case when v_denied is null
      then format('Hãy kiểm tra tài khoản và trả lời trước ngày %s, sau đó khoản này tự xác nhận', to_char((now() + interval '14 days') at time zone 'Asia/Ho_Chi_Minh', 'DD/MM'))
      else 'Hãy kiểm tra tài khoản và trả lời' end) || '.', '/my/tiep-thi');
  return v_sum;
end $fn$;

-- Trả lời một lần chuyển (p_paid_at). Không truyền p_paid_at: mọi lần chuyển đang chờ, dùng cho trang đang mở lúc cập nhật.
drop function public.answer_shop_payment(uuid, boolean);
create function public.answer_shop_payment(p_owner uuid, p_received boolean, p_paid_at timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_sum bigint;
begin
  with hit as (
    update public.shop_commissions c
       set status = case when p_received then 'confirmed' else 'pending' end,
           paid_at = case when p_received then c.paid_at end,
           denied_at = case when p_received then c.denied_at else now() end
     where c.owner_id = p_owner and c.member_id = auth.uid() and c.status = 'paid'
       and case when p_paid_at is null then not public.commission_received(c.status, c.paid_at, c.denied_at)
                else c.paid_at = p_paid_at and (c.denied_at is not null or c.paid_at > now() - interval '44 days') end
    returning c.amount_vnd)
  select sum(amount_vnd) into v_sum from hit;
  if v_sum is null then
    raise exception 'Không có khoản nào chờ bạn trả lời, hoặc đã quá hạn báo';
  end if;
  if not p_received then
    perform public.notify(p_owner, 'payment', format('Người tiếp thị báo chưa nhận được %s', public.vnd_text(v_sum)),
      (select display_name from public.profiles where id = auth.uid()) || '. Hãy kiểm tra lại giao dịch rồi báo chuyển lại.', '/my/cua-hang#can-tra');
  end if;
end $fn$;
revoke execute on function public.answer_shop_payment(uuid, boolean, timestamptz) from public, anon;
grant execute on function public.answer_shop_payment(uuid, boolean, timestamptz) to authenticated;

-- Số "đã nhận" và "chờ xác nhận" theo luật mới; nhắc người tiếp thị theo từng lần chuyển
do $$
declare
  d text := pg_get_functiondef('public.affiliate_shops()'::regprocedure);
  a text := $x$c.member_id = a.member_id and c.status = 'paid')$x$;
  b text := $x$c.member_id = a.member_id and c.status = 'confirmed')$x$;
begin
  if position(a in d) = 0 or position(b in d) = 0 then
    raise exception 'affiliate_shops đã đổi, cần xem lại';
  end if;
  d := replace(d, a, $x$c.member_id = a.member_id and c.status = 'paid' and not public.commission_received(c.status, c.paid_at, c.denied_at))$x$);
  execute replace(d, b, $x$c.member_id = a.member_id and public.commission_received(c.status, c.paid_at, c.denied_at))$x$);
end $$;

do $$
declare
  d text := pg_get_functiondef('public.unread_notifications()'::regprocedure);
  a int := position('    -- Cửa hàng báo đã chuyển hơn 2 ngày' in d);
  z text := E'    group by c.owner_id\n';
  e int := position(z in d);
begin
  if a = 0 or e < a then
    raise exception 'unread_notifications đã đổi, cần xem lại';
  end if;
  execute left(d, a - 1) || $x$    -- Mỗi lần chuyển nhắc tối đa ba lần: sau 2 ngày, khi sắp tự xác nhận (10 ngày), và khi đã tự xác nhận mà còn báo được
    select format('shoppaid:%s:%s:%s', t.owner_id, extract(epoch from t.paid_at)::bigint, t.stage),
           case t.stage when 3 then 'Khoản hoa hồng đã tự xác nhận' when 2 then 'Khoản hoa hồng sắp tự xác nhận' else 'Bạn đã nhận được hoa hồng chưa?' end,
           format('%s báo đã chuyển %s.', public.shop_name(t.owner_id), public.vnd_text(t.amount)) || case t.stage
             when 3 then format(' Chưa nhận được thì báo trước ngày %s.', to_char((t.paid_at + interval '44 days') at time zone 'Asia/Ho_Chi_Minh', 'DD/MM'))
             when 2 then format(' Chưa nhận được thì báo trước ngày %s.', to_char((t.paid_at + interval '14 days') at time zone 'Asia/Ho_Chi_Minh', 'DD/MM'))
             else '' end, '/my/tiep-thi'
    from (
      select c.owner_id, c.paid_at, sum(c.amount_vnd) as amount,
             case when max(c.denied_at) is not null or c.paid_at > now() - interval '10 days' then 1
                  when c.paid_at > now() - interval '14 days' then 2 else 3 end as stage
      from public.shop_commissions c
      where c.member_id = v_user and c.owner_id is not null and c.status = 'paid' and c.paid_at < now() - interval '2 days'
        and (c.denied_at is not null or c.paid_at > now() - interval '44 days')
      group by c.owner_id, c.paid_at) t
$x$ || substr(d, e + length(z));
end $$;

notify pgrst, 'reload schema';
