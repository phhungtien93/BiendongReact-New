import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

// Mau cho tung nhiem_vu (giu 100% app HTML goc)
const NHIEM_VU_COLORS = {
  PMIS:    'text-blue-700 bg-blue-50 border-blue-200',
  CMIS:    'text-purple-700 bg-purple-50 border-purple-200',
  Autocad: 'text-red-700 bg-red-50 border-red-200',
  OMS:     'text-green-700 bg-green-50 border-green-200',
  '':      'text-slate-500 bg-white border-slate-300',
};

const ROLE_COLORS = {
  admin:  'bg-purple-50 text-purple-700 border-purple-200',
  viewer: 'bg-slate-100 text-slate-600 border-slate-200',
  user:   'bg-green-50 text-green-700 border-green-200',
};

export default function UserTable({ users, onReload, onOpenChangeRole }) {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  // Kiem tra "ghe doc quyen" - 1 don vi chi 1 nguoi giu PMIS/CMIS/Autocad
  const takenPMIS    = users.some(u => u.nhiem_vu === 'PMIS');
  const takenCMIS    = users.some(u => u.nhiem_vu === 'CMIS');
  const takenAutocad = users.some(u => u.nhiem_vu === 'Autocad');

  function buildNhiemVuOptions(current) {
    const opts = [
      { value: '',        label: '-- Trống --' },
      { value: 'OMS',     label: 'OMS (Trực ban)' },
    ];
    // Chi hien PMIS/CMIS/Autocad neu ghe trong HOAC chinh nguoi nay dang giu
    if (current === 'PMIS'    || !takenPMIS)    opts.push({ value: 'PMIS',    label: 'PMIS' });
    if (current === 'CMIS'    || !takenCMIS)    opts.push({ value: 'CMIS',    label: 'CMIS' });
    if (current === 'Autocad' || !takenAutocad) opts.push({ value: 'Autocad', label: 'Autocad' });
    return opts;
  }

  async function handleChangeNhiemVu(userId, newVal) {
    const { error } = await supabase
      .from('profiles')
      .update({ nhiem_vu: newVal || null })
      .eq('id', userId);
    if (error) {
      showToast('Thất bại', 'Lỗi phân công: ' + error.message, 'error');
    } else {
      showToast('Thành công', 'Đã lưu phân công nhiệm vụ', 'success');
    }
    onReload();
  }

  return (
    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
        <h3 className="font-bold text-slate-800">
          <i className="fa-solid fa-list text-blue-600 mr-2"></i>Danh Sách Tài Khoản
        </h3>
        <button onClick={onReload}
          className="text-xs bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded transition-colors">
          <i className="fa-solid fa-rotate mr-1"></i> Làm mới
        </button>
      </div>
      <div className="overflow-x-auto overflow-y-auto max-h-[500px]">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase bg-white sticky top-0 border-b shadow-sm">
            <tr>
              <th className="px-6 py-3">Họ và Tên</th>
              <th className="px-6 py-3">Email</th>
              <th className="px-6 py-3">Quyền (Role)</th>
              <th className="px-6 py-3 text-center">Phân công</th>
              <th className="px-6 py-3 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-400">Chưa có tài khoản nào</td></tr>
            ) : users.map(u => {
              const cur = u.nhiem_vu || '';
              const color = NHIEM_VU_COLORS[cur] || NHIEM_VU_COLORS[''];
              const isMe = u.id === currentUser.id;
              return (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-800">{u.full_name}</td>
                  <td className="px-6 py-4 text-slate-600">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-full border ${ROLE_COLORS[u.role] || ROLE_COLORS.user}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <select
                      value={cur}
                      onChange={(e) => handleChangeNhiemVu(u.id, e.target.value)}
                      className={`p-1.5 border rounded text-[11px] font-bold uppercase outline-none focus:ring-1 focus:ring-blue-500 w-full max-w-[130px] transition-colors cursor-pointer ${color}`}
                    >
                      {buildNhiemVuOptions(cur).map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4 text-right text-xs text-slate-400">
                    {isMe ? (
                      <span className="text-blue-500 font-bold">(Bạn)</span>
                    ) : (
                      <button onClick={() => onOpenChangeRole(u)}
                        className="hover:text-blue-600 hover:underline">
                        <i className="fa-solid fa-user-pen mr-1"></i>Sửa quyền
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
