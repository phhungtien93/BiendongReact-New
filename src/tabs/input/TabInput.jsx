import { useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, taiSanColorClass, trangThaiBadgeClass } from '../../lib/helpers';
import useDanhMuc from '../../hooks/useDanhMuc';

// Tab Nhập Biến Động — form đầy đủ theo app HTML gốc
// Bảng "Vừa nhập trong phiên" lưu tạm trong React state (mất khi refresh — giống app gốc)
export default function TabInput({ onSaved }) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const { tuyens, thietBis, loading: loadingDM } = useDanhMuc();
  const tuyenRef = useRef(null);

  // Trạng thái form (giữ ngày sau khi lưu, các trường khác reset)
  const [form, setForm] = useState({
    ngay_bien_dong:   new Date().toISOString().slice(0, 10),
    tuyen:            '',
    vi_tri_tru:       '',
    thiet_bi:         '',
    trang_thai:       '',
    pha:              '',
    tai_san:          '',
    nguyen_nhan:      '',
    don_vi_thuc_hien: '',
    ghi_chu:          '',
  });
  const [saving, setSaving] = useState(false);
  const [sessionRows, setSessionRows] = useState([]);   // các biến động vừa nhập trong phiên

  function update(field, value) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    // Chỉ gửi các trường form. don_vi_id/nguoi_nhap/thoi_gian_nhap do TRIGGER phía DB ép.
    const { data, error } = await supabase
      .from('bien_dong_luoi_dien')
      .insert([form])
      .select()
      .single();

    if (error) {
      showToast('Thất bại', 'Lỗi khi lưu: ' + error.message, 'error');
      setSaving(false);
      return;
    }

    showToast('Thành công', 'Đã lưu biến động vào hệ thống', 'success');
    setSessionRows(prev => [data, ...prev]);

    // Reset form (giữ ngày cho tiện)
    setForm(f => ({
      ...f,
      tuyen: '', vi_tri_tru: '', thiet_bi: '', trang_thai: '', pha: '', tai_san: '',
      nguyen_nhan: '', don_vi_thuc_hien: '', ghi_chu: '',
    }));
    tuyenRef.current?.focus();
    setSaving(false);
    onSaved && onSaved();
  }

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6 fade-in">
      {/* Card Form */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <i className="fa-solid fa-circle-plus text-blue-600"></i>
            Thông Tin Biến Động
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày biến động</label>
              <input
                type="date" required
                value={form.ngay_bien_dong}
                onChange={e => update('ngay_bien_dong', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Phát tuyến</label>
              <select
                ref={tuyenRef} required
                value={form.tuyen}
                onChange={e => update('tuyen', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-blue-700 text-sm"
              >
                <option value="" disabled hidden>{loadingDM ? 'Đang tải...' : '-- Chọn tuyến --'}</option>
                {tuyens.map(t => <option key={t.id} value={t.ten_tuyen}>{t.ten_tuyen}</option>)}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vị trí trụ</label>
              <div className="relative">
                <i className="fa-solid fa-location-dot absolute left-3 top-3 text-slate-400 text-xs"></i>
                <input
                  type="text" required placeholder="VD: 45/12"
                  value={form.vi_tri_tru}
                  onChange={e => update('vi_tri_tru', e.target.value)}
                  className="w-full pl-8 p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Thiết bị</label>
              <select
                required
                value={form.thiet_bi}
                onChange={e => update('thiet_bi', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
              >
                <option value="" disabled hidden>{loadingDM ? 'Đang tải...' : '-- Chọn thiết bị --'}</option>
                {thietBis.map(t => <option key={t.id} value={t.ten_thiet_bi}>{t.ten_thiet_bi}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Trạng thái</label>
              <select
                required
                value={form.trang_thai}
                onChange={e => update('trang_thai', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
              >
                <option value="" disabled hidden>-- Chọn --</option>
                <option value="Đóng" className="text-red-600 font-bold">Đóng</option>
                <option value="Mở" className="text-green-600 font-bold">Mở</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Pha</label>
              <select
                required
                value={form.pha}
                onChange={e => update('pha', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
              >
                <option value="" disabled hidden>-- Chọn --</option>
                <option value="Chưa đấu pha">Chưa đấu pha</option>
                <option value="ABC">ABC</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="AB">AB</option>
                <option value="BC">BC</option>
                <option value="CA">CA</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tài sản</label>
              <select
                required
                value={form.tai_san}
                onChange={e => update('tai_san', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
              >
                <option value="" disabled hidden>-- Chọn --</option>
                <option value="ĐL">Điện lực (ĐL)</option>
                <option value="KH" className="text-blue-600 font-bold">Khách hàng (KH)</option>
                <option value="ĐN" className="text-red-600 font-bold">Điện nước (ĐN)</option>
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nguyên nhân / Nội dung biến động</label>
              <input
                type="text" required placeholder="VD: Lắp mới TBA Nguyễn Văn A 1x50kVA..."
                value={form.nguyen_nhan}
                onChange={e => update('nguyen_nhan', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Đơn vị thực hiện</label>
              <input
                type="text" placeholder="VD: Đội QLVH"
                value={form.don_vi_thuc_hien}
                onChange={e => update('don_vi_thuc_hien', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold"
              />
            </div>

            <div className="lg:col-span-4">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ghi chú thêm</label>
              <input
                type="text"
                value={form.ghi_chu}
                onChange={e => update('ghi_chu', e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg shadow hover:shadow-lg transition-all flex justify-center items-center gap-2 disabled:opacity-60"
            >
              {saving ? (
                <><i className="fa-solid fa-spinner fa-spin"></i> Đang lưu...</>
              ) : (
                <><i className="fa-solid fa-floppy-disk"></i> LƯU BIẾN ĐỘNG</>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Bảng "Vừa nhập trong phiên" */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-700 text-sm flex items-center gap-2">
            <i className="fa-solid fa-clock-rotate-left"></i> Vừa nhập trong phiên
          </h3>
          <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-0.5 rounded-full">
            {sessionRows.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Giờ nhập</th>
                <th className="px-4 py-3 whitespace-nowrap">Vị trí</th>
                <th className="px-4 py-3 whitespace-nowrap">TB / Pha / TS</th>
                <th className="px-4 py-3">Nội dung / Ghi chú</th>
                <th className="px-4 py-3 whitespace-nowrap">Đơn vị TH</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {sessionRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-slate-400 italic">
                    Chưa có dữ liệu mới nào
                  </td>
                </tr>
              ) : (
                sessionRows.map(item => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(item.thoi_gian_nhap)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-blue-700 text-sm">{item.tuyen}</div>
                      <div className="text-xs text-slate-600">{item.vi_tri_tru}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold">{item.thiet_bi}</div>
                      <div className="text-[10px] text-slate-500">
                        {item.pha} • <span className={taiSanColorClass(item.tai_san)}>{item.tai_san}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="truncate text-sm text-slate-700" title={item.nguyen_nhan}>{item.nguyen_nhan}</div>
                      {item.ghi_chu && (
                        <div className="truncate text-xs text-slate-400 italic" title={item.ghi_chu}>{item.ghi_chu}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{item.don_vi_thuc_hien || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${trangThaiBadgeClass(item.trang_thai)}`}>
                        {item.trang_thai}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
