// Các hàm định dạng dùng chung (copy từ app HTML gốc)

// Escape HTML cho các giá trị người dùng trước khi nhúng vào chuỗi HTML
// (chỉ dùng khi buộc phải nhúng qua dangerouslySetInnerHTML, ví dụ lich_su_sua)
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = String(dateStr).split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())} ${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}`;
}

export function taiSanColorClass(taiSan) {
  if (taiSan === 'ĐL') return 'text-black font-bold';
  if (taiSan === 'KH') return 'text-blue-600 font-bold';
  if (taiSan === 'ĐN') return 'text-red-600 font-bold';
  return '';
}

export function trangThaiBadgeClass(trangThai) {
  return trangThai === 'Đóng'
    ? 'bg-red-50 text-red-700 border-red-100'
    : 'bg-green-50 text-green-700 border-green-100';
}
