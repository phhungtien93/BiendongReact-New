# Tài liệu bàn giao — Ứng dụng Nhật ký Biến Động Lưới Điện

> Tài liệu này giúp người tiếp nhận **triển khai lại toàn bộ hệ thống trên một project Supabase mới** và hiểu mô hình bảo mật. Đã cập nhật đến 2026-07 (sau đợt rà soát & vá bảo mật).

---

## 1. Tổng quan

- **Frontend**: React 19 + Vite + Tailwind CSS. Chạy hoàn toàn ở client, gọi thẳng Supabase.
- **Backend**: Supabase (PostgreSQL + Auth + Realtime). **Không có server trung gian** → mọi bảo mật dữ liệu nằm ở **Row Level Security (RLS)** và **trigger** phía database.
- **Multi-tenant**: 1 project Supabase phục vụ nhiều đơn vị (điện lực). Phân tách dữ liệu theo `don_vi_id`.
- **Backup**: công cụ riêng chạy GitHub Actions 2h sáng mỗi ngày, xuất Excel lên Google Drive (xem mục 7).

### Nguyên tắc bảo mật cốt lõi
> **Anon key là công khai** (lộ ra client là bình thường). Bất kỳ ai mở F12 đều có thể gọi thẳng Supabase REST với dữ liệu tùy ý, bỏ qua toàn bộ frontend. **RLS + trigger phía server là hàng rào bảo mật DUY NHẤT.** Không bao giờ tin điều kiện lọc phía client.

---

## 2. Phân quyền người dùng

| Vai trò (`role`) | Phạm vi | Chức năng |
|---|---|---|
| `company_admin` | Toàn ngành (PCAG) | Toàn quyền: quản lý đơn vị, danh mục, mọi tài khoản, sửa role |
| `company_viewer` | Toàn ngành | Xem dashboard toàn ngành, xuất báo cáo |
| `admin` | 1 đơn vị | Toàn quyền trong đơn vị mình: tạo/sửa user (trừ role cấp công ty), sửa/xóa biến động |
| `user` | 1 đơn vị | Nhập biến động, tự tick tiến độ theo `nhiem_vu` (PMIS/OMS/CMIS/Autocad) |
| `viewer` | 1 đơn vị | Chỉ xem dữ liệu đơn vị mình |

`nhiem_vu` (chỉ với `user`): `PMIS` / `OMS` / `CMIS` / `Autocad` — quyết định user được tick ô checklist nào.

---

## 3. Mô hình bảo mật — 4 lớp

**Lớp 1 — RLS (phân quyền đọc/ghi theo đơn vị):** mọi bảng bật RLS, mỗi thao tác (SELECT/INSERT/UPDATE/DELETE) có policy riêng dựa trên hàm `private.my_don_vi_id()`, `private.is_admin()`, `private.is_company_admin()`...

**Lớp 2 — Trigger ép danh tính (chống giả mạo):**
- `trg_force_metadata_bien_dong`: khi thêm/sửa biến động, server **tự ghi đè** `don_vi_id`, `nguoi_nhap`, `thoi_gian_nhap`, và người/thời gian tick checklist theo **phiên đăng nhập thật**. Client gửi `nguoi_nhap='HACKER'` → bị ghi đè, vô hiệu.
- `trg_enforce_profile_update`: chặn `admin` đơn vị tự đổi `role`/`don_vi_id`/`id` (chỉ `company_admin` mới đổi được role).

**Lớp 3 — Hàm phân quyền đặt trong schema `private`:** các hàm `SECURITY DEFINER` không nằm ở schema `public` nên **PostgREST không expose** ra `/rest/v1/rpc/*`. Kẻ tấn công không gọi trực tiếp được, nhưng RLS nội bộ vẫn dùng được.

**Lớp 4 — Lọc dữ liệu phía frontend (`src/lib/security.js`):**
- `sanitizeHtml()` — chống **XSS** khi hiển thị `lich_su_sua` (whitelist tag, dùng DOMParser).
- `sanitizeExcelCell()` — chống **Excel Formula Injection** khi xuất báo cáo (prefix `'` cho cell bắt đầu bằng `= + - @`).

---

## 4. Triển khai trên project Supabase MỚI (từng bước)

### Bước 1 — Dựng database
1. Tạo project Supabase mới, ghi lại **Project URL** và **anon key** (Settings → API).
2. Vào **SQL Editor → New query**, dán toàn bộ `supabase/setup/00_full_setup.sql`, bấm **Run**.
3. Không báo lỗi = xong cấu trúc (bảng + RLS + trigger + realtime).

> File `00_full_setup.sql` là bản **hợp nhất, dựng từ số 0**. Các file trong `supabase/migrations/` chỉ là lịch sử bản vá của project cũ — **KHÔNG dùng cho project mới**.

### Bước 2 — Tạo `company_admin` đầu tiên (quan trọng)
Hệ thống **không tự tạo profile khi signup** (có chủ đích, chống tự cấp quyền). Nên tài khoản quản trị đầu tiên phải tạo tay:

1. **Authentication → Users → Add user** → tạo 1 user (email + mật khẩu). Copy **User UID**.
2. **SQL Editor**, chạy (SQL Editor chạy quyền cao nên bỏ qua RLS):
```sql
-- Tạo đơn vị cấp công ty
insert into public.don_vi (id, ten_day_du, la_cong_ty)
values ('PCAG', 'Công ty Điện lực ...', true);

-- Gắn user vừa tạo làm company_admin
insert into public.profiles (id, email, full_name, role, don_vi_id)
values ('<DÁN_USER_UID>', 'admin@congty.vn', 'Quản trị hệ thống', 'company_admin', 'PCAG');
```
3. Từ giờ, `company_admin` này đăng nhập vào app để tạo các đơn vị + tài khoản còn lại qua giao diện.

### Bước 3 — Cấu hình Auth (Dashboard → Authentication)
- **Providers → Email**: bật **Confirm email** (khuyến nghị) và/hoặc **tắt open signup** để người lạ không tự đăng ký. (Tài khoản không profile là vô hại — thấy 0 dữ liệu — nhưng vẫn nên đóng để tránh tài khoản rác.)
- **Leaked Password Protection**: tính năng trả phí (gói free không có) → bỏ qua có căn cứ.

### Bước 4 — Frontend
1. Sửa `.env` (tạo từ `.env.example`):
   ```
   VITE_SUPABASE_URL=https://<project-moi>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key project moi>
   ```
2. `npm install && npm run build` → deploy thư mục `dist/` lên hosting (Vercel/Netlify/máy chủ nội bộ).

### Bước 5 — Backup (tùy chọn, xem mục 7)
Chạy lại `backup-tool/01_tao_role_backup.sql` trên project mới + cập nhật secret `DATABASE_URL` trong repo backup.

---

## 5. Cấu trúc thư mục

```
src/
├── lib/
│   ├── supabase.js       # khởi tạo client (đọc VITE_SUPABASE_URL/ANON_KEY)
│   ├── security.js       # sanitizeHtml + sanitizeExcelCell (LỚP BẢO MẬT 4)
│   └── helpers.js        # định dạng ngày, escapeHtml
├── context/              # AuthContext (phiên đăng nhập), ToastContext
├── tabs/                 # input, history, admin, stats, company
└── components/           # NotificationBell (realtime), modal...

supabase/
├── setup/00_full_setup.sql   # ⭐ DỰNG DB TỪ SỐ 0 CHO PROJECT MỚI
└── migrations/               # lịch sử bản vá (chỉ để tham khảo)

docs/BAN_GIAO.md          # tài liệu này
```

---

## 6. Các bảng dữ liệu

| Bảng | Ý nghĩa | Ghi chú bảo mật |
|---|---|---|
| `don_vi` | Danh sách điện lực/công ty | SELECT: cùng đơn vị hoặc cấp công ty |
| `profiles` | Hồ sơ user (gắn `auth.users`) | Không có policy DELETE; role bị trigger khóa |
| `dm_thiet_bi` | Danh mục thiết bị (chung) | SELECT: chỉ user đã có profile |
| `dm_tuyen` | Danh mục tuyến theo đơn vị | |
| `bien_dong_luoi_dien` | **Bảng dữ liệu chính** | Trigger ép danh tính; user chỉ tick đúng 1 ô đúng nhiệm vụ |
| `thong_bao` | Thông báo | INSERT chỉ gửi cho người **cùng đơn vị** |

---

## 7. Công cụ backup tự động

Gói riêng (`backup-tool/`, ngoài repo này). Chạy GitHub Actions 2h sáng, xuất Excel → Google Drive.

- **Role chỉ-đọc `backup_reader`**: chỉ SELECT `bien_dong_luoi_dien` + `don_vi`, không đọc `profiles`/`auth`. Key lộ chỉ mất dữ liệu kỹ thuật.
- **Đã vá**: `sanitizeCell()` chống Excel Formula Injection + bật xác minh TLS (`rejectUnauthorized: true`).
- Setup chi tiết trong `HUONG_DAN_SETUP.md` của gói backup.
- **Khuyến nghị vận hành**: rotate mật khẩu `backup_reader` định kỳ.

---

## 8. Checklist go-live

- [ ] Chạy `00_full_setup.sql` trên project mới (không lỗi)
- [ ] Tạo `company_admin` đầu tiên (mục 4 bước 2)
- [ ] Đóng open signup / bật email confirm
- [ ] `.env` frontend trỏ đúng project mới
- [ ] Build + deploy frontend
- [ ] Đăng nhập thử company_admin → tạo 1 đơn vị + 1 user để kiểm tra
- [ ] (Tùy chọn) Cấu hình backup cho project mới
- [ ] (Tùy chọn) Thêm error monitoring (Sentry)

### Kiểm tra bảo mật sau khi dựng (chạy trong SQL Editor)
```sql
-- Phải thấy đủ 6 bảng, rls_on = true
select relname, relrowsecurity from pg_class
where relnamespace='public'::regnamespace and relkind='r' order by relname;

-- Phải thấy 5 hàm phân quyền nằm trong schema 'private' (KHÔNG phải public)
select n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where p.proname in ('is_admin','is_company_admin','is_company_viewer','my_don_vi_id','can_self_update_checklist');
```

---

## 9. Lịch sử rà soát bảo mật (đã xử lý)

Các lỗ hổng đã phát hiện & vá trong đợt pentest (đều đã kiểm chứng bằng PoC):

| Lỗ hổng | Mức | Xử lý |
|---|---|---|
| `admin` đơn vị tự nâng thành `company_admin` qua `profiles.role` | 🔴 Critical | Trigger + policy `WITH CHECK` |
| Phishing/spam cross-tenant qua `thong_bao` | 🔴 High | Policy INSERT ràng buộc cùng đơn vị |
| Rò rỉ `don_vi`/`dm_thiet_bi` cho mọi tài khoản | 🟠 Medium | Siết policy SELECT |
| 5 hàm `SECURITY DEFINER` lộ qua REST API | 🟡 Warn | Dời sang schema `private` |
| XSS qua `lich_su_sua` | 🔴 High | `sanitizeHtml` khi render |
| Excel Formula Injection (app + backup tool) | 🟠 Medium | `sanitizeExcelCell` / `sanitizeCell` |

**Không phát hiện**: SQL Injection (dùng Supabase builder API), CSRF (JWT header, không dùng cookie session).

Tất cả điều trên đã bao gồm sẵn trong `00_full_setup.sql` và mã frontend hiện tại — project mới dựng theo tài liệu này là đã có đầy đủ.
