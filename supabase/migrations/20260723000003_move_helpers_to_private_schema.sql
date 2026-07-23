-- Va WARN: cac ham SECURITY DEFINER trong schema public bi PostgREST expose
-- qua /rest/v1/rpc/<ten_ham>, cho phep authenticated user goi tu bat ky dau.
--
-- Cach xu ly: dời sang schema `private` (KHONG nam trong danh sach db.schemas
-- ma PostgREST expose). RLS policies va trigger van chay binh thuong vi
-- Postgres tham chieu ham qua OID, khong qua HTTP.

CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated;

-- 5 ham helper phan quyen ban dau
ALTER FUNCTION public.is_admin()                                            SET SCHEMA private;
ALTER FUNCTION public.is_company_admin()                                    SET SCHEMA private;
ALTER FUNCTION public.is_company_viewer()                                   SET SCHEMA private;
ALTER FUNCTION public.my_don_vi_id()                                        SET SCHEMA private;
ALTER FUNCTION public.can_self_update_checklist(public.bien_dong_luoi_dien) SET SCHEMA private;

-- Trigger function moi tao trong migration 20260723000001 co hardcode
-- public.is_company_admin() -> vet lai body de tro sang private.
CREATE OR REPLACE FUNCTION public.enforce_profile_update_privileges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public','pg_temp'
AS $$
BEGIN
  IF private.is_company_admin() THEN
    RETURN new;
  END IF;
  IF new.role IS DISTINCT FROM old.role THEN
    RAISE EXCEPTION 'Khong duoc phep thay doi role';
  END IF;
  IF new.don_vi_id IS DISTINCT FROM old.don_vi_id THEN
    RAISE EXCEPTION 'Khong duoc phep thay doi don_vi_id';
  END IF;
  IF new.id IS DISTINCT FROM old.id THEN
    RAISE EXCEPTION 'Khong duoc phep thay doi id';
  END IF;
  RETURN new;
END;
$$;

-- Chinh 2 trigger function cung phai roi khoi public de tranh WARN tuong tu
ALTER FUNCTION public.enforce_profile_update_privileges() SET SCHEMA private;
ALTER FUNCTION public.force_authenticated_user_metadata() SET SCHEMA private;

-- Drop + create lai trigger de reference ro rang qua schema private
DROP TRIGGER IF EXISTS trg_enforce_profile_update ON public.profiles;
CREATE TRIGGER trg_enforce_profile_update
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION private.enforce_profile_update_privileges();
