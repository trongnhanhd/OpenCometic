-- Hồ sơ PIF: ghi công dụng và cách dùng trên nhãn ngay trong hồ sơ.
-- Trước đây hai mục này chỉ lấy từ bản chụp công thức (không sửa được), nên công thức gốc thiếu thì hồ sơ không bao giờ đủ nhãn.
-- Để trống thì vẫn dùng nội dung trong bản chụp. RLS và quyền theo bảng pif_dossiers sẵn có.
alter table public.pif_dossiers
  add column if not exists benefits_vi text check (char_length(benefits_vi) <= 1000),
  add column if not exists usage_vi    text check (char_length(usage_vi) <= 1000);
