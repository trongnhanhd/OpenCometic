-- Các phần cần cho kế hoạch đưa người dùng tới trang:
--   * label_shares: bản tóm tắt kết quả phân tích mà chủ nhân tự tạo liên kết để gửi cho người khác. Chỉ có các con số và mã nguyên liệu,
--     không có bảng thành phần đã dán, tên sản phẩm hay tên người chia sẻ. Xoá dòng, xoá nhãn hoặc xoá tài khoản là liên kết hết mở được.
--   * share_label(mã nhãn, bản tóm tắt): tạo hoặc cập nhật liên kết của một nhãn mình đã phân tích. label_share(mã): ai có liên kết cũng xem được.
--   * ux_counts thêm sự kiện 'join' (tạo tài khoản, chi tiết là kênh đưa người đó tới); vẫn chỉ là số đếm.
--   * growth_stats(): tổng số tài khoản còn quay lại sau 1, 2, 4, 8, 12 tuần, chỉ quản trị viên xem. Tính từ lần đăng nhập và làm mới phiên
--     gần nhất mà hệ thống đăng nhập đã có sẵn, không ghi thêm gì về người dùng.
--   * newsletter_subscriptions thêm nơi đăng ký và câu đã đồng ý, làm bằng chứng cho sự đồng ý.

-- ---- Liên kết tóm tắt
create table public.label_shares (
  code        text primary key check (code ~ '^[a-z0-9]{10}$'),
  analysis_id bigint not null unique references public.label_analyses (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  score       smallint check (score between 0 and 100),
  total       smallint not null check (total between 1 and 2000),
  known       smallint not null check (known between 0 and total),
  notable     smallint not null check (notable between 0 and total),
  banned      smallint not null check (banned between 0 and 2000),
  allergens   smallint not null check (allergens between 0 and 2000),
  skin        jsonb not null check (jsonb_typeof(skin) = 'object'),
  key_ids     text[] not null check (cardinality(key_ids) <= 6),
  created_at  timestamptz not null default now()
);
create index label_shares_user_idx on public.label_shares (user_id);
comment on table public.label_shares is 'Bản tóm tắt kết quả phân tích được chia sẻ bằng liên kết; người khác chỉ đọc qua label_share(mã)';
alter table public.label_shares enable row level security;
create policy label_shares_own on public.label_shares for select to authenticated using (user_id = (select auth.uid()));
create policy label_shares_del on public.label_shares for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.label_shares from public, anon, authenticated;
grant select, delete on public.label_shares to authenticated;

create function public.share_label(p_id bigint, p_card jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_code text;
begin
  if v_uid is null or not exists (select 1 from public.label_analyses where id = p_id and user_id = v_uid) then
    raise exception 'Không tìm thấy nhãn này trong tài khoản của bạn';
  end if;
  -- Mã ngẫu nhiên không đoán được nên người ngoài không dò ra liên kết của ai
  v_code := substr(md5(gen_random_uuid()::text), 1, 10);
  insert into public.label_shares as s (code, analysis_id, user_id, score, total, known, notable, banned, allergens, skin, key_ids)
  values (v_code, p_id, v_uid, (p_card ->> 'score')::smallint, (p_card ->> 'total')::smallint, (p_card ->> 'known')::smallint, (p_card ->> 'notable')::smallint,
          (p_card ->> 'banned')::smallint, (p_card ->> 'allergens')::smallint,
          -- Chỉ nhận năm loại da, điểm 0 tới 100
          (select coalesce(jsonb_object_agg(k, least(greatest((p_card -> 'skin' ->> k)::int, 0), 100)), '{}')
             from unnest(array['oily', 'dry', 'combination', 'normal', 'sensitive']) k where (p_card -> 'skin' ->> k) ~ '^[0-9]{1,3}$'),
          -- Chỉ nhận nguyên liệu có thật trong thư viện, giữ thứ tự trên nhãn
          (select coalesce(array_agg(x.id order by x.i), '{}')
             from (select k.id, min(k.i) as i from jsonb_array_elements_text(p_card -> 'keys') with ordinality k(id, i)
                    where k.i <= 6 and exists (select 1 from public.ingredients g where g.id = k.id) group by k.id) x))
  on conflict (analysis_id) do update set score = excluded.score, total = excluded.total, known = excluded.known, notable = excluded.notable,
    banned = excluded.banned, allergens = excluded.allergens, skin = excluded.skin, key_ids = excluded.key_ids
  returning s.code into v_code;
  return v_code;
end $$;
revoke execute on function public.share_label(bigint, jsonb) from public, anon;
grant execute on function public.share_label(bigint, jsonb) to authenticated;

create function public.label_share(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('score', s.score, 'total', s.total, 'known', s.known, 'notable', s.notable, 'banned', s.banned, 'allergens', s.allergens, 'skin', s.skin,
           'keys', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name_vi) order by k.i), '[]')
                      from unnest(s.key_ids) with ordinality k(id, i) join public.ingredients g on g.id = k.id and g.status = 'approved'))
    from public.label_shares s where s.code = p_code
$$;
revoke execute on function public.label_share(text) from public;
grant execute on function public.label_share(text) to anon, authenticated;

-- ---- Tạo tài khoản theo kênh
alter table public.ux_counts drop constraint ux_counts_metric_check;
alter table public.ux_counts add constraint ux_counts_metric_check check (metric in (
    'view', 'enter', 'stay', 'next', 'back', 'time', 'scroll', 'sec', 'dwell', 'tap',
    'dead', 'rage', 'slow', 'off', 'form', 'sent', 'quit', 'invalid', 'err', 'empty', 'zoom', 'trouble',
    'wall', 'pro', 'goal', 'join', 'lcp', 'inp'));

create or replace function public.note_ux(p_device text, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_day  date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_have integer;
begin
  if p_device is null or p_device not in ('m', 'd') or jsonb_typeof(p_items) is distinct from 'array' then return; end if;
  -- Lượt ghi đầu tiên trong ngày dọn dữ liệu quá hạn
  select count(*) into v_have from public.ux_counts where day = v_day;
  if v_have = 0 then delete from public.ux_counts where day < v_day - 180; end if;
  -- Gộp rồi ghi theo một thứ tự cố định, để hai lượt ghi cùng lúc không khoá nhau
  insert into public.ux_counts as c (day, page, device, metric, detail, n)
  select v_day, x.page, p_device, x.metric, x.detail, least(sum(x.n), 5000)::int
    from (
      select e ->> 'p' as page, e ->> 'm' as metric, left(btrim(coalesce(e ->> 'd', '')), 120) as detail,
             case when e ->> 'n' ~ '^[0-9]{1,4}$' then least((e ->> 'n')::int, 1800) else 1 end as n
        from jsonb_array_elements(p_items) with ordinality t(e, i)
       where i <= 100 and jsonb_typeof(e) = 'object'
    ) x
   where x.n > 0 and x.page ~ '^/[a-z0-9/:_-]{0,80}$'
     and x.metric in (
       'view', 'enter', 'stay', 'next', 'back', 'time', 'scroll', 'sec', 'dwell', 'tap',
       'dead', 'rage', 'slow', 'off', 'form', 'sent', 'quit', 'invalid', 'err', 'empty', 'zoom', 'trouble',
       'wall', 'pro', 'goal', 'join', 'lcp', 'inp')
     and (v_have < 6000 or exists (
       select 1 from public.ux_counts u
        where u.day = v_day and u.page = x.page and u.device = p_device and u.metric = x.metric and u.detail = x.detail))
   group by x.page, x.metric, x.detail
   order by x.page, x.metric, x.detail
  on conflict (day, page, device, metric, detail) do update set n = least(c.n::bigint + excluded.n, 2000000000)::int;
end $$;

create or replace function public.ux_stats(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên'; end if;
  return jsonb_build_object(
    'first_day', (select min(day) from public.ux_counts),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'device', d.device, 'visits', d.visits, 'views', d.views) order by d.day, d.device), '[]')
               from (select c.day, c.device, coalesce(sum(c.n) filter (where c.metric = 'enter'), 0) as visits, coalesce(sum(c.n) filter (where c.metric = 'view'), 0) as views
                       from public.ux_counts c where c.day between p_from and p_to and c.metric in ('enter', 'view') group by c.day, c.device) d),
    -- Mỗi trang chỉ giữ 40 giá trị lớn nhất của một loại sự kiện: đủ để tìm chỗ vướng mà trang quản trị vẫn nhẹ.
    -- Riêng nguồn tới có thể kèm mã từng bài đăng nên giữ 300, kẻo cộng thiếu lượt ghé
    'rows', (select coalesce(jsonb_agg(jsonb_build_array(r.page, r.device, r.metric, r.detail, r.n)), '[]')
               from (select s.*, row_number() over (partition by s.page, s.device, s.metric order by s.n desc, s.detail) as k
                       from (select c.page, c.device, c.metric, c.detail, sum(c.n) as n
                               from public.ux_counts c where c.day between p_from and p_to group by 1, 2, 3, 4) s) r
              where r.k <= case when r.metric in ('enter', 'join') then 300 else 40 end)
  );
end $$;

-- ---- Tài khoản còn quay lại
create function public.growth_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên'; end if;
  return (
    with m as (
      select date_trunc('week', p.created_at at time zone 'Asia/Ho_Chi_Minh')::date as wk,
             -- số tuần tròn đã qua kể từ lúc tạo tài khoản, và tuần thứ mấy còn thấy mở trang
             floor(extract(epoch from now() - p.created_at) / 604800)::int as age,
             floor(extract(epoch from greatest(p.created_at, u.last_sign_in_at,
               (select max(greatest(s.created_at, s.refreshed_at at time zone 'UTC')) from auth.sessions s where s.user_id = p.id)) - p.created_at) / 604800)::int as seen,
             greatest(u.last_sign_in_at, (select max(greatest(s.created_at, s.refreshed_at at time zone 'UTC')) from auth.sessions s where s.user_id = p.id)) > now() - interval '7 days' as active
        from public.profiles p join auth.users u on u.id = p.id
       where p.role = 'member'
    ), t as (select unnest(array[1, 2, 4, 8, 12]) as n)
    select jsonb_build_object(
      'accounts', (select count(*) from m),
      'active', (select count(*) from m where active),
      'news', (select count(*) from public.newsletter_subscriptions),
      'shares', (select count(*) from public.label_shares),
      -- of: số tài khoản đã sống hết tuần thứ n; back: trong đó có bao nhiêu còn quay lại từ tuần thứ n trở đi
      'back', (select jsonb_agg(jsonb_build_object('week', t.n, 'of', (select count(*) from m where m.age > t.n), 'back', (select count(*) from m where m.age > t.n and m.seen >= t.n)) order by t.n) from t),
      'cohorts', (select coalesce(jsonb_agg(jsonb_build_object('week', c.wk, 'joined', c.joined, 'back', c.back) order by c.wk desc), '[]')
                    from (select m.wk, count(*) as joined,
                                 (select jsonb_agg(case when min(m.age) > t.n then (select count(*) from m x where x.wk = m.wk and x.seen >= t.n) end order by t.n) from t) as back
                            from m where m.wk > (now() at time zone 'Asia/Ho_Chi_Minh')::date - 98 group by m.wk) c)));
end $$;
revoke execute on function public.growth_stats() from public, anon;
grant execute on function public.growth_stats() to authenticated;

-- ---- Bằng chứng đồng ý nhận bản tin
alter table public.newsletter_subscriptions
  add column place text not null default 'account' check (place in ('account', 'blog')),
  add column wording text check (length(wording) <= 300);
comment on column public.newsletter_subscriptions.wording is 'Câu đã hiện ra lúc bấm đồng ý; trống là đăng ký trước 27/12/2026 ở trang Tài khoản';
grant insert (place, wording) on public.newsletter_subscriptions to authenticated;

notify pgrst, 'reload schema';
