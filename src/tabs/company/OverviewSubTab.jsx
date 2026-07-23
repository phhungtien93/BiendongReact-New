import { useMemo, useState } from 'react';
import BienDongListModal from './BienDongListModal';

// Sub-tab 1: Tong quan toan nganh
// - KPI cards
// - 2 tab bang xep hang: "Theo ton dong" | "Theo thoi gian cap nhat"

// Ham tinh so ngay giua 2 moc (them 1 de bao gom ca ngay bat dau)
function daysBetween(startISO, endMillis) {
  return Math.max(0, Math.floor((endMillis - new Date(startISO).getTime()) / 86400000));
}

// Xac dinh khoang thoi gian tu so ngay
function bucketOf(days) {
  if (days <= 1) return 'b1';
  if (days <= 3) return 'b23';
  if (days <= 5) return 'b45';
  if (days <= 7) return 'b67';
  return 'b7plus';
}

export default function OverviewSubTab({ donVis, allBienDong, onOpenDetail, onReload }) {
  const [timeFilter, setTimeFilter] = useState('THIS_MONTH');
  const [customMonth, setCustomMonth] = useState('');
  const [rankMode, setRankMode] = useState('BACKLOG'); // 'BACKLOG' | 'SPEED'
  const [modalConfig, setModalConfig] = useState(null);

  const targetMonth = useMemo(() => {
    if (timeFilter === 'THIS_MONTH') {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    }
    if (timeFilter === 'CUSTOM') return customMonth || null;
    return null;
  }, [timeFilter, customMonth]);

  const filteredBD = useMemo(() => {
    if (!targetMonth) return allBienDong;
    return allBienDong.filter(bd => bd.ngay_bien_dong?.startsWith(targetMonth));
  }, [allBienDong, targetMonth]);

  const now = Date.now();

  // ============ Tinh so lieu cho MOI don vi ============
  const donViStats = useMemo(() => {
    return donVis.map(dv => {
      const rows = filteredBD.filter(bd => bd.don_vi_id === dv.id);
      const total = rows.length;
      const complete = rows.filter(r => r.chk_pmis && r.chk_oms && r.chk_cmis && r.chk_autocad).length;
      const missPmis    = rows.filter(r => !r.chk_pmis).length;
      const missOms     = rows.filter(r => !r.chk_oms).length;
      const missCmis    = rows.filter(r => !r.chk_cmis).length;
      const missAutocad = rows.filter(r => !r.chk_autocad).length;
      const totalMissing = missPmis + missOms + missCmis + missAutocad;
      const pctComplete = total > 0 ? Math.round(complete * 100 / total) : null;

      // ==== Thong ke thoi gian cap nhat (gop 4 muc P/O/C/A) ====
      const timeBuckets = { b1: 0, b23: 0, b45: 0, b67: 0, b7plus: 0 };
      const timeByBucket = { b1: [], b23: [], b45: [], b67: [], b7plus: [] };
      let sumDays = 0;
      let cntLuot = 0;
      const cols = [
        { chk: 'chk_pmis',    time: 'chk_pmis_time' },
        { chk: 'chk_oms',     time: 'chk_oms_time' },
        { chk: 'chk_cmis',    time: 'chk_cmis_time' },
        { chk: 'chk_autocad', time: 'chk_autocad_time' },
      ];
      rows.forEach(r => {
        cols.forEach(({ chk, time }) => {
          if (!r.thoi_gian_nhap) return;
          const startMs = new Date(r.thoi_gian_nhap).getTime();
          let days;
          if (r[chk]) {
            // Da tick: tinh tu luc nhap den luc tick
            if (!r[time]) return;
            days = Math.max(0, Math.floor((new Date(r[time]).getTime() - startMs) / 86400000));
          } else {
            // Chua tick: tinh tu luc nhap den bay gio
            days = Math.max(0, Math.floor((now - startMs) / 86400000));
          }
          const b = bucketOf(days);
          timeBuckets[b]++;
          timeByBucket[b].push(r);
          sumDays += days;
          cntLuot++;
        });
      });
      const avgDays = cntLuot > 0 ? (sumDays / cntLuot).toFixed(1) : null;

      return {
        ...dv,
        total, complete, pctComplete,
        missPmis, missOms, missCmis, missAutocad, totalMissing,
        timeBuckets, timeByBucket, totalLuot: cntLuot, avgDays,
      };
    });
  }, [donVis, filteredBD, now]);

  // Sap xep theo mode
  const sortedDonVi = useMemo(() => {
    const list = [...donViStats];
    if (rankMode === 'BACKLOG') {
      list.sort((a, b) => b.totalMissing - a.totalMissing);
    } else {
      // Theo toc do: uu tien so luot >7 ngay giam dan (don vi cham nhat len dau)
      list.sort((a, b) => b.timeBuckets.b7plus - a.timeBuckets.b7plus);
    }
    return list;
  }, [donViStats, rankMode]);

  // KPI
  const kpi = useMemo(() => {
    const totalBD = donViStats.reduce((s, d) => s + d.total, 0);
    const totalComplete = donViStats.reduce((s, d) => s + d.complete, 0);
    const donViCoTon = donViStats.filter(d => d.totalMissing > 0).length;
    const avgPct = totalBD > 0 ? Math.round(totalComplete * 100 / totalBD) : 0;
    return { totalBD, donViCoTon, avgPct };
  }, [donViStats]);

  return (
    <div className="space-y-6">
      {/* Bo loc thoi gian */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm font-semibold text-slate-700">Khoảng thời gian:</span>
        <select value={timeFilter} onChange={e => setTimeFilter(e.target.value)}
          className="text-sm border border-slate-300 rounded p-2 font-semibold bg-white text-slate-700 outline-none focus:ring-1 focus:ring-blue-500">
          <option value="ALL">Tất cả thời gian</option>
          <option value="THIS_MONTH">Trong tháng này</option>
          <option value="CUSTOM">Chọn tháng cụ thể...</option>
        </select>
        {timeFilter === 'CUSTOM' && (
          <input type="month" value={customMonth} onChange={e => setCustomMonth(e.target.value)}
            className="text-sm border border-slate-300 rounded p-2 font-semibold text-slate-700 outline-none" />
        )}
        <button onClick={onReload}
          className="text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded transition-colors">
          <i className="fa-solid fa-rotate mr-1"></i> Làm mới
        </button>
      </div>

      {/* 3 KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard label="Tổng biến động toàn ngành" value={kpi.totalBD}
          icon="fa-database" bg="bg-blue-100 text-blue-600" />
        <KpiCard label="Đơn vị đang có tồn đọng" value={`${kpi.donViCoTon}/${donVis.length}`}
          icon="fa-triangle-exclamation" bg="bg-amber-100 text-amber-600" />
        <KpiCard label="Tỷ lệ hoàn thành TB" value={`${kpi.avgPct}%`}
          icon="fa-chart-line" bg="bg-green-100 text-green-600" />
      </div>

      {/* Bang xep hang + 2 tab */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <i className="fa-solid fa-ranking-star text-blue-600"></i>
              Bảng xếp hạng đơn vị
            </h3>
            <p className="text-xs text-slate-500 mt-1">Click vào tên đơn vị hoặc con số để xem chi tiết</p>
          </div>
          <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1">
            <TabButton active={rankMode === 'BACKLOG'} onClick={() => setRankMode('BACKLOG')}
              icon="fa-triangle-exclamation" label="Theo tồn đọng" />
            <TabButton active={rankMode === 'SPEED'} onClick={() => setRankMode('SPEED')}
              icon="fa-clock" label="Theo thời gian cập nhật" />
          </div>
        </div>

        <div className="overflow-x-auto">
          {rankMode === 'BACKLOG' ? (
            <BacklogTable sortedDonVi={sortedDonVi} filteredBD={filteredBD}
              onOpenDetail={onOpenDetail} setModalConfig={setModalConfig} />
          ) : (
            <SpeedTable sortedDonVi={sortedDonVi}
              onOpenDetail={onOpenDetail} setModalConfig={setModalConfig} />
          )}
        </div>
      </div>

      {modalConfig && (
        <BienDongListModal title={modalConfig.title} items={modalConfig.items}
          onClose={() => setModalConfig(null)} />
      )}
    </div>
  );
}

// ============ BANG "THEO TON DONG" ============
function BacklogTable({ sortedDonVi, filteredBD, onOpenDetail, setModalConfig }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
        <tr>
          <th className="px-3 py-2.5 text-left">Đơn vị</th>
          <th className="px-3 py-2.5 text-right">Tổng</th>
          <th className="px-3 py-2.5 text-right">Hoàn tất</th>
          <th className="px-3 py-2.5 text-right text-blue-600">Chưa PMIS</th>
          <th className="px-3 py-2.5 text-right text-green-600">Chưa OMS</th>
          <th className="px-3 py-2.5 text-right text-purple-600">Chưa CMIS</th>
          <th className="px-3 py-2.5 text-right text-red-600">Chưa Autocad</th>
          <th className="px-3 py-2.5 text-center">% Hoàn thành</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {sortedDonVi.map(d => {
          const noData = d.total === 0;
          const pct = d.pctComplete;
          const pctColor = noData ? 'bg-slate-100 text-slate-400'
            : pct === 100 ? 'bg-green-100 text-green-700'
            : pct >= 60   ? 'bg-yellow-100 text-yellow-700'
            : 'bg-red-100 text-red-700';
          const dvBD = filteredBD.filter(bd => bd.don_vi_id === d.id);
          const completeItems = dvBD.filter(r => r.chk_pmis && r.chk_oms && r.chk_cmis && r.chk_autocad);
          const openList = (title, items) => setModalConfig({ title: `${title} — ${d.ten_day_du}`, items });
          return (
            <tr key={d.id} className="hover:bg-blue-50/40 transition-colors">
              <td className="px-3 py-3">
                <button onClick={() => onOpenDetail(d.id)}
                  className="text-left hover:text-blue-600 hover:underline font-semibold text-slate-800">
                  {d.ten_day_du}
                </button>
                <div className="text-[10px] text-slate-400">{d.ma_quan_ly}</div>
              </td>
              <td className="px-3 py-3 text-right font-semibold">
                <NumBtn value={d.total} onClick={() => openList('Tất cả biến động', dvBD)} />
              </td>
              <td className="px-3 py-3 text-right text-green-700 font-semibold">
                <NumBtn value={d.complete} onClick={() => openList('Đã hoàn tất', completeItems)} hoverClass="hover:text-green-800" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.missPmis} onClick={() => openList('Chưa cập nhật PMIS', dvBD.filter(b => !b.chk_pmis))} hoverClass="hover:text-blue-600" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.missOms} onClick={() => openList('Chưa cập nhật OMS', dvBD.filter(b => !b.chk_oms))} hoverClass="hover:text-green-600" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.missCmis} onClick={() => openList('Chưa cập nhật CMIS', dvBD.filter(b => !b.chk_cmis))} hoverClass="hover:text-purple-600" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.missAutocad} onClick={() => openList('Chưa cập nhật Autocad', dvBD.filter(b => !b.chk_autocad))} hoverClass="hover:text-red-600" />
              </td>
              <td className="px-3 py-3 text-center">
                <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold ${pctColor}`}>
                  {noData ? 'Không có' : `${pct}%`}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ============ BANG "THEO THOI GIAN CAP NHAT" ============
function SpeedTable({ sortedDonVi, onOpenDetail, setModalConfig }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
        <tr>
          <th className="px-3 py-2.5 text-left">Đơn vị</th>
          <th className="px-3 py-2.5 text-right">Tổng lượt</th>
          <th className="px-3 py-2.5 text-right text-green-600">≤1 ngày</th>
          <th className="px-3 py-2.5 text-right text-lime-600">2-3 ngày</th>
          <th className="px-3 py-2.5 text-right text-yellow-600">4-5 ngày</th>
          <th className="px-3 py-2.5 text-right text-orange-600">6-7 ngày</th>
          <th className="px-3 py-2.5 text-right text-red-600">&gt;7 ngày</th>
          <th className="px-3 py-2.5 text-center">TB (ngày)</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {sortedDonVi.map(d => {
          const noData = d.totalLuot === 0;
          const openList = (title, items) => setModalConfig({ title: `${title} — ${d.ten_day_du}`, items });
          const uniqueItems = arr => {
            const seen = new Set();
            return arr.filter(x => (seen.has(x.id) ? false : seen.add(x.id)));
          };
          return (
            <tr key={d.id} className="hover:bg-blue-50/40 transition-colors">
              <td className="px-3 py-3">
                <button onClick={() => onOpenDetail(d.id)}
                  className="text-left hover:text-blue-600 hover:underline font-semibold text-slate-800">
                  {d.ten_day_du}
                </button>
                <div className="text-[10px] text-slate-400">{d.ma_quan_ly}</div>
              </td>
              <td className="px-3 py-3 text-right font-semibold text-slate-700">{d.totalLuot || '—'}</td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.timeBuckets.b1} onClick={() => openList('Lượt ≤1 ngày', uniqueItems(d.timeByBucket.b1))} hoverClass="hover:text-green-700" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.timeBuckets.b23} onClick={() => openList('Lượt 2-3 ngày', uniqueItems(d.timeByBucket.b23))} hoverClass="hover:text-lime-700" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.timeBuckets.b45} onClick={() => openList('Lượt 4-5 ngày', uniqueItems(d.timeByBucket.b45))} hoverClass="hover:text-yellow-700" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.timeBuckets.b67} onClick={() => openList('Lượt 6-7 ngày', uniqueItems(d.timeByBucket.b67))} hoverClass="hover:text-orange-700" />
              </td>
              <td className="px-3 py-3 text-right">
                <NumBtn value={d.timeBuckets.b7plus} onClick={() => openList('Lượt >7 ngày', uniqueItems(d.timeByBucket.b7plus))} hoverClass="hover:text-red-700" bold className="text-red-600" />
              </td>
              <td className="px-3 py-3 text-center font-bold">
                {noData ? <span className="text-slate-300">—</span> : (
                  <span className={
                    parseFloat(d.avgDays) <= 3  ? 'text-green-600'   :
                    parseFloat(d.avgDays) <= 7  ? 'text-yellow-600'  :
                    'text-red-600'
                  }>{d.avgDays}</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function TabButton({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5
        ${active ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>
      <i className={`fa-solid ${icon}`}></i> {label}
    </button>
  );
}

function NumBtn({ value, onClick, hoverClass = 'hover:text-blue-600', bold, className = '' }) {
  if (!value) return <span className="text-slate-300">—</span>;
  return (
    <button onClick={onClick}
      className={`${hoverClass} hover:underline font-semibold ${bold ? 'font-bold' : ''} ${className}`}>
      {value}
    </button>
  );
}

function KpiCard({ label, value, icon, bg }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
      <div className={`${bg} p-3 rounded-lg`}><i className={`fa-solid ${icon} text-xl`}></i></div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 font-semibold uppercase tracking-tight leading-tight">{label}</p>
        <h3 className="text-2xl font-bold text-slate-800 truncate">{value}</h3>
      </div>
    </div>
  );
}
