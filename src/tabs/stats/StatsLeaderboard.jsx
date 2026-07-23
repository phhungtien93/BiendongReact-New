// Bang Phong Than - liet ke trach nhiem va ton dong theo tung nguoi
export default function StatsLeaderboard({ leaderboard, isAdmin, onDrillDown }) {
  if (leaderboard.length === 0) {
    return (
      <div className="p-6 text-center text-green-600 font-bold">
        <i className="fa-solid fa-circle-check mr-2"></i>
        Tuyệt vời! Toàn bộ biến động đã được cập nhật 100%.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left border-collapse">
        <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-t border-slate-200">
          <tr>
            <th className="px-4 py-3">Tài khoản trực / Chức danh</th>
            <th className="px-4 py-3 text-center">Biến động liên quan</th>
            <th className="px-4 py-3 text-center text-blue-600">Tỷ lệ hoàn thành</th>
            <th className="px-4 py-3 text-center text-slate-600">Thời gian TB (ngày)</th>
            <th className="px-4 py-3 text-center text-amber-600">Tổng Lượt Còn Thiếu</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {leaderboard.map((item, index) => {
            const doneCount = item.total - item.missingTasks;
            const completePercent = item.total > 0 ? Math.round((doneCount / item.total) * 100) : 100;
            const isTopError = item.missingTasks > 0 && index === 0;
            const clickable = isAdmin && item.missingTasks > 0;

            let rowClass = isTopError
              ? 'bg-red-50/70'
              : (item.missingTasks === 0 ? 'bg-green-50/20' : 'hover:bg-slate-50');
            if (clickable) rowClass += ' cursor-pointer hover:bg-slate-100 transition-all';
            else rowClass += ' transition-colors';

            const badgeColor = item.missingTasks === 0
              ? 'bg-green-100 text-green-700 border-green-200'
              : 'bg-amber-100 text-amber-700 border-amber-200';

            const percentColor = completePercent === 100
              ? 'text-green-600 font-bold'
              : (completePercent < 50 ? 'text-red-600 font-bold' : 'text-slate-700 font-bold');

            return (
              <tr
                key={`${item.type}-${item.name}-${index}`}
                onClick={clickable ? () => onDrillDown(item) : undefined}
                title={clickable ? 'Click để xem chi tiết các dòng tồn đọng' : undefined}
                className={`${rowClass} border-b border-slate-100`}
              >
                <td className="px-4 py-3.5 text-sm">
                  {isTopError && <i className="fa-solid fa-triangle-exclamation text-red-500 mr-1"></i>}
                  {item.type === 'user' ? (
                    <>
                      <i className="fa-solid fa-user text-slate-400 mr-2"></i>
                      Trực ban: <span className="font-bold text-slate-800">{item.name}</span>
                    </>
                  ) : (
                    <>
                      <i className={`fa-solid ${item.icon} text-blue-500 mr-2`}></i>
                      <span className="font-bold text-blue-900">{item.name}</span>
                      <span className="text-xs text-slate-500 font-normal"> ({item.roleName})</span>
                    </>
                  )}
                </td>
                <td className="px-4 py-3.5 text-center text-xs font-semibold text-slate-500">
                  {item.type === 'user'
                    ? `${item.total} biến động đã tạo`
                    : <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Chung</span>}
                </td>
                <td className={`px-4 py-3.5 text-center text-sm ${percentColor}`}>
                  {completePercent}%
                </td>
                <td className="px-4 py-3.5 text-center text-sm font-bold">
                  {item.avgDays === null || item.avgDays === undefined
                    ? <span className="text-slate-300">—</span>
                    : (
                      <span className={
                        item.avgDays <= 3 ? 'text-green-600' :
                        item.avgDays <= 7 ? 'text-yellow-600' :
                        'text-red-600'
                      }>{item.avgDays.toFixed(1)}</span>
                    )}
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span className={`px-2.5 py-1 text-xs border rounded-md font-bold shadow-sm ${badgeColor}`}>
                    {item.missingTasks} lượt
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
