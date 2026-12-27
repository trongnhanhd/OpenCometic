-- Kho mỹ phẩm: các lọ đang có của một người, một spa hay một người làm nội dung. Khác với my_pantry (nguyên liệu để pha).
--   * my_products: chỉ chủ nhân thấy. use_by là ngày tới trước trong hai ngày: hạn in trên vỏ, và ngày mở nắp cộng số tháng trong hình hũ mở nắp.
--   * use_product(mã, số): bớt hoặc thêm số lượng trong một câu lệnh, nên bấm hai lần liền không bị mất một lượt.
--     Dùng hết một món thì món kế tiếp chưa mở nắp, nên ngày mở nắp được bỏ trống.
--   * product_reminders(user): mỗi tuần nhắc một lần nếu có món quá hạn hoặc còn dưới 30 ngày. Trong trang thì ai có kho cũng nhận,
--     qua email chỉ khi tự bật (product_mail_optins).

create table public.my_products (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  kind        text not null default 'other' check (kind in ('cleanse', 'tone', 'serum', 'cream', 'sun', 'mask', 'makeup', 'eye', 'hair', 'body', 'perfume', 'other')),
  quantity    int not null default 1 check (quantity between 0 and 9999),
  low_at      int check (low_at between 0 and 9999),
  opened_on   date check (opened_on between '2000-01-01' and '2100-01-01'),
  pao_months  smallint check (pao_months between 1 and 60),
  expires_on  date check (expires_on between '2000-01-01' and '2100-01-01'),
  use_by      date generated always as (least(expires_on, (opened_on + make_interval(months => pao_months))::date)) stored,
  note        text check (char_length(note) <= 200),
  analysis_id bigint references public.label_analyses (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index my_products_user_idx on public.my_products (user_id, use_by);
create index my_products_analysis_idx on public.my_products (analysis_id) where analysis_id is not null;
comment on table public.my_products is 'Kho mỹ phẩm của từng người: số lượng, ngày mở nắp, hạn dùng. Chỉ chủ nhân thấy.';
comment on column public.my_products.use_by is 'Ngày nên dùng xong: hạn in trên vỏ hoặc ngày mở nắp cộng pao_months, ngày nào tới trước';

alter table public.my_products enable row level security;
create policy my_products_read on public.my_products for select to authenticated using (user_id = (select auth.uid()));
create policy my_products_insert on public.my_products for insert to authenticated with check (user_id = (select auth.uid()));
create policy my_products_update on public.my_products for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy my_products_delete on public.my_products for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.my_products from public, anon, authenticated;
grant select, delete on public.my_products to authenticated;
grant insert (name, kind, quantity, low_at, opened_on, pao_months, expires_on, note, analysis_id) on public.my_products to authenticated;
grant update (name, kind, quantity, low_at, opened_on, pao_months, expires_on, note, analysis_id) on public.my_products to authenticated;

create function public.my_products_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and (select count(*) from public.my_products where user_id = new.user_id) >= 500 then
    raise exception 'Kho đã đủ 500 món. Bỏ bớt món đã dùng hết rồi thêm tiếp.';
  end if;
  -- Chỉ gắn được nhãn do chính mình phân tích
  if new.analysis_id is not null and not exists (select 1 from public.label_analyses where id = new.analysis_id and user_id = new.user_id) then
    raise exception 'Không tìm thấy nhãn này trong tài khoản của bạn';
  end if;
  new.name := btrim(new.name);
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.my_products_check() from public, anon, authenticated;
create trigger my_products_check before insert or update on public.my_products for each row execute function public.my_products_check();

create function public.use_product(p_id bigint, p_by int) returns int
language sql set search_path = '' as $$
  update public.my_products
     set quantity = least(greatest(quantity + p_by, 0), 9999), opened_on = case when p_by < 0 then null else opened_on end
   where id = p_id and user_id = auth.uid()
  returning quantity
$$;
revoke execute on function public.use_product(bigint, int) from public, anon;
grant execute on function public.use_product(bigint, int) to authenticated;

-- ---- Nhắc hạn
create table public.product_mail_optins (
  user_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
comment on table public.product_mail_optins is 'Người đã tự bật thư nhắc hạn mỹ phẩm ở trang Kho mỹ phẩm';
alter table public.product_mail_optins enable row level security;
create policy product_mail_optins_read on public.product_mail_optins for select to authenticated using (user_id = (select auth.uid()));
create policy product_mail_optins_insert on public.product_mail_optins for insert to authenticated with check (user_id = (select auth.uid()));
create policy product_mail_optins_delete on public.product_mail_optins for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.product_mail_optins from public, anon, authenticated;
grant select, insert (user_id), delete on public.product_mail_optins to authenticated;

create function public.product_reminders(p_user uuid)
returns table (key text, title text, body text, link text, mail boolean)
language sql stable security definer set search_path = '' as $$
  with day as (select (now() at time zone 'Asia/Ho_Chi_Minh')::date as today),
  due as (
    select p.name, p.use_by, p.use_by < d.today as over, row_number() over (order by p.use_by, p.id) as no
    from public.my_products p cross join day d
    -- Món quá hạn đã hơn 60 ngày thì thôi nhắc, chắc là không còn dùng nữa.
    -- Món vừa nhập hôm nay thì người ghi đang thấy ngay trong kho; nhắc lúc này là dùng mất lượt nhắc của cả tuần.
    where p.user_id = p_user and p.quantity > 0 and p.use_by between d.today - 60 and d.today + 30 and p.created_at < now() - interval '20 hours'
  )
  select 'mypham:' || to_char(d.today, 'IYYY-IW'),
         case when bool_or(x.over) then 'Có mỹ phẩm quá hạn' else 'Mỹ phẩm sắp hết hạn' end,
         left(string_agg(format('%s (%s %s)', left(x.name, 60), case when x.over then 'hết hạn' else 'dùng trước' end, to_char(x.use_by, 'DD/MM')), ', ' order by x.no) filter (where x.no <= 3), 400)
           || case when count(*) > 3 then format(' và %s món nữa', count(*) - 3) else '' end || '.',
         '/my/kho-my-pham',
         exists (select 1 from public.product_mail_optins o where o.user_id = p_user)
  from due x cross join day d
  group by d.today
$$;
revoke execute on function public.product_reminders(uuid) from public, anon, authenticated;

-- Báo trong trang: thêm vào cuối danh sách việc tới hạn
do $$
declare
  d text := pg_get_functiondef('public.unread_notifications()'::regprocedure);
  mark text := E'\n  ), fresh as (';
begin
  if (length(d) - length(replace(d, mark, ''))) / length(mark) <> 1 then
    raise exception 'unread_notifications đã đổi, cần xem lại';
  end if;
  execute replace(d, mark, E'\n    union all\n    select m.key, m.title, m.body, m.link from public.product_reminders(v_user) m' || mark);
end $$;

-- Thư nhắc: chung một thư với các việc khác, vẫn nhiều nhất một thư mỗi ngày và tắt được bằng liên kết cuối thư
do $$
declare
  d text := pg_get_functiondef('public.claim_reminder_emails(integer)'::regprocedure);
  a text := E'    cross join lateral public.shop_reminders(p.id) s\n';
  b text := E'\n  ), items as (';
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 or (length(d) - length(replace(d, b, ''))) / length(b) <> 1 then
    raise exception 'claim_reminder_emails đã đổi, cần xem lại';
  end if;
  d := replace(d, a, E'    cross join lateral (select * from public.shop_reminders(p.id) union all select * from public.product_reminders(p.id)) s\n');
  execute replace(d, b, E'\n    union select user_id from public.product_mail_optins' || b);
end $$;

notify pgrst, 'reload schema';
