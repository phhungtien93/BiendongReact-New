# Nhật ký Biến Động Lưới Điện

Ứng dụng theo dõi biến động lưới điện đa đơn vị cho ngành điện lực, xây dựng bằng **React + Vite + Supabase**.

## Kiến trúc

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth + Realtime + Edge Functions)
- **Multi-tenant**: 1 project Supabase phục vụ nhiều đơn vị (điện lực), phân quyền qua Row Level Security (RLS)

## Cài đặt

```bash
# 1. Cài package
npm install

# 2. Tạo file .env từ mẫu
cp .env.example .env

# 3. Sửa .env với thông tin Supabase của bạn
#    VITE_SUPABASE_URL=https://xxxxx.supabase.co
#    VITE_SUPABASE_ANON_KEY=eyJhbG...

# 4. Chạy dev server
npm run dev

# 5. Build production
npm run build
```

## Vai trò người dùng

| Vai trò | Phạm vi | Chức năng chính |
|---|---|---|
| `company_admin` | Toàn ngành | Quản lý đơn vị, danh mục, tài khoản cấp cao |
| `company_viewer` | Toàn ngành | Xem dashboard toàn ngành, xuất báo cáo Excel |
| `admin` | 1 đơn vị | Toàn quyền trong đơn vị: tạo user, sửa biến động |
| `user` | 1 đơn vị | Nhập biến động, tick tiến độ (PMIS/OMS/CMIS/Autocad) |
| `viewer` | 1 đơn vị | Chỉ xem dữ liệu đơn vị mình |

## Cấu trúc thư mục

```
src/
├── components/       # Component dùng chung
├── context/          # React Context (Auth, Toast)
├── hooks/            # Custom hooks
├── lib/              # Helper functions, Supabase client
├── tabs/             # Các tab chính của app
│   ├── input/        # Nhập biến động
│   ├── history/      # Lịch sử biến động
│   ├── admin/        # Quản trị đơn vị
│   ├── stats/        # Thống kê đơn vị
│   └── company/      # Dashboard cấp Công ty
```

## Ghi chú bảo mật

- **KHÔNG commit** file `.env` chứa URL/key thật của Supabase.
- Anon key có thể lộ ra client (bản chất là public), RLS mới là hàng rào bảo mật.
- Không commit file `.tar.gz` (bản đóng gói bàn giao).

## License

Nội bộ.
