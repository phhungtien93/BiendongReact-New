-- Va lo hong HIGH: bang don_vi truoc day cho USING true nen moi authenticated user
-- (ke ca vua signup chua co profile) deu doc duoc toan bo danh sach don vi noi bo.
-- Sua ve dung nguyen tac: cung don vi hoac cap cong ty moi thay.

DROP POLICY IF EXISTS "don_vi: xem" ON public.don_vi;

CREATE POLICY "don_vi: xem cung don vi hoac cong ty"
ON public.don_vi FOR SELECT TO authenticated
USING (
  (SELECT public.is_company_viewer())
  OR id = (SELECT public.my_don_vi_id())
);
