-- Va lo hong CRITICAL: admin don vi co the tu nang cap chinh minh (hoac user cung don vi)
-- thanh company_admin thong qua UPDATE profiles.role.
--
-- Cach xu ly:
--  1) Trigger BEFORE UPDATE tren public.profiles: neu caller khong phai company_admin
--     thi cam thay doi cac cot nhay cam (role, don_vi_id, id).
--  2) Tach policy UPDATE cu ("profiles: sua") thanh 2 policy ro rang, va them rang buoc
--     WITH CHECK cam admin don vi set role='company_admin' / 'company_viewer'.

CREATE OR REPLACE FUNCTION public.enforce_profile_update_privileges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public','pg_temp'
AS $$
BEGIN
  IF public.is_company_admin() THEN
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

DROP TRIGGER IF EXISTS trg_enforce_profile_update ON public.profiles;
CREATE TRIGGER trg_enforce_profile_update
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_update_privileges();

DROP POLICY IF EXISTS "profiles: sua" ON public.profiles;

CREATE POLICY "profiles: company_admin sua tat ca"
ON public.profiles FOR UPDATE TO authenticated
USING ( (SELECT public.is_company_admin()) )
WITH CHECK ( (SELECT public.is_company_admin()) );

CREATE POLICY "profiles: admin don vi sua han che"
ON public.profiles FOR UPDATE TO authenticated
USING (
  (SELECT public.is_admin())
  AND don_vi_id = (SELECT public.my_don_vi_id())
)
WITH CHECK (
  (SELECT public.is_admin())
  AND don_vi_id = (SELECT public.my_don_vi_id())
  AND role NOT IN ('company_admin','company_viewer')
);
