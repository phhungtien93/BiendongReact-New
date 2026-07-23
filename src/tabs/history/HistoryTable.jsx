import { formatDate, formatDateTime, taiSanColorClass, trangThaiBadgeClass } from '../../lib/helpers';

// Bảng lịch sử biến động — style copy 100% từ app HTML gốc
// Cột thao tác sticky bên phải, chỉ Admin đơn vị mới thấy
export default function HistoryTable({ rows, isAdmin, onOpenView, onDelete, onEdit }) {
  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-400">
        <i className="fa-solid fa-inbox text-4xl mb-3"></i>
        <p>Không có biến động nào khớp bộ lọc</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Ngày BĐ</th>
              <th className="px-4 py-3 whitespace-nowrap">Tuyến / Vị trí</th>
              <th className="px-4 py-3 whitespace-nowrap">Thiết bị</th>
              <th className="px-4 py-3 whitespace-nowrap">Nội dung</th>
              <th className="px-4 py-3 whitespace-nowrap">Đơn vị TH</th>
              <th className="px-4 py-3 whitespace-nowrap">Ghi chú</th>
              <th className="px-4 py-3 text-center whitespace-nowrap">Trạng thái</th>
              <th className="px-4 py-3 whitespace-nowrap">Người nhập</th>
              {isAdmin && (
                <th className="px-4 py-3 whitespace-nowrap text-center sticky right-0 bg-slate-50">Thao tác</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(item => (
              <tr
                key={item.id}
                onClick={() => onOpenView(item.id)}
                className="bg-white even:bg-slate-50 hover:!bg-blue-50 transition-colors cursor-pointer group"
              >
                <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <i className="fa-regular fa-calendar text-slate-400"></i>
                    {formatDate(item.ngay_bien_dong)}
                  </div>
                  <div className="flex items-center gap-1 mt-1.5">
                    {[
                      { k: 'chk_pmis', l: 'P', title: 'PMIS' },
                      { k: 'chk_oms',  l: 'O', title: 'OMS' },
                      { k: 'chk_cmis', l: 'C', title: 'CMIS' },
                      { k: 'chk_autocad', l: 'A', title: 'Autocad' },
                    ].map(({ k, l, title }) => (
                      <span
                        key={k}
                        title={title}
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded border transition-colors ${
                          item[k]
                            ? 'bg-blue-100 text-blue-700 border-blue-300'
                            : 'bg-slate-50 text-slate-300 border-slate-200'
                        }`}
                      >{l}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 max-w-[150px]">
                  <div className="font-bold text-blue-600 truncate" title={item.tuyen}>{item.tuyen}</div>
                  <div className="text-slate-500 text-xs truncate" title={item.vi_tri_tru}>
                    <i className="fa-solid fa-location-dot text-[10px]"></i> {item.vi_tri_tru}
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="bg-slate-100 text-slate-800 text-xs font-semibold px-2 py-0.5 rounded border border-slate-200">
                    {item.thiet_bi}
                  </span>
                  <div className="text-[10px] text-slate-500 mt-1">
                    {item.pha} • <span className={taiSanColorClass(item.tai_san)}>{item.tai_san}</span>
                  </div>
                </td>
                <td className="px-4 py-3 min-w-[250px] whitespace-normal break-words text-slate-700">
                  {item.nguyen_nhan}
                </td>
                <td className="px-4 py-3 min-w-[120px] whitespace-normal break-words text-sm text-slate-600">
                  {item.don_vi_thuc_hien || '-'}
                </td>
                <td className="px-4 py-3 min-w-[180px] whitespace-normal break-words text-sm text-slate-500 italic">
                  {item.ghi_chu || '-'}
                </td>
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full border ${trangThaiBadgeClass(item.trang_thai)}`}>
                    {item.trang_thai}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-slate-700 max-w-[100px] truncate" title={item.nguoi_nhap}>
                      {item.nguoi_nhap || 'N/A'}
                    </span>
                    <span className="text-[10px] text-slate-400">{formatDateTime(item.thoi_gian_nhap)}</span>
                  </div>
                </td>
                {isAdmin && (
                  <td className="px-4 py-3 text-center whitespace-nowrap sticky right-0 bg-inherit">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); onEdit && onEdit(item.id); }}
                        className="text-slate-400 hover:text-blue-600 hover:bg-slate-100 p-2 rounded transition-all"
                        title="Chỉnh sửa"
                      >
                        <i className="fa-solid fa-pen-to-square"></i>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                        className="text-slate-400 hover:text-red-600 hover:bg-slate-100 p-2 rounded transition-all"
                        title="Xóa"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
