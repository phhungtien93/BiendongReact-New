import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      await login(email, password);
    } catch (err) {
      setErrorMsg(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-100 flex items-center justify-center z-50 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-200">
        <div className="flex justify-center mb-6 text-blue-600">
          <i className="fa-solid fa-bolt text-5xl"></i>
        </div>
        <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">Biến Động Lưới Điện</h2>
        <p className="text-center text-slate-500 mb-6 text-sm">Đăng nhập để tiếp tục</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email</label>
            <div className="relative">
              <i className="fa-solid fa-envelope absolute left-3 top-3.5 text-slate-400"></i>
              <input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                placeholder="email"
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mật khẩu</label>
            <div className="relative">
              <i className="fa-solid fa-lock absolute left-3 top-3.5 text-slate-400"></i>
              <input
                type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-md hover:shadow-lg transition-all transform active:scale-95 disabled:opacity-60"
          >
            {loading ? <i className="fa-solid fa-spinner fa-spin"></i> : 'ĐĂNG NHẬP'}
          </button>
        </form>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-lg text-sm text-center bg-red-100 text-red-700">
            {errorMsg}
          </div>
        )}
      </div>
    </div>
  );
}
