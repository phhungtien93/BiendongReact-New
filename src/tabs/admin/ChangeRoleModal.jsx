import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

// Modal doi vai tro (role) cho 1 user
export default function ChangeRoleModal({ user, onClose, onUpdated }) {
  const { showToast } = useToast();
  const [role, setRole] = useState(user.role);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && !busy) onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy || role === user.role) { onClose(); return; }
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ role }).eq('id', user.id);
    if (error) {
      showToast('Thất bại', 'Lỗi cập nhật quyền: ' + error.message, 'error');
      setBusy(false);
      return;
    }
    showToast('Thành công', `Đã đổi quyền của ${user.full_name} thành ${role}`, 'success');
    setBusy(false);
    onUpdated();
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md fade-in">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">
            <i className="fa-solid fa-user-pen text-blue-600 mr-2"></i>Đổi Quyền Tài Khoản
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm text-slate-600 mb-1">Tài khoản:</p>
          <p className="text-base font-bold text-slate-800 mb-4">{user.full_name}</p>

          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vai trò mới</label>
          <select value={role} onChange={e => setRole(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold mb-6">
            <option value="user">User (Được nhập liệu)</option>
            <option value="viewer">Viewer (Chỉ xem lịch sử)</option>
            <option value="admin">Admin (Toàn quyền trong đơn vị)</option>
          </select>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} disabled={busy}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 font-semibold text-sm">
              Hủy
            </button>
            <button type="submit" disabled={busy}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow text-sm disabled:opacity-60">
              {busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'CẬP NHẬT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
