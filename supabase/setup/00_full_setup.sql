-- =====================================================================
-- 00_full_setup.sql — DUNG DE DUNG TOAN BO DATABASE TREN 1 PROJECT MOI
--
-- Script nay tao tu SO 0: bang + index + ham phan quyen + trigger + RLS
-- (da bao gom TAT CA ban va bao mat den 2026-07). Chay 1 lan la xong phan DB.
--
-- CACH CHAY:
--   Supabase Dashboard cua project MOI > SQL Editor > New query >
--   dan toan bo file nay > Run. Khong loi la thanh cong.
--
-- LUU Y: file nay chi tao CAU TRUC. Du lieu (don vi, tai khoan) tao sau
--        qua giao dien app (company_admin tao don vi + user).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. SCHEMA private: chua cac ham phan quyen. Dat ngoai schema public de
--    PostgREST KHONG expose chung qua /rest/v1/rpc/* (chong lo API).
--    Cac RLS policy van goi duoc vi Postgres tham chieu ham noi bo.
-- ---------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- 1. BANG
-- ---------------------------------------------------------------------

-- 1.1 don_vi: danh sach dien luc / cong ty
create table public.don_vi (
  id          text primary key,
  ten_day_du  text not null,
  ma_quan_ly  text unique,
  la_cong_ty  boolean not null default false,
  created_at  timestamptz not null default now()
);
comment on table public.don_vi is 'Danh sach cac dien luc va cong ty. id la viet tat (CP, LX, PCAG...)';
comment on column public.don_vi.la_cong_ty is 'true = don vi cap cong ty (PCAG), duoc phep xem toan nganh';

-- 1.2 profiles: ho so nguoi dung, gan voi auth.users
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text default 'user'
             check (role = any (array['user','viewer','admin','company_viewer','company_admin'])),
  nhiem_vu   text
             check (nhiem_vu is null or nhiem_vu = any (array['PMIS','OMS','CMIS','Autocad'])),
  don_vi_id  text not null references public.don_vi(id)
);
comment on column public.profiles.role is 'user/viewer/admin: cap don vi. company_viewer/company_admin: cap cong ty (PCAG)';
comment on column public.profiles.don_vi_id is 'Nhan vien PCAG co don_vi_id = PCAG';

-- 1.3 dm_thiet_bi: danh muc thiet bi (dung chung toan nganh)
create table public.dm_thiet_bi (
  id           bigserial primary key,
  ten_thiet_bi text not null unique,
  mo_ta        text
);

-- 1.4 dm_tuyen: danh muc tuyen theo don vi
create table public.dm_tuyen (
  id        bigserial primary key,
  don_vi_id text not null references public.don_vi(id),
  ten_tuyen text not null,
  mo_ta     text,
  unique (don_vi_id, ten_tuyen)
);

-- 1.5 bien_dong_luoi_dien: bang du lieu chinh
create table public.bien_dong_luoi_dien (
  id               bigserial primary key,
  don_vi_id        text not null references public.don_vi(id),
  created_at       timestamptz not null default timezone('utc', now()),
  ngay_bien_dong   date not null,
  vi_tri_tru       text not null,
  tuyen            text not null,
  thiet_bi         text not null,
  nguyen_nhan      text,
  trang_thai       text,
  pha              text,
  tai_san          text,
  don_vi_thuc_hien text,
  ghi_chu          text,
  nguoi_nhap       text,
  thoi_gian_nhap   timestamptz,
  chk_pmis         boolean, chk_pmis_user    text, chk_pmis_time    timestamptz,
  chk_oms          boolean, chk_oms_user     text, chk_oms_time     timestamptz,
  chk_cmis         boolean, chk_cmis_user    text, chk_cmis_time    timestamptz,
  chk_autocad      boolean, chk_autocad_user text, chk_autocad_time timestamptz,
  lich_su_sua      text
);

-- 1.6 thong_bao: thong bao gui toi nguoi dung
create table public.thong_bao (
  id            uuid primary key default gen_random_uuid(),
  don_vi_id     text not null references public.don_vi(id),
  nguoi_nhan_id uuid references auth.users(id) on delete cascade,
  nguoi_nhan    text not null,
  noi_dung      text not null,
  id_bien_dong  bigint references public.bien_dong_luoi_dien(id) on delete cascade,
  da_doc        boolean default false,
  created_at    timestamptz default now()
);

-- ---------------------------------------------------------------------
-- 2. INDEX (khoa ngoai + truy van hay dung)
-- ---------------------------------------------------------------------
create index idx_profiles_don_vi   on public.profiles(don_vi_id);
create index idx_dm_tuyen_don_vi   on public.dm_tuyen(don_vi_id);
create index idx_bd_don_vi         on public.bien_dong_luoi_dien(don_vi_id);
create index idx_bd_created        on public.bien_dong_luoi_dien(created_at desc);
create index idx_bd_don_vi_ngay    on public.bien_dong_luoi_dien(don_vi_id, ngay_bien_dong desc);
create index idx_tb_don_vi         on public.thong_bao(don_vi_id);
create index idx_tb_nguoi_nhan_id  on public.thong_bao(nguoi_nhan_id);

-- ---------------------------------------------------------------------
-- 3. HAM PHAN QUYEN (private, SECURITY DEFINER de doc profiles bo qua RLS)
-- ---------------------------------------------------------------------
create or replace function private.is_admin()
returns boolean language sql stable security definer
set search_path = 'public','pg_temp'
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $$;

create or replace function private.is_company_admin()
returns boolean language sql stable security definer
set search_path = 'public','pg_temp'
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'company_admin'); $$;

create or replace function private.is_company_viewer()
returns boolean language sql stable security definer
set search_path = 'public','pg_temp'
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('company_viewer','company_admin')); $$;

create or replace function private.my_don_vi_id()
returns text language sql stable security definer
set search_path = 'public','pg_temp'
as $$ select don_vi_id from public.profiles where id = auth.uid(); $$;

-- Kiem tra 1 user thuong co duoc tu tick DUNG 1 o checklist theo nhiem_vu,
-- va KHONG duoc sua bat ky truong nao khac cua ban ghi.
create or replace function private.can_self_update_checklist(new_row public.bien_dong_luoi_dien)
returns boolean language plpgsql stable security definer
set search_path = 'public','pg_temp'
as $$
declare
  old_row public.bien_dong_luoi_dien;
  my_profile record;
  core_unchanged boolean;
  pmis_ok boolean; oms_ok boolean; cmis_ok boolean; autocad_ok boolean;
  toggled_count int := 0;
begin
  select * into old_row from public.bien_dong_luoi_dien where id = new_row.id;
  if old_row is null then return false; end if;
  if old_row.don_vi_id <> new_row.don_vi_id then return false; end if; -- khong cheo don vi

  select role, nhiem_vu, full_name, don_vi_id into my_profile
  from public.profiles where id = auth.uid();
  if my_profile is null then return false; end if;
  if my_profile.don_vi_id <> old_row.don_vi_id then return false; end if;

  core_unchanged := (
    old_row.ngay_bien_dong   is not distinct from new_row.ngay_bien_dong and
    old_row.tuyen            is not distinct from new_row.tuyen and
    old_row.vi_tri_tru       is not distinct from new_row.vi_tri_tru and
    old_row.thiet_bi         is not distinct from new_row.thiet_bi and
    old_row.trang_thai       is not distinct from new_row.trang_thai and
    old_row.pha              is not distinct from new_row.pha and
    old_row.tai_san          is not distinct from new_row.tai_san and
    old_row.nguyen_nhan      is not distinct from new_row.nguyen_nhan and
    old_row.don_vi_thuc_hien is not distinct from new_row.don_vi_thuc_hien and
    old_row.ghi_chu          is not distinct from new_row.ghi_chu and
    old_row.nguoi_nhap       is not distinct from new_row.nguoi_nhap and
    old_row.thoi_gian_nhap   is not distinct from new_row.thoi_gian_nhap and
    old_row.lich_su_sua      is not distinct from new_row.lich_su_sua
  );
  if not core_unchanged then return false; end if;

  if old_row.chk_pmis is not distinct from new_row.chk_pmis
     and old_row.chk_pmis_user is not distinct from new_row.chk_pmis_user
     and old_row.chk_pmis_time is not distinct from new_row.chk_pmis_time then
    pmis_ok := true;
  elsif coalesce(old_row.chk_pmis,false) = false and new_row.chk_pmis = true and my_profile.nhiem_vu = 'PMIS' then
    pmis_ok := true; toggled_count := toggled_count + 1;
  else pmis_ok := false; end if;

  if old_row.chk_cmis is not distinct from new_row.chk_cmis
     and old_row.chk_cmis_user is not distinct from new_row.chk_cmis_user
     and old_row.chk_cmis_time is not distinct from new_row.chk_cmis_time then
    cmis_ok := true;
  elsif coalesce(old_row.chk_cmis,false) = false and new_row.chk_cmis = true and my_profile.nhiem_vu = 'CMIS' then
    cmis_ok := true; toggled_count := toggled_count + 1;
  else cmis_ok := false; end if;

  if old_row.chk_autocad is not distinct from new_row.chk_autocad
     and old_row.chk_autocad_user is not distinct from new_row.chk_autocad_user
     and old_row.chk_autocad_time is not distinct from new_row.chk_autocad_time then
    autocad_ok := true;
  elsif coalesce(old_row.chk_autocad,false) = false and new_row.chk_autocad = true and my_profile.nhiem_vu = 'Autocad' then
    autocad_ok := true; toggled_count := toggled_count + 1;
  else autocad_ok := false; end if;

  if old_row.chk_oms is not distinct from new_row.chk_oms
     and old_row.chk_oms_user is not distinct from new_row.chk_oms_user
     and old_row.chk_oms_time is not distinct from new_row.chk_oms_time then
    oms_ok := true;
  elsif coalesce(old_row.chk_oms,false) = false and new_row.chk_oms = true and old_row.nguoi_nhap = my_profile.full_name then
    oms_ok := true; toggled_count := toggled_count + 1;
  else oms_ok := false; end if;

  return pmis_ok and cmis_ok and autocad_ok and oms_ok and toggled_count = 1;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. TRIGGER: server tu ep danh tinh + thoi gian, vo hieu hoa gia mao
-- ---------------------------------------------------------------------

-- 4.1 Ep metadata khi INSERT/UPDATE bien_dong (nguoi_nhap, thoi_gian, checklist)
create or replace function private.force_authenticated_user_metadata()
returns trigger language plpgsql security definer
set search_path = 'public','pg_temp'
as $$
declare
  my_full_name text;
  my_don_vi text;
begin
  select full_name, don_vi_id into my_full_name, my_don_vi
  from public.profiles where id = auth.uid();

  if my_full_name is null or my_don_vi is null then
    raise exception 'Khong xac dinh duoc nguoi dung hoac don vi (auth.uid=%)', auth.uid();
  end if;

  if TG_OP = 'INSERT' then
    new.don_vi_id := my_don_vi;               -- ep don vi = don vi nguoi tao
    new.nguoi_nhap := my_full_name;
    new.thoi_gian_nhap := now();
    new.chk_pmis := false;    new.chk_pmis_user := null;    new.chk_pmis_time := null;
    new.chk_oms := false;     new.chk_oms_user := null;     new.chk_oms_time := null;
    new.chk_cmis := false;    new.chk_cmis_user := null;    new.chk_cmis_time := null;
    new.chk_autocad := false; new.chk_autocad_user := null; new.chk_autocad_time := null;
    new.lich_su_sua := null;
    return new;
  end if;

  if TG_OP = 'UPDATE' then
    new.don_vi_id := old.don_vi_id;           -- cot dinh danh khong duoc doi
    new.nguoi_nhap := old.nguoi_nhap;
    new.thoi_gian_nhap := old.thoi_gian_nhap;

    if old.chk_pmis is distinct from new.chk_pmis then
      if new.chk_pmis then new.chk_pmis_user := my_full_name; new.chk_pmis_time := now();
      else new.chk_pmis_user := null; new.chk_pmis_time := null; end if;
    else new.chk_pmis_user := old.chk_pmis_user; new.chk_pmis_time := old.chk_pmis_time; end if;

    if old.chk_oms is distinct from new.chk_oms then
      if new.chk_oms then new.chk_oms_user := my_full_name; new.chk_oms_time := now();
      else new.chk_oms_user := null; new.chk_oms_time := null; end if;
    else new.chk_oms_user := old.chk_oms_user; new.chk_oms_time := old.chk_oms_time; end if;

    if old.chk_cmis is distinct from new.chk_cmis then
      if new.chk_cmis then new.chk_cmis_user := my_full_name; new.chk_cmis_time := now();
      else new.chk_cmis_user := null; new.chk_cmis_time := null; end if;
    else new.chk_cmis_user := old.chk_cmis_user; new.chk_cmis_time := old.chk_cmis_time; end if;

    if old.chk_autocad is distinct from new.chk_autocad then
      if new.chk_autocad then new.chk_autocad_user := my_full_name; new.chk_autocad_time := now();
      else new.chk_autocad_user := null; new.chk_autocad_time := null; end if;
    else new.chk_autocad_user := old.chk_autocad_user; new.chk_autocad_time := old.chk_autocad_time; end if;

    return new;
  end if;
  return new;
end;
$$;

create trigger trg_force_metadata_bien_dong
before insert or update on public.bien_dong_luoi_dien
for each row execute function private.force_authenticated_user_metadata();

-- 4.2 Chan admin don vi tu doi role/don_vi_id/id (chi company_admin duoc doi)
create or replace function private.enforce_profile_update_privileges()
returns trigger language plpgsql security definer
set search_path = 'public','pg_temp'
as $$
begin
  if private.is_company_admin() then
    return new;
  end if;
  if new.role is distinct from old.role then
    raise exception 'Khong duoc phep thay doi role';
  end if;
  if new.don_vi_id is distinct from old.don_vi_id then
    raise exception 'Khong duoc phep thay doi don_vi_id';
  end if;
  if new.id is distinct from old.id then
    raise exception 'Khong duoc phep thay doi id';
  end if;
  return new;
end;
$$;

create trigger trg_enforce_profile_update
before update on public.profiles
for each row execute function private.enforce_profile_update_privileges();

-- ---------------------------------------------------------------------
-- 5. GRANT: authenticated + service_role thao tac DML; anon KHONG co gi.
--    (RLS ben duoi moi la hang rao thuc su phan quyen theo don vi.)
-- ---------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 6. BAT RLS tren toan bo bang
-- ---------------------------------------------------------------------
alter table public.don_vi              enable row level security;
alter table public.profiles            enable row level security;
alter table public.dm_thiet_bi         enable row level security;
alter table public.dm_tuyen            enable row level security;
alter table public.bien_dong_luoi_dien enable row level security;
alter table public.thong_bao           enable row level security;

-- ---------------------------------------------------------------------
-- 7. POLICY (tat ca cho role authenticated)
-- ---------------------------------------------------------------------

-- 7.1 don_vi
create policy "don_vi: xem cung don vi hoac cong ty" on public.don_vi
  for select to authenticated
  using ((select private.is_company_viewer()) or id = (select private.my_don_vi_id()));
create policy "don_vi: sua boi company_admin" on public.don_vi
  for all to authenticated
  using (private.is_company_admin()) with check (private.is_company_admin());

-- 7.2 profiles
create policy "profiles: xem cung don vi hoac cong ty" on public.profiles
  for select to authenticated
  using (private.is_company_viewer() or don_vi_id = private.my_don_vi_id());
create policy "profiles: tao boi company_admin" on public.profiles
  for insert to authenticated
  with check (private.is_company_admin());
create policy "profiles: company_admin sua tat ca" on public.profiles
  for update to authenticated
  using ((select private.is_company_admin())) with check ((select private.is_company_admin()));
create policy "profiles: admin don vi sua han che" on public.profiles
  for update to authenticated
  using ((select private.is_admin()) and don_vi_id = (select private.my_don_vi_id()))
  with check (
    (select private.is_admin()) and don_vi_id = (select private.my_don_vi_id())
    and role not in ('company_admin','company_viewer')   -- admin don vi KHONG cap quyen cong ty
  );
-- Luu y: KHONG co policy DELETE tren profiles -> khong ai xoa ho so qua API.

-- 7.3 dm_thiet_bi
create policy "dm_thiet_bi: xem boi user co profile" on public.dm_thiet_bi
  for select to authenticated
  using ((select private.my_don_vi_id()) is not null);
create policy "dm_thiet_bi: sua boi company_admin" on public.dm_thiet_bi
  for all to authenticated
  using (private.is_company_admin()) with check (private.is_company_admin());

-- 7.4 dm_tuyen
create policy "dm_tuyen: xem cung don vi hoac cong ty" on public.dm_tuyen
  for select to authenticated
  using (private.is_company_viewer() or don_vi_id = private.my_don_vi_id());
create policy "dm_tuyen: sua boi admin don vi hoac company_admin" on public.dm_tuyen
  for all to authenticated
  using (private.is_company_admin() or (private.is_admin() and don_vi_id = private.my_don_vi_id()))
  with check (private.is_company_admin() or (private.is_admin() and don_vi_id = private.my_don_vi_id()));

-- 7.5 bien_dong_luoi_dien
create policy "bien_dong: xem cung don vi hoac cong ty" on public.bien_dong_luoi_dien
  for select to authenticated
  using (private.is_company_viewer() or don_vi_id = private.my_don_vi_id());
create policy "bien_dong: them boi user/admin don vi" on public.bien_dong_luoi_dien
  for insert to authenticated
  with check (
    coalesce((select role from public.profiles where id = auth.uid()), 'user') = any (array['user','admin'])
  );
create policy "bien_dong: sua" on public.bien_dong_luoi_dien
  for update to authenticated
  using (don_vi_id = private.my_don_vi_id())
  with check (
    don_vi_id = private.my_don_vi_id()
    and (private.is_admin() or private.can_self_update_checklist(bien_dong_luoi_dien.*))
  );
create policy "bien_dong: xoa boi admin don vi" on public.bien_dong_luoi_dien
  for delete to authenticated
  using (private.is_admin() and don_vi_id = private.my_don_vi_id());

-- 7.6 thong_bao
create policy "thong_bao: xem cua chinh minh" on public.thong_bao
  for select to authenticated
  using (nguoi_nhan_id = auth.uid());
create policy "thong_bao: tao cho nguoi cung don vi" on public.thong_bao
  for insert to authenticated
  with check (
    don_vi_id = (select private.my_don_vi_id())
    and exists (
      select 1 from public.profiles p
      where p.id = thong_bao.nguoi_nhan_id
        and p.don_vi_id = (select private.my_don_vi_id())
    )
  );
create policy "thong_bao: sua cua minh" on public.thong_bao
  for update to authenticated
  using (nguoi_nhan_id = auth.uid()) with check (nguoi_nhan_id = auth.uid());
create policy "thong_bao: xoa cua chinh minh" on public.thong_bao
  for delete to authenticated
  using (nguoi_nhan_id = auth.uid());

-- ---------------------------------------------------------------------
-- 8. REALTIME: bat cho 2 bang app lang nghe truc tiep
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.bien_dong_luoi_dien;
alter publication supabase_realtime add table public.thong_bao;

-- =====================================================================
-- XONG PHAN DB. Buoc tiep theo (xem docs/BAN_GIAO.md):
--   - Cau hinh Auth (dong open signup / bat email confirm)
--   - Tao company_admin dau tien (chay tay 1 lenh, xem BAN_GIAO.md muc 4)
--   - Doi .env frontend sang URL + anon key cua project moi
-- =====================================================================
