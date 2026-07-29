import { useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../lib/helpers';
import { sanitizeExcelCell } from '../../lib/security';

// Khoi sao luu du lieu - xuat CSV + XLSX cua toan bo bien dong trong don vi
// Logic copy tu app HTML goc, giu nguyen dinh dang cot
const BACKUP_COLUMNS = [
  ['id', 'ID'],
  ['ngay_bien_dong', 'Ngày biến động'],
  ['tuyen', 'Phát tuyến'],
  ['vi_tri_tru', 'Vị trí trụ'],
  ['thiet_bi', 'Thiết bị'],
  ['pha', 'Pha'],
  ['tai_san', 'Tài sản'],
  ['nguyen_nhan', 'Nguyên nhân / Nội dung'],
  ['don_vi_thuc_hien', 'Đơn vị thực hiện'],
  ['ghi_chu', 'Ghi chú'],
  ['trang_thai', 'Trạng thái'],
  ['nguoi_nhap', 'Người nhập'],
  ['thoi_gian_nhap', 'Thời gian nhập'],
  ['chk_pmis', 'PMIS'],
  ['chk_pmis_user', 'PMIS - Người cập nhật'],
  ['chk_pmis_time', 'PMIS - Thời gian'],
  ['chk_oms', 'OMS'],
  ['chk_oms_user', 'OMS - Người cập nhật'],
  ['chk_oms_time', 'OMS - Thời gian'],
  ['chk_cmis', 'CMIS'],
  ['chk_cmis_user', 'CMIS - Người cập nhật'],
  ['chk_cmis_time', 'CMIS - Thời gian'],
  ['chk_autocad', 'Autocad'],
  ['chk_autocad_user', 'Autocad - Người cập nhật'],
  ['chk_autocad_time', 'Autocad - Thời gian'],
  ['created_at', 'Thời gian tạo bản ghi'],
  ['lich_su_sua', 'Lịch sử chỉnh sửa'],
];

function formatBackupValue(key, val) {
  // Cot checklist: null/false -> FALSE, true -> TRUE (xu ly TRUOC khi loc null)
  if (['chk_pmis', 'chk_oms', 'chk_cmis', 'chk_autocad'].includes(key)) {
    return val === true ? 'TRUE' : 'FALSE';
  }
  if (val === null || val === undefined) return '';
  if (['thoi_gian_nhap','created_at','chk_pmis_time','chk_oms_time','chk_cmis_time','chk_autocad_time'].includes(key)) {
    return formatDateTime(val);
  }
  if (key === 'lich_su_sua') {
    return String(val).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  return String(val);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function BackupCard() {
  const { donVi } = useAuth();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [lastBackup, setLastBackup] = useState(null);

  async function fetchAllBienDong() {
    const pageSize = 1000;
    let from = 0; let all = [];
    while (true) {
      const { data, error } = await supabase
        .from('bien_dong_luoi_dien')
        .select('*')
        .order('ngay_bien_dong', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, from + pageSize - 1);
      if (error) throw error;
      if (!data || data.length === 0) break;
      all = all.concat(data);
      if (data.length < pageSize) break;
      from += pageSize;
    }
    return all;
  }

  async function handleBackup() {
    if (busy) return;
    setBusy(true);
    try {
      const rows = await fetchAllBienDong();
      if (rows.length === 0) {
        showToast('Thông báo', 'Chưa có dữ liệu để sao lưu', 'info');
        return;
      }

      const headers = BACKUP_COLUMNS.map(c => c[1]);
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}h${pad(now.getMinutes())}`;
      const donViSlug = donVi?.id || 'DV';

      const matrix = rows.map(r => BACKUP_COLUMNS.map(([k]) => sanitizeExcelCell(formatBackupValue(k, r[k]))));

      // CSV (BOM \uFEFF de Excel mo khong loi font tieng Viet)
      const csvEscape = s => {
        s = String(s ?? '');
        return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const csv = ['\uFEFF' + [headers.map(csvEscape).join(','),
        ...matrix.map(row => row.map(csvEscape).join(','))].join('\r\n')].join('');
      triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
        `SaoLuu_BienDong_${donViSlug}_${stamp}.csv`);

      // XLSX
      const aoa = [headers, ...matrix];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = BACKUP_COLUMNS.map(([key]) => {
        if (key === 'nguyen_nhan') return { wch: 40 };
        if (key === 'lich_su_sua') return { wch: 50 };
        if (key === 'ghi_chu' || key === 'don_vi_thuc_hien') return { wch: 24 };
        if (key.endsWith('_time') || key === 'thoi_gian_nhap' || key === 'created_at') return { wch: 20 };
        if (key.endsWith('_user') || key === 'nguoi_nhap' || key === 'tuyen') return { wch: 18 };
        return { wch: 14 };
      });
      ws['!freeze'] = { xSplit: 0, ySplit: 1 };
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: {r:0,c:0}, e: {r:matrix.length, c:headers.length-1} }) };
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Lịch sử biến động');
      XLSX.writeFile(wb, `SaoLuu_BienDong_${donViSlug}_${stamp}.xlsx`);

      setLastBackup({ time: now.toLocaleString('vi-VN'), count: rows.length });
      showToast('Thành công', `Đã sao lưu ${rows.length} biến động (CSV + Excel)`, 'success');
    } catch (err) {
      showToast('Thất bại', 'Lỗi sao lưu: ' + err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
        <h3 className="font-bold text-slate-800">
          <i className="fa-solid fa-database text-blue-600 mr-2"></i>Sao Lưu Dữ Liệu Biến Động
        </h3>
      </div>
      <div className="p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div className="text-sm text-slate-600 space-y-1">
          <p>Tải toàn bộ lịch sử biến động của đơn vị về máy để lưu trữ, phòng khi sự cố hệ thống.</p>
          <p className="text-xs text-slate-400">
            Xuất đồng thời <b>1 file Excel (.xlsx)</b> đúng định dạng để xem/điền tay và <b>1 file CSV</b> để khôi phục dữ liệu khi cần.
          </p>
          {lastBackup && (
            <p className="text-xs text-slate-400 italic">
              Lần sao lưu gần nhất: {lastBackup.time} — {lastBackup.count} bản ghi
            </p>
          )}
        </div>
        <button
          onClick={handleBackup}
          disabled={busy}
          className="shrink-0 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg shadow hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy
            ? <><i className="fa-solid fa-spinner fa-spin"></i> Đang sao lưu...</>
            : <><i className="fa-solid fa-cloud-arrow-down"></i> SAO LƯU VỀ MÁY</>}
        </button>
      </div>
    </div>
  );
}
