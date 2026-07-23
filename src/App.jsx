import { useState, useRef } from 'react';
import { useAuth } from './context/AuthContext';
import LoginScreen from './components/LoginScreen';
import Header from './components/Header';
import TabInput from './tabs/input/TabInput';
import TabHistory from './tabs/history/TabHistory';
import TabAdmin from './tabs/admin/TabAdmin';
import TabStats from './tabs/stats/TabStats';
import TabCompanyDashboard from './tabs/company/TabCompanyDashboard';

export default function App() {
  const { profile, loading, isCompanyLevel, isViewer, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState(null);
  const historyRef = useRef(null);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-100">
        <i className="fa-solid fa-spinner fa-spin text-blue-500 text-4xl"></i>
      </div>
    );
  }
  if (!profile) return <LoginScreen />;
  if (!profile.don_vi_id) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <i className="fa-solid fa-triangle-exclamation text-orange-500 text-4xl mb-4"></i>
        <h1 className="text-xl font-bold text-slate-800">Tài khoản chưa được gán đơn vị</h1>
        <p className="text-slate-500 mt-2">Vui lòng liên hệ Admin để được gán vào đơn vị công tác.</p>
      </div>
    );
  }

  // Icons giữ đúng app HTML gốc:
  //   Nhập = fa-pen-to-square, Lịch Sử = fa-clock-rotate-left,
  //   Quản Trị = fa-users-gear, Thống Kê = fa-chart-pie
  // Thứ tự: Nhập → Lịch Sử → Quản Trị → Thống Kê
  let tabs;
  let defaultTab;
  if (isCompanyLevel) {
    tabs = [{ key: 'dashboard', label: 'Dashboard Toàn Ngành', icon: 'fa-chart-pie' }];
    defaultTab = 'dashboard';
  } else if (isViewer) {
    tabs = [
      { key: 'history', label: 'Lịch Sử Biến Động', icon: 'fa-clock-rotate-left' },
      { key: 'stats',   label: 'Thống Kê',          icon: 'fa-chart-pie' },
    ];
    defaultTab = 'history';
  } else {
    tabs = [
      { key: 'input',   label: 'Nhập Biến Động',    icon: 'fa-pen-to-square' },
      { key: 'history', label: 'Lịch Sử Biến Động', icon: 'fa-clock-rotate-left' },
    ];
    if (isAdmin) {
      tabs.push({ key: 'admin', label: 'Quản Trị Hệ Thống', icon: 'fa-users-gear' });
    }
    tabs.push({ key: 'stats', label: 'Thống Kê', icon: 'fa-chart-pie' });
    defaultTab = 'input';
  }
  // Validate activeTab trong danh sách tabs hiện tại — nếu không hợp lệ
  // (VD user đổi vai trò), fallback về defaultTab. Fix bug: khi user đăng nhập với
  // vai trò khác nhau, activeTab từ session cũ có thể không còn nằm trong tabs mới.
  const currentTab = tabs.find(t => t.key === activeTab)?.key || defaultTab;

  function handleOpenBienDongFromNotification(id) {
    if (!isCompanyLevel) {
      setActiveTab('history');
      setTimeout(() => historyRef.current?.openView(id), 100);
    }
  }

  function handleDrillDown(filter) {
    setActiveTab('history');
    setTimeout(() => historyRef.current?.applyDrillDown(filter), 100);
  }

  function renderTabs() {
    return tabs.map(tab => {
      let content = null;
      switch (tab.key) {
        case 'input':     content = <TabInput onSaved={() => historyRef.current?.reload()} />; break;
        case 'history':   content = <TabHistory ref={historyRef} />; break;
        case 'stats':     content = <TabStats onDrillDown={handleDrillDown} />; break;
        case 'admin':     content = <TabAdmin />; break;
        case 'dashboard': content = <TabCompanyDashboard />; break;
        default: content = null;
      }
      return (
        <div key={tab.key} className={currentTab === tab.key ? '' : 'hidden'}>
          {content}
        </div>
      );
    });
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <Header
        tabs={tabs}
        currentTab={currentTab}
        onTabChange={setActiveTab}
        onOpenBienDong={handleOpenBienDongFromNotification}
      />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {renderTabs()}
      </main>
    </div>
  );
}
