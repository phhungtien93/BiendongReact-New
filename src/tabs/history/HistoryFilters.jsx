// Thanh lọc lịch sử (giống app HTML gốc: Lọc tuyến / Người nhập / Tiến độ / Sắp xếp / Tìm kiếm / Làm mới)
export default function HistoryFilters({
  tuyens, nguoiNhaps,
  filterTuyen, filterNguoiNhap, filterStatus, sortBy, searchText,
  onChange, onRefresh
}) {
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 justify-between items-end flex-wrap">
      <div className="flex flex-wrap gap-4 w-full md:w-auto flex-grow">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Lọc Tuyến</label>
          <select
            value={filterTuyen}
            onChange={e => onChange('filterTuyen', e.target.value)}
            className="w-full md:w-36 p-2 border border-slate-300 rounded-lg text-sm bg-slate-50 font-semibold text-slate-700"
          >
            <option value="ALL">Tất cả</option>
            {tuyens.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Người nhập</label>
          <select
            value={filterNguoiNhap}
            onChange={e => onChange('filterNguoiNhap', e.target.value)}
            className="w-full md:w-40 p-2 border border-slate-300 rounded-lg text-sm bg-slate-50 font-semibold text-slate-700"
          >
            <option value="ALL">Tất cả</option>
            {nguoiNhaps.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tiến độ</label>
          <select
            value={filterStatus}
            onChange={e => onChange('filterStatus', e.target.value)}
            className="w-full md:w-44 p-2 border border-slate-300 rounded-lg text-sm bg-slate-50 font-semibold text-slate-700"
          >
            <option value="ALL">Tất cả</option>
            <option value="MISSING_PMIS">Chưa cập nhật PMIS</option>
            <option value="MISSING_OMS">Chưa cập nhật OMS</option>
            <option value="MISSING_CMIS">Chưa cập nhật CMIS</option>
            <option value="MISSING_AUTOCAD">Chưa cập nhật Autocad</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Sắp xếp</label>
          <select
            value={sortBy}
            onChange={e => onChange('sortBy', e.target.value)}
            className="w-full md:w-48 p-2 border border-slate-300 rounded-lg text-sm bg-slate-50 font-semibold text-slate-700"
          >
            <option value="TIME_DESC">Mới nhập nhất (Mặc định)</option>
            <option value="DATE_DESC">Ngày BĐ mới nhất</option>
          </select>
        </div>
        <div className="flex-grow min-w-[200px]">
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tìm kiếm</label>
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
            <input
              type="text"
              value={searchText}
              onChange={e => onChange('searchText', e.target.value)}
              placeholder="Tìm trụ, nội dung..."
              className="w-full pl-8 p-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>
      </div>
      <button
        onClick={onRefresh}
        className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-lg text-sm font-semibold transition-colors shrink-0"
      >
        <i className="fa-solid fa-rotate"></i> Làm mới
      </button>
    </div>
  );
}
