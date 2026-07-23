import { useEffect } from 'react';
import { formatDate, formatDateTime, taiSanColorClass, trangThaiBadgeClass } from '../../lib/helpers';

// Modal hien thi danh sach bien dong cu the (khi click con so trong dashboard)
// Dung chung giua Overview va Detail sub-tab
export default function BienDongListModal({ title, items, onClose }) {
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col fade-in">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-slate-800">
              <i className="fa-solid fa-list-check text-blue-600 mr-2"></i>{title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{items.length} bản ghi</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          {items.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <i className="fa-solid fa-inbox text-3xl mb-2 block"></i>
              Không có bản ghi nào trong nhóm này
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-3 py-2.5 text-left whitespace-nowrap">Ngày BĐ</th>
                  <th className="px-3 py-2.5 text-left whitespace-nowrap">Tuyến / Vị trí</th>
                  <th className="px-3 py-2.5 text-left">Nội dung</th>
                  <th className="px-3 py-2.5 text-left whitespace-nowrap">TB / Pha / TS</th>
                  <th className="px-3 py-2.5 text-center whitespace-nowrap">Trạng thái</th>
                  <th className="px-3 py-2.5 text-center whitespace-nowrap">Tiến độ</th>
                  <th className="px-3 py-2.5 text-left whitespace-nowrap">Người nhập</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map(item => {
                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3 whitespace-nowrap">{formatDate(item.ngay_bien_dong)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-bold text-blue-600">{item.tuyen}</div>
                        <div className="text-[10px] text-slate-500">{item.vi_tri_tru}</div>
                      </td>
                      <td className="px-3 py-3 max-w-xs">
                        <div className="text-slate-700 break-words" title={item.nguyen_nhan}>{item.nguyen_nhan}</div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="bg-slate-100 text-slate-800 text-[11px] font-semibold px-1.5 py-0.5 rounded">
                          {item.thiet_bi}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {item.pha} · <span className={taiSanColorClass(item.tai_san)}>{item.tai_san}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${trangThaiBadgeClass(item.trang_thai)}`}>
                          {item.trang_thai}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <div className="flex gap-1 justify-center">
                          {[
                            { k: 'chk_pmis',    l: 'P' },
                            { k: 'chk_oms',     l: 'O' },
                            { k: 'chk_cmis',    l: 'C' },
                            { k: 'chk_autocad', l: 'A' },
                          ].map(({ k, l }) => (
                            <span key={k} className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                              item[k]
                                ? 'bg-blue-100 text-blue-700 border-blue-300'
                                : 'bg-slate-50 text-slate-300 border-slate-200'
                            }`}>{l}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-xs">
                        <div className="font-semibold text-slate-700 max-w-[140px] truncate" title={item.nguoi_nhap}>
                          {item.nguoi_nhap}
                        </div>
                        <div className="text-[10px] text-slate-400">{formatDateTime(item.thoi_gian_nhap)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 shrink-0 flex justify-end">
          <button onClick={onClose}
            className="bg-slate-600 hover:bg-slate-700 text-white font-semibold py-2 px-4 rounded-lg text-sm">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
