// 4 card thong ke: Tong / Admin / User / Viewer (chi dem trong don vi minh - RLS da loc)
export default function AdminStats({ users }) {
  const total = users.length;
  const admins  = users.filter(u => u.role === 'admin').length;
  const usrs    = users.filter(u => u.role === 'user').length;
  const viewers = users.filter(u => u.role === 'viewer').length;

  const cards = [
    { label: 'Tổng tài khoản', value: total,   icon: 'fa-users',        bg: 'bg-blue-100 text-blue-600' },
    { label: 'Admin',          value: admins,  icon: 'fa-user-shield',  bg: 'bg-purple-100 text-purple-600' },
    { label: 'User',           value: usrs,    icon: 'fa-user-pen',     bg: 'bg-green-100 text-green-600' },
    { label: 'Viewer',         value: viewers, icon: 'fa-user-clock',   bg: 'bg-slate-100 text-slate-600' },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map(c => (
        <div key={c.label} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className={`${c.bg} p-3 rounded-lg`}><i className={`fa-solid ${c.icon} text-xl`}></i></div>
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase">{c.label}</p>
            <h3 className="text-2xl font-bold text-slate-800">{c.value}</h3>
          </div>
        </div>
      ))}
    </div>
  );
}
