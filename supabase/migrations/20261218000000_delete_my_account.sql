-- Tự xoá tài khoản (trang Tài khoản → Xoá tài khoản).
--   * delete_my_account(): người đang đăng nhập xoá tài khoản của chính mình. Hàm chạy với quyền chủ sở hữu (postgres)
--     để xoá dòng trong auth.users; hồ sơ và mọi dữ liệu riêng (tủ nguyên liệu, nhật ký mẻ, hồ sơ da, PIF, bài cộng đồng,
--     thông báo, đơn gói Pro…) bị xoá theo khoá ngoại "on delete cascade".
--   * Công thức đã xuất bản hoặc đã lưu trữ được giữ lại vì đã chia sẻ theo CC BY-SA 4.0; tên tác giả bị gỡ
--     (author_id = null, khoá ngoại "on delete set null"). Công thức nháp, chờ duyệt, bị trả về của người dùng bị xoá hẳn.
--   * Chặn khi: là quản trị viên cuối cùng; còn yêu cầu công thức độc quyền đã thanh toán hoặc đang làm.

create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập để xoá tài khoản';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and role = 'admin')
     and not exists (select 1 from public.profiles where role = 'admin' and id <> v_uid) then
    raise exception 'Bạn là quản trị viên cuối cùng. Hãy chỉ định một quản trị viên khác trước khi xoá tài khoản';
  end if;
  if exists (select 1 from public.custom_requests where member_id = v_uid and status in ('paid', 'in_progress')) then
    raise exception 'Bạn còn yêu cầu công thức độc quyền đã thanh toán hoặc đang thực hiện. Hãy chờ nhận công thức hoặc liên hệ ban quản trị trước khi xoá tài khoản';
  end if;

  -- Công thức chưa chia sẻ công khai là dữ liệu riêng: xoá hẳn
  delete from public.recipes where author_id = v_uid and status not in ('published', 'archived');
  delete from auth.users where id = v_uid;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
comment on function public.delete_my_account() is
  'Người dùng tự xoá tài khoản. Công thức đã xuất bản được giữ (bỏ tên tác giả), còn lại xoá theo cascade.';
