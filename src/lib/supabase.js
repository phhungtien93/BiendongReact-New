import { createClient } from '@supabase/supabase-js';

// Cấu hình Supabase - đọc từ biến môi trường (.env)
// Khi chuyển sang server nội bộ, chỉ cần đổi 2 giá trị này trong file .env
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
