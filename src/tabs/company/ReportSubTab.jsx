import { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime } from '../../lib/helpers';
import { sanitizeExcelRow } from '../../lib/security';
import { COLS_CHK, computeToStats } from '../../lib/timeStats';

// Sub-tab 3: Xuat bao cao Excel - loc thoi gian + don vi + noi dung
export default function ReportSubTab({ donVis, allBienDong, allProfiles }) {
  const { showToast } = useToast();
  const [timeFilter, setTimeFilter]   = useState('THIS_MONTH');
  const [customMonth, setCustomMonth] = useState('');
  const [scopeMode, setScopeMode]     = useState('ALL'); // ALL | SELECTED
  const [selectedIds, setSelectedIds] = useState([]);
  const [incOverview, setIncOverview]     = useState(true);
  const [incBacklog, setIncBacklog]       = useState(true);
  const [incLeaderboard, setIncLeaderboard] = useState(true);
  const [incTimeStats, setIncTimeStats]   = useState(true);
  const [busy, setBusy] = useState(false);

  const targetMonth = useMemo(() => {
    if (timeFilter === 'THIS_MONTH') {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    }
    if (timeFilter === 'CUSTOM') return customMonth || null;
    return null;
  }, [timeFilter, customMonth]);

  function toggleDonVi(id) {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }
  function selectAll() { setSelectedIds(donVis.map(d => d.id)); }
  function clearAll()  { setSelectedIds([]); }

  function handleExport() {
    if (busy) return;

    // Xac dinh don vi trong pham vi xuat
    const scopeIds = scopeMode === 'ALL' ? donVis.map(d => d.id) : selectedIds;
    if (scopeIds.length === 0) {
      showToast('Thiếu dữ liệu', 'Vui lòng chọn ít nhất 1 đơn vị', 'error');
      return;
    }
    if (!incOverview && !incBacklog && !incLeaderboard && !incTimeStats) {
      showToast('Thiếu nội dung', 'Vui lòng chọn ít nhất 1 nội dung xuất', 'error');
      return;
    }

    setBusy(true);
    try {
      const scopedDonVi = donVis.filter(d => scopeIds.includes(d.id));
      const scopedBD = allBienDong.filter(bd => {
        if (!scopeIds.includes(bd.don_vi_id)) return false;
        if (targetMonth && !bd.ngay_bien_dong?.startsWith(targetMonth)) return false;
        return true;
      });

      const wb = XLSX.utils.book_new();
      const today = new Date();

      // ============ Sheet 1: Tong quan ============
      if (incOverview) {
        const rows = scopedDonVi.map(d => {
          const items = scopedBD.filter(bd => bd.don_vi_id === d.id);
          const total = items.length;
          const complete = items.filter(r => r.chk_pmis && r.chk_oms && r.chk_cmis && r.chk_autocad).length;
          const stale = items.filter(r => {
            const done = r.chk_pmis && r.chk_oms && r.chk_cmis && r.chk_autocad;
            if (done) return false;
            return Math.floor((today - new Date(r.ngay_bien_dong)) / 86400000) > 7;
          }).length;
          const pct = total > 0 ? Math.round(complete * 100 / total) : 0;
          return [
            d.ma_quan_ly || '', d.ten_day_du, total, complete,
            items.filter(r => !r.chk_pmis).length,
            items.filter(r => !r.chk_oms).length,
            items.filter(r => !r.chk_cmis).length,
            items.filter(r => !r.chk_autocad).length,
            stale, `${pct}%`,
          ];
        });
        const aoa = [
          ['Mã quản lý','Đơn vị','Tổng BĐ','Hoàn tất','Chưa PMIS','Chưa OMS','Chưa CMIS','Chưa Autocad','Chậm >7 ngày','Tỷ lệ HT'],
          ...rows.map(sanitizeExcelRow),
        ];
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [{wch:12},{wch:32},{wch:10},{wch:10},{wch:12},{wch:12},{wch:12},{wch:14},{wch:14},{wch:10}];
        ws['!freeze'] = { xSplit: 0, ySplit: 1 };
        ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s:{r:0,c:0}, e:{r:aoa.length-1, c:9}}) };
        XLSX.utils.book_append_sheet(wb, ws, 'Tổng quan');
      }

      // ============ Sheet 2: Bien dong ton dong ============
      if (incBacklog) {
        const backlog = scopedBD
          .filter(r => !(r.chk_pmis && r.chk_oms && r.chk_cmis && r.chk_autocad))
          .map(r => {
            const dv = scopedDonVi.find(d => d.id === r.don_vi_id);
            const days = Math.floor((today - new Date(r.ngay_bien_dong)) / 86400000);
            const missing = [
              !r.chk_pmis    && 'PMIS',
              !r.chk_oms     && 'OMS',
              !r.chk_cmis    && 'CMIS',
              !r.chk_autocad && 'Autocad',
            ].filter(Boolean).join(', ');
            return [
              dv?.ten_day_du || r.don_vi_id,
              formatDate(r.ngay_bien_dong),
              days,
              r.tuyen, r.vi_tri_tru, r.thiet_bi, r.trang_thai, r.pha, r.tai_san,
              r.nguyen_nhan, r.don_vi_thuc_hien || '', r.ghi_chu || '',
              missing,
              r.nguoi_nhap, formatDateTime(r.thoi_gian_nhap),
            ];
          })
          .sort((a, b) => b[2] - a[2]);
        const aoa = [
          ['Đơn vị','Ngày BĐ','Số ngày tồn','Tuyến','Vị trí','Thiết bị','Trạng thái','Pha','Tài sản',
           'Nội dung','Đơn vị TH','Ghi chú','Còn thiếu','Người nhập','Thời gian nhập'],
          ...backlog.map(sanitizeExcelRow),
        ];
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [{wch:28},{wch:12},{wch:10},{wch:12},{wch:12},{wch:12},{wch:10},{wch:8},{wch:8},
                       {wch:40},{wch:24},{wch:20},{wch:20},{wch:24},{wch:20}];
        ws['!freeze'] = { xSplit: 0, ySplit: 1 };
        ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s:{r:0,c:0}, e:{r:aoa.length-1, c:14}}) };
        XLSX.utils.book_append_sheet(wb, ws, 'Biến động tồn đọng');
      }

      // ============ Sheet 3: Bang phong than toan nganh ============
      if (incLeaderboard) {
        const rows = [];
        for (const d of scopedDonVi) {
          const dvBD = scopedBD.filter(bd => bd.don_vi_id === d.id);
          const totalD = dvBD.length;
          if (totalD === 0) continue;
          const p = allProfiles.filter(x => x.don_vi_id === d.id);
          const pmisHolder    = p.find(x => x.nhiem_vu === 'PMIS')?.full_name    || 'Chưa phân công';
          const cmisHolder    = p.find(x => x.nhiem_vu === 'CMIS')?.full_name    || 'Chưa phân công';
          const autocadHolder = p.find(x => x.nhiem_vu === 'Autocad')?.full_name || 'Chưa phân công';
          rows.push([d.ten_day_du, 'Chuyên trách PMIS',    pmisHolder,    totalD, dvBD.filter(x => !x.chk_pmis).length]);
          rows.push([d.ten_day_du, 'Chuyên trách CMIS',    cmisHolder,    totalD, dvBD.filter(x => !x.chk_cmis).length]);
          rows.push([d.ten_day_du, 'Chuyên trách Autocad', autocadHolder, totalD, dvBD.filter(x => !x.chk_autocad).length]);
        }
        const aoa = [['Đơn vị','Vai trò','Người phụ trách','Tổng BĐ','Số lượt còn thiếu'], ...rows.map(sanitizeExcelRow)];
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [{wch:28},{wch:22},{wch:28},{wch:10},{wch:18}];
        ws['!freeze'] = { xSplit: 0, ySplit: 1 };
        ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s:{r:0,c:0}, e:{r:aoa.length-1, c:4}}) };
        XLSX.utils.book_append_sheet(wb, ws, 'Bảng phong thần');
      }

      // ============ Sheet 4: Thoi gian cap nhat (moi don vi x 4 to = 4 hang) ============
      if (incTimeStats) {
        const rows = [];
        for (const d of scopedDonVi) {
          const dvBD = scopedBD.filter(bd => bd.don_vi_id === d.id);
          if (dvBD.length === 0) continue;
          for (const col of COLS_CHK) {
            const s = computeToStats(dvBD, col);
            rows.push([
              d.ten_day_du,
              col.key,
              s.count,
              s.buckets.b1,
              s.buckets.b23,
              s.buckets.b45,
              s.buckets.b67,
              s.buckets.b7plus,
              s.avgDays === null ? '' : Number(s.avgDays.toFixed(1)),
            ]);
          }
        }
        const aoa = [
          ['Đơn vị','Tổ','Tổng lượt','≤1 ngày','2-3 ngày','4-5 ngày','6-7 ngày','>7 ngày','TB (ngày)'],
          ...rows.map(sanitizeExcelRow),
        ];
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [{wch:28},{wch:10},{wch:12},{wch:10},{wch:10},{wch:10},{wch:10},{wch:10},{wch:12}];
        ws['!freeze'] = { xSplit: 0, ySplit: 1 };
        ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s:{r:0,c:0}, e:{r:aoa.length-1, c:8}}) };
        XLSX.utils.book_append_sheet(wb, ws, 'Thời gian cập nhật');
      }

      // Ten file
      const pad = n => String(n).padStart(2, '0');
      const stamp = `${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}_${pad(today.getHours())}h${pad(today.getMinutes())}`;
      const monthTag = targetMonth ? `_${targetMonth}` : '_TatCa';
      XLSX.writeFile(wb, `BaoCaoBienDong_ToanNganh${monthTag}_${stamp}.xlsx`);
      showToast('Thành công', 'Đã xuất báo cáo Excel', 'success');
    } catch (err) {
      showToast('Thất bại', 'Lỗi khi xuất: ' + err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Khoang thoi gian */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
        <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
          <i className="fa-solid fa-calendar text-blue-600"></i> Khoảng thời gian
        </h4>
        <div className="flex items-center gap-3 flex-wrap">
          <select value={timeFilter} onChange={e => setTimeFilter(e.target.value)}
            className="text-sm border border-slate-300 rounded p-2 font-semibold bg-white text-slate-700 outline-none">
            <option value="ALL">Tất cả thời gian</option>
            <option value="THIS_MONTH">Trong tháng này</option>
            <option value="CUSTOM">Chọn tháng cụ thể...</option>
          </select>
          {timeFilter === 'CUSTOM' && (
            <input type="month" value={customMonth} onChange={e => setCustomMonth(e.target.value)}
              className="text-sm border border-slate-300 rounded p-2 font-semibold text-slate-700 outline-none" />
          )}
        </div>
      </div>

      {/* Pham vi don vi */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
        <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
          <i className="fa-solid fa-building text-blue-600"></i> Phạm vi đơn vị
        </h4>
        <div className="flex gap-4 mb-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" checked={scopeMode === 'ALL'}
              onChange={() => setScopeMode('ALL')} className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-semibold">Tất cả đơn vị ({donVis.length})</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" checked={scopeMode === 'SELECTED'}
              onChange={() => setScopeMode('SELECTED')} className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-semibold">Chọn cụ thể</span>
          </label>
        </div>
        {scopeMode === 'SELECTED' && (
          <div>
            <div className="flex gap-2 mb-2">
              <button onClick={selectAll} className="text-xs text-blue-600 hover:underline">Chọn tất cả</button>
              <span className="text-xs text-slate-300">·</span>
              <button onClick={clearAll} className="text-xs text-slate-500 hover:underline">Bỏ chọn</button>
              <span className="text-xs text-slate-400 ml-auto">Đã chọn: {selectedIds.length}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto bg-white p-3 rounded border border-slate-200">
              {donVis.map(d => (
                <label key={d.id} className="flex items-center gap-2 cursor-pointer text-sm hover:bg-slate-50 p-1 rounded">
                  <input type="checkbox" checked={selectedIds.includes(d.id)}
                    onChange={() => toggleDonVi(d.id)} className="w-4 h-4 text-blue-600" />
                  <span className="truncate">{d.ten_day_du}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Noi dung xuat */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
        <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
          <i className="fa-solid fa-list-check text-blue-600"></i> Nội dung xuất
        </h4>
        <div className="space-y-2">
          <label className="flex items-start gap-2 cursor-pointer p-2 hover:bg-white rounded">
            <input type="checkbox" checked={incOverview} onChange={e => setIncOverview(e.target.checked)}
              className="w-4 h-4 text-blue-600 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">Bảng tổng quan toàn ngành</p>
              <p className="text-xs text-slate-500">Số liệu tổng hợp mỗi đơn vị: tổng BĐ, hoàn tất, tồn đọng, tỷ lệ %</p>
            </div>
          </label>
          <label className="flex items-start gap-2 cursor-pointer p-2 hover:bg-white rounded">
            <input type="checkbox" checked={incBacklog} onChange={e => setIncBacklog(e.target.checked)}
              className="w-4 h-4 text-blue-600 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">Chi tiết biến động tồn đọng</p>
              <p className="text-xs text-slate-500">Danh sách bản ghi chưa hoàn tất từ tất cả đơn vị (sắp xếp theo số ngày tồn giảm dần)</p>
            </div>
          </label>
          <label className="flex items-start gap-2 cursor-pointer p-2 hover:bg-white rounded">
            <input type="checkbox" checked={incLeaderboard} onChange={e => setIncLeaderboard(e.target.checked)}
              className="w-4 h-4 text-blue-600 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">Bảng phong thần chuyên trách</p>
              <p className="text-xs text-slate-500">Danh sách người phụ trách PMIS/CMIS/Autocad của mỗi đơn vị và số lượt còn thiếu</p>
            </div>
          </label>
          <label className="flex items-start gap-2 cursor-pointer p-2 hover:bg-white rounded">
            <input type="checkbox" checked={incTimeStats} onChange={e => setIncTimeStats(e.target.checked)}
              className="w-4 h-4 text-blue-600 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">Thống kê thời gian cập nhật</p>
              <p className="text-xs text-slate-500">Phân bố số lượt cập nhật của từng tổ theo các mốc thời gian (≤1 / 2-3 / 4-5 / 6-7 / &gt;7 ngày) + trung bình</p>
            </div>
          </label>
        </div>
      </div>

      {/* Nut xuat */}
      <button
        onClick={handleExport}
        disabled={busy}
        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 rounded-xl shadow hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {busy
          ? <><i className="fa-solid fa-spinner fa-spin"></i> Đang xuất...</>
          : <><i className="fa-solid fa-file-excel text-xl"></i> XUẤT BÁO CÁO EXCEL</>}
      </button>
    </div>
  );
}
