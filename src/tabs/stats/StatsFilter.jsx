// Bo loc thoi gian cho tab Thong ke (giu 100% app HTML goc)
export default function StatsFilter({ timeFilter, customMonth, onChange, onRefresh }) {
  return (
    <div className="flex items-center gap-3 flex-wrap justify-end">
      <select
        value={timeFilter}
        onChange={e => onChange('timeFilter', e.target.value)}
        className="text-xs border border-slate-300 rounded p-1.5 font-bold bg-white text-slate-700 outline-none focus:ring-1 focus:ring-blue-500"
      >
        <option value="ALL">Tất cả thời gian</option>
        <option value="THIS_MONTH">Trong tháng này</option>
        <option value="CUSTOM">Chọn tháng cụ thể...</option>
      </select>

      {timeFilter === 'CUSTOM' && (
        <input
          type="month"
          value={customMonth}
          onChange={e => onChange('customMonth', e.target.value)}
          className="text-xs border border-slate-300 rounded p-1.5 font-bold text-slate-700 outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          title="Chọn tháng và năm"
        />
      )}

      <button
        onClick={onRefresh}
        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded transition-colors"
      >
        <i className="fa-solid fa-rotate mr-1"></i> Làm mới
      </button>
    </div>
  );
}
