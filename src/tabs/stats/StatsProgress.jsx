// 4 progress bar - Tien Do Cap Nhat He Thong
function Bar({ title, done, total, colorText, colorBg }) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
      <div className="flex justify-between items-end mb-2">
        <span className="text-sm font-bold text-slate-700">{title}</span>
        <span className="text-xs font-semibold text-slate-500">
          {done}/{total} (<span className={colorText}>{percent}%</span>)
        </span>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-2.5">
        <div
          className={`h-2.5 rounded-full ${colorBg} transition-all duration-1000`}
          style={{ width: `${percent}%` }}
        ></div>
      </div>
    </div>
  );
}

export default function StatsProgress({ counts, total }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Bar title="Cập nhật PMIS"    done={counts.pmis}    total={total} colorText="text-blue-500"   colorBg="bg-blue-500" />
      <Bar title="Cập nhật OMS"     done={counts.oms}     total={total} colorText="text-green-500"  colorBg="bg-green-500" />
      <Bar title="Cập nhật CMIS"    done={counts.cmis}    total={total} colorText="text-purple-500" colorBg="bg-purple-500" />
      <Bar title="Cập nhật Autocad" done={counts.autocad} total={total} colorText="text-red-500"    colorBg="bg-red-500" />
    </div>
  );
}
