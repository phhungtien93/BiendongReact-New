import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import ChangePasswordModal from './ChangePasswordModal';

// Header + TabBar gộp chung 1 khối (giống 100% app HTML gốc)
// - Border chỉ ở dưới toàn bộ khối, KHÔNG có gạch ngăn giữa header và tab bar
// - Icons và vị trí đúng như app cũ
export default function Header({ tabs, currentTab, onTabChange, onOpenBienDong }) {
  const { profile, donVi, logout, isCompanyLevel } = useAuth();
  const [pwdOpen, setPwdOpen] = useState(false);

  return (
    <>
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-30">
        {/* Hàng trên: Logo + Tên app + User info + Nút chức năng */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo + Tên app */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-blue-600 text-white p-2 rounded-lg shrink-0">
              <i className="fa-solid fa-bolt"></i>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-blue-600 leading-tight uppercase truncate">
                BIẾN ĐỘNG LƯỚI ĐIỆN
              </h1>
              <p className="text-xs text-black font-normal mt-0.5 truncate">
                {donVi?.ten_day_du || 'Chưa có đơn vị'}
                {isCompanyLevel && ' — Cấp Công Ty'}
              </p>
            </div>
          </div>

          {/* User info + các nút chức năng (thứ tự đúng như app cũ) */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="text-right">
              <p className="text-xs sm:text-sm font-bold text-slate-700 truncate max-w-[120px] sm:max-w-[200px]">
                {profile?.full_name}
              </p>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                {profile?.role}
                {profile?.nhiem_vu && ` · ${profile.nhiem_vu}`}
              </p>
            </div>

            {!isCompanyLevel && <NotificationBell onOpenBienDong={onOpenBienDong} />}

            <button
              onClick={() => setPwdOpen(true)}
              className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-colors"
              title="Đổi mật khẩu"
            >
              <i className="fa-solid fa-key text-xl"></i>
            </button>

            <button
              onClick={logout}
              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
              title="Đăng xuất"
            >
              <i className="fa-solid fa-right-from-bracket text-xl"></i>
            </button>
          </div>
        </div>

        {/* Hàng dưới: Navigation Tabs (nằm chung khối bg-white với header, KHÔNG có border giữa) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex space-x-1 overflow-x-auto">
          {tabs.map(tab => {
            const active = currentTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`
                  py-3 px-4 text-sm font-semibold border-b-2 transition-colors
                  flex items-center gap-2 whitespace-nowrap
                  ${active
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                  }
                `}
              >
                <i className={`fa-solid ${tab.icon}`}></i> {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <ChangePasswordModal open={pwdOpen} onClose={() => setPwdOpen(false)} />
    </>
  );
}
