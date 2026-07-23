import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from '../context/ToastContext';

// Modal đổi mật khẩu — người dùng tự đổi mật khẩu cho chính họ (giữ 100% giao diện app HTML gốc)
export default function ChangePasswordModal({ open, onClose }) {
  const { showToast } = useToast();
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setNewPwd('');
      setConfirmPwd('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && !busy) onClose(); }
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, busy]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;

    if (newPwd !== confirmPwd) {
      showToast('Thất bại', 'Mật khẩu xác nhận không khớp.', 'error');
      return;
    }
    if (newPwd.length < 6) {
      showToast('Thất bại', 'Mật khẩu tối thiểu 6 ký tự.', 'error');
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    if (error) {
      showToast('Thất bại', 'Lỗi đổi mật khẩu: ' + error.message, 'error');
      setBusy(false);
      return;
    }
    showToast('Thành công', 'Đã đổi mật khẩu. Lần đăng nhập tiếp theo dùng mật khẩu mới.', 'success');
    setBusy(false);
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm fade-in">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">
            <i className="fa-solid fa-key text-blue-600 mr-2"></i>Đổi Mật Khẩu
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mật khẩu mới</label>
              <input
                ref={inputRef}
                type="password" required minLength={6}
                value={newPwd} onChange={e => setNewPwd(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Xác nhận mật khẩu mới</label>
              <input
                type="password" required minLength={6}
                value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 font-semibold transition-colors text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={busy || !newPwd || !confirmPwd}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow transition-colors text-sm flex items-center gap-2 disabled:opacity-60"
            >
              {busy
                ? <><i className="fa-solid fa-spinner fa-spin"></i> Đang lưu...</>
                : <><i className="fa-solid fa-check"></i> CẬP NHẬT</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
