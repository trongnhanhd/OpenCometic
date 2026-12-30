-- Bàn làm việc ở /workspace: khách gửi yêu cầu công thức, chuyên gia hoặc xưởng đã được xác nhận gửi đề xuất, rồi bàn giao công thức ngay tại đó.
--   * campaign_leads nhận thêm nhóm 'maker' (chuyên gia, xưởng). Nhóm này để lại số Zalo và không nhận công thức nào.
--   * maker_profiles: hồ sơ chuyên gia. Tự gửi, quản trị viên xác nhận rồi mới thấy yêu cầu của khách.
--     Khác made_makers: bảng đó là nơi làm và gửi hàng, cần giấy chứng nhận sản xuất.
--   * formula_orders: yêu cầu của khách. Chuyên gia chỉ thấy nhóm, câu trả lời và lời mô tả, không thấy tên hay cách liên hệ.
--   * order_proposals: đề xuất. Gửi yêu cầu và xem đề xuất miễn phí; chọn một đề xuất là quyền lợi gói Pro, cùng với đặt thiết kế riêng. Chọn rồi hai bên mới thấy liên hệ của nhau.
--   * Công thức bàn giao được chép lại lúc giao, nên chuyên gia sửa hay xoá bản gốc thì khách vẫn còn đủ.
-- Trang chưa thu tiền cho phần này: giá trong đề xuất để hai bên tự thoả thuận.

-- 1. Nhóm chuyên gia trong phễu đăng ký
alter table public.campaign_leads drop constraint campaign_leads_segment_check;
alter table public.campaign_leads
  alter column formula drop not null,
  add constraint campaign_leads_segment_check check (segment in ('personal_user', 'learner', 'spa_brand', 'maker')),
  add constraint campaign_leads_maker_check check (case when segment = 'maker' then phone is not null else formula is not null end);

-- 2. Hồ sơ chuyên gia
create table public.maker_profiles (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 80),
  /* ba cột dưới là mã đáp án của nhóm maker ở lib/campaign.ts */
  field       text not null check (field in ('da-mat', 'toc-co-the', 'trang-diem', 'nguyen-lieu')),
  years       text not null check (years in ('duoi-2', '2-5', 'tren-5')),
  standard    text not null check (standard in ('cgmp', 'lab', 'doc-lap')),
  intro       text not null check (char_length(intro) between 20 and 600),
  link        text check (link ~ '^https?://[^[:space:]]+$' and char_length(link) <= 300),
  /* chỉ quản trị viên và khách đã chọn người này thấy */
  phone       text not null check (phone ~ '^0[0-9]{9}$'),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'paused')),
  /* lý do chưa xác nhận hoặc tạm dừng */
  reply       text check (char_length(reply) between 2 and 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.maker_profiles enable row level security;
revoke all on public.maker_profiles from public, anon, authenticated;
grant select on public.maker_profiles to authenticated;
create policy maker_profiles_read on public.maker_profiles for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- 3. Yêu cầu và đề xuất
create table public.formula_orders (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  segment    text not null check (segment in ('personal_user', 'learner', 'spa_brand')),
  answers    jsonb not null default '{}' check (jsonb_typeof(answers) = 'object' and length(answers::text) <= 1000),
  /* công thức miễn phí khách đang có, để chuyên gia biết điểm xuất phát */
  formula    text check (formula ~ '^[a-z0-9-]{3,80}$'),
  note       text not null check (char_length(note) between 20 and 800),
  status     text not null default 'pending_match' check (status in ('pending_match', 'matched', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index formula_orders_one_open on public.formula_orders (user_id) where status = 'pending_match';
create index formula_orders_user_idx on public.formula_orders (user_id, created_at desc);
create index formula_orders_open_idx on public.formula_orders (created_at desc) where status = 'pending_match';
alter table public.formula_orders enable row level security;
revoke all on public.formula_orders from public, anon, authenticated;
grant select on public.formula_orders to authenticated;
create policy formula_orders_read on public.formula_orders for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create table public.order_proposals (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.formula_orders (id) on delete cascade,
  /* trống: chuyên gia đã xoá tài khoản; công thức đã bàn giao thì khách vẫn giữ */
  maker_id     uuid references public.maker_profiles (user_id) on delete set null,
  message      text not null check (char_length(message) between 20 and 1500),
  price_vnd    bigint check (price_vnd between 0 and 1000000000),
  days         integer check (days between 1 and 180),
  status       text not null default 'sent' check (status in ('sent', 'accepted', 'declined')),
  /* số Zalo khách để lại lúc chọn, có thể trống */
  client_phone text check (client_phone ~ '^0[0-9]{9}$'),
  /* bản chép công thức lúc bàn giao, và công thức gốc ở /recipes nếu còn */
  recipe_id    text references public.recipes (id) on delete set null,
  delivery     jsonb,
  delivered_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (order_id, maker_id),
  check ((delivery is null) = (delivered_at is null)),
  check (delivery is null or status = 'accepted')
);
create unique index order_proposals_one_accepted on public.order_proposals (order_id) where status = 'accepted';
create index order_proposals_maker_idx on public.order_proposals (maker_id, created_at desc);
create index order_proposals_recipe_fk_idx on public.order_proposals (recipe_id) where recipe_id is not null;
alter table public.order_proposals enable row level security;
revoke all on public.order_proposals from public, anon, authenticated;
-- Số Zalo khách không đọc thẳng được từ bảng, chỉ qua workspace()
grant select (id, order_id, maker_id, message, price_vnd, days, status, recipe_id, delivered_at, created_at, updated_at) on public.order_proposals to authenticated;
create policy order_proposals_read on public.order_proposals for select to authenticated using (maker_id = (select auth.uid()) or (select public.is_admin()));

-- 4. Thư báo: khách không ngồi chờ ở trang, nên có đề xuất hay công thức thì phải có thư
alter table public.email_outbox drop constraint email_outbox_template_check;
alter table public.email_outbox add constraint email_outbox_template_check check (template in
  ('plan_paid', 'request_quoted', 'request_paid', 'request_shipped', 'request_delivered', 'proposal_new', 'proposal_accepted', 'formula_delivered'));

/* Tin trong trang, kèm thư nếu có mẫu */
create function public.workspace_tell(p_user uuid, p_title text, p_body text, p_link text, p_mail text default null, p_ref text default null, p_data jsonb default '{}') returns void
language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.notify(p_user, 'reply', p_title, p_body, p_link);
  if p_mail is not null then
    insert into public.email_outbox (user_id, template, ref, data) values (p_user, p_mail, p_ref, p_data) on conflict (template, ref) do nothing;
  end if;
end $fn$;
revoke execute on function public.workspace_tell(uuid, text, text, text, text, text, jsonb) from public, anon, authenticated;

-- 5. Việc của chuyên gia
create function public.save_maker_profile(p jsonb) returns text
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  v_was text;
  m     public.maker_profiles;
begin
  if v_uid is null then raise exception 'Hãy đăng nhập'; end if;
  select status into v_was from public.maker_profiles where user_id = v_uid;
  insert into public.maker_profiles (user_id, name, field, years, standard, intro, link, phone)
  values (v_uid, btrim(p ->> 'name'), p ->> 'field', p ->> 'years', p ->> 'standard', btrim(p ->> 'intro'), nullif(btrim(p ->> 'link'), ''), p ->> 'phone')
  on conflict (user_id) do update set
    name = excluded.name, field = excluded.field, years = excluded.years, standard = excluded.standard, intro = excluded.intro, link = excluded.link, phone = excluded.phone, updated_at = now(),
    -- Điều đã được đối chiếu mà đổi thì phải xem lại. Đang tạm dừng thì chỉ quản trị viên mở lại được.
    status = case when maker_profiles.status = 'paused' then 'paused'
                  when maker_profiles.status = 'approved' and (maker_profiles.name, maker_profiles.years, maker_profiles.standard, maker_profiles.link) is not distinct from (excluded.name, excluded.years, excluded.standard, excluded.link) then 'approved'
                  else 'pending' end,
    reply = case when maker_profiles.status = 'paused' then maker_profiles.reply end
  returning * into m;
  if m.status = 'pending' and v_was is distinct from 'pending' then
    perform public.notify(a.id, 'moderation', format('%s xin nhận yêu cầu công thức', m.name), left(m.intro, 200), '/admin/chien-dich#chuyen-gia') from public.profiles a where a.role = 'admin';
  end if;
  return m.status;
end $fn$;

create function public.review_maker(p_user uuid, p_status text, p_reply text default null) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  v_reply text := nullif(btrim(p_reply), '');
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên'; end if;
  if p_status is null or p_status not in ('approved', 'declined', 'paused') then raise exception 'Tình trạng không đúng'; end if;
  if p_status <> 'approved' and v_reply is null then raise exception 'Hãy ghi lý do để người đăng ký biết cần sửa gì'; end if;
  update public.maker_profiles set status = p_status, reply = case when p_status <> 'approved' then v_reply end, updated_at = now() where user_id = p_user;
  if not found then raise exception 'Không tìm thấy hồ sơ'; end if;
  perform public.workspace_tell(p_user, case p_status when 'approved' then 'Hồ sơ chuyên gia của bạn đã được xác nhận' when 'declined' then 'Hồ sơ chuyên gia chưa được xác nhận' else 'Hồ sơ chuyên gia đang tạm dừng' end,
    coalesce(v_reply, 'Bạn xem và trả lời được yêu cầu của khách từ bây giờ.'), '/workspace?vai=chuyen-gia');
end $fn$;

create function public.send_proposal(p_order uuid, p_message text, p_price bigint default null, p_days integer default null) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  o     public.formula_orders;
  m     public.maker_profiles;
  p     public.order_proposals;
  v_new boolean;
begin
  select * into m from public.maker_profiles where user_id = v_uid and status = 'approved';
  if m.user_id is null then raise exception 'Hồ sơ chuyên gia của bạn chưa được xác nhận'; end if;
  select * into o from public.formula_orders where id = p_order for update;
  if o.id is null or o.status <> 'pending_match' then raise exception 'Yêu cầu này đã đóng'; end if;
  if o.user_id = v_uid then raise exception 'Đây là yêu cầu của chính bạn'; end if;
  if char_length(btrim(coalesce(p_message, ''))) not between 20 and 1500 then raise exception 'Hãy viết đề xuất từ 20 đến 1500 ký tự'; end if;
  if p_price not between 0 and 1000000000 then raise exception 'Giá chưa đúng'; end if;
  if p_days not between 1 and 180 then raise exception 'Số ngày từ 1 đến 180'; end if;
  select * into p from public.order_proposals where order_id = p_order and maker_id = v_uid;
  v_new := p.id is null;
  if not v_new and p.status <> 'sent' then raise exception 'Khách đã trả lời đề xuất này'; end if;
  if v_new and (select count(*) from public.order_proposals where maker_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Bạn đã gửi 20 đề xuất hôm nay. Hãy quay lại vào ngày mai';
  end if;
  insert into public.order_proposals (order_id, maker_id, message, price_vnd, days) values (p_order, v_uid, btrim(p_message), p_price, p_days)
  on conflict (order_id, maker_id) do update set message = excluded.message, price_vnd = excluded.price_vnd, days = excluded.days, updated_at = now()
  returning * into p;
  if v_new then
    perform public.workspace_tell(o.user_id, format('%s gửi đề xuất cho yêu cầu của bạn', m.name), left(p.message, 200), '/workspace#yeu-cau', 'proposal_new', p.id::text, jsonb_build_object('name', m.name));
  end if;
end $fn$;

/* Bàn giao một công thức của mình cho khách đã chọn mình: chép tên, nguyên liệu, tỷ lệ, các bước. Giao lại thì bản mới thay bản cũ. */
create function public.deliver_formula(p_proposal uuid, p_recipe text) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid    uuid := auth.uid();
  p        public.order_proposals;
  r        public.recipes;
  v_items  jsonb;
  v_client uuid;
begin
  select * into p from public.order_proposals where id = p_proposal and maker_id = v_uid for update;
  if p.id is null or p.status <> 'accepted' then raise exception 'Khách chưa chọn đề xuất này'; end if;
  select * into r from public.recipes where id = p_recipe and author_id = v_uid;
  if r.id is null then raise exception 'Hãy chọn một công thức do bạn soạn'; end if;
  select jsonb_agg(jsonb_build_object('id', t.ingredient_id, 'name', i.name_vi, 'pct', t.percentage, 'phase', coalesce(f.name_vi, t.phase_code)) order by coalesce(f.position, 0), t.phase_code, t.position, t.id)
    into v_items
    from public.recipe_items t join public.ingredients i on i.id = t.ingredient_id
    left join public.recipe_phases f on f.recipe_id = t.recipe_id and f.code = t.phase_code
   where t.recipe_id = r.id;
  if v_items is null then raise exception 'Công thức này chưa có nguyên liệu nào'; end if;
  update public.order_proposals set recipe_id = r.id, delivered_at = now(), updated_at = now(),
         delivery = jsonb_build_object('title', r.title_vi, 'by', (select name from public.maker_profiles where user_id = v_uid), 'type', r.product_type, 'items', v_items,
           'steps', coalesce((select jsonb_agg(s.text_vi order by s.step_no) from public.recipe_steps s where s.recipe_id = r.id), '[]'))
   where id = p.id;
  select user_id into v_client from public.formula_orders where id = p.order_id;
  perform public.workspace_tell(v_client, 'Công thức riêng của bạn đã được bàn giao', r.title_vi, '/workspace#yeu-cau', 'formula_delivered', p.id::text, jsonb_build_object('name', r.title_vi));
end $fn$;

-- 6. Việc của khách
create function public.send_formula_order(p_note text) returns uuid
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  l     public.campaign_leads;
  v_id  uuid;
begin
  if char_length(btrim(coalesce(p_note, ''))) not between 20 and 800 then raise exception 'Hãy mô tả từ 20 đến 800 ký tự'; end if;
  select * into l from public.campaign_leads where user_id = v_uid and segment <> 'maker' order by created_at desc limit 1;
  if l.id is null then raise exception 'Hãy trả lời vài câu ở trang nhận công thức trước'; end if;
  -- Hai lần bấm cùng lúc thì lần sau chờ lần trước
  perform pg_advisory_xact_lock(hashtext('formula_orders:' || v_uid));
  if exists (select 1 from public.formula_orders where user_id = v_uid and status = 'pending_match') then raise exception 'Bạn đang có một yêu cầu chờ trả lời'; end if;
  if (select count(*) from public.formula_orders where user_id = v_uid and created_at > now() - interval '30 days') >= 5 then raise exception 'Bạn đã gửi 5 yêu cầu trong 30 ngày qua'; end if;
  insert into public.formula_orders (user_id, segment, answers, formula, note) values (v_uid, l.segment, l.answers, l.formula, btrim(p_note)) returning id into v_id;
  perform public.notify(a.id, 'moderation', 'Có yêu cầu công thức mới', left(btrim(p_note), 200), '/admin/chien-dich#yeu-cau') from public.profiles a where a.role = 'admin';
  perform public.notify(m.user_id, 'reply', 'Có yêu cầu công thức mới', left(btrim(p_note), 200), '/workspace?vai=chuyen-gia#dang-cho') from public.maker_profiles m where m.status = 'approved';
  return v_id;
end $fn$;

/* Chọn hoặc từ chối một đề xuất. Chọn thì yêu cầu đóng lại, các đề xuất khác coi như không được chọn. */
create function public.answer_proposal(p_id uuid, p_accept boolean, p_phone text default null) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  v_phone text := nullif(btrim(p_phone), '');
  o       public.formula_orders;
  p       public.order_proposals;
begin
  -- Khoá yêu cầu trước, cùng thứ tự với send_proposal
  select x.* into o from public.formula_orders x where x.user_id = auth.uid() and x.id = (select order_id from public.order_proposals where id = p_id) for update;
  if o.id is null then raise exception 'Không tìm thấy đề xuất'; end if;
  select * into p from public.order_proposals where id = p_id for update;
  if o.status <> 'pending_match' or p.status <> 'sent' or p.maker_id is null then raise exception 'Đề xuất này không còn chờ trả lời'; end if;
  if p_accept is not true then
    update public.order_proposals set status = 'declined', updated_at = now() where id = p.id;
    perform public.notify(p.maker_id, 'reply', 'Khách không chọn đề xuất của bạn', null, '/workspace?vai=chuyen-gia#da-gui');
    return;
  end if;
  if not public.is_premium() then raise exception 'Chọn chuyên gia để nhận công thức riêng dành cho gói Pro'; end if;
  if v_phone !~ '^0[0-9]{9}$' then raise exception 'Số Zalo gồm 10 chữ số, ví dụ 0912345678'; end if;
  perform public.notify(x.maker_id, 'reply', 'Khách đã chọn một đề xuất khác', null, '/workspace?vai=chuyen-gia#da-gui') from public.order_proposals x where x.order_id = o.id and x.id <> p.id and x.status = 'sent';
  update public.order_proposals set status = 'declined', updated_at = now() where order_id = o.id and id <> p.id and status = 'sent';
  update public.order_proposals set status = 'accepted', client_phone = v_phone, updated_at = now() where id = p.id;
  update public.formula_orders set status = 'matched', updated_at = now() where id = o.id;
  perform public.workspace_tell(p.maker_id, 'Khách đã chọn đề xuất của bạn', 'Mở bàn làm việc để xem cách liên hệ và bàn giao công thức.', '/workspace?vai=chuyen-gia#da-gui', 'proposal_accepted', p.id::text);
end $fn$;

/* Khách tự đóng yêu cầu của mình; quản trị viên đóng được yêu cầu không phù hợp */
create function public.close_formula_order(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $fn$
begin
  update public.formula_orders set status = 'closed', updated_at = now()
   where id = p_id and status = 'pending_match' and (user_id = auth.uid() or public.is_admin());
  if not found then raise exception 'Yêu cầu này đã đóng'; end if;
end $fn$;

-- 7. Đọc cả bàn làm việc trong một lượt. Mỗi người chỉ thấy phần của mình.
create function public.workspace() returns jsonb
language sql stable security definer set search_path = '' as $fn$
  select jsonb_build_object(
    -- Khách: yêu cầu của mình và các đề xuất; số Zalo của chuyên gia chỉ có ở đề xuất đã chọn
    'orders', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'segment', o.segment, 'answers', o.answers, 'note', o.note, 'status', o.status, 'created_at', o.created_at,
        'proposals', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'message', p.message, 'price_vnd', p.price_vnd, 'days', p.days, 'status', p.status, 'created_at', p.created_at, 'delivery', p.delivery, 'delivered_at', p.delivered_at,
              'maker', case when m.user_id is not null then jsonb_build_object('name', m.name, 'field', m.field, 'years', m.years, 'standard', m.standard, 'intro', m.intro, 'link', m.link, 'phone', case when p.status = 'accepted' then m.phone end) end) order by p.created_at), '[]')
           from public.order_proposals p left join public.maker_profiles m on m.user_id = p.maker_id where p.order_id = o.id and (m.user_id is not null or p.delivery is not null))) order by o.created_at desc), '[]')
      from public.formula_orders o where o.user_id = me.id),
    'maker', (select to_jsonb(m) - 'user_id' from public.maker_profiles m where m.user_id = me.id),
    -- Chuyên gia đã xác nhận: yêu cầu đang chờ trong 45 ngày mà mình chưa trả lời, không kèm danh tính
    'board', (select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc), '[]') from (
        select o.id, o.segment, o.answers, o.formula, o.note, o.created_at, (select count(*) from public.order_proposals p where p.order_id = o.id) as proposals
          from public.formula_orders o
         where o.status = 'pending_match' and o.created_at > now() - interval '45 days' and o.user_id <> me.id
           and exists (select 1 from public.maker_profiles m where m.user_id = me.id and m.status = 'approved')
           and not exists (select 1 from public.order_proposals p where p.order_id = o.id and p.maker_id = me.id)
         order by o.created_at desc limit 100) b),
    'sent', (select coalesce(jsonb_agg(to_jsonb(s) order by s.updated_at desc), '[]') from (
        select p.id, p.order_id, p.message, p.price_vnd, p.days, p.status, p.created_at, p.updated_at, p.delivered_at, p.delivery ->> 'title' as delivered, o.segment, o.answers, o.formula, o.note, o.status as order_status,
               case when p.status = 'accepted' then jsonb_build_object('name', c.display_name, 'email', u.email, 'phone', p.client_phone) end as client
          from public.order_proposals p join public.formula_orders o on o.id = p.order_id join public.profiles c on c.id = o.user_id join auth.users u on u.id = o.user_id
         where p.maker_id = me.id order by p.updated_at desc limit 100) s),
    -- Ba nơi đang nhận yêu cầu: có CGMP, ISO 22716 đứng trước, rồi tới người đã bàn giao nhiều
    'makers', (select coalesce(jsonb_agg(to_jsonb(x) - 'n' order by x.n), '[]') from (
        select m.name, m.field, m.years, m.standard, m.intro, row_number() over (order by array_position(array['cgmp', 'lab', 'doc-lap'], m.standard), (select count(*) from public.order_proposals p where p.maker_id = m.user_id and p.delivered_at is not null) desc, m.created_at) as n
          from public.maker_profiles m where m.status = 'approved' and m.user_id <> me.id order by n limit 3) x))
  from (select auth.uid() as id) me where me.id is not null
$fn$;

revoke execute on function public.save_maker_profile(jsonb), public.review_maker(uuid, text, text), public.send_proposal(uuid, text, bigint, integer), public.deliver_formula(uuid, text),
  public.send_formula_order(text), public.answer_proposal(uuid, boolean, text), public.close_formula_order(uuid), public.workspace() from public, anon;
grant execute on function public.save_maker_profile(jsonb), public.review_maker(uuid, text, text), public.send_proposal(uuid, text, bigint, integer), public.deliver_formula(uuid, text),
  public.send_formula_order(text), public.answer_proposal(uuid, boolean, text), public.close_formula_order(uuid), public.workspace() to authenticated;

notify pgrst, 'reload schema';
