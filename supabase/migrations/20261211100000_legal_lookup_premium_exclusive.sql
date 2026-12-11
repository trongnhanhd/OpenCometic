-- OpenCosmetic – công thức độc quyền chỉ dành cho thành viên premium; tra cứu pháp lý theo khu vực (premium).
--
--  * Chỉ thành viên premium (gói còn hạn) mới gửi được yêu cầu công thức độc quyền mới. Yêu cầu cũ giữ nguyên.
--  * legal_regions: thông tin pháp lý tóm tắt của 6 khu vực (Mỹ, EU, ASEAN, Trung Quốc, Hàn Quốc, Việt Nam).
--  * regulatory_limits nhận thêm khu vực US, CN, KR, VN. Kiểm tra tự động khi gửi duyệt (validate_recipe) vẫn chỉ
--    áp EU + ASEAN như trước; các khu vực khác chỉ dùng cho tra cứu.
--  * legal_check(recipe): đối chiếu từng nguyên liệu bị giới hạn với từng khu vực; chỉ thành viên premium gọi được.

-- ---------------------------------------------------------------------------
-- Công thức độc quyền: chỉ thành viên premium
-- ---------------------------------------------------------------------------
drop policy custom_requests_insert on public.custom_requests;
create policy custom_requests_insert on public.custom_requests for insert to authenticated
  with check (member_id = auth.uid() and status = 'submitted' and public.is_premium());

-- ---------------------------------------------------------------------------
-- Khu vực pháp lý
-- ---------------------------------------------------------------------------
create table public.legal_regions (
  code                text primary key check (code ~ '^[A-Z]{2,5}$'),
  name_vi             text not null,
  position            integer not null default 0,
  framework_vi        text not null,
  authority_vi        text not null,
  market_entry_vi     text not null,
  labeling_vi         text not null,
  ingredient_rules_vi text not null,
  limit_jurisdictions text[] not null default '{}',
  limits_status       text not null check (limits_status in ('verified', 'partial', 'pending', 'no_positive_list')),
  limits_note_vi      text,
  source_urls         text[] not null default '{}',
  reviewed_on         date not null
);
alter table public.legal_regions enable row level security;
create policy legal_regions_read on public.legal_regions for select using (true);
create policy legal_regions_admin on public.legal_regions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.legal_regions, public.premium_plans to anon, authenticated;
grant insert, update, delete on public.legal_regions, public.premium_plans to authenticated;

insert into public.legal_regions (code, name_vi, position, framework_vi, authority_vi, market_entry_vi, labeling_vi, ingredient_rules_vi,
                                  limit_jurisdictions, limits_status, limits_note_vi, source_urls, reviewed_on) values
('VN', 'Việt Nam', 1,
 'Thông tư 06/2011/TT-BYT về quản lý mỹ phẩm (đã sửa đổi, bổ sung); Nghị định 93/2016/NĐ-CP về điều kiện sản xuất mỹ phẩm. Đang có dự thảo Nghị định quản lý mỹ phẩm (2026), chưa ban hành.',
 'Cục Quản lý Dược (Bộ Y tế); Sở Y tế các tỉnh, thành phố.',
 'Công bố sản phẩm mỹ phẩm (Phiếu công bố) và được cấp số tiếp nhận trước khi đưa ra thị trường. Sản phẩm phải được sản xuất tại cơ sở đủ điều kiện (CGMP-ASEAN), có hồ sơ thông tin sản phẩm (PIF). Mỹ phẩm “tự chế” đem bán vẫn phải công bố và sản xuất tại cơ sở đủ điều kiện; năm 2025 Cục Quản lý Dược đã có văn bản tăng cường quản lý nhóm này. Làm để tự dùng thì không thuộc diện công bố.',
 'Nhãn tiếng Việt: tên sản phẩm, công dụng, cách dùng, thành phần (INCI), khối lượng, số lô, ngày sản xuất / hạn dùng, tổ chức chịu trách nhiệm, số tiếp nhận Phiếu công bố, cảnh báo.',
 'Áp dụng các Phụ lục của Hiệp định mỹ phẩm ASEAN: danh mục chất cấm (Phụ lục II), chất hạn chế (III), màu (IV), chất bảo quản (VI), chất lọc tia UV (VII). Chất bảo quản phải nằm trong Phụ lục VI và không vượt nồng độ tối đa.',
 '{VN,ASEAN}', 'verified', 'Giới hạn chất bảo quản theo Phụ lục VI ASEAN (đối chiếu bản phát hành 22/6/2026).',
 '{https://thuvienphapluat.vn/van-ban/Thuong-mai/Thong-tu-06-2011-TT-BYT-quan-ly-my-pham-118432.aspx,https://asean.org/wp-content/uploads/2026/07/Annex-VI_Release_22nd-June-2026-clean.pdf,https://thuvienphapluat.vn/cong-van/The-thao-Y-te/Cong-van-1456-QLD-MP-2025-tang-cuong-quan-ly-my-pham-tu-che-659358.aspx}',
 '2026-12-11'),
('ASEAN', 'ASEAN', 2,
 'Hiệp định hài hoà quản lý mỹ phẩm ASEAN (ASEAN Cosmetic Directive, ACD) và các Phụ lục.',
 'Cơ quan quản lý mỹ phẩm của từng nước thành viên (ví dụ NPRA Malaysia, Thai FDA, BPOM Indonesia, Cục Quản lý Dược Việt Nam).',
 'Thông báo (notification) sản phẩm với cơ quan quản lý của từng nước trước khi bán; lưu hồ sơ thông tin sản phẩm (PIF) sẵn sàng cho hậu kiểm; sản xuất theo hướng dẫn ASEAN GMP.',
 'Nhãn theo ACD: tên và chức năng sản phẩm, cách dùng, danh sách thành phần đầy đủ (INCI), nước sản xuất, tổ chức chịu trách nhiệm, khối lượng, số lô, hạn dùng (khi hạn dùng dưới 30 tháng), cảnh báo đặc biệt; ngôn ngữ theo yêu cầu từng nước.',
 'Danh mục chất cấm (Phụ lục II), chất hạn chế (III), màu (IV), chất bảo quản được phép (VI), chất lọc tia UV (VII). Chất bảo quản không có trong Phụ lục VI thì không được dùng với vai trò bảo quản.',
 '{ASEAN}', 'verified', 'Đối chiếu Phụ lục VI bản phát hành 22/6/2026: axit benzoic và muối natri 2,5% (rửa trôi) / 0,5% (lưu trên da) tính theo axit; axit sorbic và muối 0,6% tính theo axit; phenoxyethanol 1,0%.',
 '{https://asean.org/wp-content/uploads/2026/07/Annex-VI_Release_22nd-June-2026-clean.pdf}',
 '2026-12-11'),
('EU', 'Liên minh châu Âu (EU)', 3,
 'Quy định (EC) số 1223/2009 về mỹ phẩm; Quy định (EU) 2023/1545 về ghi nhãn chất gây dị ứng hương liệu.',
 'Ủy ban châu Âu; cơ quan có thẩm quyền của từng nước thành viên.',
 'Phải có Người chịu trách nhiệm (Responsible Person) đặt tại EU; báo cáo đánh giá an toàn mỹ phẩm (CPSR) do chuyên gia an toàn ký; hồ sơ thông tin sản phẩm (PIF); thông báo sản phẩm trên cổng CPNP trước khi bán; sản xuất theo GMP (ISO 22716). Cấm thử nghiệm trên động vật đối với thành phẩm và thành phần.',
 'Nhãn bằng ngôn ngữ nước bán: tên và địa chỉ Người chịu trách nhiệm, nước xuất xứ (hàng nhập khẩu), khối lượng, hạn dùng hoặc thời hạn sau khi mở (PAO), lưu ý khi dùng, số lô, chức năng, thành phần INCI. Chất gây dị ứng hương liệu phải ghi khi vượt 0,001% (sản phẩm lưu trên da) hoặc 0,01% (rửa trôi); danh mục mở rộng theo Quy định 2023/1545 áp dụng cho sản phẩm mới đưa ra thị trường từ 31/7/2026.',
 'Phụ lục II (chất cấm), III (chất hạn chế), IV (màu), V (chất bảo quản được phép), VI (chất lọc tia UV).',
 '{EU}', 'verified', 'Giới hạn chất bảo quản theo Phụ lục V của Quy định 1223/2009.',
 '{https://www.legislation.gov.uk/eur/2009/1223/annex/V/data.pdf,https://eur-lex.europa.eu/eli/reg/2023/1545/oj}',
 '2026-12-11'),
('US', 'Hoa Kỳ', 4,
 'Luật Thực phẩm, Dược phẩm và Mỹ phẩm Liên bang (FD&C Act); Luật Hiện đại hoá quản lý mỹ phẩm 2022 (MoCRA).',
 'Cục Quản lý Thực phẩm và Dược phẩm Hoa Kỳ (FDA).',
 'Không cần phê duyệt trước khi bán. Theo MoCRA: cơ sở sản xuất / chế biến phải đăng ký với FDA (gia hạn 2 năm một lần); “người chịu trách nhiệm” (tên in trên nhãn) phải liệt kê từng sản phẩm kèm thành phần và cập nhật hằng năm, qua cổng Cosmetics Direct; phải có bằng chứng an toàn và báo cáo biến cố bất lợi nghiêm trọng. Một số doanh nghiệp nhỏ được miễn đăng ký và liệt kê, trừ sản phẩm tiếp xúc niêm mạc mắt, tiêm, dùng trong, hoặc lưu trên người quá 24 giờ.',
 'Nhãn tiếng Anh: tên và chức năng sản phẩm, khối lượng tịnh, thành phần theo thứ tự hàm lượng giảm dần, tên và địa chỉ nhà sản xuất / phân phối, thông tin liên hệ để báo biến cố bất lợi, cảnh báo cần thiết. Sản phẩm tuyên bố điều trị (trị mụn, chống nắng, trị gàu…) là thuốc không kê đơn (OTC) và có quy định riêng.',
 'Không có danh mục chất bảo quản được phép như EU / ASEAN. FDA cấm hoặc hạn chế một số chất cụ thể; phẩm màu phải thuộc danh mục FDA phê duyệt. Người chịu trách nhiệm tự bảo đảm an toàn của công thức.',
 '{US}', 'no_positive_list', 'Không có giới hạn nồng độ liên bang cho các chất bảo quản trong thư viện; vẫn nên theo mức an toàn khuyến nghị (ví dụ đánh giá của CIR).',
 '{https://www.fda.gov/cosmetics/registration-listing-cosmetic-product-facilities-and-products,https://www.fda.gov/cosmetics/cosmetics-laws-regulations/modernization-cosmetics-regulation-act-2022-mocra}',
 '2026-12-11'),
('CN', 'Trung Quốc', 5,
 'Điều lệ giám sát quản lý mỹ phẩm (CSAR, hiệu lực 1/1/2021); Quy phạm kỹ thuật an toàn mỹ phẩm (STSC 2015) và các văn bản hướng dẫn của NMPA.',
 'Cục Quản lý Sản phẩm Y tế Quốc gia Trung Quốc (NMPA).',
 'Mỹ phẩm thông thường phải hồ sơ đăng ký lưu (备案, filing); mỹ phẩm đặc biệt (nhuộm tóc, uốn tóc, làm trắng / mờ thâm, chống nắng, chống rụng tóc, sản phẩm có công dụng mới) phải được cấp phép đăng ký (注册). Hàng nhập khẩu cần người chịu trách nhiệm trong nước; cần báo cáo đánh giá an toàn và tài liệu chứng minh công dụng đã tuyên bố.',
 'Nhãn tiếng Trung theo Biện pháp quản lý nhãn mỹ phẩm (hiệu lực 1/5/2022): tên, số đăng ký / số hồ sơ, người đăng ký / chủ hồ sơ, nhà sản xuất, thành phần đầy đủ, hạn dùng, cảnh báo.',
 'STSC Bảng 4 quy định chất bảo quản được phép và nồng độ tối đa; chỉ dùng chất có trong danh mục nguyên liệu đã dùng (IECIC), nguyên liệu mới phải đăng ký / hồ sơ.',
 '{CN}', 'pending', 'OpenCosmetic chưa nhập giới hạn STSC Bảng 4 đã đối chiếu từ văn bản gốc. Các dòng hiện “Cần đối chiếu”; ban biên tập cập nhật dữ liệu.',
 '{https://www.nmpa.gov.cn/directory/web/nmpa/images/MjAxNcTqtdoyNji6xbmruOa4vbz+LnBkZg==.pdf}',
 '2026-12-11'),
('KR', 'Hàn Quốc', 6,
 'Luật Mỹ phẩm (화장품법) và Quy định về tiêu chuẩn an toàn mỹ phẩm (화장품 안전기준 등에 관한 규정).',
 'Bộ An toàn Thực phẩm và Dược phẩm Hàn Quốc (MFDS).',
 'Doanh nghiệp sản xuất và doanh nghiệp chịu trách nhiệm phân phối (책임판매업자) phải đăng ký với MFDS. Mỹ phẩm thông thường không cần phê duyệt trước; mỹ phẩm chức năng (làm trắng, chống nhăn, chống nắng, nhuộm tóc, giảm rụng tóc, giảm mụn…) phải được thẩm định hoặc báo cáo trước khi bán.',
 'Nhãn tiếng Hàn: tên sản phẩm, doanh nghiệp sản xuất và chịu trách nhiệm phân phối, thành phần đầy đủ, dung tích, số lô, hạn dùng hoặc thời hạn sau khi mở, giá, lưu ý khi dùng.',
 'Phụ lục 2 (별표 2) của Quy định tiêu chuẩn an toàn: chất bảo quản, chất lọc UV, màu… chỉ được dùng trong giới hạn đã công bố; chất bảo quản không có trong danh mục thì không được dùng.',
 '{KR}', 'partial', 'Đã đối chiếu: phenoxyethanol 1%, axit benzoic 0,5%, axit sorbic 0,6% (theo hướng dẫn phân tích giới hạn phối trộn của cơ quan quản lý). Mức riêng cho sản phẩm rửa trôi cần đối chiếu Phụ lục 2 bản hiện hành.',
 '{https://koreascience.kr/article/JAKO201531362062709.pdf,https://www.easylaw.go.kr/CSA/template/hwp/csm/1301/3-1-1-17/parsed/content.view.html}',
 '2026-12-11')
on conflict (code) do update set
  name_vi = excluded.name_vi, position = excluded.position, framework_vi = excluded.framework_vi, authority_vi = excluded.authority_vi,
  market_entry_vi = excluded.market_entry_vi, labeling_vi = excluded.labeling_vi, ingredient_rules_vi = excluded.ingredient_rules_vi,
  limit_jurisdictions = excluded.limit_jurisdictions, limits_status = excluded.limits_status, limits_note_vi = excluded.limits_note_vi,
  source_urls = excluded.source_urls, reviewed_on = excluded.reviewed_on;

-- Giới hạn Hàn Quốc (dữ liệu chính nằm ở seed; chèn ở đây cho CSDL đã có nguyên liệu)
insert into public.sources (id, title, publisher, url, type, accessed, note) values
  ('src_kr_safety_std', '화장품 안전기준 등에 관한 규정 – 별표 2 (giới hạn chất bảo quản)', 'MFDS Hàn Quốc',
   'https://koreascience.kr/article/JAKO201531362062709.pdf', 'regulation', '2026-12-11',
   'Giá trị đối chiếu qua bài tổng hợp hướng dẫn phân tích giới hạn phối trộn của KFDA; kiểm tra Phụ lục 2 bản hiện hành trước khi đưa ra thị trường.')
on conflict (id) do nothing;
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note)
select v.* from (values
  ('lim_phenoxyethanol_kr', 'ing_phenoxyethanol', 'KR', '별표 2', 'all', 1.0, 'as_is', 1.0, null::text, 'src_kr_safety_std', null::text),
  ('lim_benzoate_kr', 'ing_sodium_benzoate', 'KR', '별표 2', 'all', 0.5, 'as_acid', 0.847, null, 'src_kr_safety_std',
   'Giới hạn chung 0,5% tính theo axit benzoic; mức riêng cho sản phẩm rửa trôi cần đối chiếu Phụ lục 2 bản hiện hành.'),
  ('lim_sorbate_kr', 'ing_potassium_sorbate', 'KR', '별표 2', 'all', 0.6, 'as_acid', 0.746, null, 'src_kr_safety_std', null)
) as v(id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note)
where exists (select 1 from public.ingredients i where i.id = v.ingredient_id)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Tra cứu pháp lý của một công thức (chỉ thành viên premium)
-- ---------------------------------------------------------------------------
create or replace function public.legal_check(p_recipe_id text)
returns table (region_code text, ingredient_id text, ingredient_name text, inci_name text, percentage numeric,
               effective_pct numeric, max_pct numeric, basis text, ref text, status text, message_vi text)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.recipes;
  reg public.legal_regions;
  ing record;
  lim record;
begin
  select * into r from public.recipes x where x.id = p_recipe_id;
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' then
    if not public.is_premium() then
      raise exception 'Tra cứu pháp lý dành cho thành viên premium';
    end if;
    if not found or not public.can_view_recipe(r) then
      raise exception 'Không tìm thấy công thức %', p_recipe_id;
    end if;
  elsif not found then
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;

  for reg in select * from public.legal_regions order by position loop
    for ing in
      select s.ingredient_id, s.pct, i.name_vi, i.inci_name, i.functions, i.allergens
        from (select ri.ingredient_id, sum(ri.percentage) as pct from public.recipe_items ri
               where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
        join public.ingredients i on i.id = s.ingredient_id
       where 'preservative' = any(i.functions)
          or cardinality(i.allergens) > 0
          or exists (select 1 from public.regulatory_limits l where l.ingredient_id = s.ingredient_id)
       order by s.pct desc
    loop
      -- Giới hạn chặt nhất áp cho khu vực và loại sản phẩm này
      select l.max_pct, l.basis, l.acid_factor, l.ref, l.note into lim
        from public.regulatory_limits l
       where l.ingredient_id = ing.ingredient_id and l.jurisdiction = any(reg.limit_jurisdictions)
         and l.product_type in ('all', r.product_type)
       order by l.max_pct / l.acid_factor limit 1;
      if found then
        region_code := reg.code; ingredient_id := ing.ingredient_id; ingredient_name := ing.name_vi; inci_name := ing.inci_name;
        percentage := ing.pct; effective_pct := round(ing.pct * lim.acid_factor, 3); max_pct := lim.max_pct; basis := lim.basis; ref := lim.ref;
        if ing.pct * lim.acid_factor > lim.max_pct then
          status := 'exceeds';
          message_vi := format('Vượt giới hạn: tối đa %s%%%s.', lim.max_pct,
                               case when lim.basis = 'as_acid' then format(' tính theo axit (tức %s%% muối)', round(lim.max_pct / lim.acid_factor, 3)) else '' end);
        else
          status := 'ok';
          message_vi := format('Trong giới hạn %s%%%s.', lim.max_pct, case when lim.basis = 'as_acid' then ' tính theo axit' else '' end)
                        || coalesce(' ' || lim.note, '');
        end if;
        return next;
      elsif 'preservative' = any(ing.functions) or exists (select 1 from public.regulatory_limits l where l.ingredient_id = ing.ingredient_id) then
        region_code := reg.code; ingredient_id := ing.ingredient_id; ingredient_name := ing.name_vi; inci_name := ing.inci_name;
        percentage := ing.pct; effective_pct := null; max_pct := null; basis := null; ref := null;
        if reg.limits_status = 'no_positive_list' then
          status := 'no_limit';
          message_vi := 'Không có giới hạn nồng độ cấp liên bang cho chất này; người chịu trách nhiệm tự bảo đảm an toàn.';
        elsif reg.limits_status = 'verified' and 'preservative' = any(ing.functions) then
          status := 'not_listed';
          message_vi := 'Chưa thấy chất này trong danh mục chất bảo quản được phép của khu vực trong dữ liệu OpenCosmetic; cần đối chiếu văn bản gốc trước khi bán.';
        else
          status := 'unverified';
          message_vi := 'Chưa có giới hạn đã đối chiếu cho khu vực này; cần đối chiếu văn bản gốc.';
        end if;
        return next;
      end if;

      if cardinality(ing.allergens) > 0 and reg.code in ('EU', 'ASEAN', 'VN') then
        region_code := reg.code; ingredient_id := ing.ingredient_id; ingredient_name := ing.name_vi; inci_name := ing.inci_name;
        percentage := ing.pct; effective_pct := null; max_pct := null; basis := null; ref := null;
        status := 'label';
        message_vi := format('Chứa chất gây dị ứng hương liệu (%s): phải ghi tên trên nhãn khi vượt %s.',
                             array_to_string(ing.allergens, ', '),
                             case when r.product_type = 'rinse_off' then '0,01% (sản phẩm rửa trôi)' else '0,001% (sản phẩm lưu trên da)' end);
        return next;
      end if;
    end loop;
  end loop;
end $$;
revoke execute on function public.legal_check(text) from public, anon;
grant execute on function public.legal_check(text) to authenticated;

-- Kiểm tra tự động khi gửi duyệt: giữ phạm vi EU + ASEAN (các khu vực khác chỉ để tra cứu)
CREATE OR REPLACE FUNCTION public.validate_recipe(p_recipe_id text)
 RETURNS TABLE(level text, code text, message text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.recipes;
  v_total numeric;
  v_items integer;
  v_cover text[];
  lim record;
  it record;
begin
  select * into r from public.recipes where id = p_recipe_id;
  if not found or not ((public.can_view_recipe(r)
                         and (r.visibility <> 'premium' or public.is_premium() or coalesce(r.author_id = auth.uid(), false)))
                        or coalesce(current_setting('request.jwt.claims', true), '') = '') then  -- SQL Editor / psql
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;

  select count(*), coalesce(sum(percentage), 0) into v_items, v_total
  from public.recipe_items where recipe_id = p_recipe_id;

  if v_items = 0 then
    return query select 'error', 'no_items', 'Công thức chưa có nguyên liệu nào.';
  elsif abs(v_total - 100) > 0.001 then
    return query select 'error', 'total', format('Tổng phần trăm là %s%%, phải bằng 100%%. Dùng nước “vừa đủ” để bù phần còn lại.', round(v_total, 3));
  end if;

  if not exists (select 1 from public.recipe_steps where recipe_id = p_recipe_id) then
    return query select 'error', 'no_steps', 'Công thức chưa có bước thực hiện nào.';
  end if;

  if exists (select 1 from public.recipe_phases ph where ph.recipe_id = p_recipe_id
             and not exists (select 1 from public.recipe_items ri where ri.recipe_id = ph.recipe_id and ri.phase_code = ph.code)) then
    return query select 'error', 'empty_phase', 'Có pha chưa có nguyên liệu. Xoá pha đó hoặc thêm nguyên liệu.';
  end if;

  if not r.contains_water and exists (
       select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
       where ri.recipe_id = p_recipe_id and i.phase_hint = 'water' and i.functions && array['solvent', 'botanical_extract']) then
    return query select 'error', 'water_flag', 'Công thức có nguyên liệu gốc nước (nước, nước ép, hydrosol…) nên phải đánh dấu “Chứa nước”.';
  end if;

  if r.contains_water then
    if not exists (select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
                   where ri.recipe_id = p_recipe_id and 'preservative' = any (i.functions)) then
      return query select 'error', 'no_preservative', 'Công thức có nước bắt buộc phải có chất bảo quản phổ rộng.';
    else
      -- Chỉ tính chất bảo quản đạt liều tối thiểu; tổng các dòng của cùng một chất
      select coalesce(array_agg(distinct c), '{}') into v_cover
      from (select ri.ingredient_id, sum(ri.percentage) as pct
            from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
      join public.ingredients i on i.id = s.ingredient_id
      join public.preservative_coverage pc on pc.ingredient_id = s.ingredient_id,
      unnest(pc.covers) c
      where s.pct >= coalesce(i.typical_use_min, 0);
      if not (v_cover @> array['bacteria', 'fungi']) then
        return query select 'error', 'preservative_spectrum',
          'Hệ bảo quản chưa phủ cả vi khuẩn lẫn nấm (ví dụ kali sorbat chỉ chống nấm). Thêm phenoxyethanol hoặc natri benzoat ở liều thường dùng.';
      end if;
    end if;
    if r.ph_min is null or r.ph_max is null then
      return query select 'error', 'no_ph', 'Công thức có nước phải ghi pH mục tiêu.';
    end if;
  end if;

  if r.ph_min is not null and r.ph_max is not null and r.ph_min > r.ph_max then
    return query select 'error', 'ph_range', 'pH tối thiểu đang lớn hơn pH tối đa.';
  end if;

  if coalesce(r.ph_max, 99) > 5.5 and exists (
       select 1 from public.recipe_items ri
       join public.regulatory_limits l on l.ingredient_id = ri.ingredient_id and l.basis = 'as_acid'
       where ri.recipe_id = p_recipe_id) then
    return query select 'error', 'acid_preservative_ph', 'Natri benzoat / kali sorbat chỉ hiệu quả khi pH ≤ 5,5. Hạ pH mục tiêu tối đa xuống 5,5 hoặc đổi chất bảo quản.';
  end if;

  -- Giới hạn pháp lý: cộng dồn mọi dòng của cùng một nguyên liệu
  for lim in
    select l.jurisdiction, l.ref, l.max_pct, l.basis, l.acid_factor, s.pct as percentage, s.n, i.name_vi
    from (select ri.ingredient_id, sum(ri.percentage) as pct, count(*) as n
          from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
    join public.regulatory_limits l on l.ingredient_id = s.ingredient_id and l.product_type in ('all', r.product_type)
                                    and l.jurisdiction in ('EU', 'ASEAN')
    join public.ingredients i on i.id = s.ingredient_id
    where s.pct * l.acid_factor > l.max_pct
  loop
    return query select 'error', 'regulatory_limit',
      format('%s %s%%%s vượt giới hạn %s %s: tối đa %s%%%s.', lim.name_vi, round(lim.percentage, 3),
             case when lim.n > 1 then format(' (tổng %s dòng)', lim.n) else '' end,
             lim.jurisdiction, coalesce(lim.ref, ''),
             lim.max_pct, case when lim.basis = 'as_acid' then format(' tính theo axit (tức %s%% muối)', round(lim.max_pct / lim.acid_factor, 3)) else '' end);
  end loop;

  for it in
    select i.name_vi, ph.code, ri.percentage, ri.is_qs, ri.is_optional, i.phase_hint, i.functions,
           i.typical_use_min, i.typical_use_max, coalesce(ph.temp_min, 0) as hot
    from public.recipe_items ri
    join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id
  loop
    if it.hot >= 60 and it.phase_hint = 'cool_down' then
      return query select 'error', 'cool_down_in_heat', format('%s là nguyên liệu pha nguội, không được cho vào pha %s đun từ %s °C.', it.name_vi, it.code, it.hot);
    end if;
    if it.is_optional and not exists (select 1 from public.recipe_items x where x.recipe_id = p_recipe_id and x.ingredient_id = 'ing_aqua' and x.is_qs) then
      return query select 'error', 'optional_without_qs', format('%s là tùy chọn nhưng công thức không có nước “vừa đủ” để bù khi bỏ ra.', it.name_vi);
    end if;
    if 'preservative' = any (it.functions) and it.typical_use_min is not null and it.percentage < it.typical_use_min then
      return query select 'error', 'preservative_dose',
        format('%s %s%% thấp hơn liều tối thiểu %s%%: chất bảo quản dưới liều không bảo vệ được sản phẩm.', it.name_vi, it.percentage, it.typical_use_min);
    elsif not it.is_qs and it.typical_use_min is not null and it.typical_use_max is not null
       and (it.percentage < it.typical_use_min or it.percentage > it.typical_use_max) then
      return query select 'notice', 'typical_use', format('%s %s%% nằm ngoài khoảng thường dùng %s–%s%%.', it.name_vi, it.percentage, it.typical_use_min, it.typical_use_max);
    end if;
  end loop;
end $function$;
