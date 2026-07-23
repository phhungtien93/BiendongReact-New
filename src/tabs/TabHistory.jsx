import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function TabHistory() {
  const { donVi } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from('bien_dong_luoi_dien')
        .select('*')
        .order('ngay_bien_dong', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) console.error(error);
      setRows(data || []);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <div className="p-8 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin text-2xl"></i></div>;

  return (
    <div className="max-w-7xl mx-auto p-4">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-800">
            <i className="fa-solid fa-clock-rotate-left text-blue-600 mr-2"></i>
            Lịch sử biến động — {donVi?.ten_day_du}
          </h2>
          <p className="text-xs text-slate-500 mt-1">Hiển thị {rows.length} biến động (RLS đã tự lọc theo đơn vị)</p>
        </div>
        {rows.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <i className="fa-solid fa-inbox text-3xl mb-2"></i>
            <p>Chưa có biến động nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Ngày</th>
                  <th className="px-4 py-2 text-left">Tuyến / Vị trí</th>
                  <th className="px-4 py-2 text-left">Thiết bị</th>
                  <th className="px-4 py-2 text-left">Nội dung</th>
                  <th className="px-4 py-2 text-center">Tiến độ</th>
                  <th className="px-4 py-2 text-left">Người nhập</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap">{r.ngay_bien_dong}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-blue-600">{r.tuyen}</div>
                      <div className="text-xs text-slate-500">{r.vi_tri_tru}</div>
                    </td>
                    <td className="px-4 py-3">{r.thiet_bi}</td>
                    <td className="px-4 py-3 max-w-md">{r.nguyen_nhan}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="flex gap-1 justify-center">
                        {[
                          { key: 'chk_pmis', label: 'P' },
                          { key: 'chk_oms',  label: 'O' },
                          { key: 'chk_cmis', label: 'C' },
                          { key: 'chk_autocad', label: 'A' },
                        ].map(({ key, label }) => (
                          <span key={key} className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                            r[key] ? 'bg-blue-100 text-blue-700 border-blue-300' : 'bg-slate-50 text-slate-300 border-slate-200'
                          }`}>{label}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">{r.nguoi_nhap}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
