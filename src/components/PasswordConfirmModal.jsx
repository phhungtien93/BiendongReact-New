import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

// Modal yêu cầu nhập lại mật khẩu để xác nhận thao tác nhạy cảm
// Dùng cho: tick checklist tiến độ (giống app HTML gốc)
export default function PasswordConfirmModal({ open, title, actionLabel, onClose, onConfirm }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setPassword('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    try {
      // Xác thực bằng mật khẩu (giống app HTML gốc)
      const { error } = await supabase.auth.signInWithPassword({
        email: user.email,
        password
      });
      if (error) {
        showToast('Từ chối', 'Mật khẩu không chính xác', 'error');
        setLoading(false);
        return;
      }
      await onConfirm();
      onClose();
    } catch (err) {
      showToast('Lỗi', err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md fade-in">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">
            <i className="fa-solid fa-lock text-blue-600 mr-2"></i>
            Xác nhận thao tác
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm text-slate-600 mb-1">Bạn sắp thực hiện:</p>
          <p className="text-base font-bold text-blue-700 mb-4">{title}</p>
          <p className="text-xs text-slate-500 mb-4">
            Vui lòng nhập lại mật khẩu để xác nhận (bảo mật 2 lớp).
          </p>
          <div className="relative mb-4">
            <i className="fa-solid fa-key absolute left-3 top-3.5 text-slate-400"></i>
            <input
              ref={inputRef}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Mật khẩu của bạn"
              className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 font-semibold text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading || !password}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow text-sm disabled:opacity-60"
            >
              {loading ? <i className="fa-solid fa-spinner fa-spin"></i> : (actionLabel || 'XÁC NHẬN')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
