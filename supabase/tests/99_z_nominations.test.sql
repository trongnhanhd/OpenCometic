-- Kiểm thử đề cử và bầu điều hành viên.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.moderator_nominations;
delete from public.notifications;
create temp table _roles14 as select id, role from public.profiles;
grant select on _roles14 to authenticated;

set role authenticated;
-- c1 đề cử c2
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$insert into public.moderator_nominations (nominee_id, statement) values ('00000000-0000-0000-0000-0000000000c2', 'ngắn')$$, 'check', 'lời giới thiệu tối thiểu 20 ký tự');
select tests.throws($$insert into public.moderator_nominations (nominee_id, statement) values ('00000000-0000-0000-0000-0000000000b1', 'Điều hành viên giỏi, nhiệt tình giúp mọi người')$$, 'đã là', 'không đề cử người đã là điều hành viên');
insert into public.moderator_nominations (nominee_id, statement) values ('00000000-0000-0000-0000-0000000000c2', 'Bạn ấy trả lời diễn đàn rất kỹ và lịch sự');
select tests.eq((select accepted from public.moderator_nominations), false, 'đề cử người khác cần người đó nhận lời');
select tests.throws($$insert into public.moderator_nominations (nominee_id, statement) values ('00000000-0000-0000-0000-0000000000c2', 'Đề cử lần nữa cho cùng một người')$$, 'đề cử mở', 'mỗi người một đề cử mở');
select tests.throws($$update public.moderator_nominations set status = 'approved'$$, 'permission', 'không tự đổi trạng thái');
select (select id from public.moderator_nominations)::text as nid \gset

-- Bỏ phiếu
insert into public.nomination_votes (nomination_id, support, comment) values (:nid, true, 'Ủng hộ');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
insert into public.nomination_votes (nomination_id, support) values (:nid, false);
update public.nomination_votes set support = true where nomination_id = :nid;
select tests.eq((select count(*) from public.nomination_votes where support)::int, 2, 'sửa phiếu được khi còn mở');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$insert into public.nomination_votes (nomination_id, support) values (%s, true)$$, :nid), 'tự bỏ phiếu', 'người được đề cử không tự bỏ phiếu');
select tests.eq((select count(*) from public.notifications where title like 'Bạn được đề cử%')::int, 1, 'người được đề cử nhận thông báo');

-- Admin chưa duyệt được khi chưa nhận lời
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.ok((select count(*) from public.notifications where link = '/admin/nominations') >= 1, 'quản trị viên nhận thông báo đề cử');
select tests.throws(format($$select public.decide_nomination(%s, true, null)$$, :nid), 'chưa nhận lời', 'phải nhận lời trước');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws(format($$select public.decide_nomination(%s, true, null)$$, :nid), 'quản trị viên', 'điều hành viên không quyết định đề cử');
select tests.throws(format($$select public.accept_nomination(%s)$$, :nid), 'Không có', 'chỉ người được đề cử nhận lời');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select public.accept_nomination(:nid);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.decide_nomination(:nid, true, 'Cộng đồng ủng hộ');
select tests.eq((select role from public.profiles where id = '00000000-0000-0000-0000-0000000000c2'), 'moderator', 'chấp nhận thì nâng vai trò');
select tests.eq((select status from public.moderator_nominations where id = :nid), 'approved', 'đề cử được chấp nhận');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$update public.nomination_votes set support = false where nomination_id = %s$$, :nid), 'đã đóng', 'không sửa phiếu khi đã đóng');

-- Tự ứng cử, rút, ứng cử lại, bị từ chối
insert into public.moderator_nominations (nominee_id, statement) values ('00000000-0000-0000-0000-0000000000c1', 'Tôi muốn giúp duyệt công thức mỗi tuần');
select tests.eq((select accepted from public.moderator_nominations where nominee_id = '00000000-0000-0000-0000-0000000000c1'), true, 'tự ứng cử coi như đã nhận lời');
select public.withdraw_nomination((select id from public.moderator_nominations where nominee_id = '00000000-0000-0000-0000-0000000000c1'));
insert into public.moderator_nominations (nominee_id, statement) values ('00000000-0000-0000-0000-0000000000c1', 'Ứng cử lại sau khi đã chuẩn bị kỹ hơn');
select (select id from public.moderator_nominations where nominee_id = '00000000-0000-0000-0000-0000000000c1' and status = 'open')::text as nid2 \gset
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws(format($$select public.decide_nomination(%s, false, '  ')$$, :nid2), 'lý do', 'từ chối phải ghi lý do');
select public.decide_nomination(:nid2, false, 'Cần thêm thời gian đóng góp');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$insert into public.moderator_nominations (nominee_id, statement) values ('00000000-0000-0000-0000-0000000000c1', 'Ứng cử ngay sau khi bị từ chối')$$, '30 ngày', 'chờ 30 ngày sau khi bị từ chối');
select tests.eq((select role from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), 'member', 'bị từ chối thì giữ vai trò');

-- Khách đọc được đề cử và phiếu
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.moderator_nominations)::int, 3, 'đề cử công khai');
select tests.eq((select count(*) from public.nomination_votes)::int, 2, 'phiếu công khai');

-- Dọn dẹp
reset role;
delete from public.moderator_nominations;
delete from public.notifications;
delete from public.moderation_events where entity_type = 'profile' and to_status = 'moderator';
update public.profiles p set role = r.role from _roles14 r where r.id = p.id and p.role is distinct from r.role;
