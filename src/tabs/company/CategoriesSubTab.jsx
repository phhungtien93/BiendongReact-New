import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

// Sub-tab 4: Quan ly danh muc - chi company_admin
// 3 muc: Don vi | Thiet bi | Tuyen
export default function CategoriesSubTab({ onReload }) {
  const [sub, setSub] = useState('donvi');

  const tabs = [
    { key: 'donvi',    label: 'Đơn vị',           icon: 'fa-building' },
    { key: 'thietbi',  label: 'Danh mục thiết bị', icon: 'fa-microchip' },
    { key: 'tuyen',    label: 'Danh mục tuyến',    icon: 'fa-route' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b border-slate-200">
        {tabs.map(t => {
          const active = sub === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setSub(t.key)}
              className={`
                px-3 py-2 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2
                ${active ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}
              `}
            >
              <i className={`fa-solid ${t.icon}`}></i> {t.label}
            </button>
          );
        })}
      </div>

      <div className={sub === 'donvi'   ? '' : 'hidden'}><DonViManager onReload={onReload} /></div>
      <div className={sub === 'thietbi' ? '' : 'hidden'}><ThietBiManager /></div>
      <div className={sub === 'tuyen'   ? '' : 'hidden'}><TuyenManager /></div>
    </div>
  );
}

// ============ 1. QUAN LY DON VI ============
function DonViManager({ onReload }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({}); // { donViId: { users, tuyens, bienDongs } }
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    // Fetch song song: don_vi + count tham chieu tu 3 bang de biet don vi nao "rong"
    const [dvRes, pRes, tRes, bdRes] = await Promise.all([
      supabase.from('don_vi').select('*').order('la_cong_ty', { ascending: false }).order('id'),
      supabase.from('profiles').select('don_vi_id'),
      supabase.from('dm_tuyen').select('don_vi_id'),
      supabase.from('bien_dong_luoi_dien').select('don_vi_id'),
    ]);
    // Tinh count cho tung don vi
    const cnt = {};
    (pRes.data || []).forEach(x => {
      cnt[x.don_vi_id] = cnt[x.don_vi_id] || { users: 0, tuyens: 0, bienDongs: 0 };
      cnt[x.don_vi_id].users++;
    });
    (tRes.data || []).forEach(x => {
      cnt[x.don_vi_id] = cnt[x.don_vi_id] || { users: 0, tuyens: 0, bienDongs: 0 };
      cnt[x.don_vi_id].tuyens++;
    });
    (bdRes.data || []).forEach(x => {
      cnt[x.don_vi_id] = cnt[x.don_vi_id] || { users: 0, tuyens: 0, bienDongs: 0 };
      cnt[x.don_vi_id].bienDongs++;
    });
    setItems(dvRes.data || []);
    setCounts(cnt);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function saveDonVi(payload, isNew, oldId) {
    if (isNew) {
      const { error } = await supabase.from('don_vi').insert(payload);
      if (error) { showToast('Thất bại', error.message, 'error'); return; }
      showToast('Thành công', `Đã thêm đơn vị ${payload.id}`, 'success');
    } else {
      const { id, ...rest } = payload;
      // Neu doi Ma ID (chi cho phep khi don vi rong)
      if (oldId && oldId !== id) {
        const { error: insErr } = await supabase.from('don_vi').insert({ id, ...rest });
        if (insErr) { showToast('Thất bại', 'Không thể tạo Mã ID mới: ' + insErr.message, 'error'); return; }
        const { error: delErr } = await supabase.from('don_vi').delete().eq('id', oldId);
        if (delErr) { showToast('Thất bại', 'Đã tạo Mã mới nhưng xóa Mã cũ thất bại: ' + delErr.message, 'error'); return; }
        showToast('Thành công', `Đã đổi Mã ID: ${oldId} → ${id}`, 'success');
      } else {
        const { error } = await supabase.from('don_vi').update(rest).eq('id', id);
        if (error) { showToast('Thất bại', error.message, 'error'); return; }
        showToast('Thành công', 'Đã cập nhật đơn vị', 'success');
      }
    }
    setEditing(null); setCreating(false);
    load();
    onReload && onReload();
  }

  async function deleteDonVi(dv) {
    const { error } = await supabase.from('don_vi').delete().eq('id', dv.id);
    if (error) { showToast('Thất bại', 'Không thể xóa: ' + error.message, 'error'); return; }
    showToast('Thành công', `Đã xóa đơn vị ${dv.ten_day_du}`, 'success');
    setEditing(null);
    load();
    onReload && onReload();
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <p className="text-sm text-slate-600">
          Danh sách <b>{items.length}</b> đơn vị (bao gồm Công ty và các Điện lực)
        </p>
        <button
          onClick={() => setCreating(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <i className="fa-solid fa-plus"></i> Thêm đơn vị mới
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin text-xl"></i></div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 text-left">Mã ID</th>
                <th className="px-3 py-2.5 text-left">Tên đầy đủ</th>
                <th className="px-3 py-2.5 text-left">Mã quản lý</th>
                <th className="px-3 py-2.5 text-center">Loại</th>
                <th className="px-3 py-2.5 text-center">Dữ liệu</th>
                <th className="px-3 py-2.5 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map(dv => {
                const c = counts[dv.id] || { users: 0, tuyens: 0, bienDongs: 0 };
                const total = c.users + c.tuyens + c.bienDongs;
                return (
                  <tr key={dv.id}>
                    <td className="px-3 py-2.5 font-bold text-slate-800">{dv.id}</td>
                    <td className="px-3 py-2.5">{dv.ten_day_du}</td>
                    <td className="px-3 py-2.5 text-slate-500">{dv.ma_quan_ly || '—'}</td>
                    <td className="px-3 py-2.5 text-center">
                      {dv.la_cong_ty
                        ? <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-bold">Công ty</span>
                        : <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold">Điện lực</span>}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {total === 0
                        ? <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded">Rỗng</span>
                        : (
                          <span className="text-xs text-slate-600" title={`${c.users} tài khoản, ${c.tuyens} tuyến, ${c.bienDongs} biến động`}>
                            {c.users}u · {c.tuyens}t · {c.bienDongs}bđ
                          </span>
                        )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button onClick={() => setEditing(dv)}
                        className="text-slate-400 hover:text-blue-600 p-1" title="Sửa / Xóa">
                        <i className="fa-solid fa-pen"></i>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="p-3 border-t border-slate-100 bg-slate-50 text-[10px] text-slate-500">
            <i className="fa-solid fa-circle-info mr-1"></i>
            Cột "Dữ liệu": <b>u</b> = tài khoản · <b>t</b> = tuyến · <b>bđ</b> = biến động.
            Đơn vị "Rỗng" mới được đổi Mã ID hoặc xóa.
          </div>
        </div>
      )}

      {(editing || creating) && (
        <DonViFormModal
          data={editing}
          isNew={creating}
          counts={editing ? (counts[editing.id] || { users: 0, tuyens: 0, bienDongs: 0 }) : null}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSave={saveDonVi}
          onDelete={deleteDonVi}
        />
      )}
    </div>
  );
}

function DonViFormModal({ data, isNew, counts, onClose, onSave, onDelete }) {
  const [form, setForm] = useState({
    id: data?.id || '',
    ten_day_du: data?.ten_day_du || '',
    ma_quan_ly: data?.ma_quan_ly || '',
    la_cong_ty: data?.la_cong_ty || false,
  });
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isEmpty = counts && (counts.users + counts.tuyens + counts.bienDongs === 0);
  const canEditId = isNew || isEmpty;
  const canDelete = !isNew && isEmpty;

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    await onSave(form, isNew, data?.id);
    setBusy(false);
  }

  async function handleDelete() {
    if (busy) return;
    setBusy(true);
    await onDelete(data);
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md fade-in">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">
            <i className={`fa-solid ${isNew ? 'fa-plus' : 'fa-pen'} text-blue-600 mr-2`}></i>
            {isNew ? 'Thêm đơn vị mới' : 'Sửa đơn vị'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          {/* Thong tin trang thai du lieu (chi hien khi sua) */}
          {!isNew && counts && (
            <div className={`p-3 rounded-lg border text-xs ${
              isEmpty
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              {isEmpty ? (
                <>
                  <i className="fa-solid fa-circle-check mr-1"></i>
                  Đơn vị này chưa có dữ liệu — bạn có thể đổi Mã ID hoặc xóa đơn vị.
                </>
              ) : (
                <>
                  <i className="fa-solid fa-triangle-exclamation mr-1"></i>
                  Đơn vị đã có <b>{counts.users}</b> tài khoản, <b>{counts.tuyens}</b> tuyến, <b>{counts.bienDongs}</b> biến động.
                  Không thể đổi Mã ID hoặc xóa đơn vị. Cần chuyển dữ liệu sang đơn vị khác trước.
                </>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Mã ID (viết tắt) {isNew && <span className="text-red-500">*</span>}
            </label>
            <input type="text" required value={form.id}
              disabled={!canEditId}
              onChange={e => setForm(f => ({ ...f, id: e.target.value.trim() }))}
              placeholder="VD: LX, CP, PCAG"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-semibold disabled:bg-slate-100 disabled:text-slate-500" />
            <p className="text-[10px] text-slate-400 mt-1">
              Mã kỹ thuật nội bộ, không hiển thị cho người dùng cuối. Dùng để liên kết dữ liệu giữa các bảng.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên đầy đủ <span className="text-red-500">*</span></label>
            <input type="text" required value={form.ten_day_du}
              onChange={e => setForm(f => ({ ...f, ten_day_du: e.target.value }))}
              placeholder="VD: Điện lực Long Xuyên"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mã quản lý (EVN)</label>
            <input type="text" value={form.ma_quan_ly}
              onChange={e => setForm(f => ({ ...f, ma_quan_ly: e.target.value }))}
              placeholder="VD: PB1201"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.la_cong_ty}
              onChange={e => setForm(f => ({ ...f, la_cong_ty: e.target.checked }))}
              className="w-4 h-4 text-blue-600"
              disabled={!isNew} />
            <span className="text-sm">Đây là đơn vị cấp Công ty (được xem toàn ngành)</span>
          </label>

          {/* Khu vuc xac nhan xoa */}
          {confirmDelete && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-800 font-bold mb-2">
                <i className="fa-solid fa-triangle-exclamation mr-1"></i>
                Xác nhận xóa đơn vị "{data.ten_day_du}"?
              </p>
              <p className="text-xs text-red-700 mb-3">
                Thao tác này không thể hoàn tác. Đơn vị này đang rỗng nên không có dữ liệu nào bị mất.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} disabled={busy}
                  className="flex-1 px-3 py-1.5 rounded border border-slate-300 text-slate-600 text-xs font-semibold">
                  Hủy xóa
                </button>
                <button type="button" onClick={handleDelete} disabled={busy}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-1.5 px-3 rounded text-xs disabled:opacity-60">
                  {busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'XÓA VĨNH VIỄN'}
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center gap-3 pt-2">
            {canDelete && !confirmDelete ? (
              <button type="button" onClick={() => setConfirmDelete(true)} disabled={busy}
                className="text-xs text-red-600 hover:text-red-800 hover:underline font-semibold">
                <i className="fa-solid fa-trash mr-1"></i> Xóa đơn vị
              </button>
            ) : <span />}
            <div className="flex gap-3">
              <button type="button" onClick={onClose} disabled={busy}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 text-sm font-semibold">Hủy</button>
              <button type="submit" disabled={busy || confirmDelete}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg text-sm disabled:opacity-60">
                {busy ? <i className="fa-solid fa-spinner fa-spin"></i> : (isNew ? 'THÊM MỚI' : 'CẬP NHẬT')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============ 2. QUAN LY DANH MUC THIET BI (dung chung toan nganh) ============
function ThietBiManager() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editing, setEditing] = useState(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('dm_thiet_bi').select('*').order('ten_thiet_bi');
    setItems(data || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    const { error } = await supabase.from('dm_thiet_bi').insert({
      ten_thiet_bi: newName.trim(), mo_ta: newDesc.trim() || null,
    });
    if (error) { showToast('Thất bại', error.message, 'error'); return; }
    showToast('Thành công', `Đã thêm thiết bị ${newName}`, 'success');
    setNewName(''); setNewDesc(''); load();
  }
  async function handleUpdate() {
    const { id, ten_thiet_bi, mo_ta } = editing;
    const { error } = await supabase.from('dm_thiet_bi').update({ ten_thiet_bi, mo_ta }).eq('id', id);
    if (error) { showToast('Thất bại', error.message, 'error'); return; }
    showToast('Thành công', 'Đã cập nhật', 'success');
    setEditing(null); load();
  }
  async function handleDelete(item) {
    if (!confirm(`Xóa thiết bị "${item.ten_thiet_bi}"? Các biến động đã dùng thiết bị này sẽ không bị ảnh hưởng.`)) return;
    const { error } = await supabase.from('dm_thiet_bi').delete().eq('id', item.id);
    if (error) { showToast('Thất bại', error.message, 'error'); return; }
    showToast('Thành công', 'Đã xóa', 'success');
    load();
  }

  return (
    <div>
      <p className="text-sm text-slate-600 mb-3">
        Danh mục thiết bị <b>dùng chung toàn ngành</b> — mọi điện lực đều dùng danh sách này khi nhập biến động.
      </p>

      <form onSubmit={handleAdd} className="bg-slate-50 p-4 rounded-lg border border-slate-100 mb-4 flex gap-3 flex-wrap items-end">
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên thiết bị *</label>
          <input required value={newName} onChange={e => setNewName(e.target.value)}
            placeholder="VD: TBA, Recloser..."
            className="w-full p-2 border border-slate-300 rounded text-sm" />
        </div>
        <div className="flex-[2] min-w-[200px]">
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mô tả</label>
          <input value={newDesc} onChange={e => setNewDesc(e.target.value)}
            placeholder="Tùy chọn"
            className="w-full p-2 border border-slate-300 rounded text-sm" />
        </div>
        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 py-2 rounded flex items-center gap-2">
          <i className="fa-solid fa-plus"></i> Thêm
        </button>
      </form>

      {loading ? (
        <div className="p-8 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin text-xl"></i></div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 text-left">Tên</th>
                <th className="px-3 py-2.5 text-left">Mô tả</th>
                <th className="px-3 py-2.5 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map(it => (
                editing?.id === it.id ? (
                  <tr key={it.id} className="bg-blue-50/50">
                    <td className="px-3 py-2"><input value={editing.ten_thiet_bi}
                      onChange={e => setEditing({ ...editing, ten_thiet_bi: e.target.value })}
                      className="w-full p-1.5 border border-slate-300 rounded text-sm" /></td>
                    <td className="px-3 py-2"><input value={editing.mo_ta || ''}
                      onChange={e => setEditing({ ...editing, mo_ta: e.target.value })}
                      className="w-full p-1.5 border border-slate-300 rounded text-sm" /></td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <button onClick={handleUpdate} className="text-green-600 hover:text-green-800 px-2" title="Lưu">
                        <i className="fa-solid fa-check"></i>
                      </button>
                      <button onClick={() => setEditing(null)} className="text-slate-500 hover:text-slate-700 px-2" title="Hủy">
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr key={it.id}>
                    <td className="px-3 py-2.5 font-semibold">{it.ten_thiet_bi}</td>
                    <td className="px-3 py-2.5 text-slate-500 italic">{it.mo_ta || '—'}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <button onClick={() => setEditing(it)} className="text-slate-400 hover:text-blue-600 px-2" title="Sửa">
                        <i className="fa-solid fa-pen"></i>
                      </button>
                      <button onClick={() => handleDelete(it)} className="text-slate-400 hover:text-red-600 px-2" title="Xóa">
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ============ 3. QUAN LY DM TUYEN (theo don vi) ============
function TuyenManager() {
  const { showToast } = useToast();
  const [donVis, setDonVis] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDV, setFilterDV] = useState('ALL');
  const [newDonViId, setNewDonViId] = useState('');
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState(null);

  async function load() {
    setLoading(true);
    const [dvRes, tRes] = await Promise.all([
      supabase.from('don_vi').select('id, ten_day_du').eq('la_cong_ty', false).order('ten_day_du'),
      supabase.from('dm_tuyen').select('*').order('don_vi_id').order('ten_tuyen'),
    ]);
    setDonVis(dvRes.data || []);
    setItems(tRes.data || []);
    if (!newDonViId && dvRes.data?.length) setNewDonViId(dvRes.data[0].id);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const filtered = filterDV === 'ALL' ? items : items.filter(t => t.don_vi_id === filterDV);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newName.trim() || !newDonViId) return;
    const { error } = await supabase.from('dm_tuyen').insert({
      don_vi_id: newDonViId, ten_tuyen: newName.trim(),
    });
    if (error) { showToast('Thất bại', error.message, 'error'); return; }
    showToast('Thành công', `Đã thêm tuyến ${newName} cho ${newDonViId}`, 'success');
    setNewName(''); load();
  }
  async function handleUpdate() {
    const { id, ten_tuyen } = editing;
    const { error } = await supabase.from('dm_tuyen').update({ ten_tuyen }).eq('id', id);
    if (error) { showToast('Thất bại', error.message, 'error'); return; }
    showToast('Thành công', 'Đã cập nhật tuyến', 'success');
    setEditing(null); load();
  }
  async function handleDelete(item) {
    if (!confirm(`Xóa tuyến "${item.ten_tuyen}"?`)) return;
    const { error } = await supabase.from('dm_tuyen').delete().eq('id', item.id);
    if (error) { showToast('Thất bại', error.message, 'error'); return; }
    showToast('Thành công', 'Đã xóa', 'success');
    load();
  }

  const dvMap = Object.fromEntries(donVis.map(d => [d.id, d.ten_day_du]));

  return (
    <div>
      <p className="text-sm text-slate-600 mb-3">
        Mỗi đơn vị có <b>danh mục tuyến riêng</b>. Có thể lọc theo đơn vị hoặc xem tất cả.
      </p>

      <form onSubmit={handleAdd} className="bg-slate-50 p-4 rounded-lg border border-slate-100 mb-4 flex gap-3 flex-wrap items-end">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Đơn vị *</label>
          <select required value={newDonViId} onChange={e => setNewDonViId(e.target.value)}
            className="p-2 border border-slate-300 rounded text-sm font-semibold min-w-[180px]">
            {donVis.map(d => <option key={d.id} value={d.id}>{d.ten_day_du}</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên tuyến *</label>
          <input required value={newName} onChange={e => setNewName(e.target.value)}
            placeholder="VD: 475CD"
            className="w-full p-2 border border-slate-300 rounded text-sm" />
        </div>
        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 py-2 rounded flex items-center gap-2">
          <i className="fa-solid fa-plus"></i> Thêm
        </button>
      </form>

      <div className="flex items-center gap-2 mb-3">
        <label className="text-xs font-bold text-slate-500 uppercase">Lọc theo đơn vị:</label>
        <select value={filterDV} onChange={e => setFilterDV(e.target.value)}
          className="text-sm border border-slate-300 rounded p-1.5 font-semibold bg-white">
          <option value="ALL">Tất cả</option>
          {donVis.map(d => <option key={d.id} value={d.id}>{d.ten_day_du}</option>)}
        </select>
        <span className="text-xs text-slate-400 ml-auto">{filtered.length} tuyến</span>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin text-xl"></i></div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-3 py-2.5 text-left">Đơn vị</th>
                <th className="px-3 py-2.5 text-left">Tên tuyến</th>
                <th className="px-3 py-2.5 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(it => (
                editing?.id === it.id ? (
                  <tr key={it.id} className="bg-blue-50/50">
                    <td className="px-3 py-2 text-slate-500 text-xs">{dvMap[it.don_vi_id] || it.don_vi_id}</td>
                    <td className="px-3 py-2"><input value={editing.ten_tuyen}
                      onChange={e => setEditing({ ...editing, ten_tuyen: e.target.value })}
                      className="w-full p-1.5 border border-slate-300 rounded text-sm" /></td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <button onClick={handleUpdate} className="text-green-600 hover:text-green-800 px-2"><i className="fa-solid fa-check"></i></button>
                      <button onClick={() => setEditing(null)} className="text-slate-500 hover:text-slate-700 px-2"><i className="fa-solid fa-xmark"></i></button>
                    </td>
                  </tr>
                ) : (
                  <tr key={it.id}>
                    <td className="px-3 py-2.5 text-slate-500 text-xs whitespace-nowrap">{dvMap[it.don_vi_id] || it.don_vi_id}</td>
                    <td className="px-3 py-2.5 font-semibold">{it.ten_tuyen}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <button onClick={() => setEditing(it)} className="text-slate-400 hover:text-blue-600 px-2"><i className="fa-solid fa-pen"></i></button>
                      <button onClick={() => handleDelete(it)} className="text-slate-400 hover:text-red-600 px-2"><i className="fa-solid fa-trash"></i></button>
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
