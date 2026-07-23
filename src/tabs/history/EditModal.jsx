import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, escapeHtml } from '../../lib/helpers';
import useDanhMuc from '../../hooks/useDanhMuc';

// Tên hiển thị cho từng cột khi ghi nhật ký thay đổi (giữ y app HTML gốc)
const FIELD_LABELS = {
  ngay_bien_dong:   'Ngày',
  tuyen:            'Tuyến',
  vi_tri_tru:       'Vị trí',
  thiet_bi:         'Thiết bị',
  trang_thai:       'Trạng thái',
  pha:              'Pha',
  tai_san:          'Tài sản',
  nguyen_nhan:      'Nội dung',
  don_vi_thuc_hien: 'Đơn vị TH',
  ghi_chu:          'Ghi chú',
};

export default function EditModal({ record, onClose, onUpdated }) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const { tuyens, thietBis } = useDanhMuc();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    ngay_bien_dong:   record.ngay_bien_dong || '',
    tuyen:            record.tuyen || '',
    vi_tri_tru:       record.vi_tri_tru || '',
    thiet_bi:         record.thiet_bi || '',
    trang_thai:       record.trang_thai || '',
    pha:              record.pha || '',
    tai_san:          record.tai_san || '',
    nguyen_nhan:      record.nguyen_nhan || '',
    don_vi_thuc_hien: record.don_vi_thuc_hien || '',
    ghi_chu:          record.ghi_chu || '',
  });

  function update(field, value) {
    setForm(f => ({ ...f, [field]: value }));
  }

  // Đóng modal khi bấm ESC
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && !saving) onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    // So sánh giá trị cũ vs mới → xây danh sách thay đổi
    const changes = [];
    for (const key of Object.keys(FIELD_LABELS)) {
      const oldVal = record[key] || '';
      const newVal = form[key] || '';
      if (oldVal !== newVal) {
        changes.push(
          `- <b>${FIELD_LABELS[key]}:</b> ${escapeHtml(oldVal)}` +
          ` <i class="fa-solid fa-arrow-right text-[10px] mx-1"></i> ${escapeHtml(newVal)}`
        );
      }
    }

    // Nếu KHÔNG có thay đổi gì → không cần update, đóng modal
    if (changes.length === 0) {
      showToast('Thông báo', 'Không có thay đổi nào để lưu.', 'info');
      setSaving(false);
      return;
    }

    // Ghép nhật ký (giữ log cũ nếu có)
    const timeStr = formatDateTime(new Date().toISOString());
    const adminName = escapeHtml(profile.full_name || '');
    const logEntry =
      `<div><span class="font-bold">[${timeStr}] Admin ${adminName}:</span><br>` +
      changes.join('<br>') + `</div>`;
    const finalLichSu = record.lich_su_sua ? logEntry + '<br>' + record.lich_su_sua : logEntry;

    // Payload cập nhật: reset toàn bộ 4 tiến độ (buộc các tổ cập nhật lại theo số liệu mới)
    const payload = {
      ...form,
      lich_su_sua: finalLichSu,
      chk_pmis: false, chk_pmis_user: null, chk_pmis_time: null,
      chk_oms: false,  chk_oms_user: null,  chk_oms_time: null,
      chk_cmis: false, chk_cmis_user: null, chk_cmis_time: null,
      chk_autocad: false, chk_autocad_user: null, chk_autocad_time: null,
    };

    const { error } = await supabase
      .from('bien_dong_luoi_dien')
      .update(payload)
      .eq('id', record.id);

    if (error) {
      showToast('Thất bại', 'Lỗi khi cập nhật: ' + error.message, 'error');
      setSaving(false);
      return;
    }

    // Bắn thông báo tới TOÀN BỘ user cùng đơn vị (RLS trên profiles đã lọc sẵn)
    try {
      const { data: users } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('don_vi_id', profile.don_vi_id);

      if (users && users.length > 0) {
        const noiDung =
          `Admin ${profile.full_name} đã chỉnh sửa biến động tại vị trí trụ: ${record.vi_tri_tru}`;
        const notifs = users
          .filter(u => u.full_name && u.id !== profile.id)   // không tự gửi cho chính admin
          .map(u => ({
            don_vi_id:    profile.don_vi_id,
            nguoi_nhan_id: u.id,
            nguoi_nhan:   u.full_name,
            noi_dung:     noiDung,
            id_bien_dong: record.id,
          }));
        if (notifs.length > 0) {
          await supabase.from('thong_bao').insert(notifs);
        }
      }
    } catch (err) {
      // Update đã thành công, chỉ log lỗi thông báo — không rollback
      console.warn('Không gửi được thông báo:', err);
    }

    showToast('Thành công', `Đã cập nhật ${changes.length} trường & thông báo các tổ`, 'success');
    setSaving(false);
    onUpdated();
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col fade-in">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
          <h3 className="font-bold text-slate-800">
            <i className="fa-solid fa-pen text-blue-600 mr-2"></i> Chỉnh Sửa Biến Động
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-4 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 flex items-start gap-2">
            <i className="fa-solid fa-circle-info text-amber-600 mt-0.5"></i>
            <span>
              Sau khi lưu, hệ thống sẽ <b>tự động reset tiến độ cả 4 tổ về "chưa cập nhật"</b> và
              gửi thông báo tới toàn bộ nhân viên trong đơn vị để họ cập nhật lại theo số liệu mới.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày biến động</label>
              <input type="date" required value={form.ngay_bien_dong}
                onChange={e => update('ngay_bien_dong', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Phát tuyến</label>
              <select required value={form.tuyen}
                onChange={e => update('tuyen', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-blue-700 text-sm">
                <option value="" disabled hidden>-- Chọn tuyến --</option>
                {tuyens.map(t => <option key={t.id} value={t.ten_tuyen}>{t.ten_tuyen}</option>)}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vị trí trụ</label>
              <div className="relative">
                <i className="fa-solid fa-location-dot absolute left-3 top-3 text-slate-400 text-xs"></i>
                <input type="text" required value={form.vi_tri_tru}
                  onChange={e => update('vi_tri_tru', e.target.value)}
                  className="w-full pl-8 p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Thiết bị</label>
              <select value={form.thiet_bi}
                onChange={e => update('thiet_bi', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm">
                <option value="" disabled hidden>-- Chọn thiết bị --</option>
                {thietBis.map(t => <option key={t.id} value={t.ten_thiet_bi}>{t.ten_thiet_bi}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Trạng thái</label>
              <select value={form.trang_thai}
                onChange={e => update('trang_thai', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm">
                <option value="Đóng" className="text-red-600 font-bold">Đóng</option>
                <option value="Mở" className="text-green-600 font-bold">Mở</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Pha</label>
              <select value={form.pha}
                onChange={e => update('pha', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm">
                <option value="Chưa đấu pha">Chưa đấu pha</option>
                <option value="ABC">ABC</option>
                <option value="A">A</option><option value="B">B</option><option value="C">C</option>
                <option value="AB">AB</option><option value="BC">BC</option><option value="CA">CA</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tài sản</label>
              <select value={form.tai_san}
                onChange={e => update('tai_san', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm">
                <option value="ĐL">Điện lực (ĐL)</option>
                <option value="KH" className="text-blue-600 font-bold">Khách hàng (KH)</option>
                <option value="ĐN" className="text-red-600 font-bold">Điện nước (ĐN)</option>
              </select>
            </div>
            <div className="lg:col-span-3">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nguyên nhân / Nội dung biến động</label>
              <input type="text" required value={form.nguyen_nhan}
                onChange={e => update('nguyen_nhan', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Đơn vị thực hiện</label>
              <input type="text" value={form.don_vi_thuc_hien}
                onChange={e => update('don_vi_thuc_hien', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold" />
            </div>
            <div className="lg:col-span-4">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ghi chú thêm</label>
              <input type="text" value={form.ghi_chu}
                onChange={e => update('ghi_chu', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold" />
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3">
            <button type="button" onClick={onClose} disabled={saving}
              className="px-6 py-2.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 font-semibold transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg shadow transition-colors flex items-center gap-2 disabled:opacity-60">
              {saving
                ? <><i className="fa-solid fa-spinner fa-spin"></i> Cập nhật...</>
                : <><i className="fa-solid fa-check"></i> CẬP NHẬT</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
