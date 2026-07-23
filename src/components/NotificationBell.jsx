import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../lib/helpers';

// Chuông thông báo — panel dạng side drawer trượt vào từ mép phải (giống app HTML gốc 100%)
export default function NotificationBell({ onOpenBienDong }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);   // panel có đang mở không
  const [visible, setVisible] = useState(false); // hiệu ứng trượt vào

  async function load() {
    if (!user) return;
    const { data } = await supabase
      .from('thong_bao')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    setItems(data || []);
  }

  useEffect(() => { load(); }, [user]);

  // Realtime: nghe INSERT cho chính mình
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`lang_nghe_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'thong_bao',
          filter: `nguoi_nhan_id=eq.${user.id}`,
        },
        () => load()
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const unread = items.filter(i => !i.da_doc).length;

  // Đóng bằng ESC
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && open) closePanel(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  function openPanel() {
    setOpen(true);
    load(); // reload dữ liệu mỗi khi mở
    // Delay nhỏ để hiệu ứng trượt vào hoạt động (giống app gốc)
    setTimeout(() => setVisible(true), 10);
  }

  function closePanel() {
    setVisible(false);
    // Đợi animation trượt ra kết thúc rồi ẩn hẳn
    setTimeout(() => setOpen(false), 300);
  }

  async function markRead(id) {
    await supabase.from('thong_bao').update({ da_doc: true }).eq('id', id);
    load();
  }

  async function markAllRead() {
    const unreadIds = items.filter(i => !i.da_doc).map(i => i.id);
    if (unreadIds.length === 0) return;
    await supabase.from('thong_bao').update({ da_doc: true }).in('id', unreadIds);
    load();
  }

  async function handleItemClick(item) {
    if (!item.da_doc) await markRead(item.id);
    closePanel();
    if (item.id_bien_dong && onOpenBienDong) {
      // Đợi hiệu ứng đóng drawer xong rồi mới mở modal biến động
      setTimeout(() => onOpenBienDong(item.id_bien_dong), 320);
    }
  }

  return (
    <>
      {/* Chuông + badge */}
      <button
        onClick={openPanel}
        className="relative p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-colors"
        title="Thông báo"
      >
        <i className="fa-solid fa-bell text-lg"></i>
        {unread > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Side Drawer (full màn hình, panel trượt từ phải) */}
      {open && (
        <div className="fixed inset-0 z-[70]">
          {/* Backdrop mờ - click để đóng */}
          <div
            className={`absolute inset-0 bg-slate-900/20 transition-opacity duration-300 ${
              visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={closePanel}
          ></div>

          {/* Panel phải, trượt vào */}
          <div
            className={`
              absolute right-0 top-0 bottom-0 w-full max-w-sm bg-white shadow-2xl
              flex flex-col transform transition-transform duration-300
              ${visible ? 'translate-x-0' : 'translate-x-full'}
            `}
          >
            {/* Header */}
            <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <i className="fa-solid fa-bell text-blue-600"></i> Thông Báo
              </h3>
              <div className="flex items-center gap-3">
                {unread > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    Đọc tất cả
                  </button>
                )}
                <button
                  onClick={closePanel}
                  className="text-slate-400 hover:text-red-500 transition-colors p-1"
                >
                  <i className="fa-solid fa-xmark text-xl"></i>
                </button>
              </div>
            </div>

            {/* Danh sách cuộn được */}
            <div className="flex-1 overflow-y-auto p-2">
              {items.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-sm mt-10">
                  <i className="fa-regular fa-bell-slash text-4xl mb-3 text-slate-300 block"></i>
                  Không có thông báo nào
                </div>
              ) : (
                items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`
                      w-full text-left p-3 mb-1 rounded-lg cursor-pointer transition-colors
                      flex gap-3 items-start border-b border-slate-100
                      ${item.da_doc
                        ? 'bg-transparent hover:bg-slate-50'
                        : 'bg-blue-50 hover:bg-blue-100 border-l-2 border-l-blue-500'
                      }
                    `}
                  >
                    <div className={`mt-0.5 ${item.da_doc ? 'text-slate-400' : 'text-blue-500'}`}>
                      <i className="fa-solid fa-circle-info"></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${item.da_doc ? 'text-slate-600' : 'text-slate-800 font-semibold'}`}>
                        {item.noi_dung}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {formatDateTime(item.created_at)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
