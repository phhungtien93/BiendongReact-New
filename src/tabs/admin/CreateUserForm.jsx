import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

// Form tao tai khoan moi trong don vi (goi Edge Function 'create-user')
export default function CreateUserForm({ onCreated }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'user' });
  const [busy, setBusy] = useState(false);

  function upd(f, v) { setForm(s => ({ ...s, [f]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      // Lay access token cua admin hien tai de goi Edge Function
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');

      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-user`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(form),
      });
      const result = await resp.json();
      if (!resp.ok || result.error) {
        throw new Error(result.error || `Lỗi máy chủ (${resp.status})`);
      }
      showToast('Thành công', `Đã tạo tài khoản ${form.email} (${form.role})`, 'success');
      setForm({ full_name: '', email: '', password: '', role: 'user' });
      onCreated && onCreated();
    } catch (err) {
      showToast('Thất bại', err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 h-fit">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
        <h3 className="font-bold text-slate-800">
          <i className="fa-solid fa-user-plus text-blue-600 mr-2"></i>Tạo Tài Khoản Mới
        </h3>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Họ và Tên</label>
          <input type="text" required placeholder="Nguyễn Văn A"
            value={form.full_name} onChange={e => upd('full_name', e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email Đăng Nhập</label>
          <input type="email" required placeholder="email@dienluc.vn"
            value={form.email} onChange={e => upd('email', e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mật Khẩu</label>
          <input type="password" required minLength={6} placeholder="Tối thiểu 6 ký tự"
            value={form.password} onChange={e => upd('password', e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Phân Quyền (Role)</label>
          <select value={form.role} onChange={e => upd('role', e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold">
            <option value="user">User (Được nhập liệu)</option>
            <option value="viewer">Viewer (Chỉ xem lịch sử)</option>
            <option value="admin">Admin (Toàn quyền trong đơn vị)</option>
          </select>
        </div>
        <button type="submit" disabled={busy}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow transition-all mt-4 disabled:opacity-60">
          {busy ? <><i className="fa-solid fa-spinner fa-spin"></i> Đang tạo...</> : 'TẠO TÀI KHOẢN'}
        </button>
        <p className="text-[10px] text-slate-400 text-center mt-2 italic">
          *Tài khoản được tạo không cần xác thực email. Người dùng đăng nhập ngay.
        </p>
      </form>
    </div>
  );
}
