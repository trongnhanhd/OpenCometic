-- Kiểm thử báo hẹn: tới ngày mới báo, mỗi lần hẹn báo một lần, chỉ báo cho chính chủ.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
\set c1 '00000000-0000-0000-0000-0000000000c1'
delete from public.pif_dossiers;
delete from public.notifications where kind = 'reminder';
delete from public.reminder_log;
update public.profiles set premium_until = now() + interval '30 days' where id = :'c1';
select id as rid from public.recipes where visibility = 'public' and status = 'published' and license = 'CC-BY-SA-4.0' order by id limit 1 \gset
select (now() at time zone 'Asia/Ho_Chi_Minh')::date as today \gset

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select public.unread_notifications() as base \gset
select public.create_pif_dossier(:'rid') as dossier \gset
update public.pif_dossiers set reminders = jsonb_build_object('5', :'today', '4', (:'today'::date + 3)::text);
select tests.eq(public.unread_notifications(), :base + 1, 'mục tới hẹn thì báo, mục chưa tới thì không');
select tests.eq(public.unread_notifications(), :base + 1, 'gọi lại không báo trùng');
select tests.eq((select link from public.notifications where kind = 'reminder' and link like '/my/pif/%'), '/my/pif/' || :'dossier' || '#muc-5', 'thông báo dẫn tới đúng mục');
delete from public.notifications where kind = 'reminder';
select tests.eq((select public.unread_notifications()), :base, 'đã xoá thông báo thì không báo lại');
update public.pif_dossiers set reminders = jsonb_build_object('5', (:'today'::date - 1)::text);
select tests.eq(public.unread_notifications(), :base + 1, 'hẹn ngày khác thì báo lần mới');
select tests.throws($$update public.pif_dossiers set reminders = '[]'$$, 'check constraint', 'lịch hẹn phải là đối tượng');
select tests.throws($$select * from public.reminder_log$$, 'permission denied', 'không đọc được sổ báo hẹn');

insert into public.recipe_makes (recipe_id, user_id, made_on, note) values (:'rid', :'c1', :'today'::date - 7, 'reminder-test'), (:'rid', :'c1', :'today'::date - 6, 'reminder-test');
select tests.eq(public.unread_notifications(), :base + 2, 'mẻ tới tuần 1 thì báo, mẻ 6 ngày thì chưa');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select public.unread_notifications();
select tests.eq((select count(*) from public.notifications where kind = 'reminder')::int, 0, 'người khác không nhận báo hẹn');
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
select tests.throws($$select public.unread_notifications()$$, 'permission denied', 'khách không gọi được');
reset role;
delete from public.notifications where kind = 'reminder';
delete from public.reminder_log;
delete from public.recipe_makes where note = 'reminder-test';
delete from public.pif_dossiers;
update public.profiles set premium_until = null where id = :'c1';
\o
