-- Báo hẹn: việc phải chờ (phiếu kiểm nghiệm, COA nơi bán, báo cáo an toàn, số tiếp nhận) được đặt ngày hẹn để làm sau;
-- mẻ thử có sẵn lịch kiểm tra. Tới ngày thì hiện một thông báo trong trang.
--   * pif_dossiers.reminders: {"<số mục 1-10>": "YYYY-MM-DD"}. Quyền sửa theo policy sẵn có của hồ sơ.
--   * unread_notifications(): tạo thông báo tới hẹn của chính người gọi rồi trả số chưa đọc. Trang gọi khi vẽ menu
--     nên không cần bộ hẹn giờ chạy nền.
--   * reminder_log: mỗi lần hẹn chỉ báo một lần, kể cả khi người dùng đã xoá thông báo.

alter table public.pif_dossiers add column reminders jsonb not null default '{}'::jsonb
  check (jsonb_typeof(reminders) = 'object' and char_length(reminders::text) <= 400);

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('moderation', 'comment', 'reply', 'review', 'report', 'follow', 'sharing', 'group_buy', 'watch', 'payment', 'reminder'));

create table public.reminder_log (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  key        text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
-- Bảng nội bộ: không có policy, chỉ hàm bên dưới ghi
alter table public.reminder_log enable row level security;
revoke all on public.reminder_log from public, anon, authenticated;

create or replace function public.unread_notifications()
returns integer language plpgsql security definer set search_path = '' as $fn$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if v_user is null then
    return 0;
  end if;

  with due as (
    -- Mục hồ sơ tới hẹn
    select format('pif:%s:%s:%s', d.id, e.key, e.value) as key,
           format('Đến hẹn: %s', case e.key
             when '4' then 'phiếu kim loại nặng' when '5' then 'phiếu vi sinh' when '6' then 'báo cáo ổn định'
             when '7' then 'COA, SDS nguyên liệu' when '8' then 'thông tin trên nhãn' when '9' then 'báo cáo an toàn đã ký'
             else 'bổ sung hồ sơ' end) as title,
           format('Hồ sơ %s. Có rồi thì bổ sung, chưa có thì hẹn lại ngày khác.', coalesce(d.product_name, d.snapshot -> 'recipe' ->> 'title_vi')) as body,
           format('/my/pif/%s#muc-%s', d.id, e.key) as link
    from public.pif_dossiers d
    cross join lateral jsonb_each_text(d.reminders) e
    where d.owner_id = v_user and d.status = 'draft'
      and e.key ~ '^([1-9]|10)$' and e.value ~ '^\d{4}-\d{2}-\d{2}$' and e.value <= v_today::text
    union all
    -- Mẻ tới ngày kiểm tra trong 7 ngày qua, mỗi mẻ một thông báo cho mốc gần nhất.
    -- Mốc ngày giống CHECK_WEEKS (lib/batches.ts) và SAMPLES (lib/stability.ts).
    select format('make:%s:%s', x.make_id, x.day), 'Đến ngày kiểm tra mẻ',
           format('%s, làm ngày %s. Xem tách lớp, mùi, màu, mốc rồi ghi lại.', r.title_vi, to_char(x.made_on, 'DD/MM')),
           format('/my/batches/%s#%s', x.make_id, x.anchor)
    from (
      select distinct on (s.make_id) s.* from (
        select m.id as make_id, m.recipe_id, m.made_on, m.made_on + w * 7 as day, 'nhat-ky' as anchor
        from public.recipe_makes m cross join unnest(array[1, 4, 12]) w
        where m.user_id = v_user and not exists (select 1 from public.make_checks c where c.make_id = m.id and c.week = w)
        union all
        select m.id, m.recipe_id, m.made_on, p.started_on + t, 'thu-nhanh'
        from public.stability_plans p
        join public.recipe_makes m on m.id = p.make_id
        join public.stability_samples s on s.plan_id = p.id
        cross join lateral unnest(case s.code
          when 'R' then array[1, 7, 14, 28, 56, 84] when 'C' then array[1, 7, 14, 28] when 'H' then array[1, 3, 7, 14, 28, 56]
          when 'F' then array[2, 4, 6] else array[7, 14, 28] end) t
        where p.user_id = v_user and not exists (select 1 from public.stability_checks k where k.sample_id = s.id and k.day = t)
      ) s
      where s.day between v_today - 6 and v_today
      order by s.make_id, s.day desc, s.anchor desc
    ) x
    join public.recipes r on r.id = x.recipe_id
  ), fresh as (
    insert into public.reminder_log (user_id, key) select v_user, key from due on conflict do nothing returning key
  )
  insert into public.notifications (user_id, kind, title, body, link)
  select v_user, 'reminder', due.title, left(due.body, 500), due.link from due join fresh using (key);

  return (select count(*) from public.notifications where user_id = v_user and read_at is null);
end $fn$;
revoke execute on function public.unread_notifications() from public, anon;
grant execute on function public.unread_notifications() to authenticated;
