import { useMemo, useEffect, useState } from 'react';
import BienDongListModal from './BienDongListModal';
import { COLS_CHK, computeAllToStats } from '../../lib/timeStats';

// Sub-tab 2: Chi tiet 1 don vi - progress + nhan su + bang bien dong ton dong
// - Loc thoi gian (tat ca / thang nay / thang cu the)
// - Click cac con so trong progress bar -> hien modal danh sach bien dong tuong ung
export default function DetailSubTab({
  donVis, allBienDong, allProfiles, selectedDonViId, onSelectDonVi,
}) {
  const [timeFilter, setTimeFilter] = useState('ALL');
  const [customMonth, setCustomMonth] = useState('');
  const [modalConfig, setModalConfig] = useState(null); // { title, items }

  // Mac dinh chon don vi dau tien
  useEffect(() => {
    if (!selectedDonViId && donVis.length > 0) {
      onSelectDonVi(donVis[0].id);
    }
  }, [selectedDonViId, donVis, onSelectDonVi]);

  const donVi = donVis.find(d => d.id === selectedDonViId);

  // Xac dinh thang muc tieu
  const targetMonth = useMemo(() => {
    if (timeFilter === 'THIS_MONTH') {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    }
    if (timeFilter === 'CUSTOM') return customMonth || null;
    return null;
  }, [timeFilter, customMonth]);

  // Loc bien dong theo don vi + thoi gian
  const bienDongs = useMemo(() => {
    let items = allBienDong.filter(bd => bd.don_vi_id === selectedDonViId);
    if (targetMonth) items = items.filter(bd => bd.ngay_bien_dong?.startsWith(targetMonth));
    return items;
  }, [allBienDong, selectedDonViId, targetMonth]);

  const profiles = useMemo(
    () => allProfiles.filter(p => p.don_vi_id === selectedDonViId),
    [allProfiles, selectedDonViId]
  );

  const stats = useMemo(() => {
    const total = bienDongs.length;
    return {
      total,
      pmis:    bienDongs.filter(b => b.chk_pmis).length,
      oms:     bienDongs.filter(b => b.chk_oms).length,
      cmis:    bienDongs.filter(b => b.chk_cmis).length,
      autocad: bienDongs.filter(b => b.chk_autocad).length,
    };
  }, [bienDongs]);

  // Backlog: chua tick het 4 muc
  const backlog = useMemo(() => bienDongs.filter(
    b => !(b.chk_pmis && b.chk_oms && b.chk_cmis && b.chk_autocad)
  ), [bienDongs]);

  const nhanSu = useMemo(() => ({
    total: profiles.length,
    admin: profiles.filter(p => p.role === 'admin').length,
    pmisHolder:    profiles.find(p => p.nhiem_vu === 'PMIS')?.full_name    || 'Chưa phân công',
    cmisHolder:    profiles.find(p => p.nhiem_vu === 'CMIS')?.full_name    || 'Chưa phân công',
    autocadHolder: profiles.find(p => p.nhiem_vu === 'Autocad')?.full_name || 'Chưa phân công',
    omsList:       profiles.filter(p => p.nhiem_vu === 'OMS').map(p => p.full_name),
  }), [profiles]);

  // Thong ke thoi gian cap nhat (4 to x 5 moc + trung binh)
  const timeStats = useMemo(() => computeAllToStats(bienDongs), [bienDongs]);

  // Mo modal voi 1 nhom bien dong (kem ten don vi cho ro)
  function openList(title, items) {
    const donViName = donVi?.ten_day_du || '';
    setModalConfig({ title: `${title} — ${donViName}`, items });
  }

  if (!donVi) return <div className="p-8 text-center text-slate-400">Chọn đơn vị để xem chi tiết</div>;

  return (
    <div className="space-y-6">
      {/* Hang dieu khien: chon don vi + loc thoi gian */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm font-semibold text-slate-700 shrink-0">Xem đơn vị:</label>
          <select
            value={selectedDonViId || ''}
            onChange={e => onSelectDonVi(e.target.value)}
            className="text-sm border border-slate-300 rounded p-2 font-semibold bg-white text-slate-700 outline-none focus:ring-1 focus:ring-blue-500 min-w-[220px]"
          >
            {donVis.map(d => <option key={d.id} value={d.id}>{d.ten_day_du}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-xs font-bold text-slate-500 uppercase">Thời gian:</label>
          <select value={timeFilter} onChange={e => setTimeFilter(e.target.value)}
            className="text-sm border border-slate-300 rounded p-2 font-semibold bg-white text-slate-700 outline-none">
            <option value="ALL">Tất cả</option>
            <option value="THIS_MONTH">Tháng này</option>
            <option value="CUSTOM">Chọn tháng...</option>
          </select>
          {timeFilter === 'CUSTOM' && (
            <input type="month" value={customMonth} onChange={e => setCustomMonth(e.target.value)}
              className="text-sm border border-slate-300 rounded p-2 font-semibold text-slate-700 outline-none" />
          )}
        </div>
      </div>

      {/* Summary click-able */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <ClickStat label="Tổng biến động" value={stats.total} colorText="text-slate-700"
          onClick={() => openList('Tất cả biến động', bienDongs)} />
        <ClickStat label="Đã hoàn tất" value={stats.total - backlog.length} colorText="text-green-600"
          onClick={() => openList('Biến động đã hoàn tất', bienDongs.filter(
            b => b.chk_pmis && b.chk_oms && b.chk_cmis && b.chk_autocad))} />
        <ClickStat label="Còn tồn đọng" value={backlog.length} colorText="text-amber-600"
          onClick={() => openList('Biến động còn tồn đọng', backlog)} />
        <ClickStat label="Nhân sự đơn vị" value={nhanSu.total} colorText="text-blue-600"
          onClick={null} />
      </div>

      {/* 4 progress bar tien do - moi phan co the click */}
      <div>
        <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">
          Tiến độ cập nhật <span className="text-slate-400 normal-case font-normal">(click vào con số để xem chi tiết)</span>
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Bar title="PMIS" done={stats.pmis} total={stats.total}
            colorBg="bg-blue-500" colorText="text-blue-600"
            onClickDone={() => openList('Đã cập nhật PMIS', bienDongs.filter(b => b.chk_pmis))}
            onClickMissing={() => openList('Chưa cập nhật PMIS', bienDongs.filter(b => !b.chk_pmis))} />
          <Bar title="OMS" done={stats.oms} total={stats.total}
            colorBg="bg-green-500" colorText="text-green-600"
            onClickDone={() => openList('Đã cập nhật OMS', bienDongs.filter(b => b.chk_oms))}
            onClickMissing={() => openList('Chưa cập nhật OMS', bienDongs.filter(b => !b.chk_oms))} />
          <Bar title="CMIS" done={stats.cmis} total={stats.total}
            colorBg="bg-purple-500" colorText="text-purple-600"
            onClickDone={() => openList('Đã cập nhật CMIS', bienDongs.filter(b => b.chk_cmis))}
            onClickMissing={() => openList('Chưa cập nhật CMIS', bienDongs.filter(b => !b.chk_cmis))} />
          <Bar title="Autocad" done={stats.autocad} total={stats.total}
            colorBg="bg-red-500" colorText="text-red-600"
            onClickDone={() => openList('Đã cập nhật Autocad', bienDongs.filter(b => b.chk_autocad))}
            onClickMissing={() => openList('Chưa cập nhật Autocad', bienDongs.filter(b => !b.chk_autocad))} />
        </div>
      </div>

      {/* Nhan su don vi */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
        <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
          <i className="fa-solid fa-users text-blue-600"></i>
          Nhân sự đơn vị ({nhanSu.total} tài khoản, {nhanSu.admin} admin)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <NhanSuBox label="Chuyên trách PMIS"    value={nhanSu.pmisHolder}    color="text-blue-700" />
          <NhanSuBox label="Chuyên trách CMIS"    value={nhanSu.cmisHolder}    color="text-purple-700" />
          <NhanSuBox label="Chuyên trách Autocad" value={nhanSu.autocadHolder} color="text-red-700" />
          <NhanSuBox
            label={`Trực ban OMS (${nhanSu.omsList.length})`}
            value={nhanSu.omsList.length > 0 ? nhanSu.omsList.join(', ') : 'Chưa phân công'}
            color="text-green-700"
          />
        </div>
      </div>

      {/* Bang thoi gian cap nhat tien do */}
      {bienDongs.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <i className="fa-solid fa-clock text-blue-600"></i>
              Thời gian cập nhật tiến độ
            </h4>
            <p className="text-[10px] text-slate-500 mt-1">
              Tính từ lúc nhập biến động đến lúc tick (chưa tick tính đến hôm nay). Click con số để xem chi tiết.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-left">Tổ</th>
                  <th className="px-3 py-2.5 text-right text-green-600">≤1 ngày</th>
                  <th className="px-3 py-2.5 text-right text-lime-600">2-3 ngày</th>
                  <th className="px-3 py-2.5 text-right text-yellow-600">4-5 ngày</th>
                  <th className="px-3 py-2.5 text-right text-orange-600">6-7 ngày</th>
                  <th className="px-3 py-2.5 text-right text-red-600">&gt;7 ngày</th>
                  <th className="px-3 py-2.5 text-center">TB (ngày)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COLS_CHK.map(col => {
                  const s = timeStats[col.key];
                  const avgDisplay = s.avgDays === null ? '—' : s.avgDays.toFixed(1);
                  const avgColor =
                    s.avgDays === null ? 'text-slate-300' :
                    s.avgDays <= 3     ? 'text-green-600' :
                    s.avgDays <= 7     ? 'text-yellow-600' :
                    'text-red-600';
                  const uniqueItems = arr => {
                    const seen = new Set();
                    return arr.filter(x => (seen.has(x.id) ? false : seen.add(x.id)));
                  };
                  
                  return (
                    <tr key={col.key} className="hover:bg-slate-50">
                      <td className="px-3 py-3 font-bold text-slate-800">{col.key}</td>
                      <td className="px-3 py-3 text-right">
                        <TimeNumBtn value={s.buckets.b1}
                          onClick={() => openList(`${col.key}: ≤1 ngày`, uniqueItems(s.byBucket.b1))}
                          hoverClass="hover:text-green-700" />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <TimeNumBtn value={s.buckets.b23}
                          onClick={() => openList(`${col.key}: 2-3 ngày`, uniqueItems(s.byBucket.b23))}
                          hoverClass="hover:text-lime-700" />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <TimeNumBtn value={s.buckets.b45}
                          onClick={() => openList(`${col.key}: 4-5 ngày`, uniqueItems(s.byBucket.b45))}
                          hoverClass="hover:text-yellow-700" />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <TimeNumBtn value={s.buckets.b67}
                          onClick={() => openList(`${col.key}: 6-7 ngày`, uniqueItems(s.byBucket.b67))}
                          hoverClass="hover:text-orange-700" />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <TimeNumBtn value={s.buckets.b7plus}
                          onClick={() => openList(`${col.key}: >7 ngày`, uniqueItems(s.byBucket.b7plus))}
                          hoverClass="hover:text-red-700" bold className="text-red-600" />
                      </td>
                      <td className={`px-3 py-3 text-center font-bold ${avgColor}`}>
                        {avgDisplay}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalConfig && (
        <BienDongListModal
          title={modalConfig.title}
          items={modalConfig.items}
          onClose={() => setModalConfig(null)}
        />
      )}
    </div>
  );
}

function ClickStat({ label, value, colorText, onClick }) {
  const clickable = !!onClick;
  return (
    <button
      onClick={onClick || undefined}
      disabled={!clickable}
      className={`bg-white p-3 rounded-lg border border-slate-200 text-left transition-all ${
        clickable ? 'hover:border-blue-400 hover:shadow-md cursor-pointer' : 'cursor-default'
      }`}
    >
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-bold ${colorText} mt-0.5`}>{value}</p>
    </button>
  );
}

function Bar({ title, done, total, colorBg, colorText, onClickDone, onClickMissing }) {
  const pct = total > 0 ? Math.round(done * 100 / total) : 0;
  const missing = total - done;
  return (
    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
      <div className="flex justify-between items-baseline mb-1.5">
        <span className="text-sm font-bold text-slate-700">{title}</span>
        <span className="text-xs font-semibold text-slate-500">
          <button onClick={onClickDone} title="Xem danh sách đã cập nhật"
            className={`${colorText} hover:underline font-bold`}>
            {done}
          </button>
          /{total}{' '}
          <span className={colorText}>({pct}%)</span>
        </span>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-2 mb-2">
        <div className={`h-2 rounded-full ${colorBg} transition-all duration-700`} style={{width: `${pct}%`}}></div>
      </div>
      {missing > 0 && (
        <button onClick={onClickMissing}
          className="text-[10px] text-slate-500 hover:text-amber-600 hover:underline font-semibold">
          <i className="fa-solid fa-triangle-exclamation text-amber-500 mr-1"></i>
          Còn {missing} bản ghi chưa cập nhật
        </button>
      )}
    </div>
  );
}

function NhanSuBox({ label, value, color }) {
  return (
    <div className="bg-white p-3 rounded-lg border border-slate-100">
      <p className="text-[10px] font-bold text-slate-400 uppercase mb-0.5">{label}</p>
      <p className={`font-semibold text-sm ${color} truncate`} title={value}>{value}</p>
    </div>
  );
}

function TimeNumBtn({ value, onClick, hoverClass = 'hover:text-blue-600', bold, className = '' }) {
  if (!value) return <span className="text-slate-300">—</span>;
  return (
    <button onClick={onClick}
      className={`${hoverClass} hover:underline font-semibold ${bold ? 'font-bold' : ''} ${className}`}>
      {value}
    </button>
  );
}
