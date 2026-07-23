import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatsFilter from './StatsFilter';
import StatsProgress from './StatsProgress';
import StatsLeaderboard from './StatsLeaderboard';
import { sanitizeExcelRow } from '../../lib/security';
import { COLS_CHK, computeToStats } from '../../lib/timeStats';

// Tab Thong Ke - Tinh 100% tu client (loc theo thoi gian) + xuat Excel + drill-down
export default function TabStats({ onDrillDown }) {
  const { isAdmin, donVi } = useAuth();
  const { showToast } = useToast();
  const [bienDong, setBienDong] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [timeFilter, setTimeFilter] = useState('THIS_MONTH');
  const [customMonth, setCustomMonth] = useState('');

  async function load() {
    setLoading(true);
    const [bdRes, pRes] = await Promise.all([
      supabase.from('bien_dong_luoi_dien')
        .select('nguoi_nhap, ngay_bien_dong, chk_pmis, chk_oms, chk_cmis, chk_autocad'),
      supabase.from('profiles').select('full_name, nhiem_vu'),
    ]);
    if (bdRes.error) showToast('Lỗi', 'Không tải được dữ liệu: ' + bdRes.error.message, 'error');
    if (pRes.error) showToast('Lỗi', 'Không tải được profiles: ' + pRes.error.message, 'error');
    setBienDong(bdRes.data || []);
    setProfiles(pRes.data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function handleFilterChange(field, value) {
    if (field === 'timeFilter') setTimeFilter(value);
    if (field === 'customMonth') setCustomMonth(value);
  }

  // Xac dinh thang muc tieu tu bo loc
  const targetMonth = useMemo(() => {
    if (timeFilter === 'THIS_MONTH') {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
    if (timeFilter === 'CUSTOM') return customMonth || null;
    return null; // ALL
  }, [timeFilter, customMonth]);

  // Loc du lieu theo thang
  const targetData = useMemo(() => {
    if (!targetMonth) return bienDong;
    return bienDong.filter(it => it.ngay_bien_dong?.startsWith(targetMonth));
  }, [bienDong, targetMonth]);

  // Nguoi giu ghe chuyen mon
  const pmisHolder    = profiles.find(u => u.nhiem_vu === 'PMIS')?.full_name    || 'Chưa phân công';
  const cmisHolder    = profiles.find(u => u.nhiem_vu === 'CMIS')?.full_name    || 'Chưa phân công';
  const autocadHolder = profiles.find(u => u.nhiem_vu === 'Autocad')?.full_name || 'Chưa phân công';
  const validOmsUsers = profiles.filter(u => u.nhiem_vu === 'OMS').map(u => u.full_name);

  // Dem tien do
  const counts = useMemo(() => {
    const c = { pmis: 0, oms: 0, cmis: 0, autocad: 0 };
    targetData.forEach(it => {
      if (it.chk_pmis) c.pmis++;
      if (it.chk_oms) c.oms++;
      if (it.chk_cmis) c.cmis++;
      if (it.chk_autocad) c.autocad++;
    });
    return c;
  }, [targetData]);

  const total = targetData.length;

  // Xay dung Bang Phong Than
  const leaderboard = useMemo(() => {
    if (total === 0) return [];

    const pmisBacklog    = total - counts.pmis;
    const cmisBacklog    = total - counts.cmis;
    const autocadBacklog = total - counts.autocad;

    // Tinh thoi gian TB cho tung to (chuyen mon)
    const timePmis    = computeToStats(targetData, COLS_CHK.find(c => c.key === 'PMIS'));
    const timeCmis    = computeToStats(targetData, COLS_CHK.find(c => c.key === 'CMIS'));
    const timeAutocad = computeToStats(targetData, COLS_CHK.find(c => c.key === 'Autocad'));

    // Trach nhiem tuyen dau (chuyen mon)
    const items = [
      { name: pmisHolder,    roleName: 'Chuyên trách PMIS',    missingTasks: pmisBacklog,    total, type: 'dept', icon: 'fa-desktop',              avgDays: timePmis.avgDays },
      { name: cmisHolder,    roleName: 'Chuyên trách CMIS',    missingTasks: cmisBacklog,    total, type: 'dept', icon: 'fa-file-invoice-dollar', avgDays: timeCmis.avgDays },
      { name: autocadHolder, roleName: 'Chuyên trách Autocad', missingTasks: autocadBacklog, total, type: 'dept', icon: 'fa-pen-ruler',           avgDays: timeAutocad.avgDays },
    ];

    // Truc ban van hanh: gom theo nguoi_nhap + tinh TB rieng cho tung nguoi
    const trucBanStats = {};
    const omsCol = COLS_CHK.find(c => c.key === 'OMS');
    targetData.forEach(it => {
      const user = it.nguoi_nhap;
      if (user && validOmsUsers.includes(user)) {
        if (!trucBanStats[user]) trucBanStats[user] = { name: user, total: 0, missingTasks: 0, records: [] };
        trucBanStats[user].total++;
        if (!it.chk_oms) trucBanStats[user].missingTasks++;
        trucBanStats[user].records.push(it);
      }
    });
    Object.values(trucBanStats).forEach(s => {
      const timeOms = computeToStats(s.records, omsCol);
      items.push({
        name: s.name, roleName: 'Trực ban vận hành',
        missingTasks: s.missingTasks, total: s.total, type: 'user',
        avgDays: timeOms.avgDays,
      });
    });

    // Sap xep: dept truoc user, moi nhom xep theo missingTasks giam dan
    items.sort((a, b) => {
      if (a.type === 'dept' && b.type === 'user') return -1;
      if (a.type === 'user' && b.type === 'dept') return 1;
      return b.missingTasks - a.missingTasks;
    });
    return items;
  }, [total, counts, targetData, pmisHolder, cmisHolder, autocadHolder, validOmsUsers]);

  // Drill-down: chuyen sang tab Lich Su kem bo loc tuong ung
  function handleDrillDown(item) {
    if (!isAdmin || !onDrillDown) return;
    const filter = {
      month: targetMonth || 'ALL',
      nguoiNhap: 'ALL',
      status: 'ALL',
    };
    if (item.type === 'user') {
      filter.nguoiNhap = item.name;
      filter.status = 'MISSING_OMS';
      showToast('Thông tin', `Đang lọc biến động chưa check OMS của: ${item.name}`, 'info');
    } else {
      if (item.roleName.includes('PMIS'))    filter.status = 'MISSING_PMIS';
      if (item.roleName.includes('CMIS'))    filter.status = 'MISSING_CMIS';
      if (item.roleName.includes('Autocad')) filter.status = 'MISSING_AUTOCAD';
      showToast('Thông tin', `Đang lọc danh sách tồn đọng của: ${item.roleName}`, 'info');
    }
    onDrillDown(filter);
  }

  // Xuat Excel (chi Admin)
  function handleExportExcel() {
    if (!isAdmin) return;
    if (leaderboard.length === 0) {
      showToast('Thông báo', 'Không có dữ liệu để xuất', 'info');
      return;
    }

    // Sheet 1: Tien do tong quan
    const progressAoa = [
      ['CHỈ SỐ', 'ĐÃ HOÀN THÀNH', 'TỔNG SỐ', 'TỶ LỆ %'],
      ['Cập nhật PMIS',    counts.pmis,    total, total ? `${Math.round(counts.pmis/total*100)}%`    : '0%'],
      ['Cập nhật OMS',     counts.oms,     total, total ? `${Math.round(counts.oms/total*100)}%`     : '0%'],
      ['Cập nhật CMIS',    counts.cmis,    total, total ? `${Math.round(counts.cmis/total*100)}%`    : '0%'],
      ['Cập nhật Autocad', counts.autocad, total, total ? `${Math.round(counts.autocad/total*100)}%` : '0%'],
    ];
    const wsProgress = XLSX.utils.aoa_to_sheet(progressAoa);
    wsProgress['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 12 }, { wch: 12 }];

    // Sheet 2: Bang Phong Than
    const leaderAoa = [
      ['STT', 'Tài khoản / Chức danh', 'Loại', 'Biến động liên quan', 'Đã cập nhật', 'Còn thiếu', 'Tỷ lệ %', 'TB (ngày)'],
      ...leaderboard.map((item, i) => {
        const done = item.total - item.missingTasks;
        const percent = item.total > 0 ? Math.round((done / item.total) * 100) : 100;
        const label = item.type === 'user'
          ? `Trực ban: ${item.name}`
          : `${item.name} (${item.roleName})`;
        const avgDisp = item.avgDays === null || item.avgDays === undefined ? '' : Number(item.avgDays.toFixed(1));
        return sanitizeExcelRow([i + 1, label, item.type === 'user' ? 'Trực ban' : 'Chuyên trách',
                item.total, done, item.missingTasks, `${percent}%`, avgDisp]);
      }),
    ];
    const wsLeader = XLSX.utils.aoa_to_sheet(leaderAoa);
    wsLeader['!cols'] = [{ wch: 6 }, { wch: 45 }, { wch: 14 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 12 }];
    wsLeader['!freeze'] = { xSplit: 0, ySplit: 1 };
    wsLeader['!autofilter'] = { ref: XLSX.utils.encode_range({ s: {r:0,c:0}, e: {r:leaderAoa.length-1, c:7} }) };

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsProgress, 'Tiến độ tổng quan');
    XLSX.utils.book_append_sheet(wb, wsLeader,   'Bảng phong thần');

    const now = new Date();
    const pad = n => String(n).padStart(2,'0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}h${pad(now.getMinutes())}`;
    const monthTag = targetMonth ? `_${targetMonth}` : '_TatCa';
    XLSX.writeFile(wb, `ThongKe_${donVi?.id || 'DV'}${monthTag}_${stamp}.xlsx`);
    showToast('Thành công', 'Đã xuất báo cáo Excel', 'success');
  }

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6 fade-in">
      {/* Card 1: Tien do cap nhat */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <i className="fa-solid fa-bars-progress text-blue-600"></i>
            Tiến Độ Cập Nhật Hệ Thống
          </h3>
          <StatsFilter
            timeFilter={timeFilter}
            customMonth={customMonth}
            onChange={handleFilterChange}
            onRefresh={load}
          />
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400">
            <i className="fa-solid fa-spinner fa-spin text-2xl text-blue-500 mb-2 block"></i>
            Đang tính toán số liệu...
          </div>
        ) : total === 0 ? (
          <div className="p-6 text-center text-slate-500">
            {bienDong.length === 0
              ? 'Chưa có dữ liệu biến động.'
              : 'Không có biến động nào phát sinh trong khoảng thời gian này.'}
          </div>
        ) : (
          <StatsProgress counts={counts} total={total} />
        )}
      </div>

      {/* Card 2: Bang Phong Than */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <i className="fa-solid fa-clipboard-list text-amber-500"></i>
            Thống Kê Trách Nhiệm Cập Nhật Và Tiến Độ Thực Hiện
          </h3>
          {isAdmin && total > 0 && (
            <button
              onClick={handleExportExcel}
              className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded font-semibold transition-colors flex items-center gap-1 shadow-sm"
            >
              <i className="fa-solid fa-file-excel"></i> Xuất Excel
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-4 text-center text-slate-400">Đang tải...</div>
        ) : total === 0 ? (
          <div className="p-6 text-center text-green-600 font-bold">
            <i className="fa-solid fa-circle-check mr-2"></i>
            Không có công việc tồn đọng trong khoảng thời gian này!
          </div>
        ) : (
          <StatsLeaderboard
            leaderboard={leaderboard}
            isAdmin={isAdmin}
            onDrillDown={handleDrillDown}
          />
        )}
      </div>
    </div>
  );
}
