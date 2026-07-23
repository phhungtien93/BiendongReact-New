import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import OverviewSubTab from './OverviewSubTab';
import DetailSubTab from './DetailSubTab';
import ReportSubTab from './ReportSubTab';
import UserManagementSubTab from './UserManagementSubTab';
import CategoriesSubTab from './CategoriesSubTab';

// Dashboard cấp Công ty (PCAG) — 3 sub-tab (+ Danh mục cho company_admin)
// Vai trò: company_viewer (chuyên viên PCAG/Điều độ) + company_admin
export default function TabCompanyDashboard() {
  const { isCompanyAdmin } = useAuth();
  const { showToast } = useToast();

  // Dữ liệu toàn cục dùng chung cho 3 sub-tab (fetch 1 lần)
  const [donVis, setDonVis] = useState([]);       // 25 đơn vị (không tính PCAG)
  const [allBienDong, setAllBienDong] = useState([]);   // toàn bộ biến động 25 đơn vị
  const [allProfiles, setAllProfiles] = useState([]);   // user 25 đơn vị (để hiện nhân sự)
  const [loading, setLoading] = useState(true);

  const [activeSub, setActiveSub] = useState('overview');
  // Khi click đơn vị ở bảng Tổng quan → chuyển sang Chi tiết với don_vi_id đó
  const [selectedDonViId, setSelectedDonViId] = useState(null);

  async function loadAll() {
    setLoading(true);
    const [dvRes, bdRes, pRes] = await Promise.all([
      supabase.from('don_vi').select('*').eq('la_cong_ty', false).order('ten_day_du'),
      supabase.from('bien_dong_luoi_dien').select('*'),
      supabase.from('profiles').select('id, full_name, role, nhiem_vu, don_vi_id, email'),
    ]);
    if (dvRes.error || bdRes.error || pRes.error) {
      showToast('Lỗi', 'Không tải được dữ liệu dashboard', 'error');
    }
    setDonVis(dvRes.data || []);
    setAllBienDong(bdRes.data || []);
    setAllProfiles(pRes.data || []);
    setLoading(false);
  }

  useEffect(() => { loadAll(); }, []);

  // Chuyển sang sub-tab Chi tiết với đơn vị được chọn
  function openDetail(donViId) {
    setSelectedDonViId(donViId);
    setActiveSub('detail');
  }

  const subTabs = [
    { key: 'overview', label: 'Tổng Quan Toàn Ngành',  icon: 'fa-globe' },
    { key: 'detail',   label: 'Chi Tiết Đơn Vị',       icon: 'fa-magnifying-glass-chart' },
    { key: 'report',   label: 'Xuất Báo Cáo',          icon: 'fa-file-excel' },
  ];
  if (isCompanyAdmin) {
    subTabs.push({ key: 'users',      label: 'Quản Lý Tài Khoản', icon: 'fa-user-shield' });
    subTabs.push({ key: 'categories', label: 'Quản Lý Danh Mục',  icon: 'fa-list-check' });
  }

  return (
    <div className="max-w-7xl mx-auto p-4 fade-in">
      {/* Sub-tab bar */}
      <div className="bg-white rounded-t-xl border border-slate-200 border-b-0 flex overflow-x-auto">
        {subTabs.map(sub => {
          const active = activeSub === sub.key;
          return (
            <button
              key={sub.key}
              onClick={() => setActiveSub(sub.key)}
              className={`
                px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap
                ${active
                  ? 'border-blue-600 text-blue-600 bg-blue-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}
              `}
            >
              <i className={`fa-solid ${sub.icon}`}></i> {sub.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab content */}
      <div className="bg-white rounded-b-xl border border-slate-200 border-t-0 p-4 sm:p-6 min-h-[600px]">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <i className="fa-solid fa-spinner fa-spin text-blue-500 text-2xl mb-2 block"></i>
            Đang tải dữ liệu toàn ngành...
          </div>
        ) : (
          <>
            <div className={activeSub === 'overview' ? '' : 'hidden'}>
              <OverviewSubTab
                donVis={donVis}
                allBienDong={allBienDong}
                onOpenDetail={openDetail}
                onReload={loadAll}
              />
            </div>
            <div className={activeSub === 'detail' ? '' : 'hidden'}>
              <DetailSubTab
                donVis={donVis}
                allBienDong={allBienDong}
                allProfiles={allProfiles}
                selectedDonViId={selectedDonViId}
                onSelectDonVi={setSelectedDonViId}
              />
            </div>
            <div className={activeSub === 'report' ? '' : 'hidden'}>
              <ReportSubTab
                donVis={donVis}
                allBienDong={allBienDong}
                allProfiles={allProfiles}
              />
            </div>
            {isCompanyAdmin && (
              <>
                <div className={activeSub === 'users' ? '' : 'hidden'}>
                  <UserManagementSubTab onReload={loadAll} />
                </div>
                <div className={activeSub === 'categories' ? '' : 'hidden'}>
                  <CategoriesSubTab onReload={loadAll} />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
