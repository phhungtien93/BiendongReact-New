import { useEffect, useState, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

// Sub-tab: Quan ly Tai khoan Toan Nganh - chi company_admin
// - Danh sach admin don vi + cac cong ty (mac dinh)
// - Tao/Xoa/Sua vai tro/Chuyen don vi
export default function UserManagementSubTab({ onReload }) {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [donVis, setDonVis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDonVi, setFilterDonVi] = useState('ALL');
  const [showAll, setShowAll] = useState(false); // Mac dinh chi hien admin + company_*

  // Modal state
  const [creating, setCreating] = useState(false);
  const [changingUnit, setChangingUnit] = useState(null); // user object
  const [changingRole, setChangingRole] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function load() {
    setLoading(true);
    const [uRes, dRes] = await Promise.all([
      supabase.from('profiles').select('*').order('don_vi_id').order('full_name'),
      supabase.from('don_vi').select('*').order('la_cong_ty', { ascending: false }).order('ten_day_du'),
    ]);
    setUsers(uRes.data || []);
    setDonVis(dRes.data || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const donViMap = useMemo(() => Object.fromEntries(donVis.map(d => [d.id, d])), [donVis]);

  const filtered = useMemo(() => {
    let list = users;
    if (!showAll) {
      // Mac dinh: chi admin don vi + cac vai tro cap cong ty (bo qua user/viewer)
      list = list.filter(u => ['admin', 'company_admin', 'company_viewer'].includes(u.role));
    }
    if (filterDonVi !== 'ALL') list = list.filter(u => u.don_vi_id === filterDonVi);
    return list;
  }, [users, showAll, filterDonVi]);

  return (
    <div className="space-y-4">
      {/* Header + Nut tao */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <i className="fa-solid fa-user-shield text-blue-600"></i>
            Quản Lý Tài Khoản Toàn Ngành
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý Admin đơn vị và các vai trò cấp Công ty. User cấp dưới do Admin đơn vị tự quản lý.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 py-2 rounded-lg flex items-center gap-2 shrink-0"
        >
          <i className="fa-solid fa-plus"></i> Tạo tài khoản mới
        </button>
      </div>

      {/* Bo loc */}
      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500 uppercase">Đơn vị:</label>
          <select value={filterDonVi} onChange={e => setFilterDonVi(e.target.value)}
            className="text-sm border border-slate-300 rounded p-1.5 font-semibold bg-white">
            <option value="ALL">Tất cả</option>
            {donVis.map(d => <option key={d.id} value={d.id}>{d.ten_day_du}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)}
            className="w-4 h-4 text-blue-600" />
          <span className="text-slate-700">Hiển thị cả User/Viewer cấp dưới</span>
        </label>
        <span className="text-xs text-slate-400 ml-auto">{filtered.length} tài khoản</span>
      </div>

      {/* Bang */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">
          <i className="fa-solid fa-spinner fa-spin text-2xl"></i>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 text-left">Họ tên</th>
                <th className="px-3 py-2.5 text-left">Email</th>
                <th className="px-3 py-2.5 text-left">Đơn vị</th>
                <th className="px-3 py-2.5 text-center">Vai trò</th>
                <th className="px-3 py-2.5 text-center">Nhiệm vụ</th>
                <th className="px-3 py-2.5 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Không có tài khoản nào phù hợp</td></tr>
              ) : filtered.map(u => {
                const dv = donViMap[u.don_vi_id];
                const isMe = u.id === currentUser.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-semibold text-slate-800">
                      {u.full_name}
                      {isMe && <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">Bạn</span>}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{u.email}</td>
                    <td className="px-3 py-2.5 text-slate-700 text-xs">{dv?.ten_day_du || u.don_vi_id}</td>
                    <td className="px-3 py-2.5 text-center">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {u.nhiem_vu
                        ? <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold">{u.nhiem_vu}</span>
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {!isMe && (
                        <>
                          <button onClick={() => setChangingRole(u)}
                            className="text-slate-400 hover:text-blue-600 p-1.5" title="Đổi vai trò">
                            <i className="fa-solid fa-user-pen"></i>
                          </button>
                          {/* Khong cho chuyen don vi voi vai tro company_* */}
                          {!['company_admin', 'company_viewer'].includes(u.role) && (
                            <button onClick={() => setChangingUnit(u)}
                              className="text-slate-400 hover:text-purple-600 p-1.5" title="Chuyển đơn vị">
                              <i className="fa-solid fa-arrow-right-arrow-left"></i>
                            </button>
                          )}
                          <button onClick={() => setDeleting(u)}
                            className="text-slate-400 hover:text-red-600 p-1.5" title="Xóa tài khoản">
                            <i className="fa-solid fa-trash"></i>
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {creating && (
        <CreateUserModal donVis={donVis} onClose={() => setCreating(false)}
          onDone={() => { setCreating(false); load(); onReload && onReload(); }} />
      )}
      {changingRole && (
        <ChangeRoleModal user={changingRole} donVis={donVis}
          onClose={() => setChangingRole(null)}
          onDone={() => { setChangingRole(null); load(); }} />
      )}
      {changingUnit && (
        <ChangeUnitModal user={changingUnit} donVis={donVis}
          onClose={() => setChangingUnit(null)}
          onDone={() => { setChangingUnit(null); load(); }} />
      )}
      {deleting && (
        <DeleteConfirmModal user={deleting}
          onClose={() => setDeleting(null)}
          onDone={() => { setDeleting(null); load(); }} />
      )}
    </div>
  );
}

// ============ BADGES ============
function RoleBadge({ role }) {
  const map = {
    admin:          { bg: 'bg-purple-100 text-purple-700', label: 'ADMIN ĐƠN VỊ' },
    user:           { bg: 'bg-green-100 text-green-700',   label: 'USER' },
    viewer:         { bg: 'bg-slate-100 text-slate-600',   label: 'VIEWER' },
    company_admin:  { bg: 'bg-red-100 text-red-700',       label: 'COMPANY ADMIN' },
    company_viewer: { bg: 'bg-blue-100 text-blue-700',     label: 'COMPANY VIEWER' },
  };
  const c = map[role] || { bg: 'bg-slate-100 text-slate-600', label: role };
  return <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${c.bg}`}>{c.label}</span>;
}

// ============ MODAL: TAO TAI KHOAN ============
function CreateUserModal({ donVis, onClose, onDone }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    full_name: '', email: '', password: '',
    role: 'admin', don_vi_id: '',
  });
  const [busy, setBusy] = useState(false);

  // Khi doi role sang company_*, tu chon don vi cong ty
  useEffect(() => {
    if (['company_admin', 'company_viewer'].includes(form.role)) {
      const cty = donVis.find(d => d.la_cong_ty);
      if (cty) setForm(f => ({ ...f, don_vi_id: cty.id }));
    } else if (form.don_vi_id === '' && donVis.length > 0) {
      const dl = donVis.find(d => !d.la_cong_ty);
      if (dl) setForm(f => ({ ...f, don_vi_id: dl.id }));
    }
  }, [form.role, donVis]); // eslint-disable-line

  const isCompanyRole = ['company_admin', 'company_viewer'].includes(form.role);

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-user`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(form),
      });
      const result = await resp.json();
      if (!resp.ok || result.error) throw new Error(result.error || `Lỗi máy chủ (${resp.status})`);
      showToast('Thành công', `Đã tạo tài khoản ${form.email}`, 'success');
      onDone();
    } catch (err) {
      showToast('Thất bại', err.message, 'error');
    } finally { setBusy(false); }
  }

  return (
    <ModalWrap title="Tạo Tài Khoản Mới" icon="fa-user-plus" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6 space-y-4" autoComplete="off">
        {/* Ô ẩn để đánh lạc hướng autofill của Chrome/Edge */}
        <input type="text" style={{ display: 'none' }} />
        <input type="password" style={{ display: 'none' }} />

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Họ và Tên *</label>
          <input type="text" required value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
            name="new-user-fullname"
            autoComplete="off"
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email *</label>
          <input type="email" required value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            name="new-user-email-x9k2"
            autoComplete="off"
            data-lpignore="true"
            data-form-type="other"
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mật khẩu *</label>
          <input type="password" required minLength={6} value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
            name="new-user-password-x9k2"
            autoComplete="new-password"
            data-lpignore="true"
            data-form-type="other"
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
            placeholder="Tối thiểu 6 ký tự" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vai trò *</label>
          <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-semibold">
            <optgroup label="Cấp Công ty">
              <option value="company_admin">Company Admin (Toàn quyền toàn ngành)</option>
              <option value="company_viewer">Company Viewer (Chỉ xem toàn ngành)</option>
            </optgroup>
            <optgroup label="Cấp Đơn vị">
              <option value="admin">Admin đơn vị (Toàn quyền trong đơn vị)</option>
              <option value="user">User (Nhập liệu)</option>
              <option value="viewer">Viewer (Chỉ xem đơn vị)</option>
            </optgroup>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Đơn vị *</label>
          <select value={form.don_vi_id} onChange={e => setForm(f => ({ ...f, don_vi_id: e.target.value }))}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-semibold"
            disabled={isCompanyRole}>
            {donVis.filter(d => isCompanyRole ? d.la_cong_ty : !d.la_cong_ty).map(d => (
              <option key={d.id} value={d.id}>{d.ten_day_du}</option>
            ))}
          </select>
          {isCompanyRole && (
            <p className="text-[10px] text-slate-500 mt-1">
              Vai trò cấp Công ty tự động thuộc đơn vị Công ty
            </p>
          )}
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={busy}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg text-sm disabled:opacity-60">
            {busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'TẠO TÀI KHOẢN'}
          </button>
        </div>
      </form>
    </ModalWrap>
  );
}

// ============ MODAL: DOI VAI TRO ============
function ChangeRoleModal({ user, donVis, onClose, onDone }) {
  const { showToast } = useToast();
  const [role, setRole] = useState(user.role);
  const [donViId, setDonViId] = useState(user.don_vi_id);
  const [busy, setBusy] = useState(false);

  const isCompanyRole = ['company_admin', 'company_viewer'].includes(role);

  useEffect(() => {
    // Neu doi role sang company_*, tu chuyen don vi sang cong ty
    if (isCompanyRole) {
      const cty = donVis.find(d => d.la_cong_ty);
      if (cty && donViId !== cty.id) setDonViId(cty.id);
    }
  }, [role, donVis]); // eslint-disable-line

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    if (role === user.role && donViId === user.don_vi_id) {
      showToast('Thông báo', 'Không có thay đổi để lưu', 'info');
      return;
    }
    setBusy(true);
    // Neu role thay doi, nhiem_vu co the khong con phu hop -> reset ve null
    const payload = { role, don_vi_id: donViId };
    if (role !== user.role) payload.nhiem_vu = null;

    const { error } = await supabase.from('profiles').update(payload).eq('id', user.id);
    if (error) {
      showToast('Thất bại', error.message, 'error');
      setBusy(false); return;
    }
    showToast('Thành công', `Đã cập nhật ${user.full_name}`, 'success');
    setBusy(false);
    onDone();
  }

  return (
    <ModalWrap title="Đổi Vai Trò" icon="fa-user-pen" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="bg-slate-50 p-3 rounded-lg text-sm">
          <p className="text-slate-500 text-xs">Tài khoản:</p>
          <p className="font-bold text-slate-800">{user.full_name}</p>
          <p className="text-xs text-slate-500">{user.email}</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vai trò mới</label>
          <select value={role} onChange={e => setRole(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-semibold">
            <optgroup label="Cấp Công ty">
              <option value="company_admin">Company Admin</option>
              <option value="company_viewer">Company Viewer</option>
            </optgroup>
            <optgroup label="Cấp Đơn vị">
              <option value="admin">Admin đơn vị</option>
              <option value="user">User</option>
              <option value="viewer">Viewer</option>
            </optgroup>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Đơn vị</label>
          <select value={donViId} onChange={e => setDonViId(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-semibold"
            disabled={isCompanyRole}>
            {donVis.filter(d => isCompanyRole ? d.la_cong_ty : !d.la_cong_ty).map(d => (
              <option key={d.id} value={d.id}>{d.ten_day_du}</option>
            ))}
          </select>
        </div>

        {role !== user.role && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
            <i className="fa-solid fa-circle-info mr-1"></i>
            Khi đổi vai trò, phân công nhiệm vụ (PMIS/OMS/CMIS/Autocad) sẽ được reset về trống.
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={busy}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg text-sm disabled:opacity-60">
            {busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'CẬP NHẬT'}
          </button>
        </div>
      </form>
    </ModalWrap>
  );
}

// ============ MODAL: CHUYEN DON VI ============
function ChangeUnitModal({ user, donVis, onClose, onDone }) {
  const { showToast } = useToast();
  const [donViId, setDonViId] = useState(user.don_vi_id);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    if (donViId === user.don_vi_id) {
      showToast('Thông báo', 'Không có thay đổi', 'info');
      return;
    }
    setBusy(true);
    // Chuyen don vi -> reset nhiem_vu (vi ghe cua don vi cu khong con phu hop)
    const { error } = await supabase.from('profiles')
      .update({ don_vi_id: donViId, nhiem_vu: null })
      .eq('id', user.id);
    if (error) {
      showToast('Thất bại', error.message, 'error');
      setBusy(false); return;
    }
    showToast('Thành công', `Đã chuyển ${user.full_name} sang đơn vị mới`, 'success');
    setBusy(false);
    onDone();
  }

  const dvHienTai = donVis.find(d => d.id === user.don_vi_id);

  return (
    <ModalWrap title="Chuyển Đơn Vị" icon="fa-arrow-right-arrow-left" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="bg-slate-50 p-3 rounded-lg text-sm">
          <p className="text-slate-500 text-xs">Tài khoản:</p>
          <p className="font-bold text-slate-800">{user.full_name}</p>
          <p className="text-xs text-slate-500">
            Vai trò: <b>{user.role}</b>
            {user.nhiem_vu && <> · Nhiệm vụ: <b>{user.nhiem_vu}</b></>}
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Đơn vị hiện tại</label>
          <p className="text-sm font-semibold text-slate-700 bg-slate-100 p-2.5 rounded-lg">
            {dvHienTai?.ten_day_du || user.don_vi_id}
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Chuyển sang đơn vị</label>
          <select value={donViId} onChange={e => setDonViId(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-semibold">
            {donVis.filter(d => !d.la_cong_ty).map(d => (
              <option key={d.id} value={d.id}>{d.ten_day_du}</option>
            ))}
          </select>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
          <p className="font-bold mb-1">
            <i className="fa-solid fa-triangle-exclamation mr-1"></i>Lưu ý khi chuyển đơn vị:
          </p>
          <ul className="list-disc list-inside space-y-0.5">
            <li>Người dùng sẽ mất quyền xem dữ liệu đơn vị cũ.</li>
            <li>Phân công nhiệm vụ (PMIS/OMS/CMIS/Autocad) sẽ được reset về trống — cần Admin đơn vị mới phân công lại nếu cần.</li>
            <li>Các biến động do người này đã nhập ở đơn vị cũ <b>vẫn ở đơn vị cũ</b>, không di chuyển theo.</li>
          </ul>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={busy}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-lg text-sm disabled:opacity-60">
            {busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'CHUYỂN ĐƠN VỊ'}
          </button>
        </div>
      </form>
    </ModalWrap>
  );
}

// ============ MODAL: XOA TAI KHOAN ============
function DeleteConfirmModal({ user, onClose, onDone }) {
  const { showToast } = useToast();
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const expected = 'XOA';

  async function handleDelete() {
    if (busy) return;
    if (confirmText !== expected) {
      showToast('Từ chối', `Vui lòng gõ chính xác "${expected}" để xác nhận`, 'error');
      return;
    }
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-user`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ user_id: user.id }),
      });
      const result = await resp.json();
      if (!resp.ok || result.error) throw new Error(result.error || `Lỗi máy chủ (${resp.status})`);
      showToast('Thành công', `Đã xóa tài khoản ${user.full_name}`, 'success');
      onDone();
    } catch (err) {
      showToast('Thất bại', err.message, 'error');
    } finally { setBusy(false); }
  }

  return (
    <ModalWrap title="Xóa Tài Khoản" icon="fa-trash" onClose={onClose} color="red">
      <div className="p-6 space-y-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800">
          <p className="font-bold mb-2">
            <i className="fa-solid fa-triangle-exclamation mr-1"></i>Thao tác không thể hoàn tác!
          </p>
          <p>Bạn đang xóa tài khoản:</p>
          <p className="font-bold text-red-900 mt-1">{user.full_name}</p>
          <p className="text-xs">{user.email}</p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
          <p className="font-bold mb-1">Hệ quả:</p>
          <ul className="list-disc list-inside space-y-0.5">
            <li>Người này không thể đăng nhập vào hệ thống nữa.</li>
            <li>Các biến động do người này đã nhập <b>vẫn được giữ nguyên</b> (tên hiển thị vẫn hiện).</li>
            <li>Các thông báo gửi tới người này sẽ bị xóa theo.</li>
          </ul>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
            Gõ <span className="text-red-600 font-mono">{expected}</span> để xác nhận
          </label>
          <input type="text" value={confirmText} onChange={e => setConfirmText(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-mono"
            placeholder={expected} autoFocus />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-sm font-semibold">Hủy</button>
          <button onClick={handleDelete} disabled={busy || confirmText !== expected}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg text-sm disabled:opacity-60">
            {busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'XÓA VĨNH VIỄN'}
          </button>
        </div>
      </div>
    </ModalWrap>
  );
}

// ============ MODAL WRAPPER ============
function ModalWrap({ title, icon, onClose, color = 'blue', children }) {
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const iconColor = color === 'red' ? 'text-red-600' : 'text-blue-600';
  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md fade-in max-h-[90vh] overflow-y-auto">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0">
          <h3 className="font-bold text-slate-800">
            <i className={`fa-solid ${icon} ${iconColor} mr-2`}></i>{title}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
