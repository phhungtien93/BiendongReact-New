import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, taiSanColorClass, trangThaiBadgeClass } from '../../lib/helpers';
import { sanitizeHtml } from '../../lib/security';
import PasswordConfirmModal from '../../components/PasswordConfirmModal';

// Modal xem chi tiết biến động — logic tick checklist giữ 100% như app HTML gốc
export default function ViewModal({ record, onClose, onUpdated }) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [passwordModal, setPasswordModal] = useState({ open: false, type: null, desired: null });

  if (!record) return null;

  const isAdmin = profile?.role === 'admin';

  // Kiểm tra quyền tick ô checklist theo nhiệm vụ
  function hasRightToCheck(chk) {
    if (chk === 'chk_pmis'    && profile.nhiem_vu === 'PMIS') return true;
    if (chk === 'chk_cmis'    && profile.nhiem_vu === 'CMIS') return true;
    if (chk === 'chk_autocad' && profile.nhiem_vu === 'Autocad') return true;
    if (chk === 'chk_oms'     && profile.full_name === record.nguoi_nhap) return true;
    return false;
  }

  // Click vào 1 ô checklist
  function handleCheckClick(chk) {
    const isCurrentlyChecked = record[chk] || false;
    if (isCurrentlyChecked) {
      if (!isAdmin) {
        showToast('Bị khóa', 'Tiến độ đã được đánh dấu hoàn thành. Chỉ Admin mới có quyền bỏ đánh dấu.', 'error');
        return;
      }
    } else {
      if (!hasRightToCheck(chk)) {
        showToast('Từ chối', 'Bạn không được phân công phụ trách phần việc này.', 'error');
        return;
      }
    }
    setPasswordModal({ open: true, type: chk, desired: !isCurrentlyChecked });
  }

  // Gọi khi PasswordConfirmModal xác nhận thành công
  async function performCheckUpdate() {
    const { type, desired } = passwordModal;
    const now = new Date().toISOString();
    const payload = {
      [type]: desired,
      [`${type}_user`]: desired ? profile.full_name : null,
      [`${type}_time`]: desired ? now : null,
    };
    const { error } = await supabase
      .from('bien_dong_luoi_dien')
      .update(payload)
      .eq('id', record.id);
    if (error) {
      showToast('Thất bại', error.message, 'error');
      return;
    }

    // Dọn thông báo khi tick hoàn thành (logic từ app HTML gốc)
    if (desired === true) {
      await supabase.from('thong_bao').delete()
        .eq('id_bien_dong', record.id)
        .eq('nguoi_nhan', profile.full_name);

      // Nếu đã đủ 4 ô, xóa hết thông báo còn lại của biến động này
      const allDone = { ...record, ...payload };
      if (allDone.chk_pmis && allDone.chk_oms && allDone.chk_cmis && allDone.chk_autocad) {
        await supabase.from('thong_bao').delete().eq('id_bien_dong', record.id);
      }
    }

    showToast('Thành công', 'Đã cập nhật tiến độ', 'success');
    onUpdated && onUpdated();
  }

  const checklistItems = [
    { key: 'chk_pmis',    label: 'Cập nhật PMIS' },
    { key: 'chk_oms',     label: 'Cập nhật OMS' },
    { key: 'chk_cmis',    label: 'Cập nhật CMIS' },
    { key: 'chk_autocad', label: 'Cập nhật Autocad' },
  ];

  const passwordTitle = passwordModal.type
    ? (passwordModal.desired ? 'Đánh dấu: ' : 'Bỏ đánh dấu: ') +
      checklistItems.find(c => c.key === passwordModal.type)?.label
    : '';

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto flex flex-col fade-in">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
            <h3 className="font-bold text-slate-800">
              <i className="fa-solid fa-circle-info text-blue-600 mr-2"></i>
              Chi Tiết Biến Động
            </h3>
            <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
              <i className="fa-solid fa-xmark text-xl"></i>
            </button>
          </div>

          <div className="p-6">
            {/* Cảnh báo bản ghi đã được sửa (nếu có) */}
            {record.lich_su_sua && (
              <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3 shadow-sm">
                <i className="fa-solid fa-triangle-exclamation text-amber-500 text-lg mt-0.5"></i>
                <div>
                  <h4 className="text-sm font-bold text-amber-800 mb-1">Bản ghi đã được chỉnh sửa</h4>
                  {/* lich_su_sua chua HTML do EditModal tao. Van sanitize
                      truoc khi render de phong nguoi ghi thang qua REST bo qua frontend. */}
                  <div
                    className="text-xs text-amber-700 leading-relaxed space-y-1"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(record.lich_su_sua) }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Cột trái — thông tin biến động */}
              <div className="lg:col-span-3 space-y-4 text-sm text-slate-700 lg:border-r border-slate-100 lg:pr-8">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-100 pb-4">
                  <Field label="Ngày biến động" value={formatDate(record.ngay_bien_dong)} />
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Trạng thái</p>
                    <span className={`px-2 py-1 rounded-full text-xs font-bold border inline-block ${trangThaiBadgeClass(record.trang_thai)}`}>
                      {record.trang_thai}
                    </span>
                  </div>
                  <Field label="Phát tuyến" value={record.tuyen} valueClass="font-bold text-blue-600" />
                  <Field label="Vị trí trụ" value={record.vi_tri_tru} />
                </div>
                <div className="grid grid-cols-3 gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Thiết bị</p>
                    <p className="font-medium bg-slate-100 inline-block px-2 py-0.5 rounded">{record.thiet_bi || '-'}</p>
                  </div>
                  <Field label="Pha" value={record.pha} />
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tài sản</p>
                    <p className={`font-medium ${taiSanColorClass(record.tai_san)}`}>{record.tai_san || '-'}</p>
                  </div>
                </div>
                <div className="border-b border-slate-100 pb-4">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Nguyên nhân / Nội dung</p>
                  <p className="mt-1 bg-blue-50/50 p-3 rounded-lg border border-blue-100 text-slate-800 leading-relaxed break-words">
                    {record.nguyen_nhan || '-'}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-slate-100 pb-4">
                  <Field label="Đơn vị thực hiện" value={record.don_vi_thuc_hien} />
                  <Field label="Ghi chú thêm" value={record.ghi_chu} valueClass="italic text-slate-600" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Người nhập" value={record.nguoi_nhap} valueClass="font-semibold text-slate-800" />
                  <Field label="Thời gian nhập" value={formatDateTime(record.thoi_gian_nhap)} valueClass="text-xs text-slate-500" />
                </div>
              </div>

              {/* Cột phải — checklist tiến độ */}
              <div className="lg:col-span-1">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2 mb-4">
                  <i className="fa-solid fa-list-check mr-2"></i>Tiến độ cập nhật
                </h4>
                <div className="space-y-3">
                  {checklistItems.map(({ key, label }) => {
                    const checked = !!record[key];
                    const canClick = isAdmin ? true : (checked ? false : hasRightToCheck(key));
                    return (
                      <ChecklistItem
                        key={key}
                        label={label}
                        checked={checked}
                        canClick={canClick}
                        title={
                          checked
                            ? (isAdmin ? 'Bỏ đánh dấu (Quyền Admin)' : 'Chỉ Admin mới có quyền bỏ đánh dấu')
                            : (canClick ? 'Đánh dấu hoàn tất' : 'Bạn không phụ trách phần việc này')
                        }
                        onClick={() => handleCheckClick(key)}
                        info={
                          checked && record[`${key}_user`]
                            ? {
                                user: record[`${key}_user`],
                                time: formatDateTime(record[`${key}_time`]),
                              }
                            : null
                        }
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <PasswordConfirmModal
        open={passwordModal.open}
        title={passwordTitle}
        actionLabel="XÁC NHẬN"
        onClose={() => setPasswordModal({ open: false, type: null, desired: null })}
        onConfirm={performCheckUpdate}
      />
    </>
  );
}

function Field({ label, value, valueClass = 'font-semibold text-slate-900' }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <p className={`${valueClass} break-words`}>{value || '-'}</p>
    </div>
  );
}

function ChecklistItem({ label, checked, canClick, title, info, onClick }) {
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-lg overflow-hidden">
      <label
        title={title}
        onClick={canClick ? onClick : undefined}
        className={`
          flex items-center gap-3 p-3 transition-colors duration-200
          ${canClick ? 'hover:bg-blue-50 cursor-pointer' : 'cursor-not-allowed opacity-60 bg-slate-100'}
        `}
      >
        <input
          type="checkbox"
          checked={checked}
          readOnly
          className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 pointer-events-none"
        />
        <span className="text-sm font-semibold text-slate-700">{label}</span>
      </label>
      {info && (
        <div className="px-3 pb-3 pt-1 ml-8 text-[11px] text-slate-500 border-t border-slate-100/50 mt-0.5">
          <div className="flex items-center gap-1.5 mb-0.5">
            <i className="fa-solid fa-user-check text-green-600"></i>
            <span className="font-semibold text-slate-800">{info.user}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <i className="fa-regular fa-clock text-slate-400"></i>
            <span>{info.time}</span>
          </div>
        </div>
      )}
    </div>
  );
}
