import { useEffect, useState, useMemo, useCallback, useImperativeHandle, forwardRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import HistoryFilters from './HistoryFilters';
import HistoryTable from './HistoryTable';
import ViewModal from './ViewModal';
import EditModal from './EditModal';

// Tab Lịch sử biến động — logic filter/search/sort giữ 100% từ app HTML gốc
const TabHistory = forwardRef(function TabHistory(_props, ref) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [allRows, setAllRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewingId, setViewingId] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [filterTuyen, setFilterTuyen]         = useState('ALL');
  const [filterNguoiNhap, setFilterNguoiNhap] = useState('ALL');
  const [filterStatus, setFilterStatus]       = useState('ALL');
  const [filterMonth, setFilterMonth]         = useState('ALL'); // 'YYYY-MM' hoặc 'ALL' — dùng cho drill-down
  const [sortBy, setSortBy]                   = useState('TIME_DESC');
  const [searchText, setSearchText]           = useState('');

  const isAdmin = profile?.role === 'admin';

  async function load() {
    setLoading(true);
    // RLS đã tự lọc theo don_vi_id
    const { data, error } = await supabase
      .from('bien_dong_luoi_dien')
      .select('*')
      .order('thoi_gian_nhap', { ascending: false })
      .limit(500);
    if (error) {
      showToast('Lỗi', 'Không tải được lịch sử: ' + error.message, 'error');
    }
    setAllRows(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  // Realtime: khi có INSERT/UPDATE/DELETE trên bien_dong_luoi_dien -> tự reload
  // (RLS đã chặn không cho user thấy sự kiện của đơn vị khác nên không lo spam)
  useEffect(() => {
    const channel = supabase
      .channel('bien_dong_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bien_dong_luoi_dien' },
        () => load()
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Expose hàm để component cha (App) gọi mở modal khi click thông báo
  useImperativeHandle(ref, () => ({
    openView: (id) => setViewingId(Number(id)),
    reload: load,
    // Áp bộ lọc từ tab Thống kê (drill-down)
    applyDrillDown: (f) => {
      setFilterTuyen('ALL');
      setSearchText('');
      setFilterNguoiNhap(f.nguoiNhap || 'ALL');
      setFilterStatus(f.status || 'ALL');
      setFilterMonth(f.month || 'ALL');
    },
    clearDrillDown: () => setFilterMonth('ALL'),
  }), []);

  // Danh sách tuyến / người nhập duy nhất trong dữ liệu — cho dropdown
  const tuyens = useMemo(
    () => [...new Set(allRows.map(r => r.tuyen).filter(Boolean))].sort(),
    [allRows]
  );
  const nguoiNhaps = useMemo(
    () => [...new Set(allRows.map(r => r.nguoi_nhap).filter(Boolean))].sort(),
    [allRows]
  );

  // Áp filter/search/sort
  const filtered = useMemo(() => {
    let result = allRows;

    if (filterTuyen !== 'ALL') result = result.filter(r => r.tuyen === filterTuyen);
    if (filterNguoiNhap !== 'ALL') result = result.filter(r => r.nguoi_nhap === filterNguoiNhap);
    if (filterMonth !== 'ALL') result = result.filter(r => r.ngay_bien_dong?.startsWith(filterMonth));

    if (filterStatus === 'MISSING_PMIS')    result = result.filter(r => !r.chk_pmis);
    if (filterStatus === 'MISSING_OMS')     result = result.filter(r => !r.chk_oms);
    if (filterStatus === 'MISSING_CMIS')    result = result.filter(r => !r.chk_cmis);
    if (filterStatus === 'MISSING_AUTOCAD') result = result.filter(r => !r.chk_autocad);

    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      result = result.filter(r =>
        (r.vi_tri_tru || '').toLowerCase().includes(q) ||
        (r.nguyen_nhan || '').toLowerCase().includes(q) ||
        (r.ghi_chu || '').toLowerCase().includes(q) ||
        (r.tuyen || '').toLowerCase().includes(q) ||
        (r.don_vi_thuc_hien || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'TIME_DESC') {
      result = [...result].sort((a, b) => new Date(b.thoi_gian_nhap || 0) - new Date(a.thoi_gian_nhap || 0));
    } else if (sortBy === 'DATE_DESC') {
      result = [...result].sort((a, b) => String(b.ngay_bien_dong).localeCompare(String(a.ngay_bien_dong)));
    }
    return result;
  }, [allRows, filterTuyen, filterNguoiNhap, filterStatus, filterMonth, searchText, sortBy]);

  const handleFilterChange = useCallback((field, value) => {
    if (field === 'filterTuyen')      setFilterTuyen(value);
    if (field === 'filterNguoiNhap')  setFilterNguoiNhap(value);
    if (field === 'filterStatus')     setFilterStatus(value);
    if (field === 'sortBy')           setSortBy(value);
    if (field === 'searchText')       setSearchText(value);
  }, []);

  // "Làm mới" = reset toàn bộ bộ lọc + tải lại dữ liệu (giống app HTML gốc)
  function handleRefresh() {
    setFilterTuyen('ALL');
    setFilterNguoiNhap('ALL');
    setFilterStatus('ALL');
    setFilterMonth('ALL');
    setSortBy('TIME_DESC');
    setSearchText('');
    load();
  }

  const viewingRecord = viewingId ? allRows.find(r => r.id === viewingId) : null;

  async function handleDelete(id) {
    if (!confirm('Xóa biến động này? Thao tác không thể hoàn tác.')) return;
    const { error } = await supabase.from('bien_dong_luoi_dien').delete().eq('id', id);
    if (error) {
      showToast('Thất bại', error.message, 'error');
      return;
    }
    showToast('Thành công', 'Đã xóa biến động', 'success');
    load();
  }

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-4 fade-in">
      {filterMonth !== 'ALL' && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 flex items-center justify-between text-sm">
          <span className="text-blue-800">
            <i className="fa-solid fa-filter mr-2"></i>
            Đang lọc theo tháng <b>{filterMonth}</b> (từ tab Thống kê)
          </span>
          <button
            onClick={() => setFilterMonth('ALL')}
            className="text-xs text-blue-700 hover:text-blue-900 font-semibold hover:underline"
          >
            Bỏ lọc tháng
          </button>
        </div>
      )}

      <HistoryFilters
        tuyens={tuyens}
        nguoiNhaps={nguoiNhaps}
        filterTuyen={filterTuyen}
        filterNguoiNhap={filterNguoiNhap}
        filterStatus={filterStatus}
        sortBy={sortBy}
        searchText={searchText}
        onChange={handleFilterChange}
        onRefresh={handleRefresh}
      />

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <i className="fa-solid fa-spinner fa-spin text-blue-500 text-2xl"></i>
        </div>
      ) : (
        <HistoryTable
          rows={filtered}
          isAdmin={isAdmin}
          onOpenView={(id) => setViewingId(id)}
          onDelete={handleDelete}
          onEdit={(id) => setEditingId(id)}
        />
      )}

      {viewingRecord && (
        <ViewModal
          record={viewingRecord}
          onClose={() => setViewingId(null)}
          onUpdated={() => { load(); setViewingId(null); }}
        />
      )}

      {editingId && (
        <EditModal
          record={allRows.find(r => r.id === editingId)}
          onClose={() => setEditingId(null)}
          onUpdated={() => { load(); setEditingId(null); }}
        />
      )}
    </div>
  );
});
export default TabHistory;
