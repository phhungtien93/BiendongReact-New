-- Va lo hong thu 2 (sau audit F12):
--
-- 1) thong_bao INSERT truoc day chi kiem tra don_vi_id = my_don_vi_id() ma
--    KHONG rang buoc nguoi_nhan_id -> attacker vao console F12 goi REST:
--        POST /rest/v1/thong_bao
--        body: {don_vi_id:"AC", nguoi_nhan_id:"<uuid_bat_ky>", noi_dung:"phishing..."}
--    -> gui phishing/spam toi nguoi dung o bat ky don vi nao.
--    PoC da xac nhan gui thanh cong tu user_AC toi admin_LX.
--    Vá: yeu cau nguoi_nhan_id la thanh vien cung don vi voi sender.
--
-- 2) dm_thiet_bi truoc day USING true -> user vua sign up chua co profile
--    van xem duoc toan bo danh muc thiet bi (info leak nho).
--    Vá: yeu cau caller co profile trong 1 don vi cu the.

DROP POLICY IF EXISTS "thong_bao: tao trong don vi" ON public.thong_bao;

CREATE POLICY "thong_bao: tao cho nguoi cung don vi"
ON public.thong_bao FOR INSERT TO authenticated
WITH CHECK (
  don_vi_id = (SELECT private.my_don_vi_id())
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = thong_bao.nguoi_nhan_id
      AND p.don_vi_id = (SELECT private.my_don_vi_id())
  )
);

DROP POLICY IF EXISTS "dm_thiet_bi: xem" ON public.dm_thiet_bi;

CREATE POLICY "dm_thiet_bi: xem boi user co profile"
ON public.dm_thiet_bi FOR SELECT TO authenticated
USING ( (SELECT private.my_don_vi_id()) IS NOT NULL );
