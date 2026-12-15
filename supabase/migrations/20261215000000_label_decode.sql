-- Lô 36: giải mã nhãn INCI và kiểm tra lời quảng cáo.
--   * label_analyses: mỗi lần thành viên giải mã một nhãn. Gói Miễn phí 5 nhãn mỗi tháng (giờ Việt Nam), gói Pro không giới hạn.
--     Mở lại kết quả đã lưu, hoặc giải mã lại đúng nhãn đó trong cùng tháng, không tính thêm lượt.
--   * start_label_analysis(): cách duy nhất để ghi một lượt (kiểm hạn mức, khoá theo người dùng để không vượt khi bấm liên tục).
--   * claim_rules: bộ quy tắc kiểm tra lời quảng cáo (từ ngữ chữa bệnh, lời cần bằng chứng, công dụng cần hoạt chất…).
--     Ai cũng đọc được; ban quản trị sửa. Mẫu là biểu thức chính quy dùng chung cho PostgreSQL và JavaScript.
--   * recipes.label_claim_vi: lời quảng cáo / công dụng ghi trên nhãn của công thức, lưu qua save_recipe_claim().

-- ---------------------------------------------------------------------------
-- Lượt giải mã nhãn
-- ---------------------------------------------------------------------------
create table public.label_analyses (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  month        date not null,
  label_hash   text not null,
  label_text   text not null check (char_length(label_text) between 1 and 6000),
  product_type text not null default 'leave_on' check (product_type in ('leave_on', 'rinse_off')),
  claim_text   text check (claim_text is null or char_length(claim_text) <= 500),
  created_at   timestamptz not null default now(),
  unique (user_id, month, label_hash)
);
create index label_analyses_user_idx on public.label_analyses (user_id, created_at desc);

alter table public.label_analyses enable row level security;
create policy label_analyses_own on public.label_analyses for select to authenticated using (user_id = auth.uid());
create policy label_analyses_del on public.label_analyses for delete to authenticated using (user_id = auth.uid());
revoke all on public.label_analyses from anon, authenticated;
grant select, delete on public.label_analyses to authenticated;

create or replace function public.label_month() returns date
language sql stable set search_path = '' as $$
  select date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh')::date
$$;

/** Hạn mức tháng này của người đang đăng nhập: đã dùng, giới hạn (null = không giới hạn). */
create or replace function public.my_label_quota()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'used', (select count(*) from public.label_analyses where user_id = auth.uid() and month = public.label_month()),
    'limit', case when public.is_premium() then null else 5 end)
$$;
revoke execute on function public.my_label_quota() from public, anon;
grant execute on function public.my_label_quota() to authenticated;

create or replace function public.start_label_analysis(p_text text, p_product_type text default 'leave_on', p_claim text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_text  text := left(trim(coalesce(p_text, '')), 6000);
  v_hash  text;
  v_month date := public.label_month();
  v_id    bigint;
  v_used  int;
  v_pt    text := case when p_product_type = 'rinse_off' then 'rinse_off' else 'leave_on' end;
  v_claim text := nullif(left(trim(coalesce(p_claim, '')), 500), '');
begin
  if v_uid is null then
    raise exception 'Đăng nhập để giải mã nhãn';
  end if;
  if v_text = '' then
    raise exception 'Chưa có nội dung nhãn';
  end if;
  v_hash := md5(regexp_replace(lower(v_text), '\s+', ' ', 'g') || '|' || v_pt);
  perform pg_advisory_xact_lock(hashtext('label_analyses:' || v_uid::text));

  select id into v_id from public.label_analyses where user_id = v_uid and month = v_month and label_hash = v_hash;
  if found then
    update public.label_analyses set claim_text = coalesce(v_claim, claim_text), created_at = now() where id = v_id;
    return jsonb_build_object('id', v_id, 'reused', true);
  end if;

  select count(*) into v_used from public.label_analyses where user_id = v_uid and month = v_month;
  if not public.is_premium() and v_used >= 5 then
    raise exception 'Gói Miễn phí giải mã tối đa 5 nhãn mỗi tháng. Nâng cấp gói Pro để giải mã không giới hạn, hoặc mở lại các nhãn đã giải mã.';
  end if;

  insert into public.label_analyses (user_id, month, label_hash, label_text, product_type, claim_text)
  values (v_uid, v_month, v_hash, v_text, v_pt, v_claim)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'reused', false);
end $$;
revoke execute on function public.start_label_analysis(text, text, text) from public, anon;
grant execute on function public.start_label_analysis(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Quy tắc lời quảng cáo
-- ---------------------------------------------------------------------------
create table public.claim_rules (
  id                   text primary key check (id ~ '^[a-z0-9_]+$'),
  kind                 text not null check (kind in ('drug', 'needs_evidence', 'needs_active', 'free_from', 'named_ingredient')),
  pattern              text,
  severity             text not null default 'warn' check (severity in ('error', 'warn')),
  message_vi           text not null,
  fix_vi               text,
  needs_functions      text[] not null default '{}',
  needs_ingredient_ids text[] not null default '{}',
  min_pct              numeric check (min_pct is null or min_pct between 0 and 100),
  position             int not null default 0,
  active               boolean not null default true,
  updated_at           timestamptz not null default now(),
  check (pattern is not null or kind = 'named_ingredient')
);

alter table public.claim_rules enable row level security;
create policy claim_rules_read on public.claim_rules for select to anon, authenticated using (active or public.is_staff());
create policy claim_rules_staff on public.claim_rules for all to authenticated using (public.is_staff()) with check (public.is_staff());
revoke all on public.claim_rules from anon, authenticated;
grant select on public.claim_rules to anon, authenticated;
grant insert, update, delete on public.claim_rules to authenticated;

insert into public.claim_rules (id, kind, pattern, severity, message_vi, fix_vi, needs_functions, needs_ingredient_ids, min_pct, position) values
  ('drug_treat', 'drug',
   '(điều trị|chữa (trị|khỏi|bệnh)|đặc trị|trị (dứt điểm|tận gốc|mụn|nám|sẹo|thâm|viêm|nấm|gàu|rụng tóc|chàm|vảy nến|mề đay|bệnh))',
   'error', 'Từ ngữ mang tính chữa bệnh: mỹ phẩm chỉ được làm sạch, làm thơm, thay đổi diện mạo, bảo vệ, giữ da tóc ở tình trạng tốt; không được nói là điều trị hay chữa bệnh.',
   'Viết lại theo tác dụng chăm sóc, ví dụ “giúp da trông sạch thoáng”, “giúp làm mờ vết thâm”.', '{}', '{}', null, 10),
  ('drug_bio', 'drug',
   '(kháng (khuẩn|viêm|sinh|nấm|virus)|diệt (khuẩn|vi khuẩn|nấm|virus|ký sinh)|sát (khuẩn|trùng)|tiêu viêm|chống nhiễm trùng|liền (sẹo|vết thương)|lành vết thương)',
   'error', 'Tác dụng sinh học kiểu thuốc (kháng khuẩn, kháng viêm, liền vết thương) không được công bố cho mỹ phẩm.',
   'Bỏ cụm từ này, hoặc mô tả cảm giác trên da như “làm dịu cảm giác khó chịu”.', '{}', '{}', null, 20),
  ('drug_body', 'drug',
   '(mọc tóc|kích thích (mọc|tăng trưởng)|giảm cân|tan mỡ|giảm mỡ|đốt mỡ|nở ngực|tăng vòng|tái tạo (tế bào|da mới|collagen)|thay da sinh học|thay đổi cấu trúc da)',
   'error', 'Lời hứa thay đổi cơ thể hoặc cấu trúc da vượt quá phạm vi mỹ phẩm.',
   'Mô tả tác dụng bề mặt, ví dụ “giúp tóc trông dày hơn”, “giúp da trông săn mịn”.', '{}', '{}', null, 30),
  ('sunscreen', 'needs_evidence',
   '(chống nắng|spf|pa\+|chống tia (uv|cực tím)|bảo vệ (da )?khỏi (tia|ánh nắng))',
   'error', 'Công bố chống nắng phải kèm chỉ số SPF/PA đo theo phương pháp chuẩn tại phòng thí nghiệm; công thức tự làm không đo được nên không được ghi.',
   'Bỏ lời chống nắng; dùng kem chống nắng thương mại đã kiểm nghiệm.', '{}', '{}', null, 40),
  ('no_chemical', 'needs_evidence',
   '(không (chứa )?hóa chất|không (chứa )?hoá chất|chemical[- ]free|100 ?% (tự nhiên|thiên nhiên|hữu cơ))',
   'error', 'Lời gây hiểu lầm: mọi thành phần, kể cả nước và dầu thực vật, đều là hóa chất; “100% tự nhiên” cần chứng nhận theo tiêu chuẩn.',
   'Ghi cụ thể, ví dụ “không thêm hương liệu”, hoặc tỷ lệ thành phần có nguồn gốc tự nhiên theo ISO 16128.', '{}', '{}', null, 50),
  ('absolute', 'needs_evidence',
   '(tuyệt đối|hoàn toàn an toàn|không (gây )?kích ứng|không (có )?tác dụng phụ|cho mọi (loại )?da|an toàn cho (bà bầu|mẹ bầu|phụ nữ có thai|trẻ (em|sơ sinh)))',
   'warn', 'Lời khẳng định tuyệt đối cần thử nghiệm trên người (patch test, kích ứng) mới được ghi; không công thức nào bảo đảm cho mọi người.',
   'Ghi “đã thử trên da tay của người làm” hoặc bỏ đi.', '{}', '{}', null, 60),
  ('superlative', 'needs_evidence',
   '(số 1|tốt nhất|hiệu quả nhất|duy nhất|thần (kỳ|kì|dược)|cấp tốc|ngay lập tức|sau \d+ (ngày|tuần)|(bác sĩ|chuyên gia|dược sĩ) khuyên dùng|lâm sàng|đã (được )?kiểm nghiệm|được chứng nhận)',
   'warn', 'Lời so sánh, cam kết thời gian hoặc viện dẫn chuyên gia, thử nghiệm cần bằng chứng kèm theo.',
   'Bỏ đi, hoặc ghi rõ nguồn bằng chứng.', '{}', '{}', null, 70),
  ('natural', 'needs_evidence',
   '(hữu cơ|organic|thiên nhiên|tự nhiên|thuần chay|vegan)',
   'warn', 'Lời “hữu cơ / tự nhiên / thuần chay” nên kèm tỷ lệ hoặc chứng nhận cụ thể.',
   'Ghi rõ, ví dụ “95% thành phần có nguồn gốc tự nhiên (ISO 16128)”.', '{}', '{}', null, 80),
  ('no_preservative', 'free_from',
   '(không (chứa |có )?chất bảo quản|preservative[- ]free|không (chứa )?paraben)',
   'error', 'Lời “không chất bảo quản” không đúng với công thức.',
   'Bỏ lời này; công thức có nước bắt buộc phải có hệ bảo quản.', '{preservative}', '{}', null, 90),
  ('no_fragrance', 'free_from',
   '(không (chứa |có )?(hương liệu|mùi hương|tinh dầu)|fragrance[- ]free|không mùi)',
   'error', 'Lời “không hương liệu” không đúng với công thức.',
   'Bỏ lời này hoặc bỏ hương liệu, tinh dầu khỏi công thức.', '{fragrance,perfuming}', '{}', null, 100),
  ('brightening', 'needs_active',
   '(trắng da|dưỡng trắng|làm sáng|sáng da|mờ (thâm|nám|đốm nâu|vết)|đều màu da)',
   'warn', 'Công dụng làm sáng da cần hoạt chất tương ứng (niacinamide, arbutin, vitamin C…), công thức chưa có.',
   'Thêm hoạt chất làm sáng ở liều hiệu quả, hoặc bỏ lời này.', '{}',
   '{ing_niacinamide,ing_alpha_arbutin,ing_arbutin,ing_ascorbic_acid}', null, 110),
  ('antiaging', 'needs_active',
   '(chống lão hóa|chống lão hoá|ngừa lão hóa|ngừa lão hoá|(giảm|mờ|xóa|xoá) nếp nhăn|trẻ hóa|trẻ hoá)',
   'warn', 'Công dụng chống lão hóa cần hoạt chất tương ứng (retinol, adenosine, vitamin C, niacinamide…), công thức chưa có.',
   'Thêm hoạt chất ở liều hiệu quả, hoặc ghi “giúp da trông mịn màng”.', '{}',
   '{ing_retinol,ing_adenosine,ing_ascorbic_acid,ing_niacinamide}', null, 120),
  ('moisturizing', 'needs_active',
   '(dưỡng ẩm|cấp ẩm|giữ ẩm|cấp nước|khóa ẩm|khoá ẩm)',
   'warn', 'Công dụng dưỡng ẩm cần chất hút ẩm hoặc làm mềm, công thức chưa có.',
   'Thêm glycerin, panthenol hoặc dầu làm mềm.', '{humectant,emollient,moisturising}', '{}', null, 130),
  ('exfoliating', 'needs_active',
   '(tẩy (da )?chết|tẩy tế bào chết|làm bong (sừng|tế bào)|tẩy sừng)',
   'warn', 'Công dụng tẩy tế bào chết cần hạt tẩy hoặc axit tẩy (AHA, BHA, PHA), công thức chưa có.',
   'Thêm chất tẩy tế bào chết hoặc bỏ lời này.', '{exfoliant,abrasive,keratolytic}', '{}', null, 140),
  ('cleansing', 'needs_active',
   '(làm sạch|sữa rửa|rửa mặt|tẩy trang|gội sạch)',
   'warn', 'Công dụng làm sạch cần chất hoạt động bề mặt hoặc dầu tẩy trang, công thức chưa có.',
   'Thêm chất làm sạch dịu nhẹ.', '{surfactant,cleansing,emulsifier,emollient}', '{}', null, 150),
  ('antioxidant', 'needs_active',
   '(chống oxy hóa|chống oxy hoá|chống gốc tự do)',
   'warn', 'Công dụng chống oxy hóa cần chất chống oxy hóa, công thức chưa có.',
   'Thêm vitamin E, vitamin C hoặc chiết xuất trà xanh.', '{antioxidant}', '{}', null, 160),
  ('named', 'named_ingredient', null,
   'warn', 'Lời quảng cáo nêu tên nguyên liệu nhưng tỷ lệ quá thấp để có tác dụng:',
   'Tăng tỷ lệ tới mức thường dùng, hoặc bỏ tên nguyên liệu khỏi lời quảng cáo.', '{}', '{}', 0.1, 170);

-- ---------------------------------------------------------------------------
-- Lời quảng cáo của công thức
-- ---------------------------------------------------------------------------
alter table public.recipes add column label_claim_vi text check (label_claim_vi is null or char_length(label_claim_vi) <= 500);

create or replace function public.save_recipe_claim(p_id text, p_claim text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found or not (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected'))) then
    raise exception 'Bạn không sửa được công thức này';
  end if;
  if char_length(coalesce(p_claim, '')) > 500 then
    raise exception 'Lời quảng cáo tối đa 500 ký tự';
  end if;
  update public.recipes set label_claim_vi = nullif(trim(p_claim), '') where id = p_id;
end $$;
revoke execute on function public.save_recipe_claim(text, text) from public, anon;
grant execute on function public.save_recipe_claim(text, text) to authenticated;

notify pgrst, 'reload schema';
